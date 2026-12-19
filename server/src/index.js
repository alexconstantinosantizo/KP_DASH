import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mysql from 'mysql2/promise';

const app = express();
const port = Number(process.env.API_PORT || 3001);
const allowedOrigin = process.env.WEB_ORIGIN || 'http://localhost:5173';
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: '5mb' }));

const configured = Boolean(process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER && process.env.DB_PASSWORD);
const pool = configured ? mysql.createPool({
  host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
  waitForConnections: true, connectionLimit: 10, queueLimit: 0, charset: 'utf8mb4',
  ...(process.env.NODE_ENV !== 'production' ? { allowPublicKeyRetrieval: true } : {}),
}) : null;

const demo = { event: 1, provider: 1, user: 1 };
async function ensureDemoRecords() {
  await pool.query("INSERT INTO venues (id,name,city,status) VALUES (1,'Estadio Banorte','Ciudad de México','active') ON DUPLICATE KEY UPDATE name=VALUES(name)");
  await pool.query("INSERT INTO providers (id,name,contact_name,email,status) VALUES (1,'RK','Administrador RK','proveedor@rk.demo','active') ON DUPLICATE KEY UPDATE name=VALUES(name)");
  await pool.query("INSERT INTO users (id,provider_id,full_name,email,password_hash,role,is_active) VALUES (1,1,'RK Demo','rk-demo@keepcash.local','DEMO_ONLY_NO_LOGIN','provider_user',TRUE) ON DUPLICATE KEY UPDATE provider_id=VALUES(provider_id)");
  await pool.query("INSERT INTO users (id,full_name,email,password_hash,role,is_active) VALUES (2,'KeepCash Demo','keepcash-demo@keepcash.local','DEMO_ONLY_NO_LOGIN','keepcash_admin',TRUE) ON DUPLICATE KEY UPDATE role=VALUES(role)");
  await pool.query("INSERT INTO events (id,venue_id,name,event_date,status) VALUES (1,1,'Cruz Azul vs León','2026-12-05','ready') ON DUPLICATE KEY UPDATE name=VALUES(name)");
  await pool.query("INSERT INTO event_assignments (event_id,provider_id,status) VALUES (1,1,'assigned') ON DUPLICATE KEY UPDATE status=VALUES(status)");
}
function mapStatus(s) { return s === 'approved' ? 'Aprobado' : s === 'returned' ? 'Corrección solicitada' : 'Pendiente de revisión'; }
async function loadSubmission(id) {
  const [rows] = await pool.query(`SELECT s.id,s.status,s.observations,s.submitted_at,s.reviewed_at,e.name event_name,v.name venue_name
    FROM submissions s JOIN events e ON e.id=s.event_id JOIN venues v ON v.id=e.venue_id WHERE s.id=?`, [id]);
  if (!rows.length) return null;
  const [concessions] = await pool.query('SELECT id,zone,location,name FROM concessions WHERE submission_id=? ORDER BY id', [id]);
  const result = [];
  for (const c of concessions) {
    const [products] = await pool.query('SELECT id,name,description,price,original_price,factor,category,product_type,product_status,ean FROM products WHERE concession_id=? ORDER BY id', [c.id]);
    result.push({ id:c.id, datos:{zona:c.zone,ubicacion:c.location,concesion:c.name,tipoPdv:''}, productos:products.map(p=>({id:p.id,nombre:p.name,descripcion:p.description||'',precio:String(p.price),precioOriginal:String(p.original_price ?? p.price),factor:String(p.factor||''),categoria:p.category||'',tipoProducto:p.product_type||'',estado:p.product_status||'Activo',codigoEan:p.ean||''})) });
  }
  return { id:String(rows[0].id), evento:rows[0].event_name, estadio:rows[0].venue_name, concesiones:result, estado:mapStatus(rows[0].status), fecha:new Date(rows[0].submitted_at).toISOString(), observaciones:rows[0].observations||'', fechaRevision:rows[0].reviewed_at ? new Date(rows[0].reviewed_at).toISOString() : undefined };
}
app.get('/api/health', (_req,res)=>res.json({ok:true,service:'keepcash-api',environment:process.env.NODE_ENV||'development',databaseConfigured:Boolean(pool)}));
app.get('/api/ready', async (_req,res)=>{ if(!pool)return res.status(503).json({ok:false,database:'not_configured'}); try{await pool.query('SELECT 1');res.json({ok:true,database:'connected'});}catch{res.status(503).json({ok:false,database:'unavailable'});} });
app.get('/api/submissions', async (_req,res)=>{ try { if(!pool)return res.status(503).json({error:'Database unavailable'}); const [rows]=await pool.query('SELECT id FROM submissions ORDER BY submitted_at DESC'); const items=[]; for(const row of rows){const item=await loadSubmission(row.id);if(item)items.push(item);} res.json(items); } catch {res.status(500).json({error:'Could not load submissions'});} });
app.post('/api/submissions', async (req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const {evento,concesiones}=req.body||{};
 if(!Array.isArray(concesiones)||!concesiones.length)return res.status(400).json({error:'At least one concession is required'});
 const conn=await pool.getConnection();
 try {
  await conn.beginTransaction();
  const [eventRows]=await conn.query('SELECT id FROM events WHERE name=? LIMIT 1',[evento||'Cruz Azul vs León']);
  if(!eventRows.length)throw new Error('Demo event not found');
  const [insert]=await conn.query("INSERT INTO submissions(event_id,provider_id,submitted_by,status) VALUES(?,1,1,'pending')",[eventRows[0].id]);
  const submissionId=insert.insertId;
  for(const c of concesiones){
   const d=c.datos||{};
   const [ci]=await conn.query('INSERT INTO concessions(submission_id,zone,location,name) VALUES(?,?,?,?)',[submissionId,d.zona||'',d.ubicacion||'',d.concesion||'']);
   for(const p of (c.productos||[])) await conn.query('INSERT INTO products(concession_id,name,description,price,original_price,factor,category,product_type,product_status,ean) VALUES(?,?,?,?,?,?,?,?,?,?)',[ci.insertId,p.nombre||'',p.descripcion||null,Number(p.precio||0),p.precioOriginal===''?null:Number(p.precioOriginal||0),p.factor||null,p.categoria||null,p.tipoProducto||null,p.estado||'Activo',p.codigoEan||null]);
  }
  await conn.commit(); res.status(201).json(await loadSubmission(submissionId));
 } catch(e){await conn.rollback();res.status(400).json({error:e instanceof Error?e.message:'Could not save submission'});} finally{conn.release();}
});
app.patch('/api/submissions/:id/review', async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const status=req.body?.estado==='Aprobado'?'approved':req.body?.estado==='Corrección solicitada'?'returned':null;
 if(!status)return res.status(400).json({error:'Invalid review status'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [rows]=await conn.query('SELECT status FROM submissions WHERE id=? FOR UPDATE',[req.params.id]);
  if(!rows.length){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
  await conn.query('UPDATE submissions SET status=?,observations=?,reviewed_at=NOW(),reviewed_by=2 WHERE id=?',[status,String(req.body.observaciones||''),req.params.id]);
  await conn.query('INSERT INTO submission_reviews(submission_id,reviewer_id,previous_status,new_status,observation) VALUES(?,2,?,?,?)',[req.params.id,rows[0].status,status,String(req.body.observaciones||'')]);
  await conn.commit();res.json(await loadSubmission(req.params.id));
 }catch{await conn.rollback();res.status(500).json({error:'Could not review submission'});}finally{conn.release();}
});
app.use('/api',( _req,res)=>res.status(404).json({error:'API route not found'}));
app.use((err,_req,res,_next)=>{res.status(400).json({error:'Invalid request'});});
const server=app.listen(port,async()=>{console.log(`KeepCash API listening on http://localhost:${port}`);if(pool){try{await ensureDemoRecords();console.log('KeepCash demo records ready');}catch(error){console.error('Demo initialization failed:',error.message);}}});
const shutdown=()=>server.close(async()=>{if(pool)await pool.end();process.exit(0);});
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
