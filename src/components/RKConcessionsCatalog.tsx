import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../lib/api';
import { ArrowLeft, CalendarDays, Check, Search, Settings2, Store } from 'lucide-react';

type TemplateLocation = {
  id: number;
  name: string;
  zone: string | null;
  location: string | null;
  is_selected: boolean;
};
type TemplateProduct = { id:number; name:string; description:string|null; price:number|string|null; category:string|null; product_scope:'shared'|'exclusive'; is_selected:boolean };
type ProviderTemplate = {
  id: number;
  template_type: 'partidos' | 'eventos' | 'personalizada';
  name: string;
  managed_by: 'keepcash' | 'provider';
  locations: TemplateLocation[];
};

const descriptions: Record<ProviderTemplate['template_type'], string> = {
  partidos: 'Configuración base para los partidos. Sus selecciones se guardan de forma independiente.',
  eventos: 'Configuración base para conciertos y otros eventos. No modifica la plantilla de partidos.',
  personalizada: 'Crea una selección propia de concesiones que podrás ajustar y reutilizar.',
};

export function RKConcessionsCatalog() {
  const [templates, setTemplates] = useState<ProviderTemplate[]>([]);
  const [activeTemplateId, setActiveTemplateId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [expandedLocationId, setExpandedLocationId] = useState<number | null>(null);
  const [productsByLocation, setProductsByLocation] = useState<Record<string, TemplateProduct[]>>({});
  const [productsLoadingKey, setProductsLoadingKey] = useState<string | null>(null);

  const loadTemplates = async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await apiRequest<ProviderTemplate[]>('/api/provider/templates');
      setTemplates(rows);
      setActiveTemplateId(current => current && rows.some(row => row.id === current) ? current : null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudieron cargar las plantillas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadTemplates(); }, []);

  const activeTemplate = templates.find(item => item.id === activeTemplateId) || null;
  const filteredLocations = useMemo(() => {
    if (!activeTemplate) return [];
    const term = search.trim().toLocaleLowerCase('es-MX');
    return activeTemplate.locations.filter(item =>
      !term || [item.name, item.zone || '', item.location || ''].join(' ').toLocaleLowerCase('es-MX').includes(term)
    );
  }, [activeTemplate, search]);

  const productKey = (templateId:number, locationId:number) => `${templateId}:${locationId}`;

  const openProducts = async (location:TemplateLocation) => {
    if (!activeTemplate) return;
    const key=productKey(activeTemplate.id,location.id);
    if(expandedLocationId===location.id){setExpandedLocationId(null);return;}
    setExpandedLocationId(location.id);
    if(productsByLocation[key])return;
    setProductsLoadingKey(key);
    setError('');
    try{
      const rows=await apiRequest<TemplateProduct[]>(`/api/provider/templates/${activeTemplate.id}/locations/${location.id}/products`);
      setProductsByLocation(current=>({...current,[key]:rows}));
    }catch(cause){setError(cause instanceof Error?cause.message:'No se pudieron cargar los productos.');}
    finally{setProductsLoadingKey(null);}
  };

  const toggleProduct = async (location:TemplateLocation,product:TemplateProduct) => {
    if(!activeTemplate||savingId!==null)return;
    const templateId=activeTemplate.id,key=productKey(templateId,location.id),next=!product.is_selected;
    setSavingId(product.id);setError('');
    setProductsByLocation(current=>({...current,[key]:(current[key]||[]).map(item=>item.id===product.id?{...item,is_selected:next}:item)}));
    try{
      await apiRequest(`/api/provider/templates/${templateId}/locations/${location.id}/products/${product.id}`,{method:'PATCH',body:JSON.stringify({isSelected:next})});
    }catch(cause){
      setProductsByLocation(current=>({...current,[key]:(current[key]||[]).map(item=>item.id===product.id?{...item,is_selected:!next}:item)}));
      setError(cause instanceof Error?cause.message:'No se pudo guardar el producto.');
    }finally{setSavingId(null);}
  };

  const toggleLocation = async (location: TemplateLocation) => {
    if (!activeTemplate || savingId !== null) return;
    const next = !location.is_selected;
    const templateId = activeTemplate.id;
    setSavingId(location.id);
    setError('');
    setTemplates(current => current.map(template => template.id !== templateId ? template : {
      ...template,
      locations: template.locations.map(item => item.id === location.id ? { ...item, is_selected: next } : item),
    }));
    try {
      await apiRequest(`/api/provider/templates/${templateId}/locations/${location.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isSelected: next }),
      });
    } catch (cause) {
      setTemplates(current => current.map(template => template.id !== templateId ? template : {
        ...template,
        locations: template.locations.map(item => item.id === location.id ? { ...item, is_selected: !next } : item),
      }));
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar la selección.');
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <div className="rounded-2xl border border-[#E5E9ED] bg-white p-8 text-sm text-[#64748B]">Cargando plantillas…</div>;

  return (
    <section className="kc-rk-template space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#087F75]"><Settings2 size={17} /> CONFIGURACIÓN DE RK</div>
          <h2 className="text-2xl font-bold text-[#101C2C]">Plantillas de concesiones</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#64748B]">Cada plantilla conserva sus propias selecciones. Los cambios aquí no modifican las demás plantillas.</p>
        </div>
        <button type="button" onClick={() => void loadTemplates()} className="rounded-xl border border-[#D7E0E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#173B55] hover:bg-[#F3F5F7]">Actualizar</button>
      </div>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      {activeTemplate ? (
        <div className="space-y-5">
          <button type="button" onClick={() => { setActiveTemplateId(null); setSearch(''); setError(''); }} className="inline-flex items-center gap-2 text-sm font-semibold text-[#087F75] hover:underline"><ArrowLeft size={16} /> Volver a plantillas</button>
          <div className="rounded-2xl border border-[#E1E7EB] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><p className="text-xs font-bold uppercase tracking-wide text-[#087F75]">Configuración independiente</p><h3 className="mt-1 text-xl font-bold text-[#173B55]">{activeTemplate.name}</h3><p className="mt-1 text-sm text-[#64748B]">Selecciona las concesiones y después los productos que formarán parte de esta plantilla.</p></div>
              <span className="rounded-full bg-[#E8F8F5] px-3 py-1.5 text-xs font-bold text-[#087F75]">{activeTemplate.locations.filter(item => item.is_selected).length} seleccionadas</span>
            </div>
          </div>
          <div className="relative max-w-xl">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input value={search} onChange={event => setSearch(event.target.value)} type="search" placeholder="Buscar concesión, zona o ubicación…" className="w-full rounded-xl border border-[#DCE3E8] bg-white py-3 pl-10 pr-4 text-sm text-[#173B55] outline-none focus:border-[#16B8A6]" />
          </div>
          <div className="grid gap-3">
            {filteredLocations.map(item => {
              const details = [item.zone, item.location].filter(value => value?.trim()).join(' · ');
              const saving = savingId === item.id;
              return <article key={item.id} role="button" tabIndex={0} aria-expanded={expandedLocationId===item.id} onClick={() => { if(item.is_selected) void openProducts(item); }} onKeyDown={event => { if((event.key==="Enter"||event.key===" ")&&item.is_selected){event.preventDefault();void openProducts(item);} }} className="kc-rk-template-location flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E1E7EB] bg-white p-4 transition hover:border-[#16B8A6] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#16B8A6]">
                <div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E8F8F5] text-[#087F75]"><Store size={18}/></span><div className="min-w-0"><h4 className="font-semibold text-[#173B55]">{item.name}</h4>{details && <p className="mt-1 text-xs text-[#64748B]">{details}</p>}</div></div>
                <button type="button" role="switch" aria-checked={item.is_selected} aria-label={`${item.is_selected ? 'Quitar' : 'Incluir'} ${item.name}`} disabled={savingId !== null} onClick={event => { event.stopPropagation(); void toggleLocation(item); }} className={`inline-flex min-w-28 items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition disabled:opacity-50 ${item.is_selected ? 'bg-[#DDF7F1] text-[#087F75]' : 'bg-[#EEF1F4] text-[#64748B]'}`}>
                  {item.is_selected ? <><Check size={14}/> Incluida</> : 'No incluida'}{saving && '…'}
                </button>
                <div className="w-full border-t border-[#EEF1F4] pt-3">
                  <p className="text-xs font-semibold text-[#087F75]">{expandedLocationId===item.id?'Productos visibles · pulsa para ocultar':'Pulsa la concesión para ver sus productos'}</p>
                  {expandedLocationId===item.id && (() => {
                    const key=productKey(activeTemplate.id,item.id),products=productsByLocation[key]||[];
                    return <div className="mt-3 space-y-2">
                      {productsLoadingKey===key?<p className="rounded-lg bg-[#F6F8F9] p-3 text-xs text-[#64748B]">Cargando productos…</p>:products.length===0?<p className="rounded-lg bg-[#F6F8F9] p-3 text-xs leading-5 text-[#64748B]">Esta concesión todavía no tiene productos en el catálogo maestro. No se han importado productos históricos.</p>:products.map(product=><div key={product.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F6F8F9] p-3">
                        <div className="min-w-0"><p className="text-sm font-semibold text-[#173B55]">{product.name}</p><p className="mt-0.5 text-xs text-[#64748B]">{[product.category,product.product_scope==='shared'?'Compartido':'Exclusivo'].filter(Boolean).join(' · ')}</p></div>
                        <button type="button" role="switch" aria-checked={product.is_selected} disabled={savingId!==null} onClick={()=>void toggleProduct(item,product)} className={`rounded-full px-3 py-1.5 text-xs font-bold disabled:opacity-50 ${product.is_selected?'bg-[#DDF7F1] text-[#087F75]':'bg-[#E7EBEF] text-[#64748B]'}`}>{product.is_selected?'Incluido':'No incluido'}</button>
                      </div>)}
                    </div>;
                  })()}
                </div>
              </article>;
            })}
            {filteredLocations.length === 0 && <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-7 text-center text-sm text-[#64748B]">No hay concesiones que coincidan con la búsqueda.</p>}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {templates.map(template => {
            const selectedCount = template.locations.filter(item => item.is_selected).length;
            return <button type="button" key={template.id} onClick={() => { setActiveTemplateId(template.id); setSearch(''); setError(''); }} className="rounded-2xl border border-[#E1E7EB] bg-white p-5 text-left shadow-[0_8px_28px_rgba(16,28,44,.04)] transition hover:-translate-y-0.5 hover:border-[#16B8A6] hover:shadow-md">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#E8F8F5] text-[#087F75]">{template.template_type === 'personalizada' ? <Settings2 size={20}/> : <CalendarDays size={20}/>}</span>
              <h3 className="mt-4 text-lg font-bold text-[#173B55]">{template.name}</h3>
              <p className="mt-2 min-h-16 text-sm leading-6 text-[#64748B]">{descriptions[template.template_type]}</p>
              <div className="mt-4 flex items-center justify-between border-t border-[#EEF1F4] pt-4"><span className="text-xs font-semibold text-[#64748B]">{selectedCount} concesiones seleccionadas</span><span className="text-sm font-bold text-[#087F75]">Abrir →</span></div>
            </button>;
          })}
        </div>
      )}
    </section>
  );
}
