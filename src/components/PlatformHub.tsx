import React from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  Wallet,
  BarChart3,
  ArrowRight,
  LogOut,
  HelpCircle,
} from 'lucide-react';

interface PlatformHubProps {
  onSelectPlatform: (platform: 'asistencia' | 'nomina') => void;
  onLogout: () => void;
}

export const PlatformHub: React.FC<PlatformHubProps> = ({
  onSelectPlatform,
  onLogout,
}) => {
  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col">
      {/* Barra superior (Navbar oscura) */}
      <header className="bg-[#0F172A] text-white px-6 sm:px-10 h-16 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#1D63ED] flex items-center justify-center font-bold text-lg text-white">
            K
          </div>
          <span className="font-bold text-lg tracking-tight">
            keep<span className="text-[#38BDF8]">cash</span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-[#0EA5E9] flex items-center justify-center text-xs font-bold text-white">
              AM
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-semibold text-white">Andrea Morales</p>
              <p className="text-[11px] text-slate-400">Administradora</p>
            </div>
          </div>

          <button
            onClick={onLogout}
            title="Cerrar sesión"
            className="p-2 rounded-lg border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <p className="text-xs font-bold tracking-wider text-[#1D63ED] uppercase">
            KEEP CASH BUSINESS SUITE
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mt-1.5 tracking-tight">
            ¿Qué quieres gestionar hoy?
          </h1>
          <p className="text-slate-500 text-sm sm:text-base mt-1.5">
            Selecciona una plataforma para entrar a tu espacio de trabajo.
          </p>
        </motion.div>

        {/* Grid de Plataformas Activas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-9">
          {/* Tarjeta 1: Control de trabajadores */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            whileHover={{ y: -3 }}
            onClick={() => onSelectPlatform('asistencia')}
            className="group bg-white rounded-xl border border-slate-200/90 border-t-[3px] border-t-[#1D63ED] p-7 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1D63ED] flex items-center justify-center">
                  <Users size={22} />
                </div>
                <span className="px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase rounded bg-slate-100 text-slate-600 border border-slate-200/70">
                  OPERATIVO
                </span>
              </div>

              <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase mt-6">
                PERSONAL Y ASISTENCIA
              </p>
              <h2 className="text-xl font-bold text-slate-900 mt-1">
                Control de trabajadores
              </h2>
              <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                Personal, registros biométricos, turnos, incidencias y asistencia.
              </p>
            </div>

            <div className="mt-7 pt-5 border-t border-slate-100">
              <div className="flex items-center gap-6 text-xs text-slate-500 mb-4">
                <span>
                  <strong className="text-slate-900 font-bold text-sm">148</strong>{' '}
                  trabajadores
                </span>
                <span>
                  <strong className="text-slate-900 font-bold text-sm">4</strong>{' '}
                  dispositivos
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D63ED]">
                <span>Abrir plataforma</span>
                <ArrowRight
                  size={14}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </div>
            </div>
          </motion.div>

          {/* Tarjeta 2: KeepCash Nómina */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
            whileHover={{ y: -3 }}
            onClick={() => onSelectPlatform('nomina')}
            className="group bg-white rounded-xl border border-slate-200/90 border-t-[3px] border-t-[#0D9488] p-7 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center">
                  <Wallet size={22} />
                </div>
                <span className="px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase rounded bg-slate-100 text-slate-600 border border-slate-200/70">
                  NUEVO
                </span>
              </div>

              <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase mt-6">
                NÓMINA Y COMPENSACIÓN
              </p>
              <h2 className="text-xl font-bold text-slate-900 mt-1">
                KeepCash Nómina
              </h2>
              <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                Cálculo de nómina, deducciones, recibos, dispersión y reportes fiscales.
              </p>
            </div>

            <div className="mt-7 pt-5 border-t border-slate-100">
              <div className="flex items-center gap-6 text-xs text-slate-500 mb-4">
                <span>
                  <strong className="text-slate-900 font-bold text-sm">1</strong>{' '}
                  periodo abierto
                </span>
                <span>
                  <strong className="text-slate-900 font-bold text-sm">94%</strong>{' '}
                  calculado
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D9488]">
                <span>Abrir plataforma</span>
                <ArrowRight
                  size={14}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Tarjeta inferior: Próximamente */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.22 }}
          className="mt-6 bg-white/70 rounded-xl border border-slate-200/80 border-t-[3px] border-t-slate-300 p-7"
        >
          <div className="flex items-start justify-between">
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center">
              <BarChart3 size={22} />
            </div>
            <span className="px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase rounded bg-slate-100 text-slate-400 border border-slate-200/60">
              PRÓXIMAMENTE
            </span>
          </div>

          <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase mt-6">
            ANÁLISIS EMPRESARIAL
          </p>
          <h2 className="text-xl font-bold text-slate-600 mt-1">
            Inteligencia de negocio
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Indicadores consolidados para dirección y finanzas.
          </p>
          <p className="text-xs font-semibold text-slate-400 mt-2">
            En desarrollo
          </p>
        </motion.div>
      </main>

      {/* Botón flotante de ayuda */}
      <button
        title="Ayuda y soporte"
        className="fixed bottom-5 right-5 w-9 h-9 rounded-full bg-[#0F172A] text-white flex items-center justify-center shadow-lg hover:bg-slate-800 transition-colors cursor-pointer"
      >
        <HelpCircle size={18} />
      </button>
    </div>
  );
};