import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  Car,
  Truck,
  MapPin,
  Map,
  LogOut,
  Bus,
  BarChart2,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { revoke } from '../../api/auth';

const ADMIN = ['Administrador'];
const OPERATORS = ['Administrador', 'OperadorCentral'];
const DRIVERS = ['Conductor'];
const REQUESTERS = ['UsuarioSolicitante'];

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: OPERATORS },
  { to: '/solicitudes', label: 'Solicitudes', icon: ClipboardList, roles: OPERATORS },
  { to: '/mis-solicitudes', label: 'Mis Solicitudes', icon: ClipboardList, roles: REQUESTERS },
  { to: '/mis-viajes', label: 'Mis Viajes', icon: Car, roles: DRIVERS },
  { to: '/mapa', label: 'Mapa en Vivo', icon: Map, roles: OPERATORS },
  { to: '/conductores', label: 'Conductores', icon: Users, roles: ADMIN },
  { to: '/vehiculos', label: 'Vehículos', icon: Truck, roles: ADMIN },
  { to: '/zonas', label: 'Zonas', icon: MapPin, roles: ADMIN },
  { to: '/usuarios', label: 'Usuarios', icon: Users, roles: ADMIN },
  { to: '/reportes', label: 'Reportería', icon: BarChart2, roles: ADMIN },
];

export function Sidebar() {
  const { role, fullName, username, refreshToken, logout } = useAuthStore();

  const handleLogout = async () => {
    if (refreshToken) {
      try { await revoke(refreshToken); } catch {}
    }
    logout();
    window.location.href = '/login';
  };

  const visible = navItems.filter((item) => item.roles.includes(role ?? ''));

  return (
    <aside className="fixed left-0 top-0 h-full w-60 bg-gray-900 text-gray-100 flex flex-col z-40">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-800">
        <div className="bg-blue-600 rounded-lg p-1.5">
          <Bus size={20} className="text-white" />
        </div>
        <div>
          <p className="text-sm font-bold text-white leading-none">SmartTransport</p>
          <p className="text-xs text-gray-400 mt-0.5">Dispatch</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {visible.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white font-medium'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User / logout */}
      <div className="px-4 py-4 border-t border-gray-800">
        <div className="mb-3">
          <p className="text-sm font-medium text-white truncate">{fullName}</p>
          <p className="text-xs text-gray-400 truncate">{username} · {role}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-gray-400 hover:text-red-400 text-sm transition-colors w-full"
        >
          <LogOut size={15} />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
