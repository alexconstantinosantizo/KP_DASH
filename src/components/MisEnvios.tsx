import { useState } from 'react';
import { FileClock, Package, Store, CalendarDays, RefreshCw } from 'lucide-react';

type ProductoEnvio = { id: number; nombre: string; precio: string };
type ConcesionEnvio = { id: number; datos: { zona: string; ubicacion: string; concesion: string; tipoPdv: string }; productos: ProductoEnvio[] };
type RegistroEnvio = {
  id: string;
  evento: string;
  estadio: string;
  concesiones: ConcesionEnvio[];
  estado: string;
  fecha: string;
  observaciones?: string;
  fechaRevision?: string;
};

const STORAGE_KEY = 'keepcash_rk_envios';

const cargarEnvios = (): RegistroEnvio[] => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
};

export function MisEnvios() {
  const [envios, setEnvios] = useState<RegistroEnvio[]>(cargarEnvios);

  const actualizar = () => setEnvios(cargarEnvios());

  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#087F75]"><FileClock size={17} /> SEGUIMIENTO DE CAPTURAS</div>
          <h1 className="text-3xl font-bold tracking-tight text-[#101C2C]">Mis envíos</h1>
          <p className="mt-2 text-sm leading-6 text-[#64748B]">Consulta los registros que has enviado desde este navegador y su estado actual.</p>
        </div>
        <button type="button" onClick={actualizar} className="inline-flex items-center gap-2 self-start rounded-xl border border-[#D7E0E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#173B55] hover:bg-[#F3F5F7]"><RefreshCw size={16} /> Actualizar</button>
      </div>

      {envios.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E9ED] bg-white p-10 text-center">
          <FileClock className="mx-auto text-[#16B8A6]" size={34} />
          <p className="mt-3 font-semibold text-[#173B55]">Todavía no tienes envíos</p>
          <p className="mt-1 text-sm text-[#7C8995]">Cuando envíes una captura a revisión, aparecerá aquí.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {envios.map((envio) => {
            const totalProductos = envio.concesiones.reduce((total, concesion) => total + concesion.productos.length, 0);
            return (
              <article key={envio.id} className="rounded-2xl border border-[#DCE3E8] bg-white p-5 shadow-[0_8px_28px_rgba(16,28,44,.04)] sm:p-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${envio.estado === 'Aprobado' ? 'bg-[#E8F8F5] text-[#087F75]' : envio.estado === 'Corrección solicitada' ? 'bg-rose-50 text-rose-700' : 'bg-[#FFF5D9] text-[#8A6415]'}`}>{envio.estado}</span>
                    <h2 className="mt-3 text-lg font-bold text-[#173B55]">{envio.evento}</h2>
                    <p className="mt-1 text-sm text-[#64748B]">{envio.estadio} · Folio {envio.id}</p>
                    <p className="mt-1 text-xs text-[#94A3B8]">{new Date(envio.fecha).toLocaleString('es-MX')}</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="rounded-xl bg-[#F3F5F7] px-4 py-3"><div className="flex items-center gap-2 text-xs text-[#64748B]"><Store size={14} /> Concesiones</div><p className="mt-1 text-xl font-bold text-[#173B55]">{envio.concesiones.length}</p></div>
                    <div className="rounded-xl bg-[#F3F5F7] px-4 py-3"><div className="flex items-center gap-2 text-xs text-[#64748B]"><Package size={14} /> Productos</div><p className="mt-1 text-xl font-bold text-[#173B55]">{totalProductos}</p></div>
                  </div>
                </div>
                {envio.observaciones && <div className="mt-4 rounded-xl bg-rose-50 p-4 text-sm leading-5 text-rose-700"><strong>Observaciones de KeepCash:</strong> {envio.observaciones}</div>}
                {envio.fechaRevision && <p className="mt-2 text-xs text-[#94A3B8]">Última revisión: {new Date(envio.fechaRevision).toLocaleString('es-MX')}</p>}
                <div className="mt-4 border-t border-[#E8EDF0] pt-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">Concesiones incluidas</p>
                  <ul className="mt-2 space-y-1.5">
                    {envio.concesiones.map((concesion) => <li key={concesion.id} className="flex items-center gap-2 text-sm text-[#173B55]"><CalendarDays size={14} className="text-[#16B8A6]" />{concesion.datos.concesion || 'Concesión sin nombre'} <span className="text-xs text-[#94A3B8]">· {concesion.productos.length} producto(s)</span></li>)}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="text-xs leading-5 text-[#94A3B8]">Los registros se guardan localmente en este navegador para demostración. La revisión y sincronización con KeepCash requieren el backend.</p>
    </section>
  );
}
