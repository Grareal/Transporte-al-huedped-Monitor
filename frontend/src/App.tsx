import type { ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Solicitudes } from './pages/Solicitudes';
import { MisSolicitudes } from './pages/MisSolicitudes';
import { MisViajes } from './pages/MisViajes';
import { Conductores } from './pages/Conductores';
import { Vehiculos } from './pages/Vehiculos';
import { Zonas } from './pages/Zonas';
import { Usuarios } from './pages/Usuarios';
import { Mapa } from './pages/Mapa';
import { Reportes } from './pages/Reportes';
import { Guest } from './pages/Guest';
import { Layout } from './components/layout/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';

function RootRedirect() {
  const role = useAuthStore((s) => s.role);
  if (role === 'Conductor') return <Navigate to="/mis-viajes" replace />;
  if (role === 'UsuarioSolicitante') return <Navigate to="/mis-solicitudes" replace />;
  return <Navigate to="/dashboard" replace />;
}

function LayoutRoute({ children, roles }: { children: ReactNode; roles?: string[] }) {
  return (
    <ProtectedRoute roles={roles}>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/guest" element={<Guest />} />
        <Route path="/" element={<ProtectedRoute><RootRedirect /></ProtectedRoute>} />
        <Route path="/dashboard" element={<LayoutRoute roles={['Administrador', 'OperadorCentral']}><Dashboard /></LayoutRoute>} />
        <Route path="/solicitudes" element={<LayoutRoute roles={['Administrador', 'OperadorCentral']}><Solicitudes /></LayoutRoute>} />
        <Route path="/mis-solicitudes" element={<LayoutRoute roles={['UsuarioSolicitante']}><MisSolicitudes /></LayoutRoute>} />
        <Route path="/mis-viajes" element={<LayoutRoute roles={['Conductor']}><MisViajes /></LayoutRoute>} />
        <Route path="/mapa" element={<LayoutRoute roles={['Administrador', 'OperadorCentral']}><Mapa /></LayoutRoute>} />
        <Route path="/conductores" element={<LayoutRoute roles={['Administrador']}><Conductores /></LayoutRoute>} />
        <Route path="/vehiculos" element={<LayoutRoute roles={['Administrador']}><Vehiculos /></LayoutRoute>} />
        <Route path="/zonas" element={<LayoutRoute roles={['Administrador']}><Zonas /></LayoutRoute>} />
        <Route path="/usuarios" element={<LayoutRoute roles={['Administrador']}><Usuarios /></LayoutRoute>} />
        <Route path="/reportes" element={<LayoutRoute roles={['Administrador']}><Reportes /></LayoutRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
