import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutGrid,
  Wallet,
  Users,
  Calculator,
  AlertTriangle,
  FileText,
  Landmark,
  FileBarChart,
  Settings,
  Grid,
  LogOut,
  Moon,
  Bell,
  ChevronDown,
  ChevronRight,
  Eye,
  Check,
  MoreHorizontal,
  DollarSign,
  Receipt,
  Send,
} from 'lucide-react';

interface NominaDashboardProps {
  onChangePlatform: () => void;
  onLogout: () => void;
}

const navItems = [
  { id: 'resumen', label: 'Resumen', icon: LayoutGrid, dot: true },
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
  { name: 'Operaciones', amount: '$462,470', pct: 36 },
  { name: 'Tecnología', amount: '$308,314', pct: 24 },
  { name: 'Comercial', amount: '$282,621', pct: 22 },
  { name: 'Finanzas y otros', amount: '$231,235', pct: 18 },
];

export const NominaDashboard: React.FC<NominaDashboardProps> = ({
  onChangePlatform,
  onLogout,
}) => {
  const [activeNav, setActiveNav] = useState('resumen');

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex text-slate-900">
      {/* Sidebar Oscuro */}
      <aside className="w-64 bg-[#0B1324] text-slate-300 flex flex-col justify-between shrink-0 border-r border-slate-800/80">
        <div>
          {/* Logo */}
          <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-800/70">
            <div className="w-8 h-8 rounded-full bg-white text-[#0B1324] flex items-center justify-center font-extrabold text-base">
              K
            </div>
            <span className="font-bold text-lg tracking-tight text-white">
              keep<span className="text-[#38BDF8]">cash</span>
            </span>
          </div>

          {/* Indicador de Plataforma Activa */}
          <div className="px-3 pt-4 pb-2">
            <div className="p-2.5 rounded-xl bg-[#111C33] border border-slate-800/90 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#0D9488]/20 text-[#2DD4BF] flex items-center justify-center shrink-0">
                <Wallet size={16} />
              </div>
              <div className="leading-tight">
                <p className="text-[9px] font-bold tracking-wider text-slate-400 uppercase">
                  PLATAFORMA
                </p>
                <p className="text-xs font-bold text-white">Nómina</p>
              </div>
            </div>
          </div>

          {/* Navegación principal */}
          <nav className="p-3 space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isSelected = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#16223B] text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      size={16}
                      className={isSelected ? 'text-[#2DD4BF]' : 'text-slate-400'}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.dot && isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF]" />
                  )}
                  {item.badge && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-rose-500 text-white rounded-full">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer del Sidebar */}
        <div className="p-3 border-t border-slate-800/80 space-y-1">
          <button
            onClick={onChangePlatform}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer"
          >
            <Grid size={16} className="text-slate-400" />
            <span>Cambiar plataforma</span>
          </button>

          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-slate-800/50 transition-colors cursor-pointer"
          >
            <LogOut size={16} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Área Principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Nómina</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-slate-800">Resumen</span>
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

        {/* Contenido Principal */}
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Encabezado y Botones de Acción */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold tracking-wider text-[#0D9488] uppercase">
                PERIODO 12 · JUNIO 2025
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1 tracking-tight">
                Nómina quincenal
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Del 16 al 30 de junio · Pago programado para el 30 de junio.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors cursor-pointer">
                <Eye size={14} className="text-slate-500" />
                <span>Vista previa</span>
              </button>
              <button className="inline-flex items-center gap-2 px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors cursor-pointer">
                <Calculator size={14} />
                <span>Continuar cálculo</span>
              </button>
            </div>
          </div>

          {/* Tarjeta 1: Progreso del Periodo */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-700">
                Progreso del periodo
              </span>
              <span className="text-sm font-bold text-slate-900">94%</span>
            </div>

            {/* Barra de progreso animada */}
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden flex items-center">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '94%' }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="h-full bg-[#0D9488] rounded-full"
              />
            </div>

            {/* 5 Etapas */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 text-[11px] font-semibold">
              <div className="flex items-center gap-1.5 text-[#0D9488]">
                <Check size={13} strokeWidth={2.5} />
                <span>Incidencias</span>
              </div>
              <div className="flex items-center gap-1.5 text-[#0D9488] sm:justify-center">
                <Check size={13} strokeWidth={2.5} />
                <span>Cálculo</span>
              </div>
              <div className="flex items-center gap-1.5 text-[#1D63ED] sm:justify-center">
                <span>3 Validación</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-400 sm:justify-end">
                <span>4 Timbrado</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-400 sm:justify-end">
                <span>5 Dispersión</span>
              </div>
            </div>
          </motion.div>

          {/* Tarjeta 2: Resumen Financiero (4 columnas) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.06 }}
            className="bg-white rounded-xl border border-slate-200/80 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100"
          >
            <div className="p-6">
              <p className="text-xs font-medium text-slate-500">Neto a pagar</p>
              <p className="text-2xl font-bold text-[#0D9488] mt-2 tracking-tight">
                $1,284,640.80
              </p>
              <p className="text-[11px] text-slate-400 mt-1.5">148 empleados</p>
            </div>

            <div className="p-6">
              <p className="text-xs font-medium text-slate-500">Percepciones</p>
              <p className="text-2xl font-bold text-slate-900 mt-2 tracking-tight">
                $1,687,420.00
              </p>
              <p className="text-[11px] text-slate-400 mt-1.5">Sueldos y prestaciones</p>
            </div>

            <div className="p-6">
              <p className="text-xs font-medium text-slate-500">Deducciones</p>
              <p className="text-2xl font-bold text-slate-900 mt-2 tracking-tight">
                $402,779.20
              </p>
              <p className="text-[11px] text-slate-400 mt-1.5">ISR, IMSS y otros</p>
            </div>

            <div className="p-6">
              <p className="text-xs font-medium text-slate-500">Costo patronal</p>
              <p className="text-2xl font-bold text-slate-900 mt-2 tracking-tight">
                $318,905.40
              </p>
              <p className="text-[11px] text-slate-400 mt-1.5">Estimado del periodo</p>
            </div>
          </motion.div>

          {/* Fila Media: Validaciones Pendientes + Distribución del Pago */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Validaciones pendientes (2/3 ancho) */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs">
              <div className="flex items-start justify-between mb-5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Validaciones pendientes
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Resuelve estas observaciones antes de timbrar
                  </p>
                </div>
                <span className="px-2.5 py-1 text-[11px] font-bold bg-amber-50 text-amber-600 rounded-full">
                  • 8 pendientes
                </span>
              </div>

              <div className="space-y-3">
                {/* Alerta 1 */}
                <div className="p-3.5 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50/60 transition-all flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                      <AlertTriangle size={17} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        3 empleados con cuenta bancaria incompleta
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Bloquea la dispersión
                      </p>
                    </div>
                  </div>
                  <button className="inline-flex items-center gap-1 text-xs font-bold text-[#1D63ED] hover:underline shrink-0 cursor-pointer">
                    <span>Corregir</span>
                    <ChevronRight size={14} />
                  </button>
                </div>

                {/* Alerta 2 */}
                <div className="p-3.5 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50/60 transition-all flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                      <AlertTriangle size={17} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        2 incidencias de tiempo extra sin aprobar
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Impacto estimado: $4,850.00
                      </p>
                    </div>
                  </div>
                  <button className="inline-flex items-center gap-1 text-xs font-bold text-[#1D63ED] hover:underline shrink-0 cursor-pointer">
                    <span>Revisar</span>
                    <ChevronRight size={14} />
                  </button>
                </div>

                {/* Alerta 3 */}
                <div className="p-3.5 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50/60 transition-all flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#1D63ED] flex items-center justify-center shrink-0">
                      <AlertTriangle size={17} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        3 variaciones salariales superiores al 15%
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Requieren confirmación
                      </p>
                    </div>
                  </div>
                  <button className="inline-flex items-center gap-1 text-xs font-bold text-[#1D63ED] hover:underline shrink-0 cursor-pointer">
                    <span>Validar</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Distribución del pago (1/3 ancho) */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs flex flex-col justify-between">
              <div className="flex items-start justify-between mb-5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Distribución del pago
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">Por departamento</p>
                </div>
                <MoreHorizontal size={16} className="text-slate-400" />
              </div>

              <div className="space-y-4">
                {departmentDistribution.map((dept, idx) => (
                  <div key={dept.name}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-600">{dept.name}</span>
                      <span className="font-bold text-slate-900">{dept.amount}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${dept.pct * 2.2}%` }}
                          transition={{ duration: 0.6, delay: 0.1 + idx * 0.06 }}
                          className="h-full bg-[#0D9488] rounded-full"
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-400 w-7 text-right">
                        {dept.pct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tarjeta Inferior: Último periodo pagado */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-full bg-teal-50 text-[#0D9488] flex items-center justify-center shrink-0">
                <DollarSign size={18} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Último periodo pagado
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Quincena 11 · $1,263,820.40 · 14 jun 2025
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer">
                <Receipt size={14} className="text-slate-500" />
                <span>Ver recibos</span>
              </button>
              <button className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer">
                <Send size={14} className="text-slate-500" />
                <span>Ver dispersión</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};