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
  const [rows]=await pool.query(`SELECT u.id,u.provider_id,u.full_name,u.email,u.role,p.name provider_name FROM auth_sessions a JOIN users u ON u.id=a.user_id LEFT JOIN providers p ON p.id=u.provider_id WHERE a.token_hash=? AND a.expires_at>NOW() AND u.is_active=TRUE LIMIT 1`,[tokenHash(token)]);
  if(!rows.length)return res.status(401).json({error:'La sesión expiró. Inicia sesión nuevamente.'});
  req.user=rows[0];next();
 }catch{res.status(500).json({error:'No se pudo validar la sesión.'});}
}

async function ensureColumn(table,column,definition){
 const [rows]=await pool.query('SELECT COUNT(*) total FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?',[table,column]);
 if(!Number(rows[0].total))await pool.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}
async function ensureIndex(table,indexName,ddl){
 const [rows]=await pool.query('SELECT COUNT(*) total FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND INDEX_NAME=?',[table,indexName]);
 if(!Number(rows[0].total))await pool.query(ddl);
}
async function ensureForeignKey(table,constraint,ddl){
 const [rows]=await pool.query('SELECT COUNT(*) total FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME=? AND CONSTRAINT_NAME=?',[table,constraint]);
 if(!Number(rows[0].total))await pool.query(ddl);
}
async function ensureRKTemplateAndEventSchema(){
 // Product master: one shared record can be assigned to many concessions.
 // Exclusive products must identify their sole owning concession; API validation enforces cardinality.
 await ensureColumn('provider_catalog_products','product_scope',"ENUM('shared','exclusive') NOT NULL DEFAULT 'exclusive'");
 await ensureColumn('provider_catalog_products','owner_location_id','BIGINT UNSIGNED NULL');
 await ensureForeignKey('provider_catalog_products','fk_provider_catalog_owner_location',
  'ALTER TABLE provider_catalog_products ADD CONSTRAINT fk_provider_catalog_owner_location FOREIGN KEY(owner_location_id) REFERENCES provider_locations(id) ON DELETE SET NULL');
 await ensureIndex("provider_catalog_products","idx_provider_catalog_scope_owner","CREATE INDEX idx_provider_catalog_scope_owner ON provider_catalog_products(provider_id,product_scope,owner_location_id)");

 await pool.query(`CREATE TABLE IF NOT EXISTS provider_templates(
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  provider_id BIGINT UNSIGNED NOT NULL,
  template_type ENUM('partidos','eventos','personalizada') NOT NULL,
  name VARCHAR(160) NOT NULL,
  managed_by ENUM('keepcash','provider') NOT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_provider_template_type(provider_id,template_type),
  INDEX idx_provider_templates_provider(provider_id,status),
  CONSTRAINT fk_provider_templates_provider FOREIGN KEY(provider_id) REFERENCES providers(id) ON DELETE CASCADE
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
 await pool.query(`CREATE TABLE IF NOT EXISTS provider_template_locations(
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  template_id BIGINT UNSIGNED NOT NULL,
  provider_location_id BIGINT UNSIGNED NOT NULL,
  is_selected BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_template_location(template_id,provider_location_id),
  CONSTRAINT fk_template_locations_template FOREIGN KEY(template_id) REFERENCES provider_templates(id) ON DELETE CASCADE,
  CONSTRAINT fk_template_locations_location FOREIGN KEY(provider_location_id) REFERENCES provider_locations(id) ON DELETE CASCADE
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
 await pool.query(`CREATE TABLE IF NOT EXISTS provider_template_products(
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  template_id BIGINT UNSIGNED NOT NULL,
  provider_location_id BIGINT UNSIGNED NOT NULL,
  catalog_product_id BIGINT UNSIGNED NOT NULL,
  is_selected BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_template_location_product(template_id,provider_location_id,catalog_product_id),
  INDEX idx_template_products_product(catalog_product_id),
  CONSTRAINT fk_template_products_template FOREIGN KEY(template_id) REFERENCES provider_templates(id) ON DELETE CASCADE,
  CONSTRAINT fk_template_products_location FOREIGN KEY(provider_location_id) REFERENCES provider_locations(id) ON DELETE CASCADE,
  CONSTRAINT fk_template_products_catalog FOREIGN KEY(catalog_product_id) REFERENCES provider_catalog_products(id) ON DELETE CASCADE
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
 await pool.query(`CREATE TABLE IF NOT EXISTS provider_event_configs(
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  provider_id BIGINT UNSIGNED NOT NULL,
  event_id BIGINT UNSIGNED NOT NULL,
  template_id BIGINT UNSIGNED NULL,
  status ENUM('active','submitted','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_provider_event_config(provider_id,event_id),
  CONSTRAINT fk_event_configs_provider FOREIGN KEY(provider_id) REFERENCES providers(id) ON DELETE CASCADE,
  CONSTRAINT fk_event_configs_event FOREIGN KEY(event_id) REFERENCES events(id) ON DELETE CASCADE,
  CONSTRAINT fk_event_configs_template FOREIGN KEY(template_id) REFERENCES provider_templates(id) ON DELETE SET NULL
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
 await pool.query(`CREATE TABLE IF NOT EXISTS provider_event_locations(
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  event_config_id BIGINT UNSIGNED NOT NULL,
  provider_location_id BIGINT UNSIGNED NOT NULL,
  is_selected BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_event_config_location(event_config_id,provider_location_id),
  CONSTRAINT fk_event_locations_config FOREIGN KEY(event_config_id) REFERENCES provider_event_configs(id) ON DELETE CASCADE,
  CONSTRAINT fk_event_locations_location FOREIGN KEY(provider_location_id) REFERENCES provider_locations(id) ON DELETE CASCADE
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
 await pool.query(`CREATE TABLE IF NOT EXISTS provider_event_products(
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  event_config_id BIGINT UNSIGNED NOT NULL,
  provider_location_id BIGINT UNSIGNED NOT NULL,
  catalog_product_id BIGINT UNSIGNED NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_event_config_location_product(event_config_id,provider_location_id,catalog_product_id),
  INDEX idx_event_products_catalog(catalog_product_id),
  CONSTRAINT fk_event_products_config FOREIGN KEY(event_config_id) REFERENCES provider_event_configs(id) ON DELETE CASCADE,
  CONSTRAINT fk_event_products_location FOREIGN KEY(provider_location_id) REFERENCES provider_locations(id) ON DELETE CASCADE,
  CONSTRAINT fk_event_products_catalog FOREIGN KEY(catalog_product_id) REFERENCES provider_catalog_products(id) ON DELETE CASCADE
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}

async function ensureRKProviderTemplates(providerId){
 const [[provider]]=await pool.query("SELECT id FROM providers WHERE id=? AND UPPER(name)='RK' AND status='active' LIMIT 1",[providerId]);
 if(!provider)return;
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  await conn.query("INSERT IGNORE INTO provider_templates(provider_id,template_type,name,managed_by,status) VALUES(?,'partidos','Plantilla Partidos','keepcash','active'),(?,'eventos','Plantilla Eventos','keepcash','active'),(?,'personalizada','Plantilla Personalizada','provider','active')",[providerId,providerId,providerId]);
  // Both official templates begin with the same active concession base.
  // INSERT IGNORE preserves any choices already made in either template.
  await conn.query(`INSERT IGNORE INTO provider_template_locations(template_id,provider_location_id,is_selected)
   SELECT t.id,l.id,TRUE
   FROM provider_templates t
   JOIN provider_locations l ON l.provider_id=t.provider_id AND l.status='active'
   WHERE t.provider_id=? AND t.template_type IN ('partidos','eventos')`,[providerId]);
  await conn.commit();
 }catch(error){
  await conn.rollback();
  throw error;
 }finally{conn.release();}
}

async function ensureBaseRecords(){
 await pool.query(`CREATE TABLE IF NOT EXISTS provider_notifications(id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,provider_id BIGINT UNSIGNED NOT NULL,title VARCHAR(180) NOT NULL,message TEXT NOT NULL,type ENUM('event_assigned','submission_approved','submission_returned') NOT NULL,is_read BOOLEAN NOT NULL DEFAULT FALSE,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,INDEX idx_provider_notifications(provider_id,is_read,created_at),CONSTRAINT fk_provider_notifications_provider FOREIGN KEY(provider_id) REFERENCES providers(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
 await pool.query(`CREATE TABLE IF NOT EXISTS auth_sessions(id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,token_hash CHAR(64) NOT NULL UNIQUE,user_id BIGINT UNSIGNED NOT NULL,expires_at DATETIME NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,INDEX idx_auth_sessions_user(user_id),CONSTRAINT fk_auth_sessions_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
 await pool.query(`CREATE TABLE IF NOT EXISTS provider_locations(
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  provider_id BIGINT UNSIGNED NOT NULL,
  venue_id BIGINT UNSIGNED NOT NULL,
  display_name VARCHAR(220) NOT NULL,
  zone VARCHAR(120) NOT NULL DEFAULT '',
  location VARCHAR(180) NOT NULL DEFAULT '',
  origin ENUM('keepcash','provider') NOT NULL DEFAULT 'keepcash',
  status ENUM('active','inactive','pending') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_provider_venue_location(provider_id,venue_id,display_name),
  INDEX idx_provider_locations(provider_id,venue_id,status),
  CONSTRAINT fk_provider_locations_provider FOREIGN KEY(provider_id) REFERENCES providers(id),
  CONSTRAINT fk_provider_locations_venue FOREIGN KEY(venue_id) REFERENCES venues(id)
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
 await pool.query(`CREATE TABLE IF NOT EXISTS provider_catalog_products(
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  provider_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(220) NOT NULL,
  normalized_name VARCHAR(220) NOT NULL,
  description TEXT NULL,
  price DECIMAL(12,2) NULL,
  original_price DECIMAL(12,2) NULL,
  factor DECIMAL(10,3) NULL,
  category VARCHAR(120) NULL,
  product_type VARCHAR(120) NULL,
  ean VARCHAR(80) NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_provider_catalog_product(provider_id,normalized_name),
  INDEX idx_provider_catalog_products(provider_id,status,name),
  CONSTRAINT fk_provider_catalog_products_provider FOREIGN KEY(provider_id) REFERENCES providers(id) ON DELETE CASCADE
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
 await pool.query(`CREATE TABLE IF NOT EXISTS provider_location_products(
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  provider_location_id BIGINT UNSIGNED NOT NULL,
  catalog_product_id BIGINT UNSIGNED NOT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_provider_location_catalog_product(provider_location_id,catalog_product_id),
  INDEX idx_provider_location_products_location(provider_location_id,status),
  INDEX idx_provider_location_products_product(catalog_product_id),
  CONSTRAINT fk_provider_location_products_location FOREIGN KEY(provider_location_id) REFERENCES provider_locations(id) ON DELETE CASCADE,
  CONSTRAINT fk_provider_location_products_catalog FOREIGN KEY(catalog_product_id) REFERENCES provider_catalog_products(id) ON DELETE CASCADE
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
 await ensureRKTemplateAndEventSchema();

}

const RK_BANORTE_CANONICAL_LOCATIONS =[
 'MR POP CORN (TUNEL 20 N1)','DELICIOUS FRIDA (TUNEL 22 N1)','PALETAS NESTLE (TUNEL 22 N1)','DULCES TANIA (TUNEL 22 N1)',
 'MR POP CORN (TUNEL 15 N1)','NUESTRA TIERRA (TUNEL 20 CABECERA NORTE)','PIONEROS (COLUMNA 11-ACCESO 3 N2)','TORTUGAS DE POLANCO (COLUMNA 17-ACCESO 6 N2)',
 'QUERIDO BARRIO (COLUMNA 18-ACCESO 6 N2)','MR POP CORN (COLUMNA 22-ACCESO 8 N2)','MR POP CORN (COLUMNA 50-ACCESO 23 N2)','FRIES FACTORY (COLUMNA 55-ACCESO 25 N2)',
 'GUILLERMINA (COLUMNA 57-ACCESO 26 N2)','BANDERILLAS DEL ESTADIO (COLUMNA 57-ACCESO 26 N2)','FRIES FACTORY (COLUMNA 1 N3)','MARQUESITAS LAS ORIGINALES (COLUMNA 1 N3)',
 'FRIES AVENUE (COLUMNA 45 N5)','MR POP CORN (COLUMNA 55 N5)','DIAMOND PIZZA (COLUMNA 1 N5)','REMOLKITO (TLALPAN CORTINAS 24-27)',
 'PIZZA RK (TLALPAN CORTINAS 22-23)','ICEE & DIPPIN DOTS (TLALPAN CORTINAS 21)','CINNABON (TLALPAN CORTINAS 20)','PUSH UP SUSHI (TLALPAN CORTINAS 19)',
 'MR POP CORN (TLALPAN CORTINAS 18)','EL VILSITO (TLALPAN CORTINAS 11-14)','SHAKE SHACK (TLALPAN CORTINAS 9-10)','FRIES FACTORY (TLALPAN CORTINAS 6)',
 'NATHANS (TLALPAN CORTINAS 5)','SUBWAY (TLALPAN CORTINAS 4)','LA PARRILLA SUIZA (TLALPAN CORTINAS 2-3)','ESQUITE LAB (TLALPAN CORTINAS 1)',
 'FAROLITO (TUNEL 20 CABECERA NORTE)','MR POP CORN (TUNEL 20 CABECERA NORTE)','MR JAIL (TUNEL 20 CABECERA NORTE)','POYOYO (EXPLANADA INSURGENTES)',
 'TACOS BAG DAD (EXPLANADA INSURGENTES)','EL MONCHIS (EXPLANADA INSURGENTES)','LOS GLORIOSOS (EXPLANADA INSURGENTES)','GUILLERMINA (EXPLANADA TUNEL 20 CABECERA NORTE)',
 'LAS DELICIAS (TUNEL 20 CABECERA NORTE)','IT FOODTRUCK (EXP. INSURGENTES)','EL VILSITO (CORREDOR COL 48)','BANDERILLAS EL MINI (EXPLANADA TLALPAN)',
 'GARAGE 51 (EXPLANADA TLALPAN)','MARQUESITAS LAS ORIGINALES (EXPLANADA INSURGENTES)','CAPITAL TRUCK (EXPLANADA TUNEL 8)','LA CHIMICHANGA (EXPLANADA TUNEL 8)',
 'MARQUECHIDA (EXPLANADA TLALPAN)','FRIES FACTORY (EXPLANADA INSURGENTES)','RK LICORERIA EXPLANADA TLALPAN 1','RK LICORERIA EXPLANADA TLALPAN 2',
 'RK LICORERIA EXPLANADA TLALPAN 3','RK LICORERIA EXPLANADA TLALPAN 4','LOS PERRINES (EXPLANADA INSURGENTES)','MACHETES AMPARITO CORREDOR (COL 5)',
 'FAROLITO CORREDOR (COL 7/8)','REMOLKITO CORREDOR (COL 8)','SHAKE SHACK CORREDOR (COL 9/10)','PARRILLA SUIZA CORREDOR (COL 14/15)',
 'SUBWAY CORREDOR (COL 10/11)','LA CANDELARIA CORREDOR (COL 13)','FRIES AVENUE CORREDOR (COL 15)','TEQUESITOS CORREDOR (COL 16)',
 'MARQUESITAS LAS ORIGINALES CORREDOR (COL 24/25)','FAROLITO CORREDOR (COL 25/26)','MR POP CORN CORREDOR (COL 37)','PORKBELLYSIMO CORREDOR (COL 38)',
 'SHAKE SHACK CORREDOR (COL 42/43)','DIAMOND PIZZA CORREDOR (COL 45)','FAROLITO CORREDOR (COL 40/41)','PUSH UP SUSHI CORREDOR (COL 52)',
 'PUSH UP SUSHI CORREDOR (COL 66)','SUBWAY PALCOS (COL 11)','BEBIDA RK PALCOS (COL 17)','BEBIDA RK PALCOS (COL 24)',
 'VENTA MOVIL COL 13','BEBIDA RK PALCOS (COL 42)','BEBIDA RK PALCOS (COL 56)','BEBIDA RK PALCOS (COL 43)',
 'FRIES AVENUE PALCOS (COL 15)','DIAMOND PIZZA PALCOS (COL 45)','FRIES FACTORY PALCOS (COL 51)','LAS DELICIAS CORREDOR (COL 50)',
 'FRIES FACTORY CORREDOR (COL 51)','TACORONA CORREDOR (COL 58)','POYOYO CORREDOR (COL 59)','PALCOS FAROLITO (COL 7)',
 'PALCOS FAROLITO (COL 25)','PALCOS FAROLITO (COL 41)','PALCOS SHAKE SHACK (COL 10)','PALCOS PUSH UP SUSHI (COL 66)',
 'PALCOS PUSH UP SUSHI (COL 52)','MICHELANGA COL 22 ACC 8 N2/300','MICHELANGA (CORTINAS 2 Y 3)','PALCOS SHAKE SHACK (COL 43)',
 'MONDELEZ (COCINA CENTRAL RK)','LOCKER NORTE PALCOS','MICHELANGA COL 21 N3','NESTLE TLALPAN',
 'DELICIOUS FRIDA (CORREDOR COL 51)','EL ASADO DEL ESTADIO (EXP. INSURGENTES)','PASTES KIKO (TLALPAN)','EL VILSITO PALCOS COLUMNA 48',
 'QUE FRESON (EXP. INSURGENTES)','SNACK SNACK (CORREDOR COL 5)','NATHANS (CORREDOR COL 52)','NATHANS PALCOS COLUMNA 52',
 'PAPAS SABRITAS (TUNEL 15 N1)','SNACK SNACK PALCOS COLUMNA 5','KIOSKO FAROLITO','ENYOG COLUMNA 11 / ACCESO 3',
 'FAROLITO (EXP TLALPAN, CORTINAS 24 Y 25)','PANDA EXPRESS CORTINAS (26 Y 27)','TOSTITOS (CORTINAS INSURGENTES 2)','EL CHILAQUIL RELLENO (CORTINAS INSURGENTES 3)',
 'PIZZA RK (CORTINAS INSURGENTES 4)','FRIES FACTORY (CORTINAS INSURGENTES 5)','MICHELANGA (CORTINAS INSURGENTES 6)','NATHANS (CORTINAS INSURGENTES 7)',
 'MR POP CORN (CORTINAS INSURGENTES 8)','GARAGE 51 (CORTINAS INSURGENTES 9)','RODA (CORTINAS INSURGENTES 10)','GUILLERMINA (CORTINAS INSURGENTES 11)',
 'NATHANS EXPLANADA INSURGENTES','LOS PERRINES CORREDOR (COL 19)','PALCOS LOS PERRINES (COL 19)','THE BOSS PALCOS (COL 26)',
 'PALCOS THE BOSS (COL 26)','EL VILSITO (EXPLANADA INSURGENTES)','TERRAZA INTER','PALOMA TEQUILA (EXPLANADA INSURGENTES)','PAPA BOOM (EXPLANADA INSURGENTES)'
 ];

async function seedBanorteRKLocations(){
 const [[provider]]=await pool.query("SELECT id FROM providers WHERE UPPER(name)='RK' AND status='active' LIMIT 1");
 const [[venue]]=await pool.query("SELECT id FROM venues WHERE UPPER(name)='ESTADIO BANORTE' AND status='active' LIMIT 1");
 if(!provider||!venue)return;
 const names=RK_BANORTE_CANONICAL_LOCATIONS;
 for(const name of names)await pool.query("INSERT IGNORE INTO provider_locations(provider_id,venue_id,display_name,origin,status) VALUES(?,?,?,'keepcash','active')",[provider.id,venue.id,name]);
}

async function providerContext(req,res,next){
 if(req.user.role==='provider_user'){req.providerId=req.user.provider_id;return next();}
 if(req.user.role!=='keepcash_admin')return res.status(403).json({error:'No tienes permisos para acceder al portal.'});
 const providerId=Number(req.get('x-keepcash-provider-id'));
 if(!Number.isInteger(providerId)||providerId<1)return res.status(400).json({error:'Selecciona un proveedor para continuar.'});
 try{const [rows]=await pool.query("SELECT id FROM providers WHERE id=? AND status='active'",[providerId]);if(!rows.length)return res.status(404).json({error:'El proveedor no existe o está inactivo.'});req.providerId=providerId;next();}catch{return res.status(500).json({error:'No se pudo validar el proveedor seleccionado.'});}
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
  const [rows]=await pool.query('SELECT u.id,u.provider_id,u.full_name,u.email,u.password_hash,u.role,p.name provider_name FROM users u LEFT JOIN providers p ON p.id=u.provider_id WHERE u.email=? AND u.is_active=TRUE LIMIT 1',[email]);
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
app.patch('/api/admin/venues/:id',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 const id=Number(req.params.id),name=String(req.body?.name||'').trim(),city=String(req.body?.city||'').trim();
 if(!Number.isInteger(id)||id<1||!name||!city)return res.status(400).json({error:'ID, nombre y ciudad son obligatorios.'});
 try{
  const [result]=await pool.query("UPDATE venues SET name=?,city=? WHERE id=?",[name,city,id]);
  if(!result.affectedRows)return res.status(404).json({error:'No se encontró el estadio.'});
  const [[row]]=await pool.query("SELECT id,name,city,IF(status='active','Activo','Inactivo') status FROM venues WHERE id=?",[id]);
  res.json(row);
 }catch{res.status(400).json({error:'No se pudo actualizar el estadio.'});}
});
app.delete('/api/admin/venues/:id',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 const id=Number(req.params.id);
 if(!Number.isInteger(id)||id<1)return res.status(400).json({error:'ID de estadio inválido.'});
 try{
  const [result]=await pool.query("UPDATE venues SET status='inactive' WHERE id=?",[id]);
  if(!result.affectedRows)return res.status(404).json({error:'No se encontró el estadio.'});
  res.json({ok:true,status:'Inactivo'});
 }catch{res.status(500).json({error:'No se pudo desactivar el estadio.'});}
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
 try{await pool.query("INSERT INTO event_assignments(event_id,provider_id,status) VALUES(?,?,'assigned')",[eventId,providerId]);const [[eventInfo]]=await pool.query('SELECT name FROM events WHERE id=?',[eventId]);await pool.query("INSERT INTO provider_notifications(provider_id,title,message,type) VALUES(?,?,?,'event_assigned')",[providerId,'Nuevo evento asignado',`KeepCash te asignó el evento: ${eventInfo.name}.`]);const [[row]]=await pool.query('SELECT a.id,e.name event,p.name provider FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN providers p ON p.id=a.provider_id WHERE a.event_id=? AND a.provider_id=?',[eventId,providerId]);res.status(201).json({...row,status:'Asignado'});}
 catch(error){res.status(400).json({error:'No se pudo guardar la asignación. Puede que ya exista.'});}
});

app.get('/api/admin/provider-portal-options',requireAuth,requireRole('keepcash_admin'),async(_req,res)=>{try{const [rows]=await pool.query("SELECT id,name,email FROM providers WHERE status='active' ORDER BY name");res.json(rows);}catch{res.status(500).json({error:'No se pudieron cargar los proveedores.'});}});
app.get('/api/admin/provider-accounts',requireAuth,requireRole('keepcash_admin'),async(_req,res)=>{
 try{
  const [rows]=await pool.query(`SELECT u.id,u.full_name name,u.email,IF(u.is_active=TRUE,'Activo','Inactivo') status,p.id provider_id,p.name provider FROM users u JOIN providers p ON p.id=u.provider_id WHERE u.role='provider_user' ORDER BY p.name,u.full_name`);
  res.json(rows);
 }catch{res.status(500).json({error:'No se pudieron cargar las cuentas de proveedores.'});}
});
app.post('/api/admin/provider-accounts',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 const providerId=Number(req.body?.providerId),name=String(req.body?.name||'').trim(),email=String(req.body?.email||'').trim().toLowerCase(),password=String(req.body?.password||'');
 if(!Number.isInteger(providerId)||providerId<1||!name||!email||password.length<12)return res.status(400).json({error:'Selecciona un proveedor e indica nombre, correo y contraseña de al menos 12 caracteres.'});
 const salt=crypto.randomBytes(16).toString('hex'),hash=crypto.scryptSync(password,salt,64).toString('hex');
 try{
  const [[provider]]=await pool.query("SELECT id FROM providers WHERE id=? AND status='active'",[providerId]);
  if(!provider)return res.status(404).json({error:'El proveedor no existe o está inactivo.'});
  const [result]=await pool.query("INSERT INTO users(provider_id,full_name,email,password_hash,role,is_active) VALUES(?,?,?,?,'provider_user',TRUE)",[providerId,name,email,'scrypt$'+salt+'$'+hash]);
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
  await pool.query('UPDATE users SET password_hash=? WHERE id=?',['scrypt$'+salt+'$'+hash,id]);
  await pool.query('DELETE FROM auth_sessions WHERE user_id=?',[id]);
  res.json({ok:true});
 }catch{res.status(500).json({error:'No se pudo restablecer la contraseña.'});}
});
app.get('/api/admin/provider-locations/reconcile-preview',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 try{
  const providerId=Number(req.query.providerId);
  if(!Number.isInteger(providerId)||providerId<=0)return res.status(400).json({error:'providerId inválido.'});
  const [[venue]]=await pool.query("SELECT id,name FROM venues WHERE UPPER(name)='ESTADIO BANORTE' AND status='active' LIMIT 1");
  if(!venue)return res.status(404).json({error:'No se encontró Estadio Banorte activo.'});
  const [current]=await pool.query("SELECT id,display_name,zone,location,origin,status FROM provider_locations WHERE provider_id=? AND venue_id=? ORDER BY display_name,id",[providerId,venue.id]);
  const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
  const canonicalByKey=new Map();
  for(const name of RK_BANORTE_CANONICAL_LOCATIONS){
   const key=normalize(name);
   canonicalByKey.set(key,[...(canonicalByKey.get(key)||[]),name]);
  }
  const currentByKey=new Map();
  for(const row of current){
   const key=normalize(row.display_name);
   currentByKey.set(key,[...(currentByKey.get(key)||[]),row]);
  }
  const keep=[],add=[],deactivate=[],ambiguous=[];
  for(const [key,names] of canonicalByKey){
   const matches=currentByKey.get(key)||[];
   if(names.length>1||matches.length>1)ambiguous.push({canonical_names:names,current_records:matches});
   else if(matches.length===1)keep.push({canonical_name:names[0],current_record:matches[0]});
   else add.push(names[0]);
  }
  const canonicalKeys=new Set(canonicalByKey.keys());
  for(const [key,rows] of currentByKey){
   if(canonicalKeys.has(key))continue;
   for(const row of rows)deactivate.push(row);
  }
  res.json({read_only:true,provider_id:providerId,venue:{id:venue.id,name:venue.name},canonical_count:RK_BANORTE_CANONICAL_LOCATIONS.length,current_count:current.length,counts:{keep:keep.length,add:add.length,deactivate:deactivate.length,ambiguous:ambiguous.length},keep,add,deactivate,ambiguous});
 }catch(error){console.error('provider-locations reconcile preview',error);res.status(500).json({error:'No se pudo generar la vista previa de concesiones.'});}
});
app.get('/api/admin/provider-catalog/migration-preview',requireAuth,requireRole('keepcash_admin'),async(req,res)=>{
 try{
  const providerId=Number(req.query.providerId)||0;
  if(!providerId)return res.status(400).json({error:'Selecciona un proveedor.'});
  const [locations]=await pool.query("SELECT id,venue_id,display_name,zone,location FROM provider_locations WHERE provider_id=? ORDER BY display_name",[providerId]);
  const [historical]=await pool.query(`SELECT s.provider_id,e.venue_id,v.name venue_name,c.zone,c.location,c.name concession_name,p.name product_name,p.description,p.price,p.original_price,p.factor,p.category,p.product_type,p.ean,COUNT(*) appearances,MAX(s.submitted_at) last_seen
   FROM submissions s JOIN events e ON e.id=s.event_id JOIN venues v ON v.id=e.venue_id
   JOIN concessions c ON c.submission_id=s.id JOIN products p ON p.concession_id=c.id
   WHERE s.provider_id=? GROUP BY s.provider_id,e.venue_id,v.name,c.zone,c.location,c.name,p.name,p.description,p.price,p.original_price,p.factor,p.category,p.product_type,p.ean
   ORDER BY v.name,c.zone,c.location,c.name,p.name LIMIT 1000`,[providerId]);
  const norm=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const indexed=locations.map(item=>({...item,key:norm([item.zone,item.location,item.display_name].filter(Boolean).join(' ')),nameKey:norm(item.display_name)}));
  const rows=historical.map(item=>{
   const full=norm([item.zone,item.location,item.concession_name].filter(Boolean).join(' '));
   const name=norm(item.concession_name);
   const matches=indexed.filter(loc=>loc.venue_id===item.venue_id&&(loc.key===full||loc.nameKey===name));
   return {...item,matched_location_id:matches.length===1?matches[0].id:null,match_status:matches.length===1?'exact_or_name':matches.length>1?'ambiguous':'needs_review'};
  });
  res.json({provider_id:providerId,locations_count:locations.length,historical_product_rows:rows.length,matched:rows.filter(x=>x.match_status==='exact_or_name').length,ambiguous:rows.filter(x=>x.match_status==='ambiguous').length,needs_review:rows.filter(x=>x.match_status==='needs_review').length,rows});
 }catch(error){res.status(500).json({error:'No se pudo preparar la revisión del catálogo.'});}
});
app.patch('/api/provider/catalog/:id',requireAuth,providerContext,async(req,res)=>{
 const id=Number(req.params.id);
 const price=req.body?.price===null?null:Number(req.body?.price);
 const factor=req.body?.factor===null?null:Number(req.body?.factor);
 if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:'Producto inválido.'});
 if(req.body?.price!==null&&(!Number.isFinite(price)||price<0))return res.status(400).json({error:'El precio debe ser un número mayor o igual a cero.'});
 if(req.body?.factor!==null&&(!Number.isFinite(factor)||factor<0))return res.status(400).json({error:'El factor debe ser un número mayor o igual a cero.'});
 try{
  const [result]=await pool.query('UPDATE provider_catalog_products SET price=?,factor=? WHERE id=? AND provider_id=? AND status=\'active\'',[price,factor,id,req.providerId]);
  if(!result.affectedRows){
   const [rows]=await pool.query('SELECT id FROM provider_catalog_products WHERE id=? AND provider_id=? AND status=\'active\'',[id,req.providerId]);
   if(!rows.length)return res.status(404).json({error:'No se encontró el producto.'});
  }
  res.json({ok:true,id,price,factor,scope:'master'});
 }catch(error){console.error('update provider master product',error);res.status(500).json({error:'No se pudo actualizar el producto.'});}
});
app.get('/api/provider/catalog',requireAuth,providerContext,async(req,res)=>{
 try{
  const [rows]=await pool.query(`SELECT p.id,p.name,p.description,p.price,p.original_price,p.factor,p.category,p.product_type,p.product_scope,p.status,
    COUNT(DISTINCT CASE WHEN lp.status='active' AND l.status='active' THEN l.id END) location_count,
    GROUP_CONCAT(DISTINCT CASE WHEN lp.status='active' AND l.status='active' THEN l.display_name END ORDER BY l.display_name SEPARATOR '||') locations
   FROM provider_catalog_products p
   LEFT JOIN provider_location_products lp ON lp.catalog_product_id=p.id
   LEFT JOIN provider_locations l ON l.id=lp.provider_location_id AND l.provider_id=p.provider_id
   WHERE p.provider_id=? AND p.status='active'
   GROUP BY p.id
   ORDER BY p.product_scope,p.name`,[req.providerId]);
  res.json(rows.map(row=>({...row,locations:row.locations?row.locations.split('||'):[]})));
 }catch(error){console.error('provider master catalog',error);res.status(500).json({error:'No se pudo cargar el catálogo maestro.'});}
});
app.get('/api/provider/templates',requireAuth,providerContext,async(req,res)=>{
 try{
  await ensureRKProviderTemplates(req.providerId);
  const [templates]=await pool.query("SELECT id,template_type,name,managed_by,status FROM provider_templates WHERE provider_id=? AND status='active' ORDER BY FIELD(template_type,'partidos','eventos','personalizada')",[req.providerId]);
  const result=[];
  for(const template of templates){
   const [locations]=await pool.query(`SELECT l.id,l.display_name name,l.zone,l.location,COALESCE(tl.is_selected,0) is_selected
    FROM provider_locations l
    LEFT JOIN provider_template_locations tl ON tl.provider_location_id=l.id AND tl.template_id=?
    WHERE l.provider_id=? AND l.status='active'
    ORDER BY l.display_name`,[template.id,req.providerId]);
   result.push({...template,locations:locations.map(item=>({...item,is_selected:Boolean(item.is_selected)}))});
  }
  res.json(result);
 }catch(error){console.error('provider templates',error);res.status(500).json({error:'No se pudieron cargar las plantillas.'});}
});
app.patch('/api/provider/templates/:templateId/locations/:locationId',requireAuth,providerContext,async(req,res)=>{
 const templateId=Number(req.params.templateId),locationId=Number(req.params.locationId),selected=req.body?.isSelected;
 if(!Number.isInteger(templateId)||templateId<1||!Number.isInteger(locationId)||locationId<1||typeof selected!=='boolean')return res.status(400).json({error:'La selección de concesión no es válida.'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [[template]]=await conn.query('SELECT id FROM provider_templates WHERE id=? AND provider_id=? AND status=\'active\' FOR UPDATE',[templateId,req.providerId]);
  const [[location]]=await conn.query("SELECT id FROM provider_locations WHERE id=? AND provider_id=? AND status='active' FOR UPDATE",[locationId,req.providerId]);
  if(!template||!location){await conn.rollback();return res.status(404).json({error:'No se encontró la plantilla o concesión.'});}
  await conn.query(`INSERT INTO provider_template_locations(template_id,provider_location_id,is_selected)
   VALUES(?,?,?) ON DUPLICATE KEY UPDATE is_selected=VALUES(is_selected)`,[templateId,locationId,selected]);
  await conn.commit();
  res.json({ok:true,templateId,locationId,isSelected:selected});
 }catch(error){await conn.rollback();console.error('update template location',error);res.status(500).json({error:'No se pudo guardar la selección.'});}
 finally{conn.release();}
});
app.get('/api/provider/templates/:templateId/locations/:locationId/products',requireAuth,providerContext,async(req,res)=>{
 try{
  const templateId=Number(req.params.templateId),locationId=Number(req.params.locationId);
  if(!Number.isInteger(templateId)||templateId<1||!Number.isInteger(locationId)||locationId<1)return res.status(400).json({error:'La plantilla o concesión no es válida.'});
  const [[template]]=await pool.query("SELECT id FROM provider_templates WHERE id=? AND provider_id=? AND status='active'",[templateId,req.providerId]);
  const [[location]]=await pool.query("SELECT id FROM provider_locations WHERE id=? AND provider_id=? AND status='active'",[locationId,req.providerId]);
  if(!template||!location)return res.status(404).json({error:'No se encontró la plantilla o concesión.'});
  const [rows]=await pool.query(`SELECT p.id,p.name,p.description,p.price,p.original_price,p.factor,p.category,p.product_type,p.ean,p.product_scope,
    COALESCE(tp.is_selected,0) is_selected
   FROM provider_location_products lp
   JOIN provider_catalog_products p ON p.id=lp.catalog_product_id AND p.provider_id=?
   LEFT JOIN provider_template_products tp ON tp.template_id=? AND tp.provider_location_id=lp.provider_location_id AND tp.catalog_product_id=p.id
   WHERE lp.provider_location_id=? AND lp.status='active' AND p.status='active'
   ORDER BY p.name`,[req.providerId,templateId,locationId]);
  res.json(rows.map(item=>({...item,is_selected:Boolean(item.is_selected)})));
 }catch(error){console.error('provider template products',error);res.status(500).json({error:'No se pudieron cargar los productos de la concesión.'});}
});
app.patch('/api/provider/templates/:templateId/locations/:locationId/products/:productId',requireAuth,providerContext,async(req,res)=>{
 const templateId=Number(req.params.templateId),locationId=Number(req.params.locationId),productId=Number(req.params.productId),selected=req.body?.isSelected;
 if(!Number.isInteger(templateId)||templateId<1||!Number.isInteger(locationId)||locationId<1||!Number.isInteger(productId)||productId<1||typeof selected!=='boolean')return res.status(400).json({error:'La selección del producto no es válida.'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [[template]]=await conn.query("SELECT id FROM provider_templates WHERE id=? AND provider_id=? AND status='active' FOR UPDATE",[templateId,req.providerId]);
  const [[location]]=await conn.query("SELECT id FROM provider_locations WHERE id=? AND provider_id=? AND status='active' FOR UPDATE",[locationId,req.providerId]);
  const [[product]]=await conn.query(`SELECT p.id FROM provider_catalog_products p
   JOIN provider_location_products lp ON lp.catalog_product_id=p.id AND lp.provider_location_id=? AND lp.status='active'
   WHERE p.id=? AND p.provider_id=? AND p.status='active' FOR UPDATE`,[locationId,productId,req.providerId]);
  if(!template||!location||!product){await conn.rollback();return res.status(404).json({error:'No se encontró la plantilla, concesión o producto asignado.'});}
  const [[templateLocation]]=await conn.query('SELECT is_selected FROM provider_template_locations WHERE template_id=? AND provider_location_id=? FOR UPDATE',[templateId,locationId]);
  if(!templateLocation?.is_selected){await conn.rollback();return res.status(409).json({error:'Primero incluye esta concesión en la plantilla.'});}
  await conn.query(`INSERT INTO provider_template_products(template_id,provider_location_id,catalog_product_id,is_selected)
   VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE is_selected=VALUES(is_selected)`,[templateId,locationId,productId,selected]);
  await conn.commit();
  res.json({ok:true,templateId,locationId,productId,isSelected:selected});
 }catch(error){await conn.rollback();console.error('update template product',error);res.status(500).json({error:'No se pudo guardar la selección del producto.'});}
 finally{conn.release();}
});
app.get('/api/provider/locations',requireAuth,providerContext,async(req,res)=>{try{await ensureRKProviderTemplates(req.providerId);const [rows]=await pool.query("SELECT id,display_name name,zone,location,origin,status FROM provider_locations WHERE provider_id=? AND status='active' ORDER BY display_name",[req.providerId]);res.json(rows);}catch{res.status(500).json({error:'No se pudieron cargar las concesiones asignadas.'});}});
app.get('/api/provider/notifications',requireAuth,providerContext,async(req,res)=>{try{const [rows]=await pool.query('SELECT id,title,message,type,is_read,created_at FROM provider_notifications WHERE provider_id=? ORDER BY created_at DESC,id DESC LIMIT 100',[req.providerId]);res.json(rows);}catch{res.status(500).json({error:'No se pudieron cargar las notificaciones.'});}});
app.patch('/api/provider/notifications/read',requireAuth,providerContext,async(req,res)=>{try{const ids=Array.isArray(req.body?.ids)?req.body.ids.map(Number).filter(id=>Number.isInteger(id)&&id>0):[];if(ids.length){await pool.query('UPDATE provider_notifications SET is_read=TRUE WHERE provider_id=? AND id IN (?)',[req.providerId,ids]);}else{await pool.query('UPDATE provider_notifications SET is_read=TRUE WHERE provider_id=?',[req.providerId]);}res.json({ok:true});}catch{res.status(500).json({error:'No se pudieron actualizar las notificaciones.'});}});
app.get('/api/provider/events',requireAuth,providerContext,async(req,res)=>{
 try{
  const [rows]=await pool.query(`SELECT e.id,e.name,v.name venue,DATE_FORMAT(e.event_date,'%Y-%m-%d') date,e.status FROM event_assignments a JOIN events e ON e.id=a.event_id JOIN venues v ON v.id=e.venue_id WHERE a.provider_id=? AND a.status='assigned' ORDER BY e.event_date DESC,e.id DESC`,[req.providerId]);
  res.json(rows);
 }catch{res.status(500).json({error:'No se pudieron cargar los eventos asignados.'});}
});
app.get('/api/submissions',requireAuth,async(req,res)=>{
 try{
  const selectedProviderId=req.user.role==='provider_user'?req.user.provider_id:Number(req.get('x-keepcash-provider-id'))||null;
  const [rows]=selectedProviderId?await pool.query('SELECT id FROM submissions WHERE provider_id=? ORDER BY submitted_at DESC',[selectedProviderId]):await pool.query('SELECT id FROM submissions ORDER BY submitted_at DESC');
  const items=[];for(const row of rows){const item=await loadSubmission(row.id,selectedProviderId);if(item)items.push(item);}res.json(items);
 }catch{res.status(500).json({error:'Could not load submissions'});}
});
app.post('/api/submissions',requireAuth,providerContext,async(req,res)=>{
 if(!pool)return res.status(503).json({error:'Database unavailable'});
 const {evento,concesiones}=req.body||{};if(!Array.isArray(concesiones)||!concesiones.length)return res.status(400).json({error:'At least one concession is required'});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [events]=await conn.query("SELECT e.id FROM events e JOIN event_assignments a ON a.event_id=e.id WHERE e.name=? AND a.provider_id=? AND a.status='assigned' LIMIT 1",[evento,req.providerId]);
  if(!events.length)throw new Error('No tienes asignación para este evento.');
  const [insert]=await conn.query("INSERT INTO submissions(event_id,provider_id,submitted_by,status) VALUES(?,?,?,'pending')",[events[0].id,req.providerId,req.user.id]);
  const submissionId=insert.insertId;
  for(const c of concesiones){
   const d=c.datos||{};const [ci]=await conn.query('INSERT INTO concessions(submission_id,zone,location,name) VALUES(?,?,?,?)',[submissionId,d.zona||'',d.ubicacion||'',d.concesion||'']);
   for(const p of(c.productos||[]))await conn.query('INSERT INTO products(concession_id,name,description,price,original_price,factor,category,product_type,product_status,ean) VALUES(?,?,?,?,?,?,?,?,?,?)',[ci.insertId,p.nombre||'',p.descripcion||null,Number(p.precio||0),p.precioOriginal===''?null:Number(p.precioOriginal||0),p.factor||null,p.categoria||null,p.tipoProducto||null,p.estado||'Activo',p.codigoEan||null]);
  }
  await conn.commit();res.status(201).json(await loadSubmission(submissionId,req.providerId));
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
  const [[submission]]=await conn.query('SELECT provider_id,e.name event_name FROM submissions s JOIN events e ON e.id=s.event_id WHERE s.id=?',[req.params.id]);
  const title=status==='approved'?'Tus concesiones fueron aprobadas':'Tus concesiones requieren correcciones';
  const message=status==='approved'?`KeepCash aprobó tus concesiones para el evento ${submission.event_name}.`:`KeepCash devolvió tus concesiones para el evento ${submission.event_name}. Observaciones: ${String(req.body.observaciones||'Sin observaciones')}`;
  await conn.query('INSERT INTO provider_notifications(provider_id,title,message,type) VALUES(?,?,?,?)',[submission.provider_id,title,message,status==='approved'?'submission_approved':'submission_returned']);
  await conn.commit();res.json(await loadSubmission(req.params.id));
 }catch{await conn.rollback();res.status(500).json({error:'Could not review submission'});}finally{conn.release();}
});
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found'}));
app.use((_err,_req,res,_next)=>res.status(400).json({error:'Invalid request'}));
const server=app.listen(port,async()=>{console.log(`KeepCash API listening on http://localhost:${port}`);if(pool){try{await ensureBaseRecords();await seedBanorteRKLocations();console.log('KeepCash database ready');}catch(error){console.error('Database initialization failed:',error.message);}}});
const shutdown=()=>server.close(async()=>{if(pool)await pool.end();process.exit(0);});
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
