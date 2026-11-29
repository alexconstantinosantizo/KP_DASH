import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: () => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('admin@keepcash.mx');
  const [password, setPassword] = useState('••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      onLoginSuccess();
    }, 650);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#F4F6F9] flex items-center justify-center p-4">
      {/* Retícula arquitectónica sutil */}
      <div
        className="absolute inset-0 opacity-[0.35] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Esferas de luz ambiental (colores de los módulos) */}
      <motion.div
        animate={{ x: [0, 30, -20, 0], y: [0, -25, 20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#1D63ED]/15 blur-3xl pointer-events-none"
      />
      <motion.div
        animate={{ x: [0, -35, 25, 0], y: [0, 30, -20, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#0D9488]/15 blur-3xl pointer-events-none"
      />
      <motion.div
        animate={{ x: [0, 20, -20, 0], y: [0, 20, -30, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-[#F59E0B]/10 blur-3xl pointer-events-none"
      />

      {/* Tarjeta flotante principal */}
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-[420px] bg-white rounded-[20px] border border-[#E2E8F0] shadow-[0_20px_50px_rgba(15,23,42,0.06)] overflow-hidden"
      >
        {/* Barra superior multicolor de módulos */}
        <div className="flex h-1.5 w-full">
          <div className="w-1/4 bg-[#1D63ED]" title="Control de trabajadores" />
          <div className="w-1/4 bg-[#0D9488]" title="KeepCash Nómina" />
          <div className="w-1/4 bg-[#F59E0B]" title="Incidencias y Turnos" />
          <div className="w-1/4 bg-[#6366F1]" title="Inteligencia de negocio" />
        </div>

        <div className="p-8 sm:p-10">
          {/* Cabecera */}
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-12 h-12 rounded-2xl bg-[#1D63ED] flex items-center justify-center text-white font-bold text-2xl shadow-sm mb-4">
              K
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Bienvenido a KeepCash
            </h1>
            <p className="text-sm text-slate-500 mt-1.5">
              Ingresa tus credenciales para acceder a tus espacios de trabajo
            </p>
          </div>

          {/* Formulario */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Correo electrónico
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@empresa.com"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-[10px] transition-all duration-200 focus:outline-none focus:border-[#1D63ED] focus:ring-4 focus:ring-[#1D63ED]/10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Contraseña
                </label>
                <button
                  type="button"
                  className="text-xs font-medium text-[#1D63ED] hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 text-sm text-slate-900 bg-white border border-slate-200 rounded-[10px] transition-all duration-200 focus:outline-none focus:border-[#0D9488] focus:ring-4 focus:ring-[#0D9488]/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={isLoading}
              className="group w-full py-2.5 px-4 bg-[#1D63ED] hover:bg-[#1752C9] text-white text-sm font-semibold rounded-[10px] shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
            >
              {isLoading ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Continuar</span>
                  <ArrowRight
                    size={16}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </>
              )}
            </motion.button>
          </form>

          {/* Pie de tarjeta */}
          <div className="mt-8 pt-5 border-t border-slate-100 text-center">
            <p className="text-xs text-[#94A3B8]">
              Un solo acceso para Nómina, Asistencia y Análisis
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};