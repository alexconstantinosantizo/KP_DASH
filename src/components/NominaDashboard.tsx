
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutGrid, Wallet, Users, Calculator, AlertTriangle, FileText,
  Landmark, FileBarChart, Settings, Grid, LogOut, Bell, ChevronDown,
  ChevronRight, Eye, Check, MoreHorizontal, DollarSign, Receipt,
  Send, Menu, X, ArrowUpRight, Clock3, CircleCheck, CircleAlert,
  Sparkles, Search, ShieldCheck, TrendingUp, Building2,
  CircleDollarSign,
} from 'lucide-react';

interface NominaDashboardProps {
  onChangePlatform: () => void;
  onLogout: () => void;
}

const navItems = [
  { id: 'resumen', label: 'Resumen', icon: LayoutGrid },
  { id: 'nominas', label: 'Nóminas', icon: Wallet },
  { id: 'empleados', label: 'Empleados', icon: Users },
  { id: 'percepciones', label: 'Percepciones y deducciones', icon: Calculator },
  { id: 'incidencias', label: 'Incidencias', icon: AlertTriangle, badge: 8 },
  { id: 'recibos', label: 'Recibos de nómina', icon: FileText },
  { id: 'dispersion', label: 'Dispersión bancaria', icon: Landmark },
  { id: 'reportes', label: 'Reportes', icon: FileBarChart },
  { id: 'configuracion', label: 'Configuración', icon: Settings },
];

const departmentDistribution = [
  { name: 'Operaciones', amount: '$462,470', pct: 36, color: 'bg-[#16B8A6]' },
  { name: 'Tecnología', amount: '$308,314', pct: 24, color: 'bg-[#6685E8]' },
  { name: 'Comercial', amount: '$282,621', pct: 22, color: 'bg-[#B18AE8]' },
  { name: 'Finanzas y otros', amount: '$231,235', pct: 18, color: 'bg-[#C5D96B]' },
];

const validations = [
  {
    title: '3 empleados con cuenta bancaria incompleta',
    detail: 'Bloquea la dispersión bancaria',
    action: 'Corregir',
    tone: 'rose',
    icon: Landmark,
  },
  {
    title: '2 incidencias de tiempo extra sin aprobar',
    detail: 'Impacto estimado: $4,850.00',
    action: 'Revisar',
    tone: 'amber',
    icon: Clock3,
  },
  {
    title: '3 variaciones salariales superiores al 15%',
    detail: 'Requieren confirmación antes del cierre',
    action: 'Validar',
    tone: 'blue',
    icon: TrendingUp,
  },
];

const sectionNames: Record<string, string> = {
  resumen: 'Resumen',
  nominas: 'Nóminas',
  empleados: 'Empleados',
  percepciones: 'Percepciones y deducciones',
  incidencias: 'Incidencias',
  recibos: 'Recibos de nómina',
  dispersion: 'Dispersión bancaria',
  reportes: 'Reportes',
  configuracion: 'Configuración',
};

