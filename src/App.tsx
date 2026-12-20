import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Login } from './components/Login';
import { PlatformHub } from './components/PlatformHub';
import { AsistenciaDashboard } from './components/AsistenciaDashboard';
import { NominaDashboard } from './components/NominaDashboard';
import { ConcesionesDashboard } from './components/ConcesionesDashboard';
import { ProveedorDashboard } from './components/ProveedorDashboard';
import { apiRequest, setProviderContext, type KeepCashUser } from './lib/api';

type ViewState = 'login' | 'hub' | 'asistencia' | 'nomina' | 'concesiones' | 'proveedor' | 'provider-select';

export function App() {
  const [view, setView] = useState<ViewState>('login');
  const [user, setUser] = useState<KeepCashUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [providerOptions,setProviderOptions]=useState<Array<{id:number;name:string;email:string}>>([]);
  const [providerOptionsLoading,setProviderOptionsLoading]=useState(false);
  const [selectedProvider,setSelectedProvider]=useState<{id:number;name:string;email:string}|null>(null);

  useEffect(() => { apiRequest<{user:KeepCashUser}>('/api/auth/me').then(({user}) => { setUser(user); setView(user.role === 'provider_user' ? 'proveedor' : 'hub'); }).catch(() => { setUser(null); setView('login'); }).finally(() => setCheckingSession(false)); }, []);
  const logout = async () => { try { await apiRequest('/api/auth/logout',{method:'POST'}); } finally { setUser(null); setView('login'); } };
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('keepcash_theme') === 'dark');

  useEffect(() => {
    localStorage.setItem('keepcash_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  let content;
  if (checkingSession) return <div className="grid min-h-screen place-items-center bg-[#101C2C] text-white">Verificando sesión…</div>;
  const effectiveView: ViewState = user?.role === 'provider_user' ? 'proveedor' : view;
  if (effectiveView === 'login') {
    content = <Login onLoginSuccess={(signedInUser) => { setUser(signedInUser); setView(signedInUser.role === 'provider_user' ? 'proveedor' : 'hub'); }} />;
  } else if (effectiveView === 'hub') {
    content = <PlatformHub onSelectPlatform={(platform) => {
      if (platform === 'asistencia' || platform === 'nomina') return;
      if(platform==='proveedor'&&user?.role==='keepcash_admin'){setProviderOptionsLoading(true);apiRequest<Array<{id:number;name:string;email:string}>>('/api/admin/provider-portal-options').then(setProviderOptions).catch(error=>window.alert(error instanceof Error?error.message:'No se pudieron cargar los proveedores.')).finally(()=>setProviderOptionsLoading(false));setView('provider-select');return;}
      setView(platform);
    }} onLogout={logout} />;
  } else if (effectiveView === 'proveedor') {
    const providerUser=user?.role==='keepcash_admin'&&selectedProvider?{id:user.id,provider_id:selectedProvider.id,full_name:selectedProvider.name,email:selectedProvider.email,role:'provider_user' as const,provider_name:selectedProvider.name}:user!;
    content = <ProveedorDashboard user={providerUser} onLogout={user?.role==='keepcash_admin'?()=>{setProviderContext(null);setSelectedProvider(null);setView('hub');}:logout} />;
  } else if(effectiveView==='provider-select'&&user?.role==='keepcash_admin') {
    content = <div className='min-h-screen bg-[#101C2C] px-5 py-12 text-white'><div className='mx-auto max-w-3xl'><button onClick={()=>setView('hub')} className='mb-8 text-sm text-slate-300 hover:text-white'>← Volver al centro de plataformas</button><p className='text-xs font-bold tracking-[.18em] text-[#5DE0D1]'>ACCESO ADMINISTRATIVO</p><h1 className='mt-3 text-3xl font-bold'>Entrar al portal de proveedor</h1><p className='mt-2 text-slate-300'>Selecciona la empresa en cuyo nombre vas a trabajar. Tus acciones quedarán registradas con tu usuario administrador.</p>{providerOptionsLoading?<p className='mt-8'>Cargando proveedores…</p>:<div className='mt-8 grid gap-3 sm:grid-cols-2'>{providerOptions.map(provider=><button key={provider.id} onClick={()=>{setSelectedProvider(provider);setProviderContext(provider.id);setView('proveedor');}} className='rounded-2xl border border-slate-700 bg-[#182A3F] p-5 text-left transition hover:border-[#16B8A6] hover:bg-[#20364D]'><p className='font-bold text-white'>{provider.name}</p><p className='mt-1 text-sm text-slate-300'>{provider.email}</p><p className='mt-4 text-xs font-semibold text-[#5DE0D1]'>Abrir portal ↗</p></button>)}</div>}</div></div>;
  } else if (effectiveView === 'asistencia') {
    content = <AsistenciaDashboard onChangePlatform={() => setView('hub')} onLogout={logout} />;
  } else if (effectiveView === 'nomina') {
    content = <NominaDashboard onChangePlatform={() => setView('hub')} onLogout={logout} />;
  } else {
    content = <ConcesionesDashboard onChangePlatform={() => setView('hub')} onLogout={logout} />;
  }

  return (
    <div data-theme={darkMode ? 'dark' : 'light'} className="min-h-screen">
      {content}
      <button type="button" onClick={() => setDarkMode((current) => !current)}
        aria-label={darkMode ? 'Activar modo claro' : 'Activar modo oscuro'}
        title={darkMode ? 'Activar modo claro' : 'Activar modo oscuro'}
        className="kc-theme-toggle fixed bottom-5 right-5 z-[100] inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-[#142235] shadow-xl transition hover:-translate-y-0.5 hover:shadow-2xl">
        {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        <span>{darkMode ? 'Modo claro' : 'Modo oscuro'}</span>
      </button>
    </div>
  );
}

export default App;