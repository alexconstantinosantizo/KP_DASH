import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Login } from './components/Login';
import { PlatformHub } from './components/PlatformHub';
import { AsistenciaDashboard } from './components/AsistenciaDashboard';
import { NominaDashboard } from './components/NominaDashboard';
import { ConcesionesDashboard } from './components/ConcesionesDashboard';
import { ProveedorDashboard } from './components/ProveedorDashboard';
import { apiRequest, KeepCashUser } from './lib/api';

type ViewState = 'login' | 'hub' | 'asistencia' | 'nomina' | 'concesiones' | 'proveedor';

export function App() {
  const [view, setView] = useState<ViewState>('login');
  const [user, setUser] = useState<KeepCashUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => { apiRequest<{user:KeepCashUser}>('/api/auth/me').then(({user}) => { setUser(user); setView(user.role === 'provider_user' ? 'proveedor' : 'hub'); }).catch(() => { setUser(null); setView('login'); }).finally(() => setCheckingSession(false)); }, []);
  const logout = async () => { try { await apiRequest('/api/auth/logout',{method:'POST'}); } finally { setUser(null); setView('login'); } };
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('keepcash_theme') === 'dark');

  useEffect(() => {
    localStorage.setItem('keepcash_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  let content;
  if (checkingSession) return <div className="grid min-h-screen place-items-center bg-[#101C2C] text-white">Verificando sesión…</div>;
  if (user?.role === 'provider_user' && view !== 'proveedor') setTimeout(() => setView('proveedor'), 0);
  if (user?.role === 'keepcash_admin' && view === 'proveedor') setTimeout(() => setView('hub'), 0);
  if (view === 'login') {
    content = <Login onLoginSuccess={(signedInUser) => { setUser(signedInUser); setView(signedInUser.role === 'provider_user' ? 'proveedor' : 'hub'); }} />;
  } else if (view === 'hub') {
    content = <PlatformHub onSelectPlatform={(platform) => {
      if (platform === 'asistencia' || platform === 'nomina') return;
      setView(platform);
    }} onLogout={logout} />;
  } else if (view === 'proveedor') {
    content = <ProveedorDashboard onLogout={() => setView('login')} />;
  } else if (view === 'asistencia') {
    content = <AsistenciaDashboard onChangePlatform={() => setView('hub')} onLogout={() => setView('login')} />;
  } else if (view === 'nomina') {
    content = <NominaDashboard onChangePlatform={() => setView('hub')} onLogout={() => setView('login')} />;
  } else {
    content = <ConcesionesDashboard onChangePlatform={() => setView('hub')} onLogout={() => setView('login')} />;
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