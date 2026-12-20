import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight, BarChart3, Bell, ChevronRight, CircleHelp, Command,
  LogOut, Search, Settings2, Store, Users, Wallet, Zap,
} from 'lucide-react';

const logo = new URL('../assets/KCCORTO.PNG', import.meta.url).href;

interface PlatformHubProps {
  onLogout: () => void;
  onSelectPlatform: (
  platform: 'asistencia' | 'nomina' | 'concesiones' | 'proveedor'
) => void;
}

const platforms = [
  {
    id: 'asistencia' as const,
    eyebrow: 'PERSONAL Y OPERACIONES',
    title: 'Control de trabajadores',
    description: 'Administra equipos, asistencia, turnos, incidencias y dispositivos biométricos.',
    metric: '148',
    metricLabel: 'trabajadores registrados',
    icon: Users,
    accent: '#16B8A6',
    tint: '#E8F8F5',
    status: 'PRÓXIMAMENTE',
    disabled: true,
  },
  {
    id: 'nomina' as const,
    eyebrow: 'FINANZAS Y COMPENSACIÓN',
    title: 'KeepCash Nómina',
    description: 'Gestiona periodos, incidencias, cálculos, recibos y procesos de dispersión.',
    metric: '94%',
    metricLabel: 'del periodo calculado',
    icon: Wallet,
    accent: '#4267D5',
    tint: '#EEF2FF',
    status: 'PRÓXIMAMENTE',
    disabled: true,
  },

  {
    id: 'concesiones' as const,
    eyebrow: 'EVENTOS Y PUNTOS DE VENTA',
    title: 'KeepCash Concesiones',
    description: 'Administra estadios, eventos, empresas proveedoras, concesiones y productos para su configuración POS.',
    metric: '01',
    metricLabel: 'evento de demostración',
    icon: Store,
    accent: '#16B8A6',
    tint: '#E8F8F5',
    status: 'DISPONIBLE',
    disabled: false,
  },


  {
    id: 'proveedor' as const,
    eyebrow: 'PORTAL EXCLUSIVO PARA PROVEEDORES',
    title: 'Portal de proveedores',
    description: 'Entra al espacio de cualquier proveedor activo para preparar, guardar y enviar concesiones en su nombre.',
    metric: 'MULTI',
    metricLabel: 'proveedores disponibles',
    icon: Store,
    accent: '#087F75',
    tint: '#DDF7EF',
    status: 'ACCESO ADMIN',
    disabled: false,
  },
];



