
import { useEffect, useState } from 'react';
import { apiRequest, type KeepCashUser } from '../lib/api';
import { MisConcesiones } from './MisConcesiones';
import { RKConcessionsCatalog } from './RKConcessionsCatalog';
import { MisEnvios } from './MisEnvios';
import { MisBorradores } from './MisBorradores';
import {
  LayoutDashboard,
  CalendarDays,
  Store,
  Package,
  FileClock,
  Save,
  UserRound,
  Bell,
  ChevronRight,
  LogOut,
  Clock3,
} from 'lucide-react';

type ProveedorDashboardProps = {
  user: KeepCashUser;
  onLogout: () => void;
};

type ProviderEvent = { id: number; name: string; venue: string; date: string; status: string };

type Section =
  | 'inicio'
  | 'eventos'
  | 'concesiones'
  | 'envios'
  | 'borradores'
  | 'cuenta';

const menuItems = [
  { id: 'inicio' as const, label: 'Inicio', icon: LayoutDashboard },
  { id: 'eventos' as const, label: 'Mis eventos', icon: CalendarDays },
  { id: 'concesiones' as const, label: 'Mis concesiones', icon: Store },
  { id: 'envios' as const, label: 'Mis envíos', icon: FileClock },
  { id: 'borradores' as const, label: 'Mis borradores', icon: Save },
  { id: 'cuenta' as const, label: 'Mi cuenta', icon: UserRound },
];

