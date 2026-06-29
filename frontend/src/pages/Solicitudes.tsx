import { useEffect, useState } from 'react';
import { Eye, UserCheck, XCircle, RefreshCw, ChevronRight } from 'lucide-react';
import {
  listRequests,
  getRequestHistory,
  assignDriver,
  reassignDriver,
  cancelRequest,
  updateStatus,
} from '../api/requests';
import { listDrivers } from '../api/drivers';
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
  nextStatusOptions,
  nextStatusLabel,
} from '../utils/formatters';
import type { TransportRequest, Driver, StatusHistoryEntry } from '../types';

const PAGE_SIZE = 20;
const ALL_STATUSES = [
  '', 'Pendiente', 'Asignada', 'EnCamino', 'LlegoAlPunto', 'Atendiendo', 'Finalizada', 'Cancelada',
] as const;

export function Solicitudes() {
  const [requests, setRequests] = useState<TransportRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [detailReq, setDetailReq] = useState<TransportRequest | null>(null);
  const [history, setHistory] = useState<StatusHistoryEntry[]>([]);

  const [assignReq, setAssignReq] = useState<TransportRequest | null>(null);
  const [availableDrivers, setAvailableDrivers] = useState<Driver[]>([]);
  const [selectedDriverId, setSelectedDriverId] = useState<number | null>(null);

  const [cancelReq, setCancelReq] = useState<TransportRequest | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const [advancing, setAdvancing] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const result = await listRequests({
        page,
        pageSize: PAGE_SIZE,
        status: statusFilter || undefined,
      });
      setRequests(result.items);
      setTotal(result.totalCount);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [page, statusFilter]);

  useSignalR({
    ReceiveRequestCreated: () => load(),
    ReceiveRequestUpdated: () => load(),
  });

  const openDetail = async (r: TransportRequest) => {
    setDetailReq(r);
    const hist = await getRequestHistory(r.requestId).catch(() => []);
    setHistory(hist);
  };

  const openAssign = async (r: TransportRequest) => {
    setAssignReq(r);
    setSelectedDriverId(null);
    const result = await listDrivers({ pageSize: 100, status: 'Disponible' }).catch(() => ({ items: [] as Driver[] }));
    setAvailableDrivers(result.items);
  };

  const handleAssign = async () => {
    if (!assignReq || !selectedDriverId) return;
    setSaving(true);
    try {
      if (assignReq.status === 'Pendiente') {
        await assignDriver(assignReq.requestId, { driverId: selectedDriverId });
      } else {
        await reassignDriver(assignReq.requestId, { driverId: selectedDriverId });
      }
      setAssignReq(null);
      load();
    } catch {}
    setSaving(false);
  };

  const handleCancel = async () => {
    if (!cancelReq || !cancelReason.trim()) return;
    setSaving(true);
    try {
      await cancelRequest(cancelReq.requestId, { reason: cancelReason });
      setCancelReq(null);
      setCancelReason('');
      load();
    } catch {}
    setSaving(false);
  };

  const handleAdvanceStatus = async (r: TransportRequest) => {
    const next = nextStatusOptions[r.status]?.[0];
    if (!next) return;
    setAdvancing(r.requestId);
    try {
      await updateStatus(r.requestId, { status: next });
      load();
    } catch {}
    setAdvancing(null);
  };

  const canAssign = (r: TransportRequest) =>
    ['Pendiente', 'Asignada', 'EnCamino'].includes(r.status);

  const canAdvance = (r: TransportRequest) =>
    (nextStatusOptions[r.status]?.length ?? 0) > 0 && r.status !== 'Pendiente';

  const canCancel = (r: TransportRequest) =>
    !['Finalizada', 'Cancelada'].includes(r.status);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Solicitudes</h1>
          <p className="text-sm text-gray-500">Gestión de solicitudes de transporte</p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
        >
          <RefreshCw size={14} />
          Actualizar
        </button>
      </div>

      {/* Status filter chips */}
      <div className="flex gap-2 flex-wrap">
        {ALL_STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              statusFilter === s
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
            }`}
          >
            {s === '' ? 'Todas' : (statusLabel as Record<string, string>)[s] ?? s}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Folio</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Solicitante</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Origen → Destino</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Prioridad</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Estado</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Conductor</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Solicitado</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {requests.map((r) => (
                  <tr key={r.requestId} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{r.folio}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900 max-w-[130px] truncate">{r.requesterName}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      {r.originZoneName ?? '—'}
                      <span className="mx-1 text-gray-300">→</span>
                      {r.destinationZoneName ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge label={priorityLabel[r.priority]} colorClass={priorityColor[r.priority]} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge label={statusLabel[r.status]} colorClass={statusColor[r.status]} />
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600 max-w-[110px] truncate">
                      {r.assignedDriverName ?? <span className="text-gray-400">Sin asignar</span>}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(r.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openDetail(r)}
                          title="Ver detalle"
                          className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                        >
                          <Eye size={14} />
                        </button>
                        {canAssign(r) && (
                          <button
                            onClick={() => openAssign(r)}
                            title={r.status === 'Pendiente' ? 'Asignar conductor' : 'Reasignar conductor'}
                            className="p-1.5 rounded hover:bg-blue-50 text-blue-400 hover:text-blue-600"
                          >
                            <UserCheck size={14} />
                          </button>
                        )}
                        {canAdvance(r) && (
                          <button
                            onClick={() => handleAdvanceStatus(r)}
                            disabled={advancing === r.requestId}
                            title={`Avanzar → ${nextStatusLabel[nextStatusOptions[r.status]?.[0] ?? 'Finalizada']}`}
                            className="p-1.5 rounded hover:bg-green-50 text-green-400 hover:text-green-600 disabled:opacity-40"
                          >
                            <ChevronRight size={14} />
                          </button>
                        )}
                        {canCancel(r) && (
                          <button
                            onClick={() => { setCancelReq(r); setCancelReason(''); }}
                            title="Cancelar solicitud"
                            className="p-1.5 rounded hover:bg-red-50 text-red-300 hover:text-red-500"
                          >
                            <XCircle size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-gray-400 text-sm">
                      No hay solicitudes con los filtros seleccionados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
              <span>{total} solicitudes</span>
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

      {/* Detail Modal */}
      {detailReq && (
        <Modal title={`Solicitud ${detailReq.folio}`} onClose={() => setDetailReq(null)} size="lg">
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Solicitante</p>
                <p className="font-medium text-gray-900">{detailReq.requesterName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">ID Solicitante</p>
                <p className="font-medium text-gray-900">#{detailReq.requesterUserId}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Origen</p>
                <p className="font-medium text-gray-900">
                  {detailReq.originZoneName ?? '—'}
                  {detailReq.originDescription && ` · ${detailReq.originDescription}`}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Destino</p>
                <p className="font-medium text-gray-900">
                  {detailReq.destinationZoneName ?? '—'}
                  {detailReq.destinationDescription && ` · ${detailReq.destinationDescription}`}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Prioridad</p>
                <Badge label={priorityLabel[detailReq.priority]} colorClass={priorityColor[detailReq.priority]} />
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Estado actual</p>
                <Badge label={statusLabel[detailReq.status]} colorClass={statusColor[detailReq.status]} />
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Conductor asignado</p>
                <p className="font-medium text-gray-900">{detailReq.assignedDriverName ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Tipo de servicio</p>
                <p className="font-medium text-gray-900">{detailReq.requestType ?? '—'}</p>
              </div>
              {detailReq.comments && (
                <div className="col-span-2">
                  <p className="text-xs text-gray-400 mb-0.5">Comentarios</p>
                  <p className="text-gray-700">{detailReq.comments}</p>
                </div>
              )}
              {detailReq.cancellationReason && (
                <div className="col-span-2">
                  <p className="text-xs text-gray-400 mb-0.5">Motivo de cancelación</p>
                  <p className="text-red-600">{detailReq.cancellationReason}</p>
                </div>
              )}
            </div>

            {history.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                  Historial de estados
                </p>
                <div className="space-y-2.5">
                  {history.map((h) => (
                    <div key={h.historyId} className="flex items-start gap-3 text-sm">
                      <Badge label={statusLabel[h.status]} colorClass={statusColor[h.status]} />
                      <div>
                        <p className="text-xs text-gray-500">
                          {formatDate(h.changedAt)} · {h.changedByUserName}
                        </p>
                        {h.comments && <p className="text-xs text-gray-400">{h.comments}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Assign Driver Modal */}
      {assignReq && (
        <Modal
          title={`${assignReq.status === 'Pendiente' ? 'Asignar' : 'Reasignar'} conductor — ${assignReq.folio}`}
          onClose={() => setAssignReq(null)}
        >
          <div className="space-y-4">
            {availableDrivers.length === 0 ? (
              <p className="text-center text-sm text-gray-400 py-6">
                No hay conductores disponibles en este momento.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {availableDrivers.map((d) => (
                  <label
                    key={d.driverId}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedDriverId === d.driverId
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="driver"
                      value={d.driverId}
                      checked={selectedDriverId === d.driverId}
                      onChange={() => setSelectedDriverId(d.driverId)}
                      className="accent-blue-600"
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{d.fullName}</p>
                      <p className="text-xs text-gray-500">
                        {d.vehiclePlate
                          ? `${d.vehicleBrand} ${d.vehicleModel} · ${d.vehiclePlate}`
                          : 'Sin vehículo asignado'}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setAssignReq(null)}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={handleAssign}
                disabled={!selectedDriverId || saving}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Asignando...' : 'Confirmar asignación'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Cancel Modal */}
      {cancelReq && (
        <Modal
          title={`Cancelar solicitud ${cancelReq.folio}`}
          onClose={() => setCancelReq(null)}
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
                onClick={() => setCancelReq(null)}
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
