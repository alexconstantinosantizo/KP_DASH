import { useState } from 'react';
import { Login } from './components/Login';
import { PlatformHub } from './components/PlatformHub';
import { AsistenciaDashboard } from './components/AsistenciaDashboard';
import { NominaDashboard } from './components/NominaDashboard';

type ViewState = 'login' | 'hub' | 'asistencia' | 'nomina';

export function App() {
  const [view, setView] = useState<ViewState>('login');

  if (view === 'login') {
    return <Login onLoginSuccess={() => setView('hub')} />;
  }

  if (view === 'hub') {
    return (
      <PlatformHub
        onSelectPlatform={(platform) => setView(platform)}
        onLogout={() => setView('login')}
      />
    );
  }

  if (view === 'asistencia') {
    return (
      <AsistenciaDashboard
        onChangePlatform={() => setView('hub')}
        onLogout={() => setView('login')}
      />
    );
  }

  return (
    <NominaDashboard
      onChangePlatform={() => setView('hub')}
      onLogout={() => setView('login')}
    />
  );
}

export default App;