export function ProveedorDashboard({
  user,
  onLogout,
}: ProveedorDashboardProps) {
  const providerName = user.provider_name || user.full_name;
  const initials = providerName.split(/\\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const [section, setSection] = useState<Section>('inicio');
  const [borradorAEditar, setBorradorAEditar] = useState<string | null>(null);

  const [notifications,setNotifications]=useState<Array<{id:number;title:string;message:string;type:string;is_read:boolean;created_at:string}>>([]);
  const [notificationsOpen,setNotificationsOpen]=useState(false);
  const [notificationsError,setNotificationsError]=useState('');
  const unreadCount=notifications.filter(item=>!item.is_read).length;
  const loadNotifications=async()=>{try{setNotifications(await apiRequest('/api/provider/notifications'));setNotificationsError('');}catch(error){setNotificationsError(error instanceof Error?error.message:'No se pudieron cargar las notificaciones.');}};
  const markNotificationsRead=async()=>{try{await apiRequest('/api/provider/notifications/read',{method:'PATCH',body:JSON.stringify({})});setNotifications(items=>items.map(item=>({...item,is_read:true})));}catch(error){setNotificationsError(error instanceof Error?error.message:'No se pudieron actualizar las notificaciones.');}};

  const [events, setEvents] = useState<ProviderEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState('');

  const loadEvents = async () => {
    setEventsLoading(true);
    setEventsError('');
    try {
      const data = await apiRequest<ProviderEvent[]>('/api/provider/events');
      setEvents(data);
    } catch (error) {
      setEventsError(error instanceof Error ? error.message : 'No se pudieron cargar tus eventos.');
    } finally {
      setEventsLoading(false);
    }
  };

  useEffect(() => { void loadEvents(); void loadNotifications(); }, []);
  useEffect(() => { const timer=window.setInterval(()=>{void loadNotifications();},15000);return()=>window.clearInterval(timer); }, []);


  const pageTitles: Record<Section, string> = {
    inicio: 'Resumen general',
    eventos: 'Mis eventos',
    concesiones: 'Mis concesiones',
    envios: 'Mis envíos',
    borradores: 'Mis borradores',
    cuenta: 'Mi cuenta',
  };

  return (
    <div className="min-h-screen bg-[#F3F5F7] text-[#101C2C] md:flex">
      <aside className="kc-provider-sidebar flex w-full flex-col bg-[#101C2C] text-white md:fixed md:inset-y-0 md:w-[260px]">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#16B8A6] text-xl font-black text-[#101C2C]">
            K
          </div>
          <div>
            <p className="text-lg font-bold tracking-wide">KEEPCASH</p>
            <p className="text-xs text-white/50">PORTAL DE PROVEEDORES</p>
          </div>
        </div>

        <div className="px-5 py-6">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[2px] text-white/40">
            Espacio de trabajo
          </p>

          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                    active
                      ? 'bg-[#16B8A6] font-semibold text-[#101C2C]'
                      : 'text-white/65 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon size={18} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto border-t border-white/10 p-5">
          <div className="mb-4 rounded-xl bg-white/5 p-4">
            <p className="text-xs text-white/40">Empresa proveedora</p>
            <p className="mt-1 font-bold">{providerName}</p>
            <p className="text-xs text-white/50">Cuenta de proveedor</p>
          </div>

          <button
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-white/60 hover:bg-white/10 hover:text-white"
          >
            <LogOut size={18} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 md:ml-[260px]">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E9ED] bg-white px-6 py-5 lg:px-9">
          <div>
            <p className="text-xs text-[#7C8995]">Portal de proveedores / {pageTitles[section]}</p>
            <h1 className="mt-1 text-xl font-bold">{pageTitles[section]}</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <button type="button" aria-label="Notificaciones" aria-expanded={notificationsOpen} onClick={()=>{setNotificationsOpen(open=>!open);void loadNotifications();}} className="relative rounded-xl border border-[#E8ECEF] p-3 text-[#52616D] hover:bg-[#F3F5F7]">
                <Bell size={18}/>
                {unreadCount>0&&<span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{unreadCount>99?'99+':unreadCount}</span>}
              </button>
              {notificationsOpen&&<div className="absolute right-0 z-50 mt-3 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#34465B] bg-[#142235] text-[#F1F5F9] shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#34465B] bg-[#182A3F] p-4">
                  <div><p className="font-bold">Notificaciones</p><p className="text-xs text-[#A9B8C8]">{unreadCount} sin leer</p></div>
                  <button type="button" onClick={()=>void markNotificationsRead()} disabled={unreadCount===0} className="text-xs font-semibold text-[#5EEAD4] hover:text-[#99F6E4] disabled:opacity-40">Marcar todas como leídas</button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notificationsError?<p className="p-4 text-sm text-rose-300">{notificationsError}</p>:notifications.length===0?<p className="p-5 text-center text-sm text-[#A9B8C8]">Todavía no tienes notificaciones.</p>:notifications.map(item=><div key={item.id} className={`border-b border-[#34465B] p-4 transition-colors ${item.is_read?'bg-[#142235] hover:bg-[#1B2D42]':'bg-[#1B3546] hover:bg-[#214153]'}`}>
                    <div className="flex items-start gap-2"><span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${item.is_read?'bg-transparent':'bg-[#2DD4BF]'}`}/><div><p className="text-sm font-bold">{item.title}</p><p className="mt-1 text-xs leading-5 text-[#D0DAE5]">{item.message}</p><p className="mt-2 text-[10px] text-[#9FB0C2]">{new Date(item.created_at).toLocaleString('es-MX')}</p></div></div>
                  </div>)}
                </div>
              </div>}
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-[#F3F5F7] px-3 py-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#173B55] font-bold text-white">
                RK
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-bold">{providerName}</p>
                <p className="text-[10px] text-[#7C8995]">Proveedor</p>
              </div>
            </div>
          </div>
        </header>

        <div className="space-y-7 p-6 lg:p-9">
          {section === 'inicio' && (
            <>
              <div className="rounded-3xl bg-gradient-to-r from-[#101C2C] to-[#173B55] p-7 text-white lg:p-9">
                <p className="text-xs font-bold uppercase tracking-[2px] text-[#16B8A6]">
                  Bienvenido al portal de proveedores
                </p>
                <h2 className="mt-3 text-3xl font-bold">
                  Hola, {providerName}
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-white/65">
                  Administra tus eventos, registra concesiones y captura
                  los productos que serán revisados por KeepCash.
                </p>
                <button
                  onClick={() => setSection('eventos')}
                  className="kc-primary-action mt-6 inline-flex items-center gap-2 rounded-xl bg-[#C8F169] px-5 py-3 text-sm font-bold text-[#101C2C] transition hover:bg-white"
                >
                  Ver mis eventos
                  <ChevronRight size={17} />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: 'Eventos asignados', value: String(events.length).padStart(2, '0'), icon: CalendarDays },
                  { label: 'Concesiones', value: '00', icon: Store },
                  { label: 'Productos', value: '00', icon: Package },
                  { label: 'Pendientes de revisión', value: '00', icon: Clock3 },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div key={stat.label} className="rounded-2xl border border-[#E5E9ED] bg-white p-5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-[#7C8995]">{stat.label}</p>
                        <Icon size={19} className="text-[#16B8A6]" />
                      </div>
                      <p className="mt-4 text-3xl font-bold">{stat.value}</p>
                    </div>
                  );
                })}
              </div>

              <section>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold">Eventos asignados</h3>
                    <p className="mt-1 text-sm text-[#7C8995]">Eventos disponibles para captura</p>
                  </div>
                  <button onClick={() => setSection('eventos')} className="text-sm font-semibold text-[#087F75]">Ver todos</button>
                </div>
                {eventsLoading ? <p className="rounded-xl bg-white p-5 text-sm text-slate-500">Cargando eventos…</p> : eventsError ? <p className="rounded-xl bg-rose-50 p-5 text-sm text-rose-700">{eventsError}</p> : events.length === 0 ? <p className="rounded-xl bg-white p-5 text-sm text-slate-500">Aún no tienes eventos asignados.</p> : events.slice(0, 1).map((event) => (
                  <div key={event.id} className="rounded-2xl border border-[#E5E9ED] bg-white p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div><span className="rounded-full bg-[#E8F8F5] px-3 py-1 text-xs font-bold text-[#087F75]">ASIGNADO</span><h4 className="mt-4 text-xl font-bold">{event.name}</h4><p className="mt-1 text-sm text-[#7C8995]">{event.venue} · {new Date(event.date + 'T12:00:00').toLocaleDateString('es-MX')}</p></div>
                      <button onClick={() => setSection('concesiones')} className="rounded-xl bg-[#173B55] px-5 py-3 text-sm font-semibold text-white hover:bg-[#087F75]">Administrar evento</button>
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}

          {section === 'eventos' && (
            <section className="rounded-2xl border border-[#E5E9ED] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Mis eventos asignados</h2><p className="mt-1 text-sm text-[#7C8995]">Solo aparecen los eventos asignados a tu empresa.</p></div><button onClick={() => void loadEvents()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Actualizar</button></div>
              {eventsLoading ? <p className="mt-6 text-sm text-slate-500">Cargando eventos…</p> : eventsError ? <p className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{eventsError}</p> : events.length === 0 ? <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No tienes eventos asignados por el momento.</p> : <div className="mt-6 space-y-4">{events.map((event) => (
                <div key={event.id} className="rounded-xl border border-[#E5E9ED] p-5"><div className="flex flex-wrap items-center justify-between gap-4"><div><span className="text-xs font-bold text-[#087F75]">ASIGNADO</span><h3 className="mt-2 font-bold">{event.name}</h3><p className="mt-1 text-sm text-[#7C8995]">{event.venue}</p><p className="mt-1 text-xs text-[#7C8995]">{new Date(event.date + 'T12:00:00').toLocaleDateString('es-MX')}</p></div><button onClick={() => setSection('concesiones')} className="rounded-xl bg-[#173B55] px-4 py-3 text-sm font-semibold text-white">Abrir evento</button></div></div>
              ))}</div>}
            </section>
          )}

          {section === 'concesiones' && (user.provider_name?.toLowerCase().includes('rk') || user.email.toLowerCase() === 'proveedores.rk@keepcash.com' ? <RKConcessionsCatalog /> : <MisConcesiones borradorAEditar={borradorAEditar} providerEmail={user.email} />)}

          {section === 'borradores' && <MisBorradores providerEmail={user.email} onEditar={(id) => { setBorradorAEditar(id); setSection('concesiones'); }} />}

          {section === 'envios' && <MisEnvios />}

          {section === 'cuenta' && (
            <section className="rounded-2xl border border-[#E5E9ED] bg-white p-6">
              <h2 className="text-lg font-bold">Mi cuenta</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-[#F3F5F7] p-4">
                  <p className="text-xs text-[#7C8995]">Empresa</p>
                  <p className="mt-1 font-bold">{providerName}</p>
                </div>
                <div className="rounded-xl bg-[#F3F5F7] p-4">
                  <p className="text-xs text-[#7C8995]">Tipo de cuenta</p>
                  <p className="mt-1 font-bold">Proveedor</p>
                </div>
              </div>
            </section>
          )}

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E9ED] pt-5 text-xs text-[#8A969F]">
            <span>KeepCash Concesiones · Portal de proveedores</span>
            <span>Portal de proveedores</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