export const NominaDashboard: React.FC<NominaDashboardProps> = ({
  onChangePlatform,
  onLogout,
}) => {
  const [activeNav, setActiveNav] = useState('resumen');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const selectSection = (id: string) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
  };

  const SidebarContent = (
    <>
      <div className="flex h-[78px] items-center gap-3 border-b border-white/10 px-5">
        <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-[#16B8A6] to-[#C8F169] text-[#101C2C] shadow-lg shadow-[#16B8A6]/20">
          <Wallet size={20} strokeWidth={2.5} />
        </div>
        <div>
          <p className="text-[21px] font-extrabold tracking-[-.06em] text-white">
            keepcash<span className="text-[#16B8A6]">.</span>
          </p>
          <p className="-mt-0.5 text-[9px] font-bold tracking-[.2em] text-slate-500">
            BUSINESS SUITE
          </p>
        </div>
      </div>

      <div className="px-4 pt-6">
        <p className="px-3 text-[9px] font-extrabold tracking-[.18em] text-slate-500">
          PLATAFORMA ACTIVA
        </p>
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[#16B8A6]/20 bg-[#16B8A6]/10 p-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#16B8A6]/15 text-[#5DE0D1]">
            <Wallet size={17} />
          </div>
          <div>
            <p className="text-xs font-bold text-white">KeepCash Nómina</p>
            <p className="mt-0.5 text-[10px] text-slate-400">
              Administración de personal
            </p>
          </div>
          <span className="ml-auto h-2 w-2 rounded-full bg-[#C8F169] shadow-[0_0_0_4px_rgba(200,241,105,.12)]" />
        </div>
      </div>

      <nav className="sidebar-scroll flex-1 space-y-1 overflow-y-auto px-3 py-6">
        <p className="mb-3 px-3 text-[9px] font-extrabold tracking-[.18em] text-slate-500">
          GESTIÓN DE NÓMINA
        </p>

        {navItems.map((item) => {
          const Icon = item.icon;
          const selected = activeNav === item.id;

          return (
            <button
              key={item.id}
              onClick={() => selectSection(item.id)}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[11px] font-semibold transition-all ${
                selected
                  ? 'bg-gradient-to-r from-[#16B8A6]/20 to-[#16B8A6]/5 text-white ring-1 ring-inset ring-[#16B8A6]/20'
                  : 'text-slate-400 hover:bg-white/[.06] hover:text-white'
              }`}
            >
              <Icon
                size={16}
                className={
                  selected
                    ? 'text-[#5DE0D1]'
                    : 'text-slate-500 group-hover:text-slate-300'
                }
              />
              <span className="min-w-0 flex-1">{item.label}</span>

              {item.badge && (
                <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[9px] font-extrabold text-rose-300">
                  {item.badge}
                </span>
              )}

              {selected && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#C8F169]" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-white/10 p-4">
        <button
          onClick={onChangePlatform}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[11px] font-semibold text-slate-400 transition hover:bg-white/[.06] hover:text-white"
        >
          <Grid size={16} />
          Cambiar plataforma
        </button>

        <div className="rounded-xl border border-white/10 bg-white/[.04] p-3">
          <div className="flex items-center gap-2">
            <ShieldCheck size={14} className="text-[#C8F169]" />
            <span className="text-[10px] font-bold text-slate-200">
              Entorno de demostración
            </span>
          </div>
          <p className="mt-1 pl-5 text-[9px] leading-4 text-slate-500">
            La información mostrada es ilustrativa.
          </p>
        </div>

        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[11px] font-semibold text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
        >
          <LogOut size={16} />
          Cerrar sesión
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_88%_4%,rgba(22,184,166,.17),transparent_30%),radial-gradient(ellipse_at_5%_78%,rgba(200,241,105,.18),transparent_27%),linear-gradient(135deg,#EAF2F0_0%,#F2F0E9_48%,#E9EFF8_100%)] text-[#142235]">

      {/* SIDEBAR DESKTOP */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[258px] flex-col bg-[#101C2C] text-white shadow-[12px_0_40px_rgba(16,28,44,.12)] lg:flex">
        {SidebarContent}
      </aside>

      {/* MENÚ MÓVIL */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            aria-label="Cerrar menú"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-[#101C2C]/60 backdrop-blur-sm"
          />
          <aside className="relative flex h-full w-[min(86vw,300px)] flex-col bg-[#101C2C] text-white shadow-2xl">
            <button
              aria-label="Cerrar menú"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-5 z-10 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X size={18} />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* CONTENIDO */}
      <div className="min-h-screen lg:pl-[258px]">

        {/* TOPBAR */}
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-white/70 bg-[#F7FAF9]/85 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú"
              className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 lg:hidden"
            >
              <Menu size={18} />
            </button>

            <div>
              <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-400">
                <span>KeepCash</span>
                <ChevronRight size={12} />
                <span className="text-[#168F85]">Nómina</span>
                <ChevronRight size={12} />
                <span className="text-slate-600">
                  {sectionNames[activeNav]}
                </span>
              </div>
              <p className="mt-1 text-xs font-bold text-[#142235]">
                Centro de administración
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 text-[10px] font-medium text-slate-400 xl:flex">
              <Search size={13} />
              Buscar en nómina
              <span className="ml-4 rounded border border-slate-200 px-1.5 py-0.5 text-[9px]">
                ⌘ K
              </span>
            </div>

            <button
              aria-label="Notificaciones"
              className="relative grid h-9 w-9 place-items-center rounded-xl border border-slate-200/80 bg-white text-slate-500 transition hover:text-[#168F85]"
            >
              <Bell size={16} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500 ring-2 ring-white" />
            </button>

            <div className="h-7 w-px bg-slate-200" />

            <button className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-1.5 transition hover:bg-white/70">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#DDF5EF] to-[#C8F169] text-[11px] font-extrabold text-[#176E68]">
                AM
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-[11px] font-bold text-[#142235]">
                  Andrea Morales
                </span>
                <span className="mt-0.5 block text-[9px] text-slate-400">
                  Administradora
                </span>
              </span>
              <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] space-y-6 px-4 py-6 sm:px-7 sm:py-8 lg:px-10">

          {/* HERO */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: .4 }}
            className="relative isolate overflow-hidden rounded-[28px] bg-[linear-gradient(118deg,#101C2C_0%,#173B55_55%,#147F79_100%)] p-6 text-white shadow-[0_22px_55px_rgba(16,28,44,.17)] sm:p-8 lg:p-9"
          >
            <div className="pointer-events-none absolute -right-12 -top-28 h-72 w-72 rounded-full border-[34px] border-[#C8F169]/15" />
            <div className="pointer-events-none absolute right-[18%] top-[-5rem] h-64 w-64 rounded-full bg-[#16B8A6]/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 right-[32%] h-44 w-44 rounded-full bg-[#C8F169]/15 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-7 xl:flex-row xl:items-end">
              <div className="max-w-[720px]">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.08] px-3 py-1.5 text-[9px] font-extrabold tracking-[.16em] text-[#C8F169]">
                  <Sparkles size={12} />
                  CONTROL FINANCIERO
                  <span className="text-white/40">/</span>
                  PERIODO 12
                </div>

                <p className="text-[10px] font-bold tracking-[.16em] text-white/55">
                  16 — 30 JUNIO 2025 · QUINCENA 12
                </p>

                <h1 className="mt-2 text-[34px] font-semibold leading-[1.06] tracking-[-.055em] sm:text-[42px] lg:text-[48px]">
                  Tu nómina, bajo
                  <br className="hidden sm:block" />
                  control y en movimiento
                  <span className="text-[#C8F169]">.</span>
                </h1>

                <p className="mt-4 max-w-[570px] text-xs leading-6 text-slate-200/80 sm:text-sm">
                  Supervisa el avance del periodo, revisa las validaciones y prepara el cierre de nómina desde un solo lugar.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setShowPreview(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-[11px] font-bold text-white backdrop-blur transition hover:bg-white/15"
                >
                  <Eye size={15} />
                  Vista previa
                </button>

                <button
                  onClick={() => selectSection('nominas')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C8F169] px-4 py-3 text-[11px] font-extrabold text-[#101C2C] shadow-lg shadow-black/10 transition hover:bg-[#d8f78b]"
                >
                  <Calculator size={15} />
                  Continuar cálculo
                  <ArrowUpRight size={14} />
                </button>
              </div>
            </div>

            <div className="relative mt-8 grid grid-cols-2 gap-3 border-t border-white/15 pt-5 sm:grid-cols-4">
              <div>
                <p className="text-[9px] font-bold tracking-wider text-white/45">ESTADO DEL PERIODO</p>
                <p className="mt-1.5 flex items-center gap-2 text-xs font-bold text-white">
                  <span className="h-2 w-2 rounded-full bg-[#C8F169]" />
                  En validación
                </p>
              </div>
              <div>
                <p className="text-[9px] font-bold tracking-wider text-white/45">FECHA DE PAGO</p>
                <p className="mt-1.5 text-xs font-bold text-white">30 junio 2025</p>
              </div>
              <div>
                <p className="text-[9px] font-bold tracking-wider text-white/45">COLABORADORES</p>
                <p className="mt-1.5 text-xs font-bold text-white">148 registrados</p>
              </div>
              <div>
                <p className="text-[9px] font-bold tracking-wider text-white/45">AVANCE GENERAL</p>
                <p className="mt-1.5 text-xs font-bold text-[#C8F169]">94% completado</p>
              </div>
            </div>
          </motion.section>

          {/* INDICADORES */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            {[
              {
                label: 'Neto a pagar',
                value: '$1,284,640.80',
                note: '148 empleados incluidos',
                icon: Wallet,
                tint: 'from-[#DDF7F0] to-[#F6FCF9]',
                iconColor: 'text-[#168F85]',
                valueColor: 'text-[#147F79]',
              },
              {
                label: 'Percepciones',
                value: '$1,687,420.00',
                note: 'Sueldos y prestaciones',
                icon: TrendingUp,
                tint: 'from-[#E8EEFF] to-[#F8F9FF]',
                iconColor: 'text-[#5574D8]',
                valueColor: 'text-[#263E83]',
              },
              {
                label: 'Deducciones',
                value: '$402,779.20',
                note: 'ISR, IMSS y otros',
                icon: Calculator,
                tint: 'from-[#F1EAFE] to-[#FBF9FF]',
                iconColor: 'text-[#9568C8]',
                valueColor: 'text-[#68449B]',
              },
              {
                label: 'Costo patronal',
                value: '$318,905.40',
                note: 'Estimado del periodo',
                icon: Building2,
                tint: 'from-[#F4F4DF] to-[#FCFCEF]',
                iconColor: 'text-[#82952C]',
                valueColor: 'text-[#59691B]',
              },
            ].map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: .35, delay: idx * .05 }}
                  className={`rounded-[22px] border border-white/80 bg-gradient-to-br ${card.tint} p-5 shadow-[0_10px_30px_rgba(35,55,75,.045)]`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[11px] font-semibold text-slate-500">{card.label}</p>
                      <p className={`mt-3 text-[22px] font-extrabold tracking-[-.045em] ${card.valueColor}`}>
                        {card.value}
                      </p>
                    </div>
                    <span className={`grid h-10 w-10 place-items-center rounded-2xl bg-white/80 ${card.iconColor}`}>
                      <Icon size={18} />
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <p className="text-[10px] text-slate-400">{card.note}</p>
                    <span className="rounded-full bg-white/70 px-2 py-1 text-[9px] font-bold text-slate-500">DEMO</span>
                  </div>
                </motion.div>
              );
            })}
          </section>

          {/* PROGRESO Y SIGUIENTE PASO */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_.85fr]">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: .35, delay: .08 }}
              className="rounded-[24px] border border-white/90 bg-white/85 p-5 shadow-[0_12px_35px_rgba(35,55,75,.05)] backdrop-blur sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#E4F7F2] text-[#168F85]">
                      <CircleCheck size={16} />
                    </span>
                    <h2 className="text-sm font-extrabold text-[#142235]">Progreso del periodo</h2>
                  </div>
                  <p className="mt-2 text-[10px] text-slate-400">Sigue las etapas del proceso de nómina</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-extrabold tracking-tight text-[#147F79]">
                    94<span className="text-base">%</span>
                  </p>
                  <p className="text-[9px] font-bold tracking-wider text-slate-400">COMPLETADO</p>
                </div>
              </div>

              <div className="mt-6 h-3 overflow-hidden rounded-full bg-[#E9EFED]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: '94%' }}
                  transition={{ duration: .8, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-[#16B8A6] via-[#38C6A5] to-[#C8F169]"
                />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
                {[
                  { label: 'Incidencias', status: 'Listo', done: true },
                  { label: 'Cálculo', status: 'Listo', done: true },
                  { label: 'Validación', status: 'En curso', current: true },
                  { label: 'Timbrado', status: 'Pendiente' },
                  { label: 'Dispersión', status: 'Pendiente' },
                ].map((step, idx) => (
                  <div key={step.label} className="flex items-start gap-2">
                    <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                      step.done
                        ? 'bg-[#DDF7F0] text-[#168F85]'
                        : step.current
                          ? 'bg-[#E8EEFF] text-[#5574D8]'
                          : 'bg-slate-100 text-slate-400'
                    }`}>
                      {step.done ? <Check size={13} /> : <span className="text-[9px] font-extrabold">{idx + 1}</span>}
                    </span>
                    <span>
                      <span className={`block text-[10px] font-bold ${
                        step.current ? 'text-[#4267D5]' : step.done ? 'text-[#168F85]' : 'text-slate-500'
                      }`}>
                        {step.label}
                      </span>
                      <span className="mt-0.5 block text-[9px] text-slate-400">{step.status}</span>
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>

            <div className="rounded-[24px] border border-[#D8E9E4] bg-gradient-to-br from-[#E4F7F1] via-[#F6FBF7] to-[#EDF2FB] p-5 shadow-[0_12px_35px_rgba(35,55,75,.04)] sm:p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-extrabold tracking-[.14em] text-[#168F85]">SIGUIENTE PASO</p>
                  <h2 className="mt-2 text-lg font-extrabold tracking-tight text-[#142235]">Cierra las validaciones</h2>
                  <p className="mt-1 text-[10px] leading-5 text-slate-500">
                    Hay observaciones que deben resolverse antes de continuar.
                  </p>
                </div>
                <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/80 text-[#168F85]">
                  <Sparkles size={18} />
                </span>
              </div>

              <div className="mt-5 flex items-end justify-between">
                <div>
                  <p className="text-4xl font-extrabold tracking-[-.06em] text-[#142235]">08</p>
                  <p className="text-[10px] text-slate-500">validaciones pendientes</p>
                </div>
                <button
                  onClick={() => selectSection('incidencias')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#101C2C] px-3.5 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#173B55]"
                >
                  Revisar ahora <ArrowUpRight size={13} />
                </button>
              </div>
            </div>
          </section>

          {/* VALIDACIONES Y DISTRIBUCIÓN */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.25fr_.9fr]">
            <div className="rounded-[24px] border border-white/90 bg-white/85 p-5 shadow-[0_12px_35px_rgba(35,55,75,.05)] backdrop-blur sm:p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#FFF2DF] text-[#C17A24]">
                      <CircleAlert size={16} />
                    </span>
                    <h2 className="text-sm font-extrabold text-[#142235]">Validaciones pendientes</h2>
                  </div>
                  <p className="mt-2 text-[10px] text-slate-400">
                    Observaciones que requieren atención antes del cierre
                  </p>
                </div>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[9px] font-extrabold text-amber-700">
                  8 POR RESOLVER
                </span>
              </div>

              <div className="space-y-3">
                {validations.map((item) => {
                  const Icon = item.icon;
                  const tone =
                    item.tone === 'rose'
                      ? 'bg-rose-50 text-rose-500 border-rose-100'
                      : item.tone === 'amber'
                        ? 'bg-amber-50 text-amber-600 border-amber-100'
                        : 'bg-blue-50 text-blue-600 border-blue-100';

                  return (
                    <div
                      key={item.title}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-100 bg-white/80 p-3.5 transition hover:border-slate-200 hover:shadow-sm sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3">
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${tone}`}>
                          <Icon size={17} />
                        </span>
                        <div>
                          <p className="text-[11px] font-bold text-slate-800">{item.title}</p>
                          <p className="mt-1 text-[10px] text-slate-400">{item.detail}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => selectSection('incidencias')}
                        className="inline-flex items-center gap-1 self-end text-[10px] font-extrabold text-[#168F85] hover:text-[#101C2C] sm:self-auto"
                      >
                        {item.action}
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[24px] border border-white/90 bg-white/85 p-5 shadow-[0_12px_35px_rgba(35,55,75,.05)] backdrop-blur sm:p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-sm font-extrabold text-[#142235]">Distribución del pago</h2>
                  <p className="mt-1 text-[10px] text-slate-400">Participación por departamento</p>
                </div>
                <button aria-label="Más opciones" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                  <MoreHorizontal size={17} />
                </button>
              </div>

              <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-slate-100">
                {departmentDistribution.map((dept) => (
                  <div key={dept.name} style={{ width: `${dept.pct}%` }} className={dept.color} />
                ))}
              </div>

              <div className="mt-6 space-y-4">
                {departmentDistribution.map((dept, idx) => (
                  <div key={dept.name}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-[10px]">
                      <span className="flex items-center gap-2 font-semibold text-slate-600">
                        <span className={`h-2.5 w-2.5 rounded-full ${dept.color}`} />
                        {dept.name}
                      </span>
                      <span className="font-extrabold text-slate-800">{dept.amount}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${dept.pct}%` }}
                        transition={{ duration: .6, delay: idx * .06 }}
                        className={`h-full rounded-full ${dept.color}`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-2xl bg-gradient-to-r from-[#F0F7F4] to-[#F0F2FB] p-3.5">
                <p className="text-[9px] font-bold tracking-wider text-slate-400">TOTAL DE PERCEPCIONES</p>
                <p className="mt-1 text-xl font-extrabold tracking-tight text-[#142235]">$1,687,420.00</p>
              </div>
            </div>
          </section>

          {/* ÚLTIMO PERIODO */}
          <section className="flex flex-col justify-between gap-4 rounded-[22px] border border-white/90 bg-gradient-to-r from-white/90 via-[#F2FAF7]/90 to-[#F1F3FC]/90 p-5 shadow-[0_10px_30px_rgba(35,55,75,.04)] sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#DDF7F0] text-[#168F85]">
                <CircleDollarSign size={20} />
              </span>
              <div>
                <p className="text-[11px] font-extrabold text-[#142235]">Último periodo pagado</p>
                <p className="mt-1 text-[10px] text-slate-400">
                  Quincena 11 · $1,263,820.40 · 14 jun 2025
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => selectSection('recibos')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[10px] font-bold text-slate-600 transition hover:border-[#16B8A6] hover:text-[#168F85]"
              >
                <Receipt size={14} /> Ver recibos
              </button>
              <button
                onClick={() => selectSection('dispersion')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[10px] font-bold text-slate-600 transition hover:border-[#16B8A6] hover:text-[#168F85]"
              >
                <Send size={14} /> Ver dispersión
              </button>
            </div>
          </section>

          <footer className="flex flex-col gap-1 pb-3 text-[9px] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <span>KeepCash Nómina · Panel de control</span>
            <span>Datos ilustrativos de demostración · No representan operaciones reales</span>
          </footer>
        </main>
      </div>

      {/* MODAL DE VISTA PREVIA */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101C2C]/55 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-title"
            className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E4F7F2] px-2.5 py-1 text-[9px] font-extrabold text-[#168F85]">
                  <Eye size={12} /> VISTA PREVIA
                </span>
                <h2 id="preview-title" className="mt-3 text-lg font-extrabold text-[#142235]">
                  Resumen de nómina
                </h2>
                <p className="mt-1 text-[10px] text-slate-400">Periodo 12 · Junio 2025</p>
              </div>
              <button
                onClick={() => setShowPreview(false)}
                aria-label="Cerrar vista previa"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={17} />
              </button>
            </div>

            <div className="mt-5 space-y-3 rounded-2xl bg-[#F3F7F5] p-4">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">Empleados</span>
                <strong className="text-slate-800">148</strong>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">Percepciones</span>
                <strong className="text-slate-800">$1,687,420.00</strong>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">Deducciones</span>
                <strong className="text-slate-800">$402,779.20</strong>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-[12px]">
                <strong className="text-slate-700">Neto a pagar</strong>
                <strong className="text-[#168F85]">$1,284,640.80</strong>
              </div>
            </div>

            <p className="mt-3 text-[9px] leading-4 text-slate-400">
              Esta vista es únicamente ilustrativa. Los importes no se calculan ni se envían a ningún sistema.
            </p>

            <button
              onClick={() => setShowPreview(false)}
              className="mt-5 w-full rounded-xl bg-[#101C2C] px-4 py-3 text-[11px] font-bold text-white transition hover:bg-[#173B55]"
            >
              Cerrar vista previa
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
