import { useState } from 'react';
import { FileClock, Pencil, Trash2, Store, Package } from 'lucide-react';

type Producto = { id: number; nombre: string };
type Concesion = { id: number; datos: { concesion: string }; productos: Producto[] };
type Borrador = { id: string; nombre: string; evento: string; concesiones: Concesion[]; actualizado: string };

const storageKey = (base: string, email: string) => email.toLowerCase() === 'proveedores.rk@keepcash.com' ? base : `${base}_${encodeURIComponent(email.toLowerCase())}`;
const BORRADORES_BASE = 'keepcash_rk_borradores';
const BORRADOR_BASE = 'keepcash_rk_borrador';

const leerBorradores = (email: string): Borrador[] => {
  try {
    const lista = JSON.parse(localStorage.getItem(storageKey(BORRADORES_BASE,email)) || '[]') as Borrador[];
    if (lista.length) return lista;
    const anterior = JSON.parse(localStorage.getItem(storageKey(BORRADOR_BASE,email)) || 'null') as { evento?: string; concesiones?: Concesion[]; actualizado?: string } | null;
    if (!anterior?.concesiones?.length) return [];
    return [{
      id: 'borrador-anterior',
      nombre: anterior.concesiones.find((item) => item.datos?.concesion)?.datos.concesion || 'Borrador recuperado',
      evento: anterior.evento || 'cruz-azul-leon',
      concesiones: anterior.concesiones,
      actualizado: anterior.actualizado || new Date().toISOString(),
    }];
  } catch {
    return [];
  }
};

export function MisBorradores({ onEditar, providerEmail }: { onEditar: (id: string) => void; providerEmail: string }) {
  const [borradores, setBorradores] = useState<Borrador[]>(() => leerBorradores(providerEmail));

  const eliminar = (id: string) => {
    const actualizados = borradores.filter((item) => item.id !== id);
    localStorage.setItem(storageKey(BORRADORES_BASE,providerEmail), JSON.stringify(actualizados));
    setBorradores(actualizados);
  };

  const ordenar = borradores.slice().sort((a, b) => b.actualizado.localeCompare(a.actualizado));

  return (
    <div className="min-w-0 space-y-6">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#087F75]"><FileClock size={17} /> CAPTURAS GUARDADAS</div>
        <h1 className="text-3xl font-bold tracking-tight text-[#101C2C]">Mis borradores</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#64748B]">Consulta tus capturas guardadas, ábrelas para continuar o modifica los datos cuando lo necesites.</p>
      </div>

      <section className="rounded-2xl border border-[#DCE3E8] bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-bold text-[#173B55]">Borradores guardados</h2>
          <span className="rounded-full bg-[#E8F8F5] px-3 py-1 text-xs font-bold text-[#087F75]">{borradores.length} guardado(s)</span>
        </div>
        {ordenar.length === 0 ? (
          <div className="rounded-xl bg-[#F8FBFB] px-4 py-8 text-center">
            <FileClock size={28} className="mx-auto text-[#94A3B8]" />
            <p className="mt-3 text-sm font-semibold text-[#173B55]">Todavía no tienes borradores</p>
            <p className="mt-1 text-xs leading-5 text-[#64748B]">Ve a Mis concesiones y presiona “Guardar borrador” para que aparezca aquí.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {ordenar.map((borrador) => {
              const concesiones = borrador.concesiones || [];
              const productos = concesiones.reduce((total, item) => total + (item.productos?.length || 0), 0);
              return (
                <article key={borrador.id} className="flex flex-col justify-between gap-4 rounded-xl border border-[#E1E8EC] bg-[#FAFCFC] p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-[#173B55]">{borrador.nombre || 'Borrador sin nombre'}</h3>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                      <span className="inline-flex items-center gap-1"><Store size={14} /> {concesiones.length} concesión(es)</span>
                      <span className="inline-flex items-center gap-1"><Package size={14} /> {productos} producto(s)</span>
                      <span>Última modificación: {new Date(borrador.actualizado).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button type="button" onClick={() => onEditar(borrador.id)} className="inline-flex items-center gap-2 rounded-lg bg-[#087F75] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#066A62]"><Pencil size={14} /> Abrir y editar</button>
                    <button type="button" onClick={() => eliminar(borrador.id)} className="inline-flex items-center gap-2 rounded-lg border border-[#E1E8EC] px-3 py-2.5 text-xs font-semibold text-[#64748B] transition hover:bg-red-50 hover:text-red-600"><Trash2 size={14} /> Eliminar</button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      <p className="text-xs leading-5 text-[#94A3B8]">Los borradores se guardan en este navegador. Para conservar los cambios de una captura abierta, vuelve a Mis concesiones y presiona “Guardar borrador”.</p>
    </div>
  );
}
