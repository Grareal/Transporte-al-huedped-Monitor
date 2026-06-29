import { useEffect, useState } from 'react';
import { Plus, Car, UserX } from 'lucide-react';
import { listDrivers, createDriver, deactivateDriver, assignVehicle } from '../api/drivers';
import { listUsers } from '../api/users';
import { listVehicles } from '../api/vehicles';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
import { driverStatusColor } from '../utils/formatters';
import type { Driver, User, Vehicle } from '../types';

const PAGE_SIZE = 20;

export function Conductores() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [form, setForm] = useState({ userId: '', licenseNumber: '', vehicleId: '' });

  const [assignModal, setAssignModal] = useState<Driver | null>(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const result = await listDrivers({ page, pageSize: PAGE_SIZE });
      setDrivers(result.items);
      setTotal(result.totalCount);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [page]);

  const openCreate = async () => {
    setForm({ userId: '', licenseNumber: '', vehicleId: '' });
    const [us, vs] = await Promise.all([
      listUsers({ pageSize: 200 }),
      listVehicles({ pageSize: 200 }),
    ]);
    setUsers(us.items.filter((u) => u.isActive));
    setVehicles(vs.items.filter((v) => v.isActive && v.status === 'Disponible'));
    setShowCreate(true);
  };

  const handleCreate = async () => {
    if (!form.userId || !form.licenseNumber) return;
    setSaving(true);
    try {
      await createDriver({
        userId: +form.userId,
        licenseNumber: form.licenseNumber,
        vehicleId: form.vehicleId ? +form.vehicleId : undefined,
      });
      setShowCreate(false);
      load();
    } catch {}
    setSaving(false);
  };

  const openAssignVehicle = async (d: Driver) => {
    const vs = await listVehicles({ pageSize: 200 }).catch(() => ({ items: [] as Vehicle[] }));
    setVehicles(vs.items.filter((v) => v.isActive && v.status === 'Disponible'));
    setSelectedVehicleId('');
    setAssignModal(d);
  };

  const handleAssignVehicle = async () => {
    if (!assignModal || !selectedVehicleId) return;
    setSaving(true);
    try {
      await assignVehicle(assignModal.driverId, +selectedVehicleId);
      setAssignModal(null);
      load();
    } catch {}
    setSaving(false);
  };

  const handleDeactivate = async (d: Driver) => {
    if (!window.confirm(`¿Desactivar al conductor ${d.fullName}?`)) return;
    await deactivateDriver(d.driverId).catch(() => {});
    load();
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Conductores</h1>
          <p className="text-sm text-gray-500">{total} conductores registrados</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={15} />
          Nuevo conductor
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
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Licencia</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Vehículo</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Estado</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Activo</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {drivers.map((d) => (
                  <tr key={d.driverId} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{d.fullName}</p>
                      <p className="text-xs text-gray-400">{d.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">{d.licenseNumber}</td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      {d.vehiclePlate
                        ? `${d.vehicleBrand} ${d.vehicleModel} · ${d.vehiclePlate}`
                        : <span className="text-gray-400">Sin vehículo</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge label={d.status} colorClass={driverStatusColor[d.status]} />
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${d.isActive ? 'text-green-600' : 'text-gray-400'}`}>
                        {d.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openAssignVehicle(d)}
                          title="Asignar vehículo"
                          className="p-1.5 rounded hover:bg-blue-50 text-blue-400 hover:text-blue-600"
                        >
                          <Car size={14} />
                        </button>
                        {d.isActive && (
                          <button
                            onClick={() => handleDeactivate(d)}
                            title="Desactivar conductor"
                            className="p-1.5 rounded hover:bg-red-50 text-red-300 hover:text-red-500"
                          >
                            <UserX size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {drivers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-400 text-sm">
                      No hay conductores registrados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
              <span>{total} conductores</span>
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
        <Modal title="Nuevo conductor" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Usuario</label>
              <select
                value={form.userId}
                onChange={(e) => setForm((f) => ({ ...f, userId: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Selecciona usuario</option>
                {users.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.fullName} ({u.username}) - {u.role}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Número de licencia
              </label>
              <input
                value={form.licenseNumber}
                onChange={(e) => setForm((f) => ({ ...f, licenseNumber: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Ej: B-1234567"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Vehículo inicial (opcional)
              </label>
              <select
                value={form.vehicleId}
                onChange={(e) => setForm((f) => ({ ...f, vehicleId: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Sin vehículo</option>
                {vehicles.map((v) => (
                  <option key={v.vehicleId} value={v.vehicleId}>
                    {v.brand} {v.model} · {v.plate}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                disabled={!form.userId || !form.licenseNumber || saving}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Creando...' : 'Crear conductor'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Assign Vehicle Modal */}
      {assignModal && (
        <Modal
          title={`Asignar vehículo — ${assignModal.fullName}`}
          onClose={() => setAssignModal(null)}
          size="sm"
        >
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vehículo disponible</label>
              <select
                value={selectedVehicleId}
                onChange={(e) => setSelectedVehicleId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Selecciona vehículo</option>
                {vehicles.map((v) => (
                  <option key={v.vehicleId} value={v.vehicleId}>
                    {v.brand} {v.model} · {v.plate}
                  </option>
                ))}
              </select>
              {vehicles.length === 0 && (
                <p className="text-xs text-gray-400 mt-1">No hay vehículos disponibles.</p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setAssignModal(null)}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={handleAssignVehicle}
                disabled={!selectedVehicleId || saving}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Asignando...' : 'Asignar'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
