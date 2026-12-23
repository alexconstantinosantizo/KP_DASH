import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../lib/api';
import { Search, Store, MapPin, RefreshCw } from 'lucide-react';

type ProviderLocation = {
  id: number;
  name: string;
  zone: string | null;
  location: string | null;
  origin: string;
  status: string;
};

export function RKConcessionsCatalog() {
  const [locations, setLocations] = useState<ProviderLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const loadLocations = async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await apiRequest<ProviderLocation[]>('/api/provider/locations');
      setLocations(rows);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudieron cargar las concesiones.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadLocations(); }, []);

  const filteredLocations = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('es-MX');
    if (!term) return locations;
    return locations.filter((item) =>
      [item.name, item.zone || '', item.location || ''].join(' ').toLocaleLowerCase('es-MX').includes(term)
    );
  }, [locations, search]);

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#087F75]"><Store size={17} /> CATÁLOGO DE UBICACIONES</div>
          <h2 className="text-2xl font-bold text-[#101C2C] dark:text-white">Mis concesiones</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#64748B] dark:text-slate-300">Selecciona una concesión para administrar sus productos por evento. En esta primera etapa estamos mostrando el catálogo asignado.</p>
        </div>
        <button type="button" onClick={() => void loadLocations()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D7E0E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#173B55] transition hover:bg-[#F3F5F7] disabled:opacity-50 dark:border-slate-600 dark:bg-[#172536] dark:text-slate-100 dark:hover:bg-slate-700">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Actualizar
        </button>
      </div>

      <div className="relative max-w-xl">
        <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} type="search" placeholder="Buscar por concesión, zona o ubicación..." className="w-full rounded-xl border border-[#DCE3E8] bg-white py-3 pl-10 pr-4 text-sm text-[#173B55] outline-none focus:border-[#16B8A6] dark:border-slate-600 dark:bg-[#172536] dark:text-white dark:placeholder:text-slate-400" />
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#E5E9ED] bg-white p-8 text-sm text-[#64748B] dark:border-slate-700 dark:bg-[#172536] dark:text-slate-300">Cargando concesiones asignadas…</div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">{error}</div>
      ) : filteredLocations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center dark:border-slate-600 dark:bg-[#172536]">
          <Store size={26} className="mx-auto text-[#94A3B8]" />
          <p className="mt-3 font-semibold text-[#173B55] dark:text-white">{locations.length ? 'No hay coincidencias' : 'No hay concesiones asignadas'}</p>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-300">{locations.length ? 'Prueba con otro nombre, zona o ubicación.' : 'Cuando KeepCash asigne concesiones, aparecerán aquí.'}</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-sm text-[#64748B] dark:text-slate-300">
            <span>{filteredLocations.length} de {locations.length} concesiones</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredLocations.map((item) => {
              const details = [item.zone, item.location].filter((value) => value?.trim()).join(' · ');
              return (
                <article key={item.id} className="rounded-2xl border border-[#E1E7EB] bg-white p-5 shadow-[0_8px_28px_rgba(16,28,44,.04)] transition hover:-translate-y-0.5 hover:border-[#16B8A6] hover:shadow-md dark:border-slate-700 dark:bg-[#172536]">
                  <div className="flex items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#E8F8F5] text-[#087F75] dark:bg-[#123C3A] dark:text-[#5DE0D1]"><Store size={20} /></span>
                    <div className="min-w-0">
                      <h3 className="font-bold leading-6 text-[#173B55] dark:text-white">{item.name}</h3>
                      <p className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-[#64748B] dark:text-slate-300"><MapPin size={14} className="mt-0.5 shrink-0" />{details || 'Ubicación pendiente de definir'}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
