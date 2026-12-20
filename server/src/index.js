import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mysql from 'mysql2/promise';
import crypto from 'node:crypto';

const app=express();
const port=Number(process.env.API_PORT||3001);
const allowedOrigin=process.env.WEB_ORIGIN||'http://localhost:5173';
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({origin:allowedOrigin,credentials:true}));
app.use(express.json({limit:'5mb'}));
app.use(cookieParser());

const configured=Boolean(process.env.DB_HOST&&process.env.DB_NAME&&process.env.DB_USER&&process.env.DB_PASSWORD);
const pool=configured?mysql.createPool({
 host:process.env.DB_HOST,port:Number(process.env.DB_PORT||3306),database:process.env.DB_NAME,
 user:process.env.DB_USER,password:process.env.DB_PASSWORD,waitForConnections:true,connectionLimit:10,
 queueLimit:0,charset:'utf8mb4',...(process.env.NODE_ENV!=='production'?{allowPublicKeyRetrieval:true}:{})
}):null;
const COOKIE='keepcash_session';
const tokenHash=(token)=>crypto.createHash('sha256').update(token).digest('hex');
function verifyPassword(password,stored){
 const [scheme,salt,key]=String(stored||'').split('$');
 if(scheme!=='scrypt'||!salt||!key)return false;
 const expected=Buffer.from(key,'hex'),actual=crypto.scryptSync(password,salt,expected.length);
 return expected.length===actual.length&&crypto.timingSafeEqual(expected,actual);
}
function requireRole(...roles){return(req,res,next)=>roles.includes(req.user?.role)?next():res.status(403).json({error:'No tienes permisos para esta sección.'});}
async function requireAuth(req,res,next){
 try{
  const token=req.cookies?.[COOKIE];if(!token)return res.status(401).json({error:'Inicia sesión para continuar.'});
  const [rows]=await pool.query(`SELECT u.id,u.provider_id,u.full_name,u.email,u.role FROM auth_sessions a JOIN users u ON u.id=a.user_id WHERE a.token_hash=? AND a.expires_at>NOW() AND u.is_active=TRUE LIMIT 1`,[tokenHash(token)]);
  if(!rows.length)return res.status(401).json({error:'La sesión expiró. Inicia sesión nuevamente.'});
  req.user=rows[0];next();
 }catch{res.status(500).json({error:'No se pudo validar la sesión.'});}
}
async function ensureBaseRecords(){
 await pool.query(`CREATE TABLE IF NOT EXISTS auth_sessions(id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,token_hash CHAR(64) NOT NULL UNIQUE,user_id BIGINT UNSIGNED NOT NULL,expires_at DATETIME NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,INDEX idx_auth_sessions_user(user_id),CONSTRAINT fk_auth_sessions_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}
function mapStatus(status){return status==='approved'?'Aprobado':status==='returned'?'Corrección solicitada':'Pendiente de revisión';}
async function loadSubmission(id,providerId=null){
 const sql=`SELECT s.id,s.status,s.observations,s.submitted_at,s.reviewed_at,e.name event_name,v.name venue_name FROM submissions s JOIN events e ON e.id=s.event_id JOIN venues v ON v.id=e.venue_id WHERE s.id=?${providerId===null?'':' AND s.provider_id=?'}`;
 const [rows]=await pool.query(sql,providerId===null?[id]:[id,providerId]);if(!rows.length)return null;
 const [concessions]=await pool.query('SELECT id,zone,location,name FROM concessions WHERE submission_id=? ORDER BY id',[id]);
 const result=[];
 for(const c of concessions){
  const [products]=await pool.query('SELECT id,name,description,price,original_price,factor,category,product_type,product_status,ean FROM products WHERE concession_id=? ORDER BY id',[c.id]);
  result.push({id:c.id,datos:{zona:c.zone,ubicacion:c.location,concesion:c.name,tipoPdv:''},productos:products.map(p=>({id:p.id,nombre:p.name,descripcion:p.description||'',precio:String(p.price),precioOriginal:String(p.original_price??p.price),factor:String(p.factor||''),categoria:p.category||'',tipoProducto:p.product_type||'',estado:p.product_status||'Activo',codigoEan:p.ean||''}))});
 }
 return{id:String(rows[0].id),evento:rows[0].event_name,estadio:rows[0].venue_name,concesiones:result,estado:mapStatus(rows[0].status),fecha:new Date(rows[0].submitted_at).toISOString(),observaciones:rows[0].observations||'',fechaRevision:rows[0].reviewed_at?new Date(rows[0].reviewed_at).toISOString():undefined};
}
app.get('/api/health',(_req,res)=>res.json({ok:true,service:'keepcash-api',environment:process.env.NODE_ENV||'development',databaseConfigured:Boolean(pool)}));
app.get('/api/ready',async(_req,res)=>{if(!pool)return res.status(503).json({ok:false,database:'not_configured'});try{await pool.query('SELECT 1');res.json({ok:true,database:'connected'});}catch{res.status(503).json({ok:false,database:'unavailable'});}});
app.post('/api/auth/login',async(req,res)=>{
 try{
  const email=String(req.body?.email||'').trim().toLowerCase(),password=String(req.body?.password||'');
  if(!email||!password)return res.status(400).json({error:'Correo y contraseña son obligatorios.'});
  const [rows]=await pool.query('SELECT id,provider_id,full_name,email,password_hash,role FROM users WHERE email=? AND is_active=TRUE LIMIT 1',[email]);
  if(!rows.length||!verifyPassword(password,rows[0].password_hash))return res.status(401).json({error:'Correo o contraseña incorrectos.'});
  const token=crypto.randomBytes(32).toString('hex'),maxAge=86400000;
  await pool.query('INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES(?,?,DATE_ADD(NOW(),INTERVAL 1 DAY))',[tokenHash(token),rows[0].id]);
  res.cookie(COOKIE,token,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',maxAge});
  const {password_hash,...user}=rows[0];res.json({user});
 }catch{res.status(500).json({error:'No se pudo iniciar sesión.'});}
});
app.get('/api/auth/me',requireAuth,(req,res)=>res.json({user:req.user}));
app.post('/api/auth/logout',async(req,res)=>{
 try{const token=req.cookies?.[COOKIE];if(token)await pool.query('DELETE FROM auth_sessions WHERE token_hash=?',[tokenHash(token)]);res.clearCookie(COOKIE,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/'});res.json({ok:true});}
 catch{res.status(500).json({error:'No se pudo cerrar sesión.'});}
});

app.get('/api/admin/catalogs',requireAuth,requireRole('keepcash_admin'),async(_req,res)=>{
 try{
  const [venues]=await pool.query("SELECT id,name,city,IF(status='active','Activo','Inactivo') status FROM venues ORDER BY name");
  const [events]=await pool.query("SELECT e.id,e.name,v.name venue,DATE_FORMAT(e.event_date,'%Y-%m-%d') date,CASE e.status WHEN 'ready' THEN 'En preparación' WHEN 'closed' THEN 'Cerrado' WHEN 'cancelled' THEN 'Cancelado' ELSE 'Borrador' END status FROM events e JOIN venues v ON v.id=e.venue_id ORDER BY e.event_date DESC,e.id DESC");
  const [providers]=await pool.query("SELECT id,name,contact_name contact,email,IF(status='active','Activo','Inactivo') status FROM providers ORDER BY name");
  const [assignments]=await pool.query("SELECT a.id,e.name event,p.name provider,IF(a.status='assigned','Asignado','Inactivo') status FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN providers p ON p.id=a.provider_id ORDER BY a.id DESC");
  res.json({venues,events,providers,assignments});
 }catch(error){res.status(500).json({error:'No se pudieron cargar los catálogos.'});}
});
app.post('/api/admin/venues',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 const name=String(req.body?.name||'').trim(),city=String(req.body?.city||'').trim();
 if(!name||!city)return res.status(400).json({error:'Nombre y ciudad son obligatorios.'});
 try{const [r]=await pool.query("INSERT INTO venues(name,city,status) VALUES(?,?,'active')",[name,city]);res.status(201).json({id:r.insertId,name,city,status:'Activo'});}
 catch(error){res.status(400).json({error:'No se pudo guardar el estadio. Verifica que no exista ya.'});}
});
app.post('/api/admin/events',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 const name=String(req.body?.name||'').trim(),date=String(req.body?.date||''),venueId=Number(req.body?.venueId);
 if(!name||!date||!Number.isInteger(venueId)||venueId<1)return res.status(400).json({error:'Nombre, estadio y fecha son obligatorios.'});
 try{const [r]=await pool.query("INSERT INTO events(venue_id,name,event_date,status) VALUES(?,?,?,'draft')",[venueId,name,date]);const [[v]]=await pool.query('SELECT name FROM venues WHERE id=?',[venueId]);res.status(201).json({id:r.insertId,name,venue:v.name,date,status:'Borrador'});}
 catch(error){res.status(400).json({error:'No se pudo guardar el evento. Verifica el estadio y la fecha.'});}
});
app.post('/api/admin/providers',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 const name=String(req.body?.name||'').trim(),contact=String(req.body?.contact||'').trim(),email=String(req.body?.email||'').trim().toLowerCase();
 if(!name||!contact||!email)return res.status(400).json({error:'Empresa, contacto y correo son obligatorios.'});
 try{const [r]=await pool.query("INSERT INTO providers(name,contact_name,email,status) VALUES(?,?,?,'active')",[name,contact,email]);res.status(201).json({id:r.insertId,name,contact,email,status:'Activo'});}
 catch(error){res.status(400).json({error:'No se pudo guardar el proveedor. Verifica que el correo no esté registrado.'});}
});
app.post('/api/admin/assignments',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 const eventId=Number(req.body?.eventId),providerId=Number(req.body?.providerId);
 if(!Number.isInteger(eventId)||eventId<1||!Number.isInteger(providerId)||providerId<1)return res.status(400).json({error:'Selecciona un evento y un proveedor.'});
 try{await pool.query("INSERT INTO event_assignments(event_id,provider_id,status) VALUES(?,?,'assigned')",[eventId,providerId]);const [[row]]=await pool.query('SELECT a.id,e.name event,p.name provider FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN providers p ON p.id=a.provider_id WHERE a.event_id=? AND a.provider_id=?',[eventId,providerId]);res.status(201).json({...row,status:'Asignado'});}
 catch(error){res.status(400).json({error:'No se pudo guardar la asignación. Puede que ya exista.'});}
});

app.get('/api/admin/provider-accounts',requireAuth,requireRole('keepcash_admin'),async(_req,res)=>{
 try{
  const [rows]=await pool.query(`SELECT u.id,u.full_name name,u.email,IF(u.is_active=TRUE,'Activo','Inactivo') status,p.id provider_id,p.name provider FROM users u JOIN providers p ON p.id=u.provider_id WHERE u.role='provider_user' ORDER BY p.name,u.full_name`);
  res.json(rows);
 }catch{res.status(500).json({error:'No se pudieron cargar las cuentas de proveedores.'});}
});
app.post('/api/admin/provider-accounts',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 const providerId=Number(req.body?.providerId),name=String(req.body?.name||'').trim(),email=String(req.body?.email||'').trim().toLowerCase(),password=String(req.body?.password||'');
 if(!Number.isInteger(providerId)||providerId<1||!name||!email||password.length<12)return res.status(400).json({error:'Selecciona un proveedor e indica nombre, correo y contraseña de al menos 12 caracteres.'});
 const salt=crypto.randomBytes(16).toString('hex');
 const hash=crypto.scryptSync(password,salt,64).toString('hex');
 try{
  const [[provider]]=await pool.query("SELECT id FROM providers WHERE id=? AND status='active'",[providerId]);
  if(!provider)return res.status(404).json({error:'El proveedor no existe o está inactivo.'});
  const [result]=await pool.query("INSERT INTO users(provider_id,full_name,email,password_hash,role,is_active) VALUES(?,?,?,?,'provider_user',TRUE)",[providerId,name,email,'scrypt]);
  const [[row]]=await pool.query("SELECT u.id,u.full_name name,u.email,'Activo' status,p.id provider_id,p.name provider FROM users u JOIN providers p ON p.id=u.provider_id WHERE u.id=?",[result.insertId]);
  res.status(201).json(row);
 }catch(error){res.status(409).json({error:'No se pudo crear la cuenta. Verifica que el correo no esté registrado.'});}
});
app.patch('/api/admin/provider-accounts/:id/password',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 const id=Number(req.params.id),password=String(req.body?.password||'');
 if(!Number.isInteger(id)||id<1||password.length<12)return res.status(400).json({error:'La contraseña debe tener al menos 12 caracteres.'});
 try{
  const [rows]=await pool.query("SELECT id FROM users WHERE id=? AND role='provider_user'",[id]);
  if(!rows.length)return res.status(404).json({error:'No se encontró la cuenta del proveedor.'});
  const salt=crypto.randomBytes(16).toString('hex'),hash=crypto.scryptSync(password,salt,64).toString('hex');
  await pool.query('UPDATE users SET password_hash=? WHERE id=?',['scrypt
 try{
  const [rows]=await pool.query(`SELECT e.id,e.name,v.name venue,DATE_FORMAT(e.event_date,'%Y-%m-%d') date,e.status FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN venues v ON v.id=e.venue_id WHERE a.provider_id=? AND a.status='assigned' ORDER BY e.event_date DESC,e.id DESC`,[req.user.provider_id]);
  res.json(rows);
 }catch{res.status(500).json({error:'No se pudieron cargar los eventos asignados.'});}
});
app.get('/api/submissions',requireAuth,async(req,res)=>{
 try{
  const [rows]=req.user.role==='keepcash_admin'?await pool.query('SELECT id FROM submissions ORDER BY submitted_at DESC'):await pool.query('SELECT id FROM submissions WHERE provider_id=? ORDER BY submitted_at DESC',[req.user.provider_id]);
  const items=[];for(const row of rows){const item=await loadSubmission(row.id,req.user.role==='provider_user'?req.user.provider_id:null);if(item)items.push(item);}res.json(items);
 }catch{res.status(500).json({error:'Could not load submissions'});}
});
app.post('/api/submissions',requireAuth,requireRole('provider_user'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const {evento,concesiones}=req.body||{};if(!Array.isArray(concesiones)||!concesiones.length)return res.status(400).json({error:'At least one concession is required'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [events]=await conn.query("SELECT e.id FROM events e JOIN event_assignments a ON a.event_id=e.id WHERE e.name=? AND a.provider_id=? AND a.status='assigned' LIMIT 1",[evento,req.user.provider_id]);
  if(!events.length)throw new Error('No tienes asignación para este evento.');
  const [insert]=await conn.query("INSERT INTO submissions(event_id,provider_id,submitted_by,status) VALUES(?,?,?,'pending')",[events[0].id,req.user.provider_id,req.user.id]);
  const submissionId=insert.insertId;
  for(const c of concesiones){
   const d=c.datos||{};const [ci]=await conn.query('INSERT INTO concessions(submission_id,zone,location,name) VALUES(?,?,?,?)',[submissionId,d.zona||'',d.ubicacion||'',d.concesion||'']);
   for(const p of(c.productos||[]))await conn.query('INSERT INTO products(concession_id,name,description,price,original_price,factor,category,product_type,product_status,ean) VALUES(?,?,?,?,?,?,?,?,?,?)',[ci.insertId,p.nombre||'',p.descripcion||null,Number(p.precio||0),p.precioOriginal===''?null:Number(p.precioOriginal||0),p.factor||null,p.categoria||null,p.tipoProducto||null,p.estado||'Activo',p.codigoEan||null]);
  }
  await conn.commit();res.status(201).json(await loadSubmission(submissionId,req.user.provider_id));
 }catch(e){await conn.rollback();res.status(400).json({error:e instanceof Error?e.message:'Could not save submission'});}finally{conn.release();}
});
app.patch('/api/submissions/:id/review',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const status=req.body?.estado==='Aprobado'?'approved':req.body?.estado==='Corrección solicitada'?'returned':null;
 if(!status)return res.status(400).json({error:'Invalid review status'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();const [rows]=await conn.query('SELECT status FROM submissions WHERE id=? FOR UPDATE',[req.params.id]);
  if(!rows.length){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
  await conn.query('UPDATE submissions SET status=?,observations=?,reviewed_at=NOW(),reviewed_by=? WHERE id=?',[status,String(req.body.observaciones||''),req.user.id,req.params.id]);
  await conn.query('INSERT INTO submission_reviews(submission_id,reviewer_id,previous_status,new_status,observation) VALUES(?,?,?,?,?)',[req.params.id,req.user.id,rows[0].status,status,String(req.body.observaciones||'')]);
  await conn.commit();res.json(await loadSubmission(req.params.id));
 }catch{await conn.rollback();res.status(500).json({error:'Could not review submission'});}finally{conn.release();}
});
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found'}));
app.use((_err,_req,res,_next)=>res.status(400).json({error:'Invalid request'}));
const server=app.listen(port,async()=>{console.log(`KeepCash API listening on http://localhost:${port}`);if(pool){try{await ensureBaseRecords();console.log('KeepCash database ready');}catch(error){console.error('Database initialization failed:',error.message);}}});
const shutdown=()=>server.close(async()=>{if(pool)await pool.end();process.exit(0);});
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
+salt+']);
  const [[row]]=await pool.query("SELECT u.id,u.full_name name,u.email,'Activo' status,p.id provider_id,p.name provider FROM users u JOIN providers p ON p.id=u.provider_id WHERE u.id=?",[result.insertId]);
  res.status(201).json(row);
 }catch(error){res.status(409).json({error:'No se pudo crear la cuenta. Verifica que el correo no esté registrado.'});}
});
app.get('/api/provider/events',requireAuth,requireRole('provider_user'),async(req,res)=>{
 try{
  const [rows]=await pool.query(`SELECT e.id,e.name,v.name venue,DATE_FORMAT(e.event_date,'%Y-%m-%d') date,e.status FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN venues v ON v.id=e.venue_id WHERE a.provider_id=? AND a.status='assigned' ORDER BY e.event_date DESC,e.id DESC`,[req.user.provider_id]);
  res.json(rows);
 }catch{res.status(500).json({error:'No se pudieron cargar los eventos asignados.'});}
});
app.get('/api/submissions',requireAuth,async(req,res)=>{
 try{
  const [rows]=req.user.role==='keepcash_admin'?await pool.query('SELECT id FROM submissions ORDER BY submitted_at DESC'):await pool.query('SELECT id FROM submissions WHERE provider_id=? ORDER BY submitted_at DESC',[req.user.provider_id]);
  const items=[];for(const row of rows){const item=await loadSubmission(row.id,req.user.role==='provider_user'?req.user.provider_id:null);if(item)items.push(item);}res.json(items);
 }catch{res.status(500).json({error:'Could not load submissions'});}
});
app.post('/api/submissions',requireAuth,requireRole('provider_user'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const {evento,concesiones}=req.body||{};if(!Array.isArray(concesiones)||!concesiones.length)return res.status(400).json({error:'At least one concession is required'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [events]=await conn.query("SELECT e.id FROM events e JOIN event_assignments a ON a.event_id=e.id WHERE e.name=? AND a.provider_id=? AND a.status='assigned' LIMIT 1",[evento,req.user.provider_id]);
  if(!events.length)throw new Error('No tienes asignación para este evento.');
  const [insert]=await conn.query("INSERT INTO submissions(event_id,provider_id,submitted_by,status) VALUES(?,?,?,'pending')",[events[0].id,req.user.provider_id,req.user.id]);
  const submissionId=insert.insertId;
  for(const c of concesiones){
   const d=c.datos||{};const [ci]=await conn.query('INSERT INTO concessions(submission_id,zone,location,name) VALUES(?,?,?,?)',[submissionId,d.zona||'',d.ubicacion||'',d.concesion||'']);
   for(const p of(c.productos||[]))await conn.query('INSERT INTO products(concession_id,name,description,price,original_price,factor,category,product_type,product_status,ean) VALUES(?,?,?,?,?,?,?,?,?,?)',[ci.insertId,p.nombre||'',p.descripcion||null,Number(p.precio||0),p.precioOriginal===''?null:Number(p.precioOriginal||0),p.factor||null,p.categoria||null,p.tipoProducto||null,p.estado||'Activo',p.codigoEan||null]);
  }
  await conn.commit();res.status(201).json(await loadSubmission(submissionId,req.user.provider_id));
 }catch(e){await conn.rollback();res.status(400).json({error:e instanceof Error?e.message:'Could not save submission'});}finally{conn.release();}
});
app.patch('/api/submissions/:id/review',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const status=req.body?.estado==='Aprobado'?'approved':req.body?.estado==='Corrección solicitada'?'returned':null;
 if(!status)return res.status(400).json({error:'Invalid review status'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();const [rows]=await conn.query('SELECT status FROM submissions WHERE id=? FOR UPDATE',[req.params.id]);
  if(!rows.length){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
  await conn.query('UPDATE submissions SET status=?,observations=?,reviewed_at=NOW(),reviewed_by=? WHERE id=?',[status,String(req.body.observaciones||''),req.user.id,req.params.id]);
  await conn.query('INSERT INTO submission_reviews(submission_id,reviewer_id,previous_status,new_status,observation) VALUES(?,?,?,?,?)',[req.params.id,req.user.id,rows[0].status,status,String(req.body.observaciones||'')]);
  await conn.commit();res.json(await loadSubmission(req.params.id));
 }catch{await conn.rollback();res.status(500).json({error:'Could not review submission'});}finally{conn.release();}
});
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found'}));
app.use((_err,_req,res,_next)=>res.status(400).json({error:'Invalid request'}));
const server=app.listen(port,async()=>{console.log(`KeepCash API listening on http://localhost:${port}`);if(pool){try{await ensureBaseRecords();console.log('KeepCash database ready');}catch(error){console.error('Database initialization failed:',error.message);}}});
const shutdown=()=>server.close(async()=>{if(pool)await pool.end();process.exit(0);});
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
+hash]);
  const [[row]]=await pool.query("SELECT u.id,u.full_name name,u.email,'Activo' status,p.id provider_id,p.name provider FROM users u JOIN providers p ON p.id=u.provider_id WHERE u.id=?",[result.insertId]);
  res.status(201).json(row);
 }catch(error){res.status(409).json({error:'No se pudo crear la cuenta. Verifica que el correo no esté registrado.'});}
});
app.get('/api/provider/events',requireAuth,requireRole('provider_user'),async(req,res)=>{
 try{
  const [rows]=await pool.query(`SELECT e.id,e.name,v.name venue,DATE_FORMAT(e.event_date,'%Y-%m-%d') date,e.status FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN venues v ON v.id=e.venue_id WHERE a.provider_id=? AND a.status='assigned' ORDER BY e.event_date DESC,e.id DESC`,[req.user.provider_id]);
  res.json(rows);
 }catch{res.status(500).json({error:'No se pudieron cargar los eventos asignados.'});}
});
app.get('/api/submissions',requireAuth,async(req,res)=>{
 try{
  const [rows]=req.user.role==='keepcash_admin'?await pool.query('SELECT id FROM submissions ORDER BY submitted_at DESC'):await pool.query('SELECT id FROM submissions WHERE provider_id=? ORDER BY submitted_at DESC',[req.user.provider_id]);
  const items=[];for(const row of rows){const item=await loadSubmission(row.id,req.user.role==='provider_user'?req.user.provider_id:null);if(item)items.push(item);}res.json(items);
 }catch{res.status(500).json({error:'Could not load submissions'});}
});
app.post('/api/submissions',requireAuth,requireRole('provider_user'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const {evento,concesiones}=req.body||{};if(!Array.isArray(concesiones)||!concesiones.length)return res.status(400).json({error:'At least one concession is required'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [events]=await conn.query("SELECT e.id FROM events e JOIN event_assignments a ON a.event_id=e.id WHERE e.name=? AND a.provider_id=? AND a.status='assigned' LIMIT 1",[evento,req.user.provider_id]);
  if(!events.length)throw new Error('No tienes asignación para este evento.');
  const [insert]=await conn.query("INSERT INTO submissions(event_id,provider_id,submitted_by,status) VALUES(?,?,?,'pending')",[events[0].id,req.user.provider_id,req.user.id]);
  const submissionId=insert.insertId;
  for(const c of concesiones){
   const d=c.datos||{};const [ci]=await conn.query('INSERT INTO concessions(submission_id,zone,location,name) VALUES(?,?,?,?)',[submissionId,d.zona||'',d.ubicacion||'',d.concesion||'']);
   for(const p of(c.productos||[]))await conn.query('INSERT INTO products(concession_id,name,description,price,original_price,factor,category,product_type,product_status,ean) VALUES(?,?,?,?,?,?,?,?,?,?)',[ci.insertId,p.nombre||'',p.descripcion||null,Number(p.precio||0),p.precioOriginal===''?null:Number(p.precioOriginal||0),p.factor||null,p.categoria||null,p.tipoProducto||null,p.estado||'Activo',p.codigoEan||null]);
  }
  await conn.commit();res.status(201).json(await loadSubmission(submissionId,req.user.provider_id));
 }catch(e){await conn.rollback();res.status(400).json({error:e instanceof Error?e.message:'Could not save submission'});}finally{conn.release();}
});
app.patch('/api/submissions/:id/review',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const status=req.body?.estado==='Aprobado'?'approved':req.body?.estado==='Corrección solicitada'?'returned':null;
 if(!status)return res.status(400).json({error:'Invalid review status'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();const [rows]=await conn.query('SELECT status FROM submissions WHERE id=? FOR UPDATE',[req.params.id]);
  if(!rows.length){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
  await conn.query('UPDATE submissions SET status=?,observations=?,reviewed_at=NOW(),reviewed_by=? WHERE id=?',[status,String(req.body.observaciones||''),req.user.id,req.params.id]);
  await conn.query('INSERT INTO submission_reviews(submission_id,reviewer_id,previous_status,new_status,observation) VALUES(?,?,?,?,?)',[req.params.id,req.user.id,rows[0].status,status,String(req.body.observaciones||'')]);
  await conn.commit();res.json(await loadSubmission(req.params.id));
 }catch{await conn.rollback();res.status(500).json({error:'Could not review submission'});}finally{conn.release();}
});
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found'}));
app.use((_err,_req,res,_next)=>res.status(400).json({error:'Invalid request'}));
const server=app.listen(port,async()=>{console.log(`KeepCash API listening on http://localhost:${port}`);if(pool){try{await ensureBaseRecords();console.log('KeepCash database ready');}catch(error){console.error('Database initialization failed:',error.message);}}});
const shutdown=()=>server.close(async()=>{if(pool)await pool.end();process.exit(0);});
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
+salt+'
 try{
  const [rows]=await pool.query(`SELECT e.id,e.name,v.name venue,DATE_FORMAT(e.event_date,'%Y-%m-%d') date,e.status FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN venues v ON v.id=e.venue_id WHERE a.provider_id=? AND a.status='assigned' ORDER BY e.event_date DESC,e.id DESC`,[req.user.provider_id]);
  res.json(rows);
 }catch{res.status(500).json({error:'No se pudieron cargar los eventos asignados.'});}
});
app.get('/api/submissions',requireAuth,async(req,res)=>{
 try{
  const [rows]=req.user.role==='keepcash_admin'?await pool.query('SELECT id FROM submissions ORDER BY submitted_at DESC'):await pool.query('SELECT id FROM submissions WHERE provider_id=? ORDER BY submitted_at DESC',[req.user.provider_id]);
  const items=[];for(const row of rows){const item=await loadSubmission(row.id,req.user.role==='provider_user'?req.user.provider_id:null);if(item)items.push(item);}res.json(items);
 }catch{res.status(500).json({error:'Could not load submissions'});}
});
app.post('/api/submissions',requireAuth,requireRole('provider_user'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const {evento,concesiones}=req.body||{};if(!Array.isArray(concesiones)||!concesiones.length)return res.status(400).json({error:'At least one concession is required'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [events]=await conn.query("SELECT e.id FROM events e JOIN event_assignments a ON a.event_id=e.id WHERE e.name=? AND a.provider_id=? AND a.status='assigned' LIMIT 1",[evento,req.user.provider_id]);
  if(!events.length)throw new Error('No tienes asignación para este evento.');
  const [insert]=await conn.query("INSERT INTO submissions(event_id,provider_id,submitted_by,status) VALUES(?,?,?,'pending')",[events[0].id,req.user.provider_id,req.user.id]);
  const submissionId=insert.insertId;
  for(const c of concesiones){
   const d=c.datos||{};const [ci]=await conn.query('INSERT INTO concessions(submission_id,zone,location,name) VALUES(?,?,?,?)',[submissionId,d.zona||'',d.ubicacion||'',d.concesion||'']);
   for(const p of(c.productos||[]))await conn.query('INSERT INTO products(concession_id,name,description,price,original_price,factor,category,product_type,product_status,ean) VALUES(?,?,?,?,?,?,?,?,?,?)',[ci.insertId,p.nombre||'',p.descripcion||null,Number(p.precio||0),p.precioOriginal===''?null:Number(p.precioOriginal||0),p.factor||null,p.categoria||null,p.tipoProducto||null,p.estado||'Activo',p.codigoEan||null]);
  }
  await conn.commit();res.status(201).json(await loadSubmission(submissionId,req.user.provider_id));
 }catch(e){await conn.rollback();res.status(400).json({error:e instanceof Error?e.message:'Could not save submission'});}finally{conn.release();}
});
app.patch('/api/submissions/:id/review',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const status=req.body?.estado==='Aprobado'?'approved':req.body?.estado==='Corrección solicitada'?'returned':null;
 if(!status)return res.status(400).json({error:'Invalid review status'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();const [rows]=await conn.query('SELECT status FROM submissions WHERE id=? FOR UPDATE',[req.params.id]);
  if(!rows.length){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
  await conn.query('UPDATE submissions SET status=?,observations=?,reviewed_at=NOW(),reviewed_by=? WHERE id=?',[status,String(req.body.observaciones||''),req.user.id,req.params.id]);
  await conn.query('INSERT INTO submission_reviews(submission_id,reviewer_id,previous_status,new_status,observation) VALUES(?,?,?,?,?)',[req.params.id,req.user.id,rows[0].status,status,String(req.body.observaciones||'')]);
  await conn.commit();res.json(await loadSubmission(req.params.id));
 }catch{await conn.rollback();res.status(500).json({error:'Could not review submission'});}finally{conn.release();}
});
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found'}));
app.use((_err,_req,res,_next)=>res.status(400).json({error:'Invalid request'}));
const server=app.listen(port,async()=>{console.log(`KeepCash API listening on http://localhost:${port}`);if(pool){try{await ensureBaseRecords();console.log('KeepCash database ready');}catch(error){console.error('Database initialization failed:',error.message);}}});
const shutdown=()=>server.close(async()=>{if(pool)await pool.end();process.exit(0);});
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
+salt+']);
  const [[row]]=await pool.query("SELECT u.id,u.full_name name,u.email,'Activo' status,p.id provider_id,p.name provider FROM users u JOIN providers p ON p.id=u.provider_id WHERE u.id=?",[result.insertId]);
  res.status(201).json(row);
 }catch(error){res.status(409).json({error:'No se pudo crear la cuenta. Verifica que el correo no esté registrado.'});}
});
app.get('/api/provider/events',requireAuth,requireRole('provider_user'),async(req,res)=>{
 try{
  const [rows]=await pool.query(`SELECT e.id,e.name,v.name venue,DATE_FORMAT(e.event_date,'%Y-%m-%d') date,e.status FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN venues v ON v.id=e.venue_id WHERE a.provider_id=? AND a.status='assigned' ORDER BY e.event_date DESC,e.id DESC`,[req.user.provider_id]);
  res.json(rows);
 }catch{res.status(500).json({error:'No se pudieron cargar los eventos asignados.'});}
});
app.get('/api/submissions',requireAuth,async(req,res)=>{
 try{
  const [rows]=req.user.role==='keepcash_admin'?await pool.query('SELECT id FROM submissions ORDER BY submitted_at DESC'):await pool.query('SELECT id FROM submissions WHERE provider_id=? ORDER BY submitted_at DESC',[req.user.provider_id]);
  const items=[];for(const row of rows){const item=await loadSubmission(row.id,req.user.role==='provider_user'?req.user.provider_id:null);if(item)items.push(item);}res.json(items);
 }catch{res.status(500).json({error:'Could not load submissions'});}
});
app.post('/api/submissions',requireAuth,requireRole('provider_user'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const {evento,concesiones}=req.body||{};if(!Array.isArray(concesiones)||!concesiones.length)return res.status(400).json({error:'At least one concession is required'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [events]=await conn.query("SELECT e.id FROM events e JOIN event_assignments a ON a.event_id=e.id WHERE e.name=? AND a.provider_id=? AND a.status='assigned' LIMIT 1",[evento,req.user.provider_id]);
  if(!events.length)throw new Error('No tienes asignación para este evento.');
  const [insert]=await conn.query("INSERT INTO submissions(event_id,provider_id,submitted_by,status) VALUES(?,?,?,'pending')",[events[0].id,req.user.provider_id,req.user.id]);
  const submissionId=insert.insertId;
  for(const c of concesiones){
   const d=c.datos||{};const [ci]=await conn.query('INSERT INTO concessions(submission_id,zone,location,name) VALUES(?,?,?,?)',[submissionId,d.zona||'',d.ubicacion||'',d.concesion||'']);
   for(const p of(c.productos||[]))await conn.query('INSERT INTO products(concession_id,name,description,price,original_price,factor,category,product_type,product_status,ean) VALUES(?,?,?,?,?,?,?,?,?,?)',[ci.insertId,p.nombre||'',p.descripcion||null,Number(p.precio||0),p.precioOriginal===''?null:Number(p.precioOriginal||0),p.factor||null,p.categoria||null,p.tipoProducto||null,p.estado||'Activo',p.codigoEan||null]);
  }
  await conn.commit();res.status(201).json(await loadSubmission(submissionId,req.user.provider_id));
 }catch(e){await conn.rollback();res.status(400).json({error:e instanceof Error?e.message:'Could not save submission'});}finally{conn.release();}
});
app.patch('/api/submissions/:id/review',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const status=req.body?.estado==='Aprobado'?'approved':req.body?.estado==='Corrección solicitada'?'returned':null;
 if(!status)return res.status(400).json({error:'Invalid review status'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();const [rows]=await conn.query('SELECT status FROM submissions WHERE id=? FOR UPDATE',[req.params.id]);
  if(!rows.length){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
  await conn.query('UPDATE submissions SET status=?,observations=?,reviewed_at=NOW(),reviewed_by=? WHERE id=?',[status,String(req.body.observaciones||''),req.user.id,req.params.id]);
  await conn.query('INSERT INTO submission_reviews(submission_id,reviewer_id,previous_status,new_status,observation) VALUES(?,?,?,?,?)',[req.params.id,req.user.id,rows[0].status,status,String(req.body.observaciones||'')]);
  await conn.commit();res.json(await loadSubmission(req.params.id));
 }catch{await conn.rollback();res.status(500).json({error:'Could not review submission'});}finally{conn.release();}
});
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found'}));
app.use((_err,_req,res,_next)=>res.status(400).json({error:'Invalid request'}));
const server=app.listen(port,async()=>{console.log(`KeepCash API listening on http://localhost:${port}`);if(pool){try{await ensureBaseRecords();console.log('KeepCash database ready');}catch(error){console.error('Database initialization failed:',error.message);}}});
const shutdown=()=>server.close(async()=>{if(pool)await pool.end();process.exit(0);});
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
+hash]);
  const [[row]]=await pool.query("SELECT u.id,u.full_name name,u.email,'Activo' status,p.id provider_id,p.name provider FROM users u JOIN providers p ON p.id=u.provider_id WHERE u.id=?",[result.insertId]);
  res.status(201).json(row);
 }catch(error){res.status(409).json({error:'No se pudo crear la cuenta. Verifica que el correo no esté registrado.'});}
});
app.get('/api/provider/events',requireAuth,requireRole('provider_user'),async(req,res)=>{
 try{
  const [rows]=await pool.query(`SELECT e.id,e.name,v.name venue,DATE_FORMAT(e.event_date,'%Y-%m-%d') date,e.status FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN venues v ON v.id=e.venue_id WHERE a.provider_id=? AND a.status='assigned' ORDER BY e.event_date DESC,e.id DESC`,[req.user.provider_id]);
  res.json(rows);
 }catch{res.status(500).json({error:'No se pudieron cargar los eventos asignados.'});}
});
app.get('/api/submissions',requireAuth,async(req,res)=>{
 try{
  const [rows]=req.user.role==='keepcash_admin'?await pool.query('SELECT id FROM submissions ORDER BY submitted_at DESC'):await pool.query('SELECT id FROM submissions WHERE provider_id=? ORDER BY submitted_at DESC',[req.user.provider_id]);
  const items=[];for(const row of rows){const item=await loadSubmission(row.id,req.user.role==='provider_user'?req.user.provider_id:null);if(item)items.push(item);}res.json(items);
 }catch{res.status(500).json({error:'Could not load submissions'});}
});
app.post('/api/submissions',requireAuth,requireRole('provider_user'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const {evento,concesiones}=req.body||{};if(!Array.isArray(concesiones)||!concesiones.length)return res.status(400).json({error:'At least one concession is required'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [events]=await conn.query("SELECT e.id FROM events e JOIN event_assignments a ON a.event_id=e.id WHERE e.name=? AND a.provider_id=? AND a.status='assigned' LIMIT 1",[evento,req.user.provider_id]);
  if(!events.length)throw new Error('No tienes asignación para este evento.');
  const [insert]=await conn.query("INSERT INTO submissions(event_id,provider_id,submitted_by,status) VALUES(?,?,?,'pending')",[events[0].id,req.user.provider_id,req.user.id]);
  const submissionId=insert.insertId;
  for(const c of concesiones){
   const d=c.datos||{};const [ci]=await conn.query('INSERT INTO concessions(submission_id,zone,location,name) VALUES(?,?,?,?)',[submissionId,d.zona||'',d.ubicacion||'',d.concesion||'']);
   for(const p of(c.productos||[]))await conn.query('INSERT INTO products(concession_id,name,description,price,original_price,factor,category,product_type,product_status,ean) VALUES(?,?,?,?,?,?,?,?,?,?)',[ci.insertId,p.nombre||'',p.descripcion||null,Number(p.precio||0),p.precioOriginal===''?null:Number(p.precioOriginal||0),p.factor||null,p.categoria||null,p.tipoProducto||null,p.estado||'Activo',p.codigoEan||null]);
  }
  await conn.commit();res.status(201).json(await loadSubmission(submissionId,req.user.provider_id));
 }catch(e){await conn.rollback();res.status(400).json({error:e instanceof Error?e.message:'Could not save submission'});}finally{conn.release();}
});
app.patch('/api/submissions/:id/review',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const status=req.body?.estado==='Aprobado'?'approved':req.body?.estado==='Corrección solicitada'?'returned':null;
 if(!status)return res.status(400).json({error:'Invalid review status'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();const [rows]=await conn.query('SELECT status FROM submissions WHERE id=? FOR UPDATE',[req.params.id]);
  if(!rows.length){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
  await conn.query('UPDATE submissions SET status=?,observations=?,reviewed_at=NOW(),reviewed_by=? WHERE id=?',[status,String(req.body.observaciones||''),req.user.id,req.params.id]);
  await conn.query('INSERT INTO submission_reviews(submission_id,reviewer_id,previous_status,new_status,observation) VALUES(?,?,?,?,?)',[req.params.id,req.user.id,rows[0].status,status,String(req.body.observaciones||'')]);
  await conn.commit();res.json(await loadSubmission(req.params.id));
 }catch{await conn.rollback();res.status(500).json({error:'Could not review submission'});}finally{conn.release();}
});
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found'}));
app.use((_err,_req,res,_next)=>res.status(400).json({error:'Invalid request'}));
const server=app.listen(port,async()=>{console.log(`KeepCash API listening on http://localhost:${port}`);if(pool){try{await ensureBaseRecords();console.log('KeepCash database ready');}catch(error){console.error('Database initialization failed:',error.message);}}});
const shutdown=()=>server.close(async()=>{if(pool)await pool.end();process.exit(0);});
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
+hash,id]);
  await pool.query('DELETE FROM auth_sessions WHERE user_id=?',[id]);
  res.json({ok:true});
 }catch{res.status(500).json({error:'No se pudo restablecer la contraseña.'});}
});
app.get('/api/provider/events',requireAuth,requireRole('provider_user'),async(req,res)=>{
 try{
  const [rows]=await pool.query(`SELECT e.id,e.name,v.name venue,DATE_FORMAT(e.event_date,'%Y-%m-%d') date,e.status FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN venues v ON v.id=e.venue_id WHERE a.provider_id=? AND a.status='assigned' ORDER BY e.event_date DESC,e.id DESC`,[req.user.provider_id]);
  res.json(rows);
 }catch{res.status(500).json({error:'No se pudieron cargar los eventos asignados.'});}
});
app.get('/api/submissions',requireAuth,async(req,res)=>{
 try{
  const [rows]=req.user.role==='keepcash_admin'?await pool.query('SELECT id FROM submissions ORDER BY submitted_at DESC'):await pool.query('SELECT id FROM submissions WHERE provider_id=? ORDER BY submitted_at DESC',[req.user.provider_id]);
  const items=[];for(const row of rows){const item=await loadSubmission(row.id,req.user.role==='provider_user'?req.user.provider_id:null);if(item)items.push(item);}res.json(items);
 }catch{res.status(500).json({error:'Could not load submissions'});}
});
app.post('/api/submissions',requireAuth,requireRole('provider_user'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const {evento,concesiones}=req.body||{};if(!Array.isArray(concesiones)||!concesiones.length)return res.status(400).json({error:'At least one concession is required'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [events]=await conn.query("SELECT e.id FROM events e JOIN event_assignments a ON a.event_id=e.id WHERE e.name=? AND a.provider_id=? AND a.status='assigned' LIMIT 1",[evento,req.user.provider_id]);
  if(!events.length)throw new Error('No tienes asignación para este evento.');
  const [insert]=await conn.query("INSERT INTO submissions(event_id,provider_id,submitted_by,status) VALUES(?,?,?,'pending')",[events[0].id,req.user.provider_id,req.user.id]);
  const submissionId=insert.insertId;
  for(const c of concesiones){
   const d=c.datos||{};const [ci]=await conn.query('INSERT INTO concessions(submission_id,zone,location,name) VALUES(?,?,?,?)',[submissionId,d.zona||'',d.ubicacion||'',d.concesion||'']);
   for(const p of(c.productos||[]))await conn.query('INSERT INTO products(concession_id,name,description,price,original_price,factor,category,product_type,product_status,ean) VALUES(?,?,?,?,?,?,?,?,?,?)',[ci.insertId,p.nombre||'',p.descripcion||null,Number(p.precio||0),p.precioOriginal===''?null:Number(p.precioOriginal||0),p.factor||null,p.categoria||null,p.tipoProducto||null,p.estado||'Activo',p.codigoEan||null]);
  }
  await conn.commit();res.status(201).json(await loadSubmission(submissionId,req.user.provider_id));
 }catch(e){await conn.rollback();res.status(400).json({error:e instanceof Error?e.message:'Could not save submission'});}finally{conn.release();}
});
app.patch('/api/submissions/:id/review',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const status=req.body?.estado==='Aprobado'?'approved':req.body?.estado==='Corrección solicitada'?'returned':null;
 if(!status)return res.status(400).json({error:'Invalid review status'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();const [rows]=await conn.query('SELECT status FROM submissions WHERE id=? FOR UPDATE',[req.params.id]);
  if(!rows.length){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
  await conn.query('UPDATE submissions SET status=?,observations=?,reviewed_at=NOW(),reviewed_by=? WHERE id=?',[status,String(req.body.observaciones||''),req.user.id,req.params.id]);
  await conn.query('INSERT INTO submission_reviews(submission_id,reviewer_id,previous_status,new_status,observation) VALUES(?,?,?,?,?)',[req.params.id,req.user.id,rows[0].status,status,String(req.body.observaciones||'')]);
  await conn.commit();res.json(await loadSubmission(req.params.id));
 }catch{await conn.rollback();res.status(500).json({error:'Could not review submission'});}finally{conn.release();}
});
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found'}));
app.use((_err,_req,res,_next)=>res.status(400).json({error:'Invalid request'}));
const server=app.listen(port,async()=>{console.log(`KeepCash API listening on http://localhost:${port}`);if(pool){try{await ensureBaseRecords();console.log('KeepCash database ready');}catch(error){console.error('Database initialization failed:',error.message);}}});
const shutdown=()=>server.close(async()=>{if(pool)await pool.end();process.exit(0);});
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
+salt+']);
  const [[row]]=await pool.query("SELECT u.id,u.full_name name,u.email,'Activo' status,p.id provider_id,p.name provider FROM users u JOIN providers p ON p.id=u.provider_id WHERE u.id=?",[result.insertId]);
  res.status(201).json(row);
 }catch(error){res.status(409).json({error:'No se pudo crear la cuenta. Verifica que el correo no esté registrado.'});}
});
app.get('/api/provider/events',requireAuth,requireRole('provider_user'),async(req,res)=>{
 try{
  const [rows]=await pool.query(`SELECT e.id,e.name,v.name venue,DATE_FORMAT(e.event_date,'%Y-%m-%d') date,e.status FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN venues v ON v.id=e.venue_id WHERE a.provider_id=? AND a.status='assigned' ORDER BY e.event_date DESC,e.id DESC`,[req.user.provider_id]);
  res.json(rows);
 }catch{res.status(500).json({error:'No se pudieron cargar los eventos asignados.'});}
});
app.get('/api/submissions',requireAuth,async(req,res)=>{
 try{
  const [rows]=req.user.role==='keepcash_admin'?await pool.query('SELECT id FROM submissions ORDER BY submitted_at DESC'):await pool.query('SELECT id FROM submissions WHERE provider_id=? ORDER BY submitted_at DESC',[req.user.provider_id]);
  const items=[];for(const row of rows){const item=await loadSubmission(row.id,req.user.role==='provider_user'?req.user.provider_id:null);if(item)items.push(item);}res.json(items);
 }catch{res.status(500).json({error:'Could not load submissions'});}
});
app.post('/api/submissions',requireAuth,requireRole('provider_user'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const {evento,concesiones}=req.body||{};if(!Array.isArray(concesiones)||!concesiones.length)return res.status(400).json({error:'At least one concession is required'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [events]=await conn.query("SELECT e.id FROM events e JOIN event_assignments a ON a.event_id=e.id WHERE e.name=? AND a.provider_id=? AND a.status='assigned' LIMIT 1",[evento,req.user.provider_id]);
  if(!events.length)throw new Error('No tienes asignación para este evento.');
  const [insert]=await conn.query("INSERT INTO submissions(event_id,provider_id,submitted_by,status) VALUES(?,?,?,'pending')",[events[0].id,req.user.provider_id,req.user.id]);
  const submissionId=insert.insertId;
  for(const c of concesiones){
   const d=c.datos||{};const [ci]=await conn.query('INSERT INTO concessions(submission_id,zone,location,name) VALUES(?,?,?,?)',[submissionId,d.zona||'',d.ubicacion||'',d.concesion||'']);
   for(const p of(c.productos||[]))await conn.query('INSERT INTO products(concession_id,name,description,price,original_price,factor,category,product_type,product_status,ean) VALUES(?,?,?,?,?,?,?,?,?,?)',[ci.insertId,p.nombre||'',p.descripcion||null,Number(p.precio||0),p.precioOriginal===''?null:Number(p.precioOriginal||0),p.factor||null,p.categoria||null,p.tipoProducto||null,p.estado||'Activo',p.codigoEan||null]);
  }
  await conn.commit();res.status(201).json(await loadSubmission(submissionId,req.user.provider_id));
 }catch(e){await conn.rollback();res.status(400).json({error:e instanceof Error?e.message:'Could not save submission'});}finally{conn.release();}
});
app.patch('/api/submissions/:id/review',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const status=req.body?.estado==='Aprobado'?'approved':req.body?.estado==='Corrección solicitada'?'returned':null;
 if(!status)return res.status(400).json({error:'Invalid review status'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();const [rows]=await conn.query('SELECT status FROM submissions WHERE id=? FOR UPDATE',[req.params.id]);
  if(!rows.length){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
  await conn.query('UPDATE submissions SET status=?,observations=?,reviewed_at=NOW(),reviewed_by=? WHERE id=?',[status,String(req.body.observaciones||''),req.user.id,req.params.id]);
  await conn.query('INSERT INTO submission_reviews(submission_id,reviewer_id,previous_status,new_status,observation) VALUES(?,?,?,?,?)',[req.params.id,req.user.id,rows[0].status,status,String(req.body.observaciones||'')]);
  await conn.commit();res.json(await loadSubmission(req.params.id));
 }catch{await conn.rollback();res.status(500).json({error:'Could not review submission'});}finally{conn.release();}
});
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found'}));
app.use((_err,_req,res,_next)=>res.status(400).json({error:'Invalid request'}));
const server=app.listen(port,async()=>{console.log(`KeepCash API listening on http://localhost:${port}`);if(pool){try{await ensureBaseRecords();console.log('KeepCash database ready');}catch(error){console.error('Database initialization failed:',error.message);}}});
const shutdown=()=>server.close(async()=>{if(pool)await pool.end();process.exit(0);});
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
+hash]);
  const [[row]]=await pool.query("SELECT u.id,u.full_name name,u.email,'Activo' status,p.id provider_id,p.name provider FROM users u JOIN providers p ON p.id=u.provider_id WHERE u.id=?",[result.insertId]);
  res.status(201).json(row);
 }catch(error){res.status(409).json({error:'No se pudo crear la cuenta. Verifica que el correo no esté registrado.'});}
});
app.get('/api/provider/events',requireAuth,requireRole('provider_user'),async(req,res)=>{
 try{
  const [rows]=await pool.query(`SELECT e.id,e.name,v.name venue,DATE_FORMAT(e.event_date,'%Y-%m-%d') date,e.status FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN venues v ON v.id=e.venue_id WHERE a.provider_id=? AND a.status='assigned' ORDER BY e.event_date DESC,e.id DESC`,[req.user.provider_id]);
  res.json(rows);
 }catch{res.status(500).json({error:'No se pudieron cargar los eventos asignados.'});}
});
app.get('/api/submissions',requireAuth,async(req,res)=>{
 try{
  const [rows]=req.user.role==='keepcash_admin'?await pool.query('SELECT id FROM submissions ORDER BY submitted_at DESC'):await pool.query('SELECT id FROM submissions WHERE provider_id=? ORDER BY submitted_at DESC',[req.user.provider_id]);
  const items=[];for(const row of rows){const item=await loadSubmission(row.id,req.user.role==='provider_user'?req.user.provider_id:null);if(item)items.push(item);}res.json(items);
 }catch{res.status(500).json({error:'Could not load submissions'});}
});
app.post('/api/submissions',requireAuth,requireRole('provider_user'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const {evento,concesiones}=req.body||{};if(!Array.isArray(concesiones)||!concesiones.length)return res.status(400).json({error:'At least one concession is required'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [events]=await conn.query("SELECT e.id FROM events e JOIN event_assignments a ON a.event_id=e.id WHERE e.name=? AND a.provider_id=? AND a.status='assigned' LIMIT 1",[evento,req.user.provider_id]);
  if(!events.length)throw new Error('No tienes asignación para este evento.');
  const [insert]=await conn.query("INSERT INTO submissions(event_id,provider_id,submitted_by,status) VALUES(?,?,?,'pending')",[events[0].id,req.user.provider_id,req.user.id]);
  const submissionId=insert.insertId;
  for(const c of concesiones){
   const d=c.datos||{};const [ci]=await conn.query('INSERT INTO concessions(submission_id,zone,location,name) VALUES(?,?,?,?)',[submissionId,d.zona||'',d.ubicacion||'',d.concesion||'']);
   for(const p of(c.productos||[]))await conn.query('INSERT INTO products(concession_id,name,description,price,original_price,factor,category,product_type,product_status,ean) VALUES(?,?,?,?,?,?,?,?,?,?)',[ci.insertId,p.nombre||'',p.descripcion||null,Number(p.precio||0),p.precioOriginal===''?null:Number(p.precioOriginal||0),p.factor||null,p.categoria||null,p.tipoProducto||null,p.estado||'Activo',p.codigoEan||null]);
  }
  await conn.commit();res.status(201).json(await loadSubmission(submissionId,req.user.provider_id));
 }catch(e){await conn.rollback();res.status(400).json({error:e instanceof Error?e.message:'Could not save submission'});}finally{conn.release();}
});
app.patch('/api/submissions/:id/review',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const status=req.body?.estado==='Aprobado'?'approved':req.body?.estado==='Corrección solicitada'?'returned':null;
 if(!status)return res.status(400).json({error:'Invalid review status'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();const [rows]=await conn.query('SELECT status FROM submissions WHERE id=? FOR UPDATE',[req.params.id]);
  if(!rows.length){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
  await conn.query('UPDATE submissions SET status=?,observations=?,reviewed_at=NOW(),reviewed_by=? WHERE id=?',[status,String(req.body.observaciones||''),req.user.id,req.params.id]);
  await conn.query('INSERT INTO submission_reviews(submission_id,reviewer_id,previous_status,new_status,observation) VALUES(?,?,?,?,?)',[req.params.id,req.user.id,rows[0].status,status,String(req.body.observaciones||'')]);
  await conn.commit();res.json(await loadSubmission(req.params.id));
 }catch{await conn.rollback();res.status(500).json({error:'Could not review submission'});}finally{conn.release();}
});
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found'}));
app.use((_err,_req,res,_next)=>res.status(400).json({error:'Invalid request'}));
const server=app.listen(port,async()=>{console.log(`KeepCash API listening on http://localhost:${port}`);if(pool){try{await ensureBaseRecords();console.log('KeepCash database ready');}catch(error){console.error('Database initialization failed:',error.message);}}});
const shutdown=()=>server.close(async()=>{if(pool)await pool.end();process.exit(0);});
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
