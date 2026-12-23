import 'dotenv/config';
import mysql from 'mysql2/promise';
import fs from 'node:fs';
import path from 'node:path';

const pool=await mysql.createPool({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,waitForConnections:true,connectionLimit:2});
const providerId=Number(process.argv[2]||1);
const norm=v=>String(v||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const tokens=v=>new Set(norm(v).split(/\\s+/).filter(Boolean));
const similarity=(a,b)=>{const A=tokens(a),B=tokens(b);if(!A.size||!B.size)return 0;let n=0;for(const t of A)if(B.has(t))n++;return n/(A.size+B.size-n);};
const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
try{
 const [locations]=await pool.query('SELECT id,venue_id,display_name,zone,location FROM provider_locations WHERE provider_id=? ORDER BY venue_id,display_name',[providerId]);
 const [historical]=await pool.query(`SELECT s.provider_id,e.venue_id,v.name venue_name,c.zone,c.location,c.name concession_name,p.name product_name,p.price,p.original_price,p.factor,p.category,p.product_type,p.ean,COUNT(*) appearances,MAX(s.submitted_at) last_seen FROM submissions s JOIN events e ON e.id=s.event_id JOIN venues v ON v.id=e.venue_id JOIN concessions c ON c.submission_id=s.id JOIN products p ON p.concession_id=c.id WHERE s.provider_id=? GROUP BY s.provider_id,e.venue_id,v.name,c.zone,c.location,c.name,p.name,p.price,p.original_price,p.factor,p.category,p.product_type,p.ean ORDER BY v.name,c.zone,c.location,c.name,p.name`,[providerId]);
 const rows=historical.map(row=>{const full=norm([row.zone,row.location,row.concession_name].filter(Boolean).join(' '));const name=norm(row.concession_name);const candidates=locations.filter(loc=>Number(loc.venue_id)===Number(row.venue_id)).map(loc=>{const locFull=norm([loc.zone,loc.location,loc.display_name].filter(Boolean).join(' '));const exact=locFull===full||norm(loc.display_name)===name;return {loc,exact,score:Math.max(similarity(name,loc.display_name),similarity(full,locFull))};}).sort((a,b)=>Number(b.exact)-Number(a.exact)||b.score-a.score);const exact=candidates.filter(x=>x.exact);return {...row,status:exact.length===1?'EXACTA':exact.length>1?'AMBIGUA':'REVISAR',matched_id:exact.length===1?exact[0].loc.id:'',suggestions:candidates.slice(0,3).map(x=>x.loc.id+': '+x.loc.display_name+' ['+(x.loc.zone||'')+' / '+(x.loc.location||'')+'] ('+(x.score*100).toFixed(0)+'%)').join(' | ')};});
 const headers=['status','matched_location_id','suggestions','venue_name','zone','location','concession_name','product_name','price','original_price','factor','category','product_type','ean','appearances','last_seen'];
 const output=[headers.join(','),...rows.map(row=>headers.map(h=>cell(h==='matched_location_id'?row.matched_id:row[h])).join(','))].join('\\n');
 const out=path.resolve(process.cwd(),'rk-conciliacion-preview-provider-'+providerId+'.csv');fs.writeFileSync(out,output,'utf8');
 const counts=rows.reduce((a,r)=>(a[r.status]++,a),{EXACTA:0,AMBIGUA:0,REVISAR:0});
 console.log(JSON.stringify({read_only:true,provider_id:providerId,locations:locations.length,historical_rows:rows.length,counts,output:out},null,2));
}finally{await pool.end();}