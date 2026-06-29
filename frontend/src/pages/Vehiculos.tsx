import { useEffect, useState } from 'react';
import { Plus, Pencil, PowerOff } from 'lucide-react';
import { listVehicles, createVehicle, updateVehicle, deactivateVehicle } from '../api/vehicles';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
import { vehicleStatusColor } from '../utils/formatters';
import type { Vehicle, CreateVehicleDto } from '../types';

const PAGE_SIZE = 20;

const emptyForm = (): CreateVehicleDto => ({
  plate: '',
  brand: '',
  model: '',
  year: undefined,
  color: '',
  vehicleType: '',
  capacity: undefined,
});

export function Vehiculos() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editVehicle, setEditVehicle] = useState<Vehicle | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<CreateVehicleDto>(emptyForm());

  const load = async () => {
    setLoading(true);
    try {
      const result = await listVehicles({ page, pageSize: PAGE_SIZE });
      setVehicles(result.items);
      setTotal(result.totalCount);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [page]);

  const openCreate = () => {
    setForm(emptyForm());
    setEditVehicle(null);
    setShowCreate(true);
  };

  const openEdit = (v: Vehicle) => {
    setForm({
      plate: v.plate,
      brand: v.brand,
      model: v.model,
      year: v.year,
      color: v.color,
      vehicleType: v.vehicleType,
      capacity: v.capacity,
    });
    setEditVehicle(v);
    setShowCreate(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editVehicle) {
        await updateVehicle(editVehicle.vehicleId, form);
      } else {
        await createVehicle(form);
      }
      setShowCreate(false);
      load();
    } catch {}
    setSaving(false);
  };

  const handleDeactivate = async (v: Vehicle) => {
    if (!window.confirm(`¿Desactivar el vehículo ${v.plate}?`)) return;
    await deactivateVehicle(v.vehicleId).catch(() => {});
    load();
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Vehículos</h1>
          <p className="text-sm text-gray-500">{total} vehículos registrados</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={15} />
          Nuevo vehículo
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
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Placa</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Marca / Modelo</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Año</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Color</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Tipo</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Capacidad</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Estado</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {vehicles.map((v) => (
                  <tr key={v.vehicleId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono font-semibold text-gray-900">{v.plate}</td>
                    <td className="px-4 py-3 text-gray-700">{v.brand} {v.model}</td>
                    <td className="px-4 py-3 text-gray-600">{v.year ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{v.color ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{v.vehicleType ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{v.capacity ?? '—'}</td>
                    <td className="px-4 py-3">
                      <Badge label={v.status} colorClass={vehicleStatusColor[v.status]} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEdit(v)}
                          title="Editar vehículo"
                          className="p-1.5 rounded hover:bg-blue-50 text-blue-400 hover:text-blue-600"
                        >
                          <Pencil size={14} />
                        </button>
                        {v.isActive && (
                          <button
                            onClick={() => handleDeactivate(v)}
                            title="Desactivar vehículo"
                            className="p-1.5 rounded hover:bg-red-50 text-red-300 hover:text-red-500"
                          >
                            <PowerOff size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {vehicles.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-gray-400 text-sm">
                      No hay vehículos registrados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
              <span>{total} vehículos</span>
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

      {/* Create / Edit Modal */}
      {showCreate && (
        <Modal
          title={editVehicle ? `Editar ${editVehicle.plate}` : 'Nuevo vehículo'}
          onClose={() => setShowCreate(false)}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Placa *</label>
                <input
                  value={form.plate}
                  onChange={(e) => setForm((f) => ({ ...f, plate: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: ABC-1234"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Marca *</label>
                <input
                  value={form.brand}
                  onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: Toyota"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Modelo *</label>
                <input
                  value={form.model}
                  onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: Hiace"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Año</label>
                <input
                  type="number"
                  value={form.year ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, year: e.target.value ? +e.target.value : undefined }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: 2023"
                  min={1990}
                  max={2030}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                <input
                  value={form.color ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: Blanco"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                <input
                  value={form.vehicleType ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, vehicleType: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: Van, Sedan, Pickup"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Capacidad (personas)</label>
                <input
                  type="number"
                  value={form.capacity ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value ? +e.target.value : undefined }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: 8"
                  min={1}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={!form.plate || !form.brand || !form.model || saving}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Guardando...' : editVehicle ? 'Guardar cambios' : 'Crear vehículo'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
