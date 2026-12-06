
import { useState } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Store,
  Package,
  FileClock,
  UserRound,
  Bell,
  Search,
  ChevronRight,
  LogOut,
  Plus,
  ClipboardList,
  Clock3,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

type ProveedorDashboardProps = {
  onLogout: () => void;
};

type Section =
  | 'inicio'
  | 'eventos'
  | 'concesiones'
  | 'productos'
  | 'envios'
  | 'cuenta';

const menuItems = [
  { id: 'inicio' as const, label: 'Inicio', icon: LayoutDashboard },
  { id: 'eventos' as const, label: 'Mis eventos', icon: CalendarDays },
  { id: 'concesiones' as const, label: 'Mis concesiones', icon: Store },
  { id: 'productos' as const, label: 'Productos', icon: Package },
  { id: 'envios' as const, label: 'Mis envíos', icon: FileClock },
  { id: 'cuenta' as const, label: 'Mi cuenta', icon: UserRound },
];

export function ProveedorDashboard({
  onLogout,
}: ProveedorDashboardProps) {
  const [section, setSection] = useState<Section>('inicio');

  const eventName = 'Cruz Azul vs León';
  const stadiumName = 'Estadio Banorte';

  const pageTitles: Record<Section, string> = {
    inicio: 'Resumen general',
    eventos: 'Mis eventos',
    concesiones: 'Mis concesiones',
    productos: 'Productos',
    envios: 'Mis envíos',
    cuenta: 'Mi cuenta',
  };

  return (
    <div className="min-h-screen bg-[#F3F5F7] text-[#101C2C] md:flex">
      <aside className="flex w-full flex-col bg-[#101C2C] text-white md:fixed md:inset-y-0 md:w-[260px]">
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
            <p className="mt-1 font-bold">RK</p>
            <p className="text-xs text-white/50">Cuenta de demostración</p>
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
            <p className="text-xs text-[#7C8995]">Portal RK / {pageTitles[section]}</p>
            <h1 className="mt-1 text-xl font-bold">{pageTitles[section]}</h1>
          </div>

          <div className="flex items-center gap-3">
            <button className="relative rounded-xl border border-[#E8ECEF] p-3 text-[#52616D]">
              <Bell size={18} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#16B8A6]" />
            </button>
            <div className="flex items-center gap-3 rounded-xl bg-[#F3F5F7] px-3 py-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#173B55] font-bold text-white">
                RK
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-bold">RK</p>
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
                  Hola, equipo RK
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-white/65">
                  Administra tus eventos, registra concesiones y captura
                  los productos que serán revisados por KeepCash.
                </p>
                <button
                  onClick={() => setSection('eventos')}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#C8F169] px-5 py-3 text-sm font-bold text-[#101C2C] transition hover:bg-white"
                >
                  Ver mis eventos
                  <ChevronRight size={17} />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: 'Eventos asignados', value: '01', icon: CalendarDays },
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
                    <h3 className="text-lg font-bold">Evento asignado</h3>
                    <p className="mt-1 text-sm text-[#7C8995]">
                      Evento disponible para captura
                    </p>
                  </div>
                  <button
                    onClick={() => setSection('eventos')}
                    className="text-sm font-semibold text-[#087F75]"
                  >
                    Ver todos
                  </button>
                </div>

                <div className="rounded-2xl border border-[#E5E9ED] bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="rounded-full bg-[#E8F8F5] px-3 py-1 text-xs font-bold text-[#087F75]">
                        ASIGNADO
                      </span>
                      <h4 className="mt-4 text-xl font-bold">{eventName}</h4>
                      <p className="mt-1 text-sm text-[#7C8995]">
                        {stadiumName} · 5 de diciembre de 2026
                      </p>
                    </div>
                    <button
                      onClick={() => setSection('concesiones')}
                      className="rounded-xl bg-[#173B55] px-5 py-3 text-sm font-semibold text-white hover:bg-[#087F75]"
                    >
                      Administrar evento
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}

          {section === 'eventos' && (
            <section className="rounded-2xl border border-[#E5E9ED] bg-white p-6">
              <h2 className="text-lg font-bold">Mis eventos asignados</h2>
              <p className="mt-1 text-sm text-[#7C8995]">
                Solo aparecen los eventos asignados a RK.
              </p>
              <div className="mt-6 rounded-xl border border-[#E5E9ED] p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-[#087F75]">ASIGNADO</span>
                    <h3 className="mt-2 font-bold">{eventName}</h3>
                    <p className="mt-1 text-sm text-[#7C8995]">{stadiumName}</p>
                    <p className="mt-1 text-xs text-[#7C8995]">5 de diciembre de 2026</p>
                  </div>
                  <button
                    onClick={() => setSection('concesiones')}
                    className="rounded-xl bg-[#173B55] px-4 py-3 text-sm font-semibold text-white"
                  >
                    Abrir evento
                  </button>
                </div>
              </div>
            </section>
          )}

          {section === 'concesiones' && (
            <section className="rounded-2xl border border-[#E5E9ED] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Mis concesiones</h2>
                  <p className="mt-1 text-sm text-[#7C8995]">{eventName}</p>
                </div>
                <button
                  onClick={() => setSection('productos')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#087F75] px-4 py-3 text-sm font-semibold text-white"
                >
                  <Plus size={17} />
                  Agregar concesión
                </button>
              </div>
              <div className="mt-6 rounded-xl border border-dashed border-[#CBD5DC] p-10 text-center">
                <Store className="mx-auto text-[#16B8A6]" size={32} />
                <p className="mt-3 font-semibold">Aún no hay concesiones registradas</p>
                <p className="mt-1 text-sm text-[#7C8995]">
                  Comienza registrando los puntos de venta de este evento.
                </p>
              </div>
            </section>
          )}

          {section === 'productos' && (
            <section className="rounded-2xl border border-[#E5E9ED] bg-white p-6">
              <div className="flex items-center gap-3">
                <Package className="text-[#16B8A6]" size={24} />
                <div>
                  <h2 className="text-lg font-bold">Captura de productos</h2>
                  <p className="text-sm text-[#7C8995]">
                    Registra productos y porcentajes para revisión de KeepCash.
                  </p>
                </div>
              </div>
              <div className="mt-6 rounded-xl border border-dashed border-[#CBD5DC] p-10 text-center">
                <ClipboardList className="mx-auto text-[#16B8A6]" size={32} />
                <p className="mt-3 font-semibold">La tabla de captura se construirá aquí</p>
                <p className="mt-1 text-sm text-[#7C8995]">
                  Incluiremos precio, Comisión RK %, Keep Cash % y Concesión %.
                </p>
              </div>
            </section>
          )}

          {section === 'envios' && (
            <section className="rounded-2xl border border-[#E5E9ED] bg-white p-6">
              <h2 className="text-lg font-bold">Mis envíos</h2>
              <div className="mt-6 rounded-xl bg-[#F3F5F7] p-8 text-center">
                <FileClock className="mx-auto text-[#16B8A6]" size={32} />
                <p className="mt-3 font-semibold">Todavía no tienes envíos</p>
                <p className="mt-1 text-sm text-[#7C8995]">
                  Aquí podrás consultar borradores y registros enviados a KeepCash.
                </p>
              </div>
            </section>
          )}

          {section === 'cuenta' && (
            <section className="rounded-2xl border border-[#E5E9ED] bg-white p-6">
              <h2 className="text-lg font-bold">Mi cuenta</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-[#F3F5F7] p-4">
                  <p className="text-xs text-[#7C8995]">Empresa</p>
                  <p className="mt-1 font-bold">RK</p>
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
            <span>Versión de demostración</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
