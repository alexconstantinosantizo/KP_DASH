
import { useState } from 'react';
import { Login } from './components/Login';
import { PlatformHub } from './components/PlatformHub';
import { AsistenciaDashboard } from './components/AsistenciaDashboard';
import { NominaDashboard } from './components/NominaDashboard';
import { ConcesionesDashboard } from './components/ConcesionesDashboard';
import { ProveedorDashboard } from './components/ProveedorDashboard';

type ViewState =
  | 'login'
  | 'hub'
  | 'asistencia'
  | 'nomina'
  | 'concesiones'
  | 'proveedor';

export function App() {
  const [view, setView] = useState<ViewState>('login');

  if (view === 'login') {
    return <Login onLoginSuccess={() => setView('hub')} />;
  }

  
  if (view === 'hub') {
    return (
      <>
        <PlatformHub
          onSelectPlatform={(platform) => {
            if (platform === 'asistencia' || platform === 'nomina') return;
            setView(platform);
          }}
          onLogout={() => setView('login')}
        />

       
      </>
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

  if (view === 'nomina') {
    return (
      <NominaDashboard
        onChangePlatform={() => setView('hub')}
        onLogout={() => setView('login')}
      />
    );
  }

  if (view === 'proveedor') {
    return (
      <ProveedorDashboard
        onLogout={() => setView('login')}
      />
    );
  }
  return (
    <ConcesionesDashboard
      onChangePlatform={() => setView('hub')}
      onLogout={() => setView('login')}
    />
  );
}

export default App;