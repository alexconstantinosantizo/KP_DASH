import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { apiRequest, type KeepCashUser } from '../lib/api';
import { ArrowUpRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles } from 'lucide-react';

const logo = new URL('../assets/KCCORTO.PNG', import.meta.url).href;

interface LoginProps {
  onLoginSuccess: (user: KeepCashUser) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [error, setError] = useState('');
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true); setError('');
    try { const result = await apiRequest<{user:KeepCashUser}>('/api/auth/login',{method:'POST',body:JSON.stringify({email,password})}); onLoginSuccess(result.user); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo iniciar sesión.'); }
    finally { setIsLoading(false); }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#101C2C] text-white">
      <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.12) 1px, transparent 1px)',
        backgroundSize: '54px 54px',
        maskImage: 'linear-gradient(to bottom right, black, transparent 75%)',
      }} />
      <div className="pointer-events-none absolute -left-40 top-[-12rem] h-[34rem] w-[34rem] rounded-full bg-[#16B8A6]/20 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-64 right-[-8rem] h-[40rem] w-[40rem] rounded-full bg-[#C8F169]/10 blur-[130px]" />

      <div className="relative mx-auto grid min-h-screen w-full max-w-[1440px] grid-cols-1 lg:grid-cols-[1.08fr_.92fr]">
        <section className="hidden flex-col justify-between px-12 py-10 lg:flex xl:px-20">
          <a href="#" className="flex w-fit items-center gap-3 text-white no-underline">
            <img src={logo} alt="KeepCash" className="h-11 w-11 rounded-2xl object-contain" />
            <span className="text-[22px] font-extrabold tracking-[-.06em]">keepcash<span className="text-[#16B8A6]">.</span></span>
          </a>

          <div className="max-w-[610px] pb-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.06] px-3.5 py-2 text-xs font-semibold text-white/75">
              <Sparkles size={14} className="text-[#C8F169]" />
              KEEP CASH Zona de trabajo
            </div>
            <h1 className="text-5xl font-semibold leading-[1.08] tracking-[-.055em] xl:text-[64px]">
              Operaciones claras.
              <span className="mt-2 block text-[#C8F169]">Decisiones inteligentes.</span>
            </h1>
            <p className="mt-6 max-w-[470px] text-base leading-7 text-slate-300">
              Un solo espacio para coordinar equipos, administrar procesos y mantener cada operación en movimiento.
            </p>

            <div className="mt-12 grid max-w-[490px] grid-cols-3 gap-3">
              {[
                { label: 'PERSONAL', value: 'Asistencia' },
                { label: 'FINANZAS', value: 'Nómina' },
                { label: 'GESTIÓN', value: 'Operaciones' },
              ].map((item) => (
                <div key={item.label} className="border-l border-white/20 pl-3">
                  <p className="text-[9px] font-bold tracking-[.16em] text-slate-400">{item.label}</p>
                  <p className="mt-1 text-sm font-semibold text-white">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-500">© {new Date().getFullYear()} KeepCash · Trabajo Suite</p>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:bg-white/[.035] lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: .45, ease: 'easeOut' }}
            className="w-full max-w-[440px]"
          >
            <div className="mb-9 flex items-center gap-3 lg:hidden">
              <img src={logo} alt="KeepCash" className="h-10 w-10 rounded-xl object-contain" />
              <span className="text-xl font-extrabold tracking-[-.06em]">keepcash<span className="text-[#16B8A6]">.</span></span>
            </div>

            <div className="rounded-[26px] border border-white/10 bg-white p-7 text-[#142235] shadow-[0_30px_100px_rgba(0,0,0,.25)] sm:p-10">
              <div className="mb-8">
                <div className="mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-[#e8f8f5] text-[#168f85]">
                  <LockKeyhole size={22} />
                </div>
                <p className="kc-eyebrow">Acceso seguro</p>
                <h2 className="mt-2 text-[32px] font-semibold tracking-[-.045em] text-[#101C2C]">Qué gusto tenerte aquí.</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">Ingresa a tu cuenta para continuar a tu espacio de trabajo.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
                <div>
                  <label htmlFor="kc-email" className="mb-2 block text-xs font-bold text-slate-700">Correo electrónico</label>
                  <div className="relative">
                    <Mail size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input id="kc-email" type="email" required autoComplete="username" value={email}
                      onChange={(event) => setEmail(event.target.value)} placeholder="nombre@empresa.com"
                      className="kc-focus h-12 w-full rounded-xl border border-slate-200 bg-[#f8fafb] pl-11 pr-4 text-sm text-[#142235] outline-none transition focus:border-[#16B8A6] focus:bg-white" />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label htmlFor="kc-password" className="text-xs font-bold text-slate-700">Contraseña</label>
                    <button type="button" className="kc-focus rounded text-xs font-semibold text-[#168f85] hover:text-[#101C2C]">¿Olvidaste tu contraseña?</button>
                  </div>
                  <div className="relative">
                    <LockKeyhole size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input id="kc-password" type={showPassword ? 'text' : 'password'} required autoComplete="current-password"
                      value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Tu contraseña"
                      className="kc-focus h-12 w-full rounded-xl border border-slate-200 bg-[#f8fafb] pl-11 pr-12 text-sm text-[#142235] outline-none transition focus:border-[#16B8A6] focus:bg-white" />
                    <button type="button" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      onClick={() => setShowPassword(!showPassword)} className="kc-focus absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={isLoading}
                  className="kc-focus group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#101C2C] px-5 text-sm font-bold text-white shadow-lg shadow-[#101C2C]/15 transition hover:bg-[#173B55] disabled:cursor-wait disabled:opacity-70">
                  {isLoading ? 'Ingresando…' : 'Iniciar sesión'}
                  {!isLoading && <ArrowUpRight size={17} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />}
                </button>
              </form>

              <div className="mt-7 flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-[11px] font-medium text-slate-400">
                <ShieldCheck size={14} className="text-[#16A696]" />
                Tu espacio de trabajo, en un solo lugar
              </div>
            </div>
            <p className="mt-6 text-center text-[11px] text-white/40">¿Necesitas ayuda? Contacta al administrador de tu cuenta.</p>
          </motion.div>
        </section>
      </div>
    </main>
  );
};
