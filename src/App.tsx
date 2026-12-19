import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Login } from './components/Login';
import { PlatformHub } from './components/PlatformHub';
import { AsistenciaDashboard } from './components/AsistenciaDashboard';
import { NominaDashboard } from './components/NominaDashboard';
import { ConcesionesDashboard } from './components/ConcesionesDashboard';
import { ProveedorDashboard } from './components/ProveedorDashboard';

type ViewState = 'login' | 'hub' | 'asistencia' | 'nomina' | 'concesiones' | 'proveedor';

export function App() {
  const [view, setView] = useState<ViewState>('login');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('keepcash_theme') === 'dark');

  useEffect(() => {
    localStorage.setItem('keepcash_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  let content;
  if (view === 'login') {
    content = <Login onLoginSuccess={() => setView('hub')} />;
  } else if (view === 'hub') {
    content = <PlatformHub onSelectPlatform={(platform) => {
      if (platform === 'asistencia' || platform === 'nomina') return;
      setView(platform);
    }} onLogout={() => setView('login')} />;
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