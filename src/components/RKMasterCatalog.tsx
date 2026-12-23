import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../lib/api';
import { Package, RefreshCw, Search, Store } from 'lucide-react';

type CatalogProduct = {
 id:number; name:string; description:string|null; price:number|string|null;
 factor:number|string|null; category:string|null; product_scope:'shared'|'exclusive';
 location_count:number; locations:string[];
};

export function RKMasterCatalog(){
 const [products,setProducts]=useState<CatalogProduct[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [search,setSearch]=useState('');
 const [scope,setScope]=useState<'all'|'shared'|'exclusive'>('all');
 const load=async()=>{
  setLoading(true);setError('');
  try{setProducts(await apiRequest<CatalogProduct[]>('/api/provider/catalog'));}
  catch(cause){setError(cause instanceof Error?cause.message:'No se pudo cargar el catálogo maestro.');}
  finally{setLoading(false);}
 };
 useEffect(()=>{void load();},[]);
 const filtered=useMemo(()=>products.filter(p=>{
  const term=search.trim().toLocaleLowerCase('es-MX');
  return (scope==='all'||p.product_scope===scope)&&(!term||[p.name,p.category||'',...p.locations].join(' ').toLocaleLowerCase('es-MX').includes(term));
 }),[products,scope,search]);
 return <section className="space-y-6">
  <div className="flex flex-wrap items-end justify-between gap-4">
   <div><p className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#087F75]"><Package size={17}/> ADMINISTRACIÓN DE RK</p><h2 className="text-2xl font-bold">Catálogo maestro</h2><p className="mt-2 max-w-2xl text-sm text-slate-500">Consulta los productos generales y los exclusivos, así como las concesiones donde están asignados.</p></div>
   <button type="button" onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"><RefreshCw size={15}/> Actualizar</button>
  </div>
  <div className="grid gap-3 sm:grid-cols-3">
   <div className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Productos activos</p><p className="mt-1 text-2xl font-bold">{products.length}</p></div>
   <div className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Compartidos</p><p className="mt-1 text-2xl font-bold">{products.filter(p=>p.product_scope==='shared').length}</p></div>
   <div className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Exclusivos</p><p className="mt-1 text-2xl font-bold">{products.filter(p=>p.product_scope==='exclusive').length}</p></div>
  </div>
  <div className="flex flex-wrap gap-3">
   <div className="relative min-w-60 flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar producto o concesión…" className="w-full rounded-xl border bg-white py-3 pl-9 pr-3 text-sm text-slate-800"/></div>
   <div className="flex rounded-xl border bg-white p-1">{(['all','shared','exclusive'] as const).map(v=><button key={v} onClick={()=>setScope(v)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${scope===v?'bg-[#DDF7F1] text-[#087F75]':'text-slate-500'}`}>{v==='all'?'Todos':v==='shared'?'Compartidos':'Exclusivos'}</button>)}</div>
  </div>
  {error&&<p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
  {loading?<p className="rounded-xl border bg-white p-6 text-sm text-slate-500">Cargando catálogo…</p>:filtered.length===0?<p className="rounded-xl border border-dashed bg-white p-8 text-center text-sm text-slate-500">No hay productos para mostrar. Si el catálogo aún no se ha importado, esta lista aparecerá vacía.</p>:
   <div className="grid gap-3 lg:grid-cols-2">{filtered.map(p=><article key={p.id} className="rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-bold text-slate-800">{p.name}</h3><p className="mt-1 text-xs text-slate-500">{p.category||'Sin categoría'} · {p.product_scope==='shared'?'Compartido':'Exclusivo'}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{p.product_scope==='shared'?'General':'Concesión'}</span></div>
    <div className="mt-4 flex gap-5 text-sm"><div><p className="text-xs text-slate-500">Precio</p><p className="font-semibold">{p.price===null?'Pendiente':`$${Number(p.price).toFixed(2)}`}</p></div><div><p className="text-xs text-slate-500">Factor</p><p className="font-semibold">{p.factor??'—'}</p></div><div><p className="text-xs text-slate-500">Concesiones</p><p className="font-semibold">{p.location_count}</p></div></div>
    <div className="mt-3 border-t pt-3"><p className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600"><Store size={14}/> Asignado a</p><p className="text-xs leading-5 text-slate-500">{p.locations.length?p.locations.join(' · '):'Sin concesiones asignadas'}</p></div>
   </article>)}</div>}
 </section>;
}
