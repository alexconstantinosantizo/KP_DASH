
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutGrid,
  Users,
  UserPlus,
  Fingerprint,
  History,
  Clock,
  AlertTriangle,
  CalendarOff,
  FileBarChart,
  Smartphone,
  Building2,
  ShieldCheck,
  Settings,
  Grid,
  LogOut,
  Bell,
  Calendar,
  Download,
  UserCheck,
  UserX,
  Timer,
  CalendarCheck,
  HelpCircle,
  MoreHorizontal,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Menu,
  X,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  CircleAlert,
  CalendarClock,
  Activity,
} from 'lucide-react';

interface AsistenciaDashboardProps {
  onChangePlatform: () => void;
  onLogout: () => void;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid, dot: true },
  { id: 'trabajadores', label: 'Trabajadores', icon: Users },
  { id: 'registro', label: 'Registro de trabajadores', icon: UserPlus },
  { id: 'biometrico', label: 'Control biométrico', icon: Fingerprint },
  { id: 'historial', label: 'Historial de asistencia', icon: History },
  { id: 'turnos', label: 'Turnos y horarios', icon: Clock },
  { id: 'incidencias', label: 'Incidencias', icon: AlertTriangle, badge: 12 },
  { id: 'permisos', label: 'Permisos y ausencias', icon: CalendarOff },
  { id: 'reportes', label: 'Reportes', icon: FileBarChart },
  { id: 'dispositivos', label: 'Dispositivos biométricos', icon: Smartphone },
  { id: 'puestos', label: 'Puestos y departamentos', icon: Building2 },
  { id: 'auditoria', label: 'Auditoría', icon: ShieldCheck },
  { id: 'configuracion', label: 'Configuración', icon: Settings },
];

const kpiCards = [
  {
    title: 'Trabajadores',
    value: '148',
    sub: '+6 este mes',
    icon: Users,
    gradient: 'from-sky-100/90 to-blue-50/70',
    iconBg: 'bg-sky-500',
    valueColor: 'text-[#173B55]',
    accent: 'bg-sky-500',
  },
  {
    title: 'Presentes',
    value: '119',
    sub: '80.4% del equipo',
    icon: UserCheck,
    gradient: 'from-emerald-100/90 to-teal-50/70',
    iconBg: 'bg-[#16B8A6]',
    valueColor: 'text-emerald-800',
    accent: 'bg-[#16B8A6]',
  },
  {
    title: 'Ausentes',
    value: '8',
    sub: '5 con justificación',
    icon: UserX,
    gradient: 'from-rose-100/90 to-pink-50/70',
    iconBg: 'bg-rose-500',
    valueColor: 'text-rose-800',
    accent: 'bg-rose-500',
  },
  {
    title: 'Con retardo',
    value: '7',
    sub: '-3 vs. ayer',
    icon: Timer,
    gradient: 'from-amber-100/90 to-orange-50/70',
    iconBg: 'bg-amber-500',
    valueColor: 'text-amber-800',
    accent: 'bg-amber-500',
  },
  {
    title: 'Permiso / descanso',
    value: '9',
    sub: '6.1% del equipo',
    icon: CalendarCheck,
    gradient: 'from-violet-100/90 to-purple-50/70',
    iconBg: 'bg-violet-500',
    valueColor: 'text-violet-800',
    accent: 'bg-violet-500',
  },
  {
    title: 'Sin registrar',
    value: '5',
    sub: 'Requiere atención',
    icon: HelpCircle,
    gradient: 'from-slate-200/90 to-slate-100/70',
    iconBg: 'bg-slate-600',
    valueColor: 'text-slate-800',
    accent: 'bg-slate-500',
  },
];

const weeklyBars = [
  { day: 'Lun', pct: 74 },
  { day: 'Mar', pct: 91 },
  { day: 'Mié', pct: 86 },
  { day: 'Jue', pct: 96 },
  { day: 'Vie', pct: 81 },
  { day: 'Sáb', pct: 62 },
  { day: 'Dom', pct: 40 },
];

