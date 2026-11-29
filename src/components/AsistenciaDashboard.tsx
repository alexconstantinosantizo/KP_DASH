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
  Moon,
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
    iconBg: 'bg-blue-50 text-[#1D63ED]',
  },
  {
    title: 'Presentes',
    value: '119',
    sub: '80.4% del equipo',
    icon: UserCheck,
    iconBg: 'bg-emerald-50 text-emerald-600',
  },
  {
    title: 'Ausentes',
    value: '8',
    sub: '5 con justificación',
    icon: UserX,
    iconBg: 'bg-rose-50 text-rose-500',
  },
  {
    title: 'Con retardo',
    value: '7',
    sub: '-3 vs. ayer',
    icon: Timer,
    iconBg: 'bg-amber-50 text-amber-500',
  },
  {
    title: 'Permiso / descanso',
    value: '9',
    sub: '6.1% del equipo',
    icon: CalendarCheck,
    iconBg: 'bg-purple-50 text-purple-600',
  },
  {
    title: 'Sin registrar',
    value: '5',
    sub: 'Requiere atención',
    icon: HelpCircle,
    iconBg: 'bg-slate-100 text-slate-500',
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

export const AsistenciaDashboard: React.FC<AsistenciaDashboardProps> = ({
  onChangePlatform,
  onLogout,
}) => {
  const [activeNav, setActiveNav] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex text-slate-900">
      {/* Sidebar Oscuro fijo a la altura de la ventana */}
      <aside
        className={`relative h-screen sticky top-0 bg-[#0B1324] text-slate-300 flex flex-col justify-between shrink-0 border-r border-slate-800/80 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {/* Botón circular para colapsar menú */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expandir menú' : 'Colapsar menú'}
          className="hidden lg:flex absolute -right-3 top-14 z-20 w-6 h-6 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-slate-900 items-center justify-center shadow-sm cursor-pointer"
        >
          {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
        </button>

        {/* Parte superior: Logo + Navegación */}
        <div className="flex flex-col min-h-0 flex-1">
          {/* Logo */}
          <div className="h-14 px-4 flex items-center gap-2.5 border-b border-slate-800/70 shrink-0">
            <div className="w-8 h-8 rounded-full bg-white text-[#0B1324] flex items-center justify-center font-extrabold text-base shrink-0">
              K
            </div>
            {!collapsed && (
              <span className="font-bold text-lg tracking-tight text-white">
                keep<span className="text-[#38BDF8]">cash</span>
              </span>
            )}
          </div>

          {/* Navegación principal */}
          <nav className="flex-1 px-2.5 py-2 space-y-0.5 overflow-y-auto sidebar-scroll">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isSelected = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveNav(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#16223B] text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      size={15}
                      className={`shrink-0 ${
                        isSelected ? 'text-[#38BDF8]' : 'text-slate-400'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>

                  {!collapsed && item.dot && isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] shrink-0" />
                  )}
                  {!collapsed && item.badge && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-rose-500 text-white rounded-full shrink-0">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer del Sidebar siempre visible abajo */}
        <div className="p-2.5 border-t border-slate-800/80 space-y-1.5 shrink-0 bg-[#0B1324]">
          <button
            onClick={onChangePlatform}
            title={collapsed ? 'Cambiar plataforma' : undefined}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer"
          >
            <Grid size={15} className="text-slate-400 shrink-0" />
            {!collapsed && <span>Cambiar plataforma</span>}
          </button>

          {!collapsed && (
            <div className="px-3 py-2 rounded-lg bg-[#111C33] border border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[11px] font-semibold text-white">
                  Sistema operativo
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5 pl-4">
                Todos los servicios activos
              </p>
            </div>
          )}

          <button
            onClick={onLogout}
            title={collapsed ? 'Cerrar sesión' : undefined}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-slate-800/50 transition-colors cursor-pointer"
          >
            <LogOut size={15} className="shrink-0" />
            {!collapsed && <span>Cerrar sesión</span>}
          </button>
        </div>
      </aside>

      {/* Área Principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-14 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Control de trabajadores</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-slate-800">Dashboard</span>
          </div>

          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer">
              <Moon size={17} />
            </button>
            <button className="relative p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer">
              <Bell size={17} />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-rose-500" />
            </button>

            <div className="h-6 w-px bg-slate-200" />

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-md bg-[#0EA5E9] text-white text-xs font-bold flex items-center justify-center">
                AM
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-semibold text-slate-800">Andrea Morales</p>
                <p className="text-[11px] text-slate-400">Administradora</p>
              </div>
              <ChevronDown size={14} className="text-slate-400" />
            </div>
          </div>
        </header>

        {/* Contenido del Dashboard */}
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Encabezado y Acciones */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold tracking-wider text-[#1D63ED] uppercase">
                RESUMEN GENERAL
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1 tracking-tight">
                Buenos días, Andrea
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Este es el panorama de asistencia de tu equipo hoy.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-2xs cursor-pointer">
                <Calendar size={14} className="text-slate-400" />
                <span>18 de junio, 2025</span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>
              <button className="inline-flex items-center gap-2 px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors cursor-pointer">
                <Download size={14} />
                <span>Descargar reporte</span>
              </button>
            </div>
          </div>

          {/* 6 Tarjetas KPI */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
            {kpiCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.title}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.04 }}
                  className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center ${card.iconBg}`}
                      >
                        <Icon size={15} />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">
                        {card.title}
                      </span>
                    </div>
                    <MoreHorizontal size={14} className="text-slate-300" />
                  </div>

                  <div className="mt-4">
                    <p className="text-2xl font-bold text-slate-900">{card.value}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{card.sub}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Fila Central: Gráfica Semanal + Anillo de Puntualidad */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Asistencia Semanal */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Asistencia semanal</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Entradas registradas por día</p>
                  <div className="flex items-center gap-2.5 mt-4">
                    <span className="text-2xl font-bold text-slate-900">92.6%</span>
                    <span className="px-2 py-0.5 text-[11px] font-bold bg-emerald-50 text-emerald-600 rounded-full">
                      • +2.4%
                    </span>
                    <span className="text-xs text-slate-400">promedio de asistencia</span>
                  </div>
                </div>

                <button className="inline-flex items-center gap-2 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer">
                  <span>Esta semana</span>
                  <ChevronDown size={13} className="text-slate-400" />
                </button>
              </div>

              {/* Barras */}
              <div className="mt-8 pt-4 border-b border-slate-100 grid grid-cols-7 gap-3 items-end h-44 px-2">
                {weeklyBars.map((bar, idx) => (
                  <div key={bar.day} className="flex flex-col items-center h-full justify-end">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${bar.pct}%` }}
                      transition={{ duration: 0.5, delay: 0.1 + idx * 0.05 }}
                      className="w-full max-w-[38px] bg-[#1D63ED] hover:bg-[#1752C9] rounded-t-md transition-colors"
                      title={`${bar.day}: ${bar.pct}%`}
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-3 px-2 pt-2 text-center">
                {weeklyBars.map((bar) => (
                  <span key={bar.day} className="text-[11px] font-medium text-slate-400">
                    {bar.day}
                  </span>
                ))}
              </div>
            </div>

            {/* Puntualidad (Donut Chart) */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Puntualidad</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Registros del mes</p>
                </div>
                <MoreHorizontal size={16} className="text-slate-400" />
              </div>

              {/* SVG Ring */}
              <div className="relative w-40 h-40 mx-auto my-4 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke="#E2E8F0"
                    strokeWidth="10"
                  />
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke="#1D63ED"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray="251.2"
                    initial={{ strokeDashoffset: 251.2 }}
                    animate={{ strokeDashoffset: 251.2 * (1 - 0.87) }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                </svg>
                <div className="absolute text-center">
                  <p className="text-2xl font-bold text-slate-900">87%</p>
                  <p className="text-[10px] text-slate-400">Puntualidad</p>
                </div>
              </div>

              {/* Leyenda */}
              <div className="space-y-2.5 text-xs pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-500">
                    <span className="w-2 h-2 rounded-full bg-[#1D63ED]" />
                    Puntuales
                  </span>
                  <span className="font-bold text-slate-800">1,986</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-500">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    Retardos
                  </span>
                  <span className="font-bold text-slate-800">186</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-500">
                    <span className="w-2 h-2 rounded-full bg-slate-300" />
                    Incidencias
                  </span>
                  <span className="font-bold text-slate-800">74</span>
                </div>
              </div>
            </div>
          </div>

          {/* Fila Inferior: Actividad Reciente + Requieren Atención */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Actividad reciente */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Actividad reciente</h2>
                  <p className="text-xs text-slate-400">Últimos movimientos biométricos</p>
                </div>
                <button className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D63ED] hover:underline cursor-pointer">
                  <span>Ver historial</span>
                  <ArrowRight size={13} />
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                <div className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#1D63ED] text-white text-xs font-bold flex items-center justify-center">
                      JP
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">Juan Pérez García</p>
                      <p className="text-[11px] text-slate-400">Entrada registrada · 08:02</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-600 rounded-full">
                    Puntual
                  </span>
                </div>

                <div className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#1D63ED] text-white text-xs font-bold flex items-center justify-center">
                      LG
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">Laura González Díaz</p>
                      <p className="text-[11px] text-slate-400">Entrada registrada · 09:12</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-600 rounded-full">
                    Retardo
                  </span>
                </div>
              </div>
            </div>

            {/* Requieren atención */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Requieren atención</h2>
                  <p className="text-xs text-slate-400">Incidencias detectadas hoy</p>
                </div>
                <span className="w-6 h-6 rounded-full bg-rose-50 text-rose-500 text-xs font-bold flex items-center justify-center">
                  6
                </span>
              </div>

              <div className="space-y-3">
                <div className="p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors flex items-center justify-between cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-500 flex items-center justify-center">
                      <Clock size={16} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">3 entradas sin salida</p>
                      <p className="text-[11px] text-slate-400">Del turno vespertino de ayer</p>
                    </div>
                  </div>
                  <ChevronRight size={15} className="text-slate-400" />
                </div>

                <div className="p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors flex items-center justify-between cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center">
                      <AlertTriangle size={16} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">2 ausencias sin justificar</p>
                      <p className="text-[11px] text-slate-400">Requieren revisión</p>
                    </div>
                  </div>
                  <ChevronRight size={15} className="text-slate-400" />
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};