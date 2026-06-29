import { useEffect, useState } from 'react';
import { Plus, UserX } from 'lucide-react';
import { listUsers, createUser, deactivateUser } from '../api/users';
import { Modal } from '../components/ui/Modal';
import { Spinner } from '../components/ui/Spinner';
import { formatDate } from '../utils/formatters';
import { ROLES } from '../types';
import type { User, CreateUserDto } from '../types';

const PAGE_SIZE = 20;

const emptyForm = (): CreateUserDto => ({
  role: '',
  username: '',
  email: '',
  password: '',
  fullName: '',
  phone: '',
  roomOrLocation: '',
});

const roleLabel: Record<string, string> = {
  Administrador:      'Administrador',
  OperadorCentral:    'Operador Central',
  Conductor:          'Conductor',
  UsuarioSolicitante: 'Usuario Solicitante',
};

export function Usuarios() {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<CreateUserDto>(emptyForm());

  const load = async () => {
    setLoading(true);
    try {
      const result = await listUsers({ page, pageSize: PAGE_SIZE });
      setUsers(result.items);
      setTotal(result.totalCount);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [page]);

  const handleCreate = async () => {
    if (!form.role || !form.username || !form.email || !form.password || !form.fullName) return;
    setSaving(true);
    try {
      await createUser({
        ...form,
        phone: form.phone || undefined,
        roomOrLocation: form.roomOrLocation || undefined,
      });
      setShowCreate(false);
      setForm(emptyForm());
      load();
    } catch {}
    setSaving(false);
  };

  const handleDeactivate = async (u: User) => {
    if (!window.confirm(`¿Desactivar al usuario ${u.fullName}?`)) return;
    await deactivateUser(u.userId).catch(() => {});
    load();
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Usuarios</h1>
          <p className="text-sm text-gray-500">{total} usuarios registrados</p>
        </div>
        <button
          onClick={() => { setForm(emptyForm()); setShowCreate(true); }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={15} />
          Nuevo usuario
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Nombre</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Usuario</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Email</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Rol</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Teléfono</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Creado</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Activo</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map((u) => (
                  <tr key={u.userId} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{u.fullName}</p>
                      {u.roomOrLocation && (
                        <p className="text-xs text-gray-400">{u.roomOrLocation}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{u.username}</td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                        {roleLabel[u.role] ?? u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{u.phone ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${u.isActive ? 'text-green-600' : 'text-gray-400'}`}>
                        {u.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {u.isActive && (
                        <button
                          onClick={() => handleDeactivate(u)}
                          title="Desactivar usuario"
                          className="p-1.5 rounded hover:bg-red-50 text-red-300 hover:text-red-500"
                        >
                          <UserX size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-gray-400 text-sm">
                      No hay usuarios registrados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
              <span>{total} usuarios</span>
              <div className="flex gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  Anterior
                </button>
                <span className="px-2 py-1">{page} / {totalPages}</span>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <Modal title="Nuevo usuario" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre completo *</label>
                <input
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Juan Pérez"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Rol *</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecciona rol</option>
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Usuario *</label>
                <input
                  value={form.username}
                  onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="jperez"
                  autoComplete="off"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="jperez@empresa.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña *</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Mínimo 8 caracteres"
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
                <input
                  value={form.phone ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="+52 998 000 0000"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Habitación / Ubicación
                </label>
                <input
                  value={form.roomOrLocation ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, roomOrLocation: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: Suite 204, Oficina Recepción"
                />
              </div>
            </div>

            {/* Role info hint */}
            {form.role && (
              <div className="bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 text-xs text-blue-700">
                {form.role === 'Administrador' && 'Acceso total al sistema, configuración y reportes.'}
                {form.role === 'OperadorCentral' && 'Gestiona el despacho: asigna, reasigna y monitorea solicitudes en tiempo real.'}
                {form.role === 'Conductor' && 'Atiende solicitudes asignadas. Después de crear el usuario, regístralo como conductor en la sección Conductores.'}
                {form.role === 'UsuarioSolicitante' && 'Puede crear y consultar sus propias solicitudes de transporte.'}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                disabled={!form.role || !form.username || !form.email || !form.password || !form.fullName || saving}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Creando...' : 'Crear usuario'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