export const PlatformHub: React.FC<PlatformHubProps> = ({ onSelectPlatform, onLogout }) => {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_85%_8%,rgba(22,184,166,.16),transparent_32%),radial-gradient(ellipse_at_8%_70%,rgba(200,241,105,.16),transparent_28%),linear-gradient(135deg,#EAF2F0_0%,#F1F0E9_48%,#E9EFF8_100%)] text-[#142235]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col bg-[#101C2C] text-white lg:flex">
        <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-6">
          <img src={logo} alt="KeepCash" className="h-10 w-10 rounded-xl object-contain" />
          <span className="text-[21px] font-extrabold tracking-[-.06em]">keepcash<span className="text-[#16B8A6]">.</span></span>
        </div>
        <div className="px-5 pt-8">
          <p className="px-3 text-[9px] font-extrabold tracking-[.18em] text-slate-500">ESPACIO DE TRABAJO</p>
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#16B8A6]/20 bg-[#16B8A6]/10 px-3 py-3 text-sm font-semibold text-white">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#16B8A6]/15 text-[#5DE0D1]"><Command size={16} /></span>
            Centro de plataformas
          </div>
        </div>
        <div className="mt-auto border-t border-white/10 p-5">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/[.06] p-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-[#C8F169] text-xs font-extrabold text-[#101C2C]">AM</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">Andrea Morales</p>
              <p className="mt-0.5 text-[10px] text-slate-400">Administradora</p>
            </div>
            <Settings2 size={15} className="text-slate-500" />
          </div>
          <button onClick={onLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-400 transition hover:bg-white/[.06] hover:text-white">
            <LogOut size={15} /> Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-10 flex h-[76px] items-center justify-between border-b border-[#E3E8ED] bg-white/90 px-5 backdrop-blur-xl sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <img src={logo} alt="KeepCash" className="h-9 w-9 rounded-xl object-contain lg:hidden" />
            <div>
              <p className="text-[10px] font-bold tracking-[.14em] text-slate-400">KEEP CASH BUSINESS SUITE</p>
              <p className="mt-0.5 text-sm font-bold text-[#142235]">Centro de plataformas</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button aria-label="Buscar" className="kc-focus hidden h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 sm:grid"><Search size={17} /></button>
            <button aria-label="Notificaciones" className="kc-focus relative grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50"><Bell size={17} /><span className="absolute right-[9px] top-[8px] h-1.5 w-1.5 rounded-full bg-[#16B8A6]" /></button>
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />
            <div className="hidden text-right sm:block"><p className="text-xs font-bold text-[#142235]">Andrea Morales</p><p className="text-[10px] text-slate-400">Administradora</p></div>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-[#DDF5EF] text-xs font-extrabold text-[#167D73]">AM</div>
          </div>
        </header>

        <main className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 sm:py-10 lg:px-10">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .4 }}
            className="relative isolate overflow-hidden rounded-[26px] bg-[linear-gradient(118deg,#101C2C_0%,#173B55_56%,#147F79_100%)] px-6 py-8 text-white shadow-[0_20px_55px_rgba(16,28,44,.18)] sm:px-9 sm:py-10">
            <div className="pointer-events-none absolute -right-12 -top-28 h-72 w-72 rounded-full border-[34px] border-[#C8F169]/15" />
            <div className="pointer-events-none absolute right-[16%] top-[-5rem] h-64 w-64 rounded-full bg-[#16B8A6]/20 blur-3xl" />
            <div className="pointer-events-none absolute bottom-[-6rem] right-[30%] h-40 w-40 rounded-full bg-[#C8F169]/15 blur-3xl" />
            <div className="relative flex flex-col justify-between gap-7 xl:flex-row xl:items-end">
              <div className="max-w-[720px]">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.08] px-3 py-1.5 text-[9px] font-extrabold tracking-[.16em] text-[#C8F169]">
                  <Zap size={12} /> TU OPERACIÓN, CONECTADA <span className="text-white/40">/</span> PANEL PRINCIPAL
                </div>
                <h1 className="text-[34px] font-semibold leading-[1.08] tracking-[-.055em] text-white sm:text-[46px]">¿Qué vamos a poner<br className="hidden sm:block" /> en marcha hoy?</h1>
                <p className="mt-3 max-w-[570px] text-sm leading-6 text-slate-200/80">Accede a tus plataformas y mantén cada área de la operación avanzando desde un mismo lugar.</p>
              </div>
              <div className="flex w-fit items-center gap-2 rounded-xl border border-white/15 bg-white/[.09] px-3.5 py-2.5 text-xs font-semibold text-white/90 backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-[#C8F169] shadow-[0_0_0_4px_rgba(200,241,105,.15)]" />
                Espacio de trabajo activo
              </div>
            </div>
          </motion.div>

          <div className="mt-9 grid grid-cols-1 gap-5 xl:grid-cols-2">
            {[...platforms].sort((a, b) => Number(a.disabled) - Number(b.disabled)).map((platform, index) => {
              const Icon = platform.icon;
              return (
                <motion.button key={platform.id} type="button" onClick={() => { if (!platform.disabled) onSelectPlatform(platform.id); }} disabled={platform.disabled}
                  initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .4, delay: .08 * index }}
                  whileHover={{ y: -4 }} whileTap={{ scale: .99 }}
                  className={`kc-focus group relative flex min-h-[310px] flex-col overflow-hidden rounded-[22px] border p-6 text-left shadow-[0_12px_34px_rgba(16,28,44,.07)] transition-all hover:-translate-y-1 hover:shadow-[0_20px_46px_rgba(16,28,44,.12)] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0 sm:p-8 ${platform.id === "asistencia" ? "border-[#BDE9DF] bg-[linear-gradient(145deg,#FFFFFF_0%,#EFFBF7_58%,#DFF5EC_100%)]" : "border-[#C9D5F5] bg-[linear-gradient(145deg,#FFFFFF_0%,#F2F4FF_58%,#E5EAFE_100%)]"}`}>
                  <div className="absolute -right-10 -top-12 h-52 w-52 rounded-full opacity-[.10] blur-2xl transition-opacity group-hover:opacity-[.20]" style={{ background: platform.accent }} /><div className="absolute bottom-0 left-0 h-1 w-full opacity-80" style={{ background: `linear-gradient(90deg, ${platform.accent}, transparent 78%)` }} />
                  <div className="relative flex w-full items-start justify-between">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ background: platform.tint, color: platform.accent }}><Icon size={23} /></span>
                    <span className="rounded-full border px-3 py-1.5 text-[9px] font-extrabold tracking-[.12em]" style={{ color: platform.accent, borderColor: `${platform.accent}33`, background: platform.tint }}>{platform.status}</span>
                  </div>
                  <div className="relative mt-8">
                    <p className="text-[9px] font-extrabold tracking-[.17em] text-slate-400">{platform.eyebrow}</p>
                    <h2 className="mt-2 text-[23px] font-semibold tracking-[-.04em] text-[#101C2C] sm:text-[26px]">{platform.title}</h2>
                    <p className="mt-2 max-w-[440px] text-sm leading-6 text-slate-500">{platform.description}</p>
                  </div>
                  <div className="relative mt-auto flex w-full items-end justify-between border-t border-slate-100 pt-6">
                    <div><p className="text-[26px] font-semibold tracking-[-.05em] text-[#101C2C]">{platform.metric}</p><p className="mt-0.5 text-[11px] text-slate-400">{platform.metricLabel}</p></div>
                    <span className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white transition group-hover:gap-3" style={{ background: '#101C2C' }}>{platform.disabled ? 'Próximamente 🔒' : 'Abrir plataforma'} {!platform.disabled && <ArrowUpRight size={15} />}</span>
                  </div>
                </motion.button>
              );
            })}
          </div>

          <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .22, duration: .4 }}
            className="mt-5 flex flex-col gap-5 rounded-[20px] border border-[#D5D9EE] bg-[linear-gradient(110deg,rgba(238,242,255,.95),rgba(249,247,255,.92),rgba(255,255,255,.72))] p-6 shadow-[0_8px_24px_rgba(74,85,150,.05)] sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#EEF2FF] text-[#6678C9]"><BarChart3 size={21} /></span>
              <div><div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-semibold text-[#344256]">Inteligencia de negocio</h3><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-extrabold tracking-wider text-slate-400">EN DESARROLLO</span></div><p className="mt-1 text-xs leading-5 text-slate-400">Indicadores consolidados para visualizar el rendimiento de la operación.</p></div>
            </div>
            <span className="flex items-center gap-2 text-xs font-semibold text-slate-400">Próximamente <ChevronRight size={15} /></span>
          </motion.section>

          <footer className="mt-10 flex flex-col gap-3 border-t border-[#CBD8D6] pt-5 text-[10px] font-medium text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <span>KeepCash Business Suite · Un solo espacio, múltiples operaciones.</span>
            <span className="inline-flex items-center gap-1.5"><CircleHelp size={13} /> Centro de ayuda y soporte</span>
          </footer>
        </main>
      </div>
    </div>
  );
};
