import 'dotenv/config';
import mysql from 'mysql2/promise';
import fs from 'node:fs';
import path from 'node:path';
const pool=await mysql.createPool({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,waitForConnections:true,connectionLimit:2});
const providerId=Number(process.argv[2]||1);
const cell=v=>'\"'+String(v??'').replace(/\"/g,'\"\"')+'\"';
try{
 const [locations]=await pool.query('SELECT id,venue_id,display_name,zone,location,origin,status FROM provider_locations WHERE provider_id=? ORDER BY venue_id,zone,location,display_name',[providerId]);
 const [history]=await pool.query(`SELECT e.venue_id,v.name venue_name,c.zone,c.location,c.name concession_name,COUNT(DISTINCT s.id) submission_count,COUNT(p.id) product_rows,MAX(s.submitted_at) last_seen FROM submissions s JOIN events e ON e.id=s.event_id JOIN venues v ON v.id=e.venue_id JOIN concessions c ON c.submission_id=s.id LEFT JOIN products p ON p.concession_id=c.id WHERE s.provider_id=? GROUP BY e.venue_id,v.name,c.zone,c.location,c.name ORDER BY v.name,c.zone,c.location,c.name`,[providerId]);
 const locHeaders=['id','venue_id','display_name','zone','location','origin','status'];
 const histHeaders=['venue_id','venue_name','zone','location','concession_name','submission_count','product_rows','last_seen'];
 const write=(name,headers,rows)=>{const content=[headers.join(','),...rows.map(r=>headers.map(h=>cell(r[h])).join(','))].join('\n');const file=path.resolve(process.cwd(),name);fs.writeFileSync(file,content,'utf8');return file;};
 const files=[write('rk-ubicaciones-actuales-provider-'+providerId+'.csv',locHeaders,locations),write('rk-concesiones-historicas-provider-'+providerId+'.csv',histHeaders,history)];
 console.log(JSON.stringify({read_only:true,provider_id:providerId,current_locations:locations.length,historical_combinations:history.length,files},null,2));
}finally{await pool.end();}