const recentActivity = [
  {
    initials: 'JP',
    name: 'Juan Pérez García',
    detail: 'Entrada registrada · 08:02',
    status: 'Puntual',
    color: 'bg-sky-500',
    statusColor: 'bg-emerald-100 text-emerald-700',
  },
  {
    initials: 'LG',
    name: 'Laura González Díaz',
    detail: 'Entrada registrada · 09:12',
    status: 'Retardo',
    color: 'bg-violet-500',
    statusColor: 'bg-amber-100 text-amber-700',
  },
  {
    initials: 'CR',
    name: 'Carlos Ramírez Soto',
    detail: 'Salida registrada · 14:05',
    status: 'Salida',
    color: 'bg-teal-600',
    statusColor: 'bg-sky-100 text-sky-700',
  },
];

const SidebarContent = ({
  collapsed,
  activeNav,
  setActiveNav,
  onChangePlatform,
  onLogout,
  onNavigate,
}: {
  collapsed: boolean;
  activeNav: string;
  setActiveNav: (id: string) => void;
  onChangePlatform: () => void;
  onLogout: () => void;
  onNavigate?: () => void;
}) => (
  <>
    <div className="flex flex-col min-h-0 flex-1">
      <div className="h-[76px] px-5 flex items-center gap-3 border-b border-white/10 shrink-0">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#16B8A6] to-[#C8F169] flex items-center justify-center text-[#101C2C] font-black text-xl shadow-lg shadow-teal-900/20 shrink-0">
          K
        </div>
        {!collapsed && (
          <div className="leading-tight">
            <p className="font-extrabold text-xl tracking-tight text-white">
              keep<span className="text-[#16B8A6]">cash</span>
            </p>
            <p className="text-[9px] text-slate-400 uppercase tracking-[0.2em] font-semibold">
              Dynamic platform
            </p>
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="px-5 pt-6 pb-2">
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Gestión de personal
          </p>
        </div>
      )}

        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">        {navItems.map((item) => {
          const Icon = item.icon;
          const selected = activeNav === item.id;

          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveNav(item.id);
                onNavigate?.();
              }}
              title={collapsed ? item.label : undefined}
              className={`group w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-xs font-medium transition-all ${
                selected
                  ? 'bg-gradient-to-r from-[#16B8A6]/25 to-[#16B8A6]/5 text-white border border-[#16B8A6]/20 shadow-lg shadow-black/10'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.06] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  size={17}
                  className={`shrink-0 ${
                    selected
                      ? 'text-[#16B8A6]'
                      : 'text-slate-500 group-hover:text-slate-200'
                  }`}
                />
                {!collapsed && (
                  <span className="truncate">{item.label}</span>
                )}
              </span>

              {!collapsed && item.dot && selected && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#C8F169] shrink-0" />
              )}

              {!collapsed && item.badge && (
                <span className="px-2 py-0.5 text-[10px] font-bold bg-rose-500/20 text-rose-300 rounded-full border border-rose-400/20">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>

    <div className="p-3 border-t border-white/10 space-y-2 shrink-0">
      {!collapsed && (
        <div className="rounded-xl p-3 bg-gradient-to-br from-[#173B55] to-[#101C2C] border border-white/10">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#C8F169] shadow-[0_0_8px_#C8F169]" />
            <span className="text-[11px] font-semibold text-white">
              Sistema operativo
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1 pl-4">
            Servicios disponibles
          </p>
        </div>
      )}

      <button
        onClick={onChangePlatform}
        title={collapsed ? 'Cambiar plataforma' : undefined}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
      >
        <Grid size={17} />
        {!collapsed && <span>Cambiar plataforma</span>}
      </button>

      <button
        onClick={onLogout}
        title={collapsed ? 'Cerrar sesión' : undefined}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
      >
        <LogOut size={17} />
        {!collapsed && <span>Cerrar sesión</span>}
      </button>
    </div>
  </>
);

export const AsistenciaDashboard: React.FC<AsistenciaDashboardProps> = ({
  onChangePlatform,
  onLogout,
}) => {
  const [activeNav, setActiveNav] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [period, setPeriod] = useState('Esta semana');

  const currentSection =
    navItems.find((item) => item.id === activeNav)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen flex text-[#101C2C] bg-[#EAF0EF]">
      {/* Fondo y área principal */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 right-0 w-[600px] h-[600px] rounded-full bg-[#16B8A6]/10 blur-[110px]" />
        <div className="absolute bottom-0 left-1/3 w-[500px] h-[400px] rounded-full bg-[#C8F169]/10 blur-[110px]" />
      </div>

      {/* Sidebar escritorio */}
      <aside
        className={`hidden lg:flex relative z-20 h-screen sticky top-0 bg-[#101C2C] text-slate-300 flex-col shrink-0 border-r border-white/5 transition-all duration-300 ${
          collapsed ? 'w-[82px]' : 'w-[276px]'
        }`}
      >
        <button
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expandir menú' : 'Colapsar menú'}
          className="absolute -right-3 top-[88px] z-30 w-7 h-7 rounded-full bg-[#C8F169] text-[#101C2C] border-2 border-[#101C2C] items-center justify-center shadow-lg hidden lg:flex hover:scale-105 transition-transform"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>

        <SidebarContent
          collapsed={collapsed}
          activeNav={activeNav}
          setActiveNav={setActiveNav}
          onChangePlatform={onChangePlatform}
          onLogout={onLogout}
        />
      </aside>

      {/* Menú móvil */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Cerrar menú"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-[#101C2C]/60 backdrop-blur-sm"
          />
          <aside className="relative w-[290px] max-w-[85vw] h-full bg-[#101C2C] flex flex-col shadow-2xl">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-5 right-4 z-10 text-slate-400 hover:text-white p-2"
              aria-label="Cerrar menú"
            >
              <X size={19} />
            </button>
            <SidebarContent
              collapsed={false}
              activeNav={activeNav}
              setActiveNav={setActiveNav}
              onChangePlatform={onChangePlatform}
              onLogout={onLogout}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Contenido */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="h-[76px] px-4 sm:px-6 lg:px-9 flex items-center justify-between sticky top-0 z-30 bg-[#F3F5F7]/85 backdrop-blur-xl border-b border-white/70">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl bg-white/80 border border-slate-200 text-[#173B55]"
              aria-label="Abrir menú"
            >
              <Menu size={19} />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span className="hidden sm:inline">KeepCash</span>
                <ChevronRight size={12} className="hidden sm:inline" />
                <span>Control de trabajadores</span>
              </div>
              <p className="text-sm font-bold text-[#173B55] truncate">
                {currentSection}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden md:flex items-center gap-2 rounded-full px-3 py-2 bg-white/70 border border-white">
              <span className="w-2 h-2 rounded-full bg-[#16B8A6]" />
              <span className="text-[10px] font-semibold text-slate-500">
                Panel de asistencia
              </span>
            </div>

            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative w-10 h-10 flex items-center justify-center rounded-xl bg-white/80 border border-white text-slate-500 hover:text-[#173B55] hover:shadow-sm transition-all"
                aria-label="Notificaciones"
              >
                <Bell size={17} />
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 border-2 border-white" />
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-12 w-72 rounded-2xl bg-white shadow-xl border border-slate-100 p-4 z-50">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-bold text-[#173B55]">
                      Notificaciones
                    </p>
                    <span className="text-[10px] text-slate-400">Demo</span>
                  </div>
                  <div className="flex gap-3 py-3 border-t border-slate-100">
                    <CircleAlert size={17} className="text-amber-500 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        Incidencias pendientes
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Hay registros que necesitan revisión
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3 py-3 border-t border-slate-100">
                    <CheckCircle2 size={17} className="text-emerald-500 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        Sistema disponible
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Los servicios están activos
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="h-8 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#173B55] to-[#16B8A6] text-white text-xs font-bold flex items-center justify-center shadow-md">
                AM
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-bold text-[#173B55]">
                  Andrea Morales
                </p>
                <p className="text-[10px] text-slate-400">Administradora</p>
              </div>
              <ChevronDown size={14} className="text-slate-400 hidden sm:block" />
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-9 space-y-6 lg:space-y-7">
          {/* Hero */}
          <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#101C2C] via-[#173B55] to-[#145B63] p-6 sm:p-8 lg:p-9 text-white shadow-xl shadow-[#173B55]/10">
            <div className="absolute -right-12 -top-28 w-80 h-80 rounded-full border-[42px] border-[#16B8A6]/10" />
            <div className="absolute right-32 -bottom-36 w-72 h-72 rounded-full bg-[#16B8A6]/15 blur-3xl" />
            <div className="absolute right-10 bottom-0 w-44 h-44 bg-[#C8F169]/10 blur-3xl rounded-full" />

            <div className="relative flex flex-col xl:flex-row xl:items-end justify-between gap-7">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 bg-white/10 border border-white/10 text-[#C8F169] text-[10px] font-bold tracking-[0.16em] uppercase">
                  <Sparkles size={13} />
                  Control de asistencia
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight mt-4 leading-tight">
                  Buenos días, Andrea
                  <span className="text-[#C8F169]">.</span>
                </h1>

                <p className="text-sm text-slate-300 mt-3 max-w-xl leading-relaxed">
                  Este es el panorama de asistencia de tu equipo. Consulta
                  registros, identifica incidencias y mantén todo bajo control.
                </p>

                <div className="flex flex-wrap items-center gap-3 mt-6">
                  <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/10 px-3 py-2">
                    <Activity size={15} className="text-[#16B8A6]" />
                    <span className="text-[11px] font-medium text-slate-200">
                      Operación en seguimiento
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/10 px-3 py-2">
                    <Users size={15} className="text-[#C8F169]" />
                    <span className="text-[11px] font-medium text-slate-200">
                      148 trabajadores
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button className="inline-flex items-center gap-2 px-4 py-3 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl text-xs font-semibold text-white transition-colors">
                  <Calendar size={15} className="text-[#C8F169]" />
                  18 de junio, 2025
                  <ChevronDown size={14} className="text-slate-300" />
                </button>
                <button className="inline-flex items-center gap-2 px-4 py-3 bg-[#C8F169] hover:bg-[#d7fa88] text-[#101C2C] rounded-xl text-xs font-bold shadow-lg shadow-black/10 transition-colors">
                  <Download size={15} />
                  Descargar reporte
                </button>
              </div>
            </div>
          </section>

          {/* KPI */}
          <section>
            <div className="flex items-center justify-between mb-4 px-1">
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] text-[#16A99B] uppercase">
                  Indicadores principales
                </p>
                <h2 className="text-lg font-extrabold text-[#173B55] mt-1">
                  Resumen de hoy
                </h2>
              </div>
              <span className="text-[10px] font-semibold text-slate-400 bg-white/70 border border-white px-3 py-1.5 rounded-full">
                Datos de demostración
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-3 sm:gap-4">
              {kpiCards.map((card, idx) => {
                const Icon = card.icon;

                return (
                  <motion.div
                    key={card.title}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: idx * 0.05 }}
                    className={`relative overflow-hidden rounded-2xl border border-white/80 bg-gradient-to-br ${card.gradient} p-4 sm:p-5 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300`}
                  >
                    <div className="absolute -right-7 -top-8 w-24 h-24 rounded-full bg-white/30" />
                    <div className="relative flex items-center justify-between gap-2">
                      <div className={`w-9 h-9 rounded-xl ${card.iconBg} text-white flex items-center justify-center shadow-md`}>
                        <Icon size={17} />
                      </div>
                      <MoreHorizontal size={17} className="text-slate-400/70" />
                    </div>

                    <div className="relative mt-5">
                      <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 leading-tight min-h-7">
                        {card.title}
                      </p>
                      <p className={`text-3xl sm:text-[34px] font-extrabold tracking-tight ${card.valueColor}`}>
                        {card.value}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1 font-medium">
                        {card.sub}
                      </p>
                    </div>
                    <div className={`absolute bottom-0 left-0 right-0 h-1 ${card.accent} opacity-70`} />
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* Gráficas */}
          <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            {/* Asistencia semanal */}
            <div className="xl:col-span-2 rounded-[24px] bg-white/85 backdrop-blur-sm border border-white shadow-sm p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
                      <TrendingUp size={16} />
                    </div>
                    <h2 className="text-sm font-extrabold text-[#173B55]">
                      Asistencia semanal
                    </h2>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">
                    Entradas registradas por día
                  </p>
                </div>

                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="text-[11px] font-semibold text-slate-600 bg-[#F3F7F6] border border-slate-100 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-[#16B8A6]/30"
                >
                  <option>Esta semana</option>
                  <option>Semana anterior</option>
                  <option>Últimos 30 días</option>
                </select>
              </div>

              <div className="flex items-end gap-3 mt-6">
                <p className="text-4xl font-extrabold tracking-tight text-[#173B55]">
                  92.6%
                </p>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold mb-1">
                  <TrendingUp size={12} />
                  +2.4%
                </span>
                <span className="text-[10px] text-slate-400 mb-1">
                  promedio de asistencia
                </span>
              </div>

              <div className="mt-7 h-48 grid grid-cols-7 gap-2 sm:gap-4 items-end px-1">
                {weeklyBars.map((bar, idx) => (
                  <div
                    key={bar.day}
                    className="h-full flex flex-col items-center justify-end gap-2"
                  >
                    <span className="text-[9px] sm:text-[10px] font-bold text-slate-400">
                      {bar.pct}%
                    </span>
                    <div className="relative w-full max-w-[48px] h-[78%] flex items-end rounded-t-xl bg-slate-100 overflow-hidden">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${bar.pct}%` }}
                        transition={{
                          duration: 0.65,
                          delay: 0.12 + idx * 0.06,
                          ease: 'easeOut',
                        }}
                        className={`w-full rounded-t-xl ${
                          idx === 3
                            ? 'bg-gradient-to-t from-[#119D91] to-[#64D7B9]'
                            : 'bg-gradient-to-t from-[#173B55] to-[#16B8A6]'
                        }`}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {bar.day}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] text-slate-400">
                  Comparativo de registros por día
                </span>
                <span className="inline-flex items-center gap-2 text-[10px] font-semibold text-[#16A99B]">
                  <span className="w-2 h-2 rounded-full bg-[#16B8A6]" />
                  Nivel de asistencia
                </span>
              </div>
            </div>

            {/* Puntualidad */}
            <div className="rounded-[24px] bg-gradient-to-br from-[#E4F5EF] via-white to-[#E8F0F8] border border-white shadow-sm p-5 sm:p-7 flex flex-col">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#16A99B]">
                    Indicador mensual
                  </p>
                  <h2 className="text-sm font-extrabold text-[#173B55] mt-1">
                    Puntualidad
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Registros del mes
                  </p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-white text-[#16A99B] flex items-center justify-center shadow-sm">
                  <Timer size={17} />
                </div>
              </div>

              <div className="relative w-44 h-44 mx-auto my-5 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="39"
                    fill="none"
                    stroke="#DCE8E6"
                    strokeWidth="10"
                  />
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="39"
                    fill="none"
                    stroke="#16B8A6"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray="245.04"
                    initial={{ strokeDashoffset: 245.04 }}
                    animate={{ strokeDashoffset: 245.04 * (1 - 0.87) }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                  />
                </svg>
                <div className="absolute text-center">
                  <p className="text-[38px] font-extrabold tracking-tight text-[#173B55]">
                    87%
                  </p>
                  <p className="text-[10px] font-semibold text-slate-400">
                    Puntualidad
                  </p>
                </div>
              </div>

              <div className="space-y-3 mt-auto pt-4 border-t border-white">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#16B8A6]" />
                    Puntuales
                  </span>
                  <span className="text-xs font-extrabold text-[#173B55]">
                    1,986
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    Retardos
                  </span>
                  <span className="text-xs font-extrabold text-[#173B55]">
                    186
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                    Incidencias
                  </span>
                  <span className="text-xs font-extrabold text-[#173B55]">
                    74
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Actividad e incidencias */}
          <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {/* Actividad reciente */}
            <div className="rounded-[24px] bg-white/85 backdrop-blur-sm border border-white shadow-sm p-5 sm:p-7">
              <div className="flex items-center justify-between gap-3 mb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
                      <Fingerprint size={16} />
                    </div>
                    <h2 className="text-sm font-extrabold text-[#173B55]">
                      Actividad reciente
                    </h2>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">
                    Últimos movimientos biométricos
                  </p>
                </div>
                <button
                  onClick={() => setActiveNav('historial')}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#149F94] hover:text-[#173B55] transition-colors"
                >
                  Ver historial
                  <ArrowRight size={13} />
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {recentActivity.map((person) => (
                  <div
                    key={person.initials}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-10 h-10 rounded-xl ${person.color} text-white text-[11px] font-extrabold flex items-center justify-center shadow-sm shrink-0`}>
                        {person.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-700 truncate">
                          {person.name}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1">
                          {person.detail}
                        </p>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full shrink-0 ${person.statusColor}`}>
                      {person.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 rounded-xl bg-[#F0F8F6] p-3 flex items-center gap-2">
                <CheckCircle2 size={15} className="text-[#16A99B]" />
                <p className="text-[10px] text-slate-500">
                  Los movimientos mostrados son registros de demostración.
                </p>
              </div>
            </div>

            {/* Requieren atención */}
            <div className="rounded-[24px] bg-white/85 backdrop-blur-sm border border-white shadow-sm p-5 sm:p-7">
              <div className="flex items-center justify-between gap-3 mb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-500 flex items-center justify-center">
                      <AlertTriangle size={16} />
                    </div>
                    <h2 className="text-sm font-extrabold text-[#173B55]">
                      Requieren atención
                    </h2>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">
                    Incidencias detectadas hoy
                  </p>
                </div>
                <span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 text-xs font-extrabold flex items-center justify-center">
                  6
                </span>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => setActiveNav('incidencias')}
                  className="w-full text-left p-4 rounded-2xl border border-amber-100 bg-gradient-to-r from-amber-50 to-white hover:shadow-md transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                      <Clock size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-slate-700">
                        3 entradas sin salida
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Del turno vespertino de ayer
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={17} className="text-slate-400 group-hover:text-amber-600 transition-colors" />
                </button>

                <button
                  onClick={() => setActiveNav('incidencias')}
                  className="w-full text-left p-4 rounded-2xl border border-rose-100 bg-gradient-to-r from-rose-50 to-white hover:shadow-md transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                      <UserX size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-slate-700">
                        2 ausencias sin justificar
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Requieren revisión
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={17} className="text-slate-400 group-hover:text-rose-600 transition-colors" />
                </button>

                <button
                  onClick={() => setActiveNav('turnos')}
                  className="w-full text-left p-4 rounded-2xl border border-sky-100 bg-gradient-to-r from-sky-50 to-white hover:shadow-md transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                      <CalendarClock size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-slate-700">
                        1 ajuste de horario pendiente
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Validación de turno
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={17} className="text-slate-400 group-hover:text-sky-600 transition-colors" />
                </button>
              </div>

              <button
                onClick={() => setActiveNav('incidencias')}
                className="w-full mt-4 py-3 rounded-xl bg-[#173B55] hover:bg-[#214d68] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                Revisar incidencias
                <ArrowRight size={14} />
              </button>
            </div>
          </section>

          {/* Footer */}
          <footer className="flex flex-col sm:flex-row items-center justify-between gap-2 px-1 pt-1 pb-3">
            <div className="flex items-center gap-2 text-[10px] text-slate-400">
              <span className="w-2 h-2 rounded-full bg-[#16B8A6]" />
              KeepCash Dynamic · Control de trabajadores
            </div>
            <p className="text-[10px] text-slate-400">
              Interfaz de demostración · Datos ilustrativos
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
};
