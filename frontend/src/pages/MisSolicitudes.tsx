import { useEffect, useState } from 'react';
import { Plus, XCircle } from 'lucide-react';
import { getMyRequests, createRequest, cancelRequest } from '../api/requests';
import { listZones } from '../api/zones';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
import { useSignalR } from '../hooks/useSignalR';
import {
  formatDate,
  statusLabel,
  statusColor,
  priorityLabel,
  priorityColor,
} from '../utils/formatters';
import type { TransportRequest, Zone, CreateRequestDto, RequestPriority } from '../types';

const emptyForm = (): CreateRequestDto => ({
  originZoneId: undefined,
  destinationZoneId: undefined,
  originDescription: '',
  destinationDescription: '',
  requestType: '',
  priority: 'Normal',
  comments: '',
});

export function MisSolicitudes() {
  const [requests, setRequests] = useState<TransportRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [zones, setZones] = useState<Zone[]>([]);

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<CreateRequestDto>(emptyForm());
  const [saving, setSaving] = useState(false);

  const [cancelModal, setCancelModal] = useState<TransportRequest | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [reqs, zs] = await Promise.all([getMyRequests(), listZones()]);
      setRequests(reqs);
      setZones(zs.filter((z) => z.isActive));
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);
  useSignalR({ ReceiveRequestUpdated: () => load() });

  const handleCreate = async () => {
    setSaving(true);
    try {
      await createRequest(form);
      setShowCreate(false);
      setForm(emptyForm());
      load();
    } catch {}
    setSaving(false);
  };

  const handleCancel = async () => {
    if (!cancelModal || !cancelReason.trim()) return;
    setSaving(true);
    try {
      await cancelRequest(cancelModal.requestId, { reason: cancelReason });
      setCancelModal(null);
      setCancelReason('');
      load();
    } catch {}
    setSaving(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Mis Solicitudes</h1>
          <p className="text-sm text-gray-500">Historial y estado de tus solicitudes de transporte</p>
        </div>
        <button
          onClick={() => { setForm(emptyForm()); setShowCreate(true); }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={15} />
          Nueva solicitud
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : (
        <div className="space-y-3">
          {requests.length === 0 && (
            <div className="text-center py-14 text-gray-400">
              <p className="text-sm">No tienes solicitudes aún. Crea tu primera solicitud.</p>
            </div>
          )}
          {requests.map((r) => (
            <div key={r.requestId} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="font-mono text-xs text-gray-400">{r.folio}</span>
                    <Badge label={statusLabel[r.status]} colorClass={statusColor[r.status]} />
                    <Badge label={priorityLabel[r.priority]} colorClass={priorityColor[r.priority]} />
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-700">
                    <span>
                      <span className="text-xs text-gray-400">De: </span>
                      {r.originZoneName ?? '—'}
                      {r.originDescription && ` · ${r.originDescription}`}
                    </span>
                    <span>
                      <span className="text-xs text-gray-400">A: </span>
                      {r.destinationZoneName ?? '—'}
                      {r.destinationDescription && ` · ${r.destinationDescription}`}
                    </span>
                  </div>
                  {r.assignedDriverName && (
                    <p className="text-xs text-blue-600 mt-1">Conductor: {r.assignedDriverName}</p>
                  )}
                  {r.cancellationReason && (
                    <p className="text-xs text-red-500 mt-1">Cancelado: {r.cancellationReason}</p>
                  )}
                  {r.comments && (
                    <p className="text-xs text-gray-400 mt-1 italic">{r.comments}</p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-gray-400">{formatDate(r.createdAt)}</p>
                  {r.status === 'Pendiente' && (
                    <button
                      onClick={() => { setCancelModal(r); setCancelReason(''); }}
                      className="mt-2 flex items-center gap-1 text-xs text-red-400 hover:text-red-600 ml-auto"
                    >
                      <XCircle size={12} />
                      Cancelar
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <Modal title="Nueva solicitud de transporte" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Zona de origen</label>
                <select
                  value={form.originZoneId ?? ''}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, originZoneId: e.target.value ? +e.target.value : undefined }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecciona zona</option>
                  {zones.map((z) => (
                    <option key={z.zoneId} value={z.zoneId}>{z.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Zona de destino</label>
                <select
                  value={form.destinationZoneId ?? ''}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, destinationZoneId: e.target.value ? +e.target.value : undefined }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecciona zona</option>
                  {zones.map((z) => (
                    <option key={z.zoneId} value={z.zoneId}>{z.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descripción del origen
                </label>
                <input
                  value={form.originDescription ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, originDescription: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: Lobby principal"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descripción del destino
                </label>
                <input
                  value={form.destinationDescription ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, destinationDescription: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: Suite 204"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de servicio</label>
                <input
                  value={form.requestType ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, requestType: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: Traslado huésped"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prioridad</label>
                <select
                  value={form.priority ?? 'Normal'}
                  onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as RequestPriority }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Normal">Normal</option>
                  <option value="Alta">Alta</option>
                  <option value="Urgente">Urgente</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Comentarios adicionales
              </label>
              <textarea
                value={form.comments ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, comments: e.target.value }))}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                placeholder="Información adicional..."
              />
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
                disabled={saving}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Enviando...' : 'Crear solicitud'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Cancel Modal */}
      {cancelModal && (
        <Modal
          title={`Cancelar solicitud ${cancelModal.folio}`}
          onClose={() => setCancelModal(null)}
          size="sm"
        >
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Motivo de cancelación
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                placeholder="Escribe el motivo..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setCancelModal(null)}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Volver
              </button>
              <button
                onClick={handleCancel}
                disabled={!cancelReason.trim() || saving}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {saving ? 'Cancelando...' : 'Cancelar solicitud'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
