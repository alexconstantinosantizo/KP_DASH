import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mysql from 'mysql2/promise';
import crypto from 'node:crypto';

const app = express();
const port = Number(process.env.API_PORT || 3001);
const allowedOrigin = process.env.WEB_ORIGIN || 'http://localhost:5173';
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

const configured = Boolean(process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER && process.env.DB_PASSWORD);
const pool = configured ? mysql.createPool({
  host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
  waitForConnections: true, connectionLimit: 10, queueLimit: 0, charset: 'utf8mb4',
  ...(process.env.NODE_ENV !== 'production' ? { allowPublicKeyRetrieval: true } : {}),
}) : null;

async function ensureDemoRecords() {
  await pool.query("INSERT INTO venues (id,name,city,status) VALUES (1,'Estadio Banorte','Ciudad de México','active') ON DUPLICATE KEY UPDATE name=VALUES(name)");
  await pool.query("INSERT INTO providers (id,name,contact_name,email,status) VALUES (1,'RK','Administrador RK','proveedor@rk.demo','active') ON DUPLICATE KEY UPDATE name=VALUES(name)");
  await pool.query("INSERT INTO events (id,venue_id,name,event_date,status) VALUES (1,1,'Cruz Azul vs León','2026-12-05','ready') ON DUPLICATE KEY UPDATE name=VALUES(name)");
  await pool.query("INSERT INTO event_assignments (event_id,provider_id,status) VALUES (1,1,'assigned') ON DUPLICATE KEY UPDATE status=VALUES(status)");
}
  await pool.query(`CREATE TABLE IF NOT EXISTS auth_sessions (id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, token_hash CHAR(64) NOT NULL UNIQUE, user_id BIGINT UNSIGNED NOT NULL, expires_at DATETIME NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX idx_auth_sessions_user (user_id), CONSTRAINT fk_auth_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}
const SESSION_COOKIE = 'keepcash_session';
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
function verifyPassword(password, stored) {
  const [kind, salt, key] = String(stored || '').split(' { return s === 'approved' ? 'Aprobado' : s === 'returned' ? 'Corrección solicitada' : 'Pendiente de revisión'; }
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
app.post('/api/auth/login', async(req,res)=>{
 try {
  const email=String(req.body?.email||'').trim().toLowerCase(), password=String(req.body?.password||'');
  if(!email||!password) return res.status(400).json({error:'Correo y contraseña son obligatorios.'});
  const [rows]=await pool.query('SELECT id,provider_id,full_name,email,password_hash,role FROM users WHERE email=? AND is_active=TRUE LIMIT 1',[email]);
  if(!rows.length||!verifyPassword(password,rows[0].password_hash)) return res.status(401).json({error:'Correo o contraseña incorrectos.'});
  const token=crypto.randomBytes(32).toString('hex'), expires=24*60*60*1000;
  await pool.query('INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES(?,?,DATE_ADD(NOW(), INTERVAL 1 DAY))',[hashToken(token),rows[0].id]);
  sessionCookie(res,token,expires);
  const {password_hash,...user}=rows[0]; res.json({user});
 } catch {res.status(500).json({error:'No se pudo iniciar sesión.'});}
});
app.get('/api/auth/me',requireAuth,(req,res)=>res.json({user:req.user}));
app.post('/api/auth/logout',async(req,res)=>{
 const token=req.cookies?.[SESSION_COOKIE];
 if(token) await pool.query('DELETE FROM auth_sessions WHERE token_hash=?',[hashToken(token)]);
 res.clearCookie(SESSION_COOKIE,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/'});
 res.json({ok:true});
});
app.get('/api/submissions', requireAuth, async (req,res)=>{ try { if(!pool)return res.status(503).json({error:'Database unavailable'}); const [rows]=req.user.role==='keepcash_admin' ? await pool.query('SELECT id FROM submissions ORDER BY submitted_at DESC') : await pool.query('SELECT id FROM submissions WHERE provider_id=? ORDER BY submitted_at DESC',[req.user.provider_id]); const items=[]; for(const row of rows){const item=await loadSubmission(row.id);if(item)items.push(item);} res.json(items); } catch {res.status(500).json({error:'Could not load submissions'});} });
app.post('/api/submissions', requireAuth, requireRole('provider_user'), async (req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const {evento,concesiones}=req.body||{};
 if(!Array.isArray(concesiones)||!concesiones.length)return res.status(400).json({error:'At least one concession is required'});
 const conn=await pool.getConnection();
 try {
  await conn.beginTransaction();
  const [eventRows]=await conn.query('SELECT e.id FROM events e JOIN event_assignments a ON a.event_id=e.id WHERE e.name=? AND a.provider_id=? AND a.status=\'assigned\' LIMIT 1',[evento||'Cruz Azul vs León',req.user.provider_id]);
  if(!eventRows.length)throw new Error('Demo event not found');
  const [insert]=await conn.query("INSERT INTO submissions(event_id,provider_id,submitted_by,status) VALUES(?,?,?,'pending')",[eventRows[0].id,req.user.provider_id,req.user.id]);
  const submissionId=insert.insertId;
  for(const c of concesiones){
   const d=c.datos||{};
   const [ci]=await conn.query('INSERT INTO concessions(submission_id,zone,location,name) VALUES(?,?,?,?)',[submissionId,d.zona||'',d.ubicacion||'',d.concesion||'']);
   for(const p of (c.productos||[])) await conn.query('INSERT INTO products(concession_id,name,description,price,original_price,factor,category,product_type,product_status,ean) VALUES(?,?,?,?,?,?,?,?,?,?)',[ci.insertId,p.nombre||'',p.descripcion||null,Number(p.precio||0),p.precioOriginal===''?null:Number(p.precioOriginal||0),p.factor||null,p.categoria||null,p.tipoProducto||null,p.estado||'Activo',p.codigoEan||null]);
  }
  await conn.commit(); res.status(201).json(await loadSubmission(submissionId));
 } catch(e){await conn.rollback();res.status(400).json({error:e instanceof Error?e.message:'Could not save submission'});} finally{conn.release();}
});
app.patch('/api/submissions/:id/review', requireAuth, requireRole('keepcash_admin'), async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const status=req.body?.estado==='Aprobado'?'approved':req.body?.estado==='Corrección solicitada'?'returned':null;
 if(!status)return res.status(400).json({error:'Invalid review status'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [rows]=await conn.query('SELECT status FROM submissions WHERE id=? FOR UPDATE',[req.params.id]);
  if(!rows.length){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
  await conn.query('UPDATE submissions SET status=?,observations=?,reviewed_at=NOW(),reviewed_by=? WHERE id=?',[status,String(req.body.observaciones||''),req.user.id,req.params.id]);
  await conn.query('INSERT INTO submission_reviews(submission_id,reviewer_id,previous_status,new_status,observation) VALUES(?,?,?,?,?)',[req.params.id,req.user.id,rows[0].status,status,String(req.body.observaciones||'')]);
  await conn.commit();res.json(await loadSubmission(req.params.id));
 }catch{await conn.rollback();res.status(500).json({error:'Could not review submission'});}finally{conn.release();}
});
app.use('/api',( _req,res)=>res.status(404).json({error:'API route not found'}));
app.use((err,_req,res,_next)=>{res.status(400).json({error:'Invalid request'});});
const server=app.listen(port,async()=>{console.log(`KeepCash API listening on http://localhost:${port}`);if(pool){try{await ensureDemoRecords();console.log('KeepCash demo records ready');}catch(error){console.error('Demo initialization failed:',error.message);}}});
const shutdown=()=>server.close(async()=>{if(pool)await pool.end();process.exit(0);});
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
);
  if (kind !== 'scrypt' || !salt || !key) return false;
  const expected = Buffer.from(key, 'hex');
  const actual = crypto.scryptSync(password, salt, expected.length);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}
function sessionCookie(res, token, maxAge) {
  res.cookie(SESSION_COOKIE, token, { httpOnly:true, sameSite:'lax', secure:process.env.NODE_ENV==='production', path:'/', maxAge });
}
async function requireAuth(req,res,next) {
  try {
    const token=req.cookies?.[SESSION_COOKIE];
    if(!token) return res.status(401).json({error:'Inicia sesión para continuar.'});
    const [rows]=await pool.query(`SELECT u.id,u.provider_id,u.full_name,u.email,u.role FROM auth_sessions a JOIN users u ON u.id=a.user_id WHERE a.token_hash=? AND a.expires_at>NOW() AND u.is_active=TRUE LIMIT 1`,[hashToken(token)]);
    if(!rows.length) return res.status(401).json({error:'La sesión expiró. Inicia sesión nuevamente.'});
    req.user=rows[0]; next();
  } catch { res.status(500).json({error:'No se pudo validar la sesión.'}); }
}
const requireRole=(...roles)=>(req,res,next)=>roles.includes(req.user?.role)?next():res.status(403).json({error:'No tienes permisos para esta sección.'});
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
