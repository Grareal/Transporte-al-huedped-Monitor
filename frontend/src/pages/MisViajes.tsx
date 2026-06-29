import { useEffect, useState } from 'react';
import { RefreshCw, MapPin, XCircle, CheckCircle, Bell } from 'lucide-react';
import { getMyRequests, updateStatus, cancelRequest } from '../api/requests';
import { pingLocation } from '../api/locations';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
import { useSignalR } from '../hooks/useSignalR';
import { useAuthStore } from '../store/authStore';
import {
  formatDate,
  statusLabel,
  statusColor,
  priorityLabel,
  priorityColor,
  nextStatusOptions,
} from '../utils/formatters';
import type { TransportRequest, RequestStatus } from '../types';

// Steps visible in the progress bar (excluding terminal states)
const FLOW_STEPS: RequestStatus[] = ['Asignada', 'EnCamino', 'LlegoAlPunto', 'Atendiendo', 'Finalizada'];

const stepAction: Partial<Record<RequestStatus, string>> = {
  Asignada:     'Aceptar y salir al punto',
  EnCamino:     'Llegué al punto de recogida',
  LlegoAlPunto: 'Iniciar servicio — pasajero a bordo',
  Atendiendo:   'Finalizar servicio',
};

const stepHint: Partial<Record<RequestStatus, string>> = {
  Asignada:     'Se te ha asignado este viaje. Acepta para confirmar y salir.',
  EnCamino:     'Pulsa cuando hayas llegado al punto de recogida.',
  LlegoAlPunto: 'Pulsa cuando el pasajero esté a bordo.',
  Atendiendo:   'Pulsa cuando hayas dejado al pasajero en su destino.',
};

const stepNextLabel: Partial<Record<RequestStatus, string>> = {
  Asignada:     'En camino',
  EnCamino:     'Llegó al punto',
  LlegoAlPunto: 'Atendiendo',
  Atendiendo:   'Finalizada',
};

export function MisViajes() {
  const driverId = useAuthStore((s) => s.driverId);

  const [requests, setRequests] = useState<TransportRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [advancing, setAdvancing] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'active' | 'denied'>('idle');

  // Cancel modal
  const [cancelTarget, setCancelTarget] = useState<TransportRequest | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getMyRequests();
      setRequests(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);
  useSignalR({ ReceiveRequestUpdated: () => load() });

  const active = requests.filter((r) => !['Finalizada', 'Cancelada'].includes(r.status));
  const past   = requests.filter((r) => ['Finalizada', 'Cancelada'].includes(r.status));

  // GPS tracking while there are active trips
  useEffect(() => {
    if (!driverId || active.length === 0) {
      setGpsStatus('idle');
      return;
    }
    if (!navigator.geolocation) { setGpsStatus('denied'); return; }

    const sendPing = () => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsStatus('active');
          pingLocation(driverId, {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            speed: pos.coords.speed ?? undefined,
            heading: pos.coords.heading ?? undefined,
            timestamp: new Date().toISOString(),
          }).catch(() => {});
        },
        () => setGpsStatus('denied'),
        { enableHighAccuracy: true, timeout: 8000 }
      );
    };

    sendPing();
    const id = setInterval(sendPing, 10000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driverId, active.length]);

  const handleAdvance = async (r: TransportRequest) => {
    const next = nextStatusOptions[r.status]?.[0];
    if (!next) return;
    setAdvancing(r.requestId);
    try {
      await updateStatus(r.requestId, { status: next });
      await load();
    } catch {}
    setAdvancing(null);
  };

  const handleCancel = async () => {
    if (!cancelTarget || !cancelReason.trim()) return;
    setCancelling(true);
    try {
      await cancelRequest(cancelTarget.requestId, { reason: cancelReason });
      setCancelTarget(null);
      setCancelReason('');
      await load();
    } catch {}
    setCancelling(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Mis Viajes</h1>
          <p className="text-sm text-gray-500">Tus asignaciones de transporte</p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
        >
          <RefreshCw size={14} />
          Actualizar
        </button>
      </div>

      {/* GPS banner */}
      {gpsStatus !== 'idle' && (
        <div
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium
            ${gpsStatus === 'active' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}
        >
          <MapPin size={13} className="shrink-0" />
          {gpsStatus === 'active'
            ? 'Compartiendo ubicación en tiempo real'
            : 'No se pudo obtener tu ubicación — revisa los permisos de ubicación'}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : (
        <>
          {/* Active trips */}
          {/* New assignment alert */}
          {active.some((r) => r.status === 'Asignada') && (
            <div className="flex items-center gap-3 bg-blue-600 text-white px-4 py-3.5 rounded-xl shadow-lg shadow-blue-200">
              <Bell size={18} className="shrink-0 animate-pulse" />
              <div>
                <p className="font-semibold text-sm">¡Nuevo viaje asignado!</p>
                <p className="text-blue-100 text-xs">Revisa los detalles y acepta para comenzar</p>
              </div>
            </div>
          )}

          {active.length === 0 ? (
            <div className="text-center py-14 text-gray-400">
              <p className="text-sm font-medium">Sin viajes activos</p>
              <p className="text-xs mt-1">Cuando te asignen una solicitud aparecerá aquí</p>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                Activos · {active.length}
              </p>
              {active.map((r) => (
                <TripCard
                  key={r.requestId}
                  r={r}
                  advancing={advancing === r.requestId}
                  onAdvance={() => handleAdvance(r)}
                  onCancel={() => { setCancelTarget(r); setCancelReason(''); }}
                />
              ))}
            </div>
          )}

          {/* History */}
          {past.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                Historial reciente
              </p>
              {past.slice(0, 15).map((r) => (
                <div key={r.requestId} className="bg-white rounded-xl border border-gray-100 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                      <span className="font-mono text-xs text-gray-400 shrink-0">{r.folio}</span>
                      <Badge label={statusLabel[r.status]} colorClass={statusColor[r.status]} />
                      <span className="text-sm text-gray-700 truncate">{r.requesterName}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-gray-400">{formatDate(r.createdAt)}</p>
                      {r.originZoneName && (
                        <p className="text-xs text-gray-400 mt-0.5">
                          {r.originZoneName} → {r.destinationZoneName ?? '—'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Cancel modal */}
      {cancelTarget && (
        <Modal
          title={`Cancelar · ${cancelTarget.folio}`}
          onClose={() => setCancelTarget(null)}
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-sm text-gray-500">
              Cancelar liberará el viaje y cambiará tu estado a Disponible.
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Motivo de cancelación
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
                placeholder="Describe el motivo..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Volver
              </button>
              <button
                onClick={handleCancel}
                disabled={!cancelReason.trim() || cancelling}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {cancelling ? 'Cancelando...' : 'Confirmar cancelación'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function TripCard({
  r,
  advancing,
  onAdvance,
  onCancel,
}: {
  r: TransportRequest;
  advancing: boolean;
  onAdvance: () => void;
  onCancel: () => void;
}) {
  const nextSt = nextStatusOptions[r.status]?.[0];
  const currentStep = FLOW_STEPS.indexOf(r.status);
  const isFinished = r.status === 'Finalizada';

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Top strip */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-xs text-gray-400">{r.folio}</span>
          <Badge label={priorityLabel[r.priority]} colorClass={priorityColor[r.priority]} />
        </div>
        <Badge label={statusLabel[r.status]} colorClass={statusColor[r.status]} />
      </div>

      <div className="px-5 py-4 space-y-4">
        {/* Requester & route */}
        <div>
          <p className="font-semibold text-gray-900">{r.requesterName}</p>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-gray-600 mt-1">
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
          {r.comments && (
            <p className="text-xs text-gray-400 mt-1 italic">{r.comments}</p>
          )}
          <p className="text-xs text-gray-400 mt-1">{formatDate(r.createdAt)}</p>
        </div>

        {/* Progress steps */}
        <div className="flex items-center gap-1">
          {FLOW_STEPS.map((step, i) => {
            const done    = i < currentStep;
            const current = i === currentStep;
            return (
              <div key={step} className="flex items-center flex-1 min-w-0">
                <div
                  className={`flex items-center justify-center w-6 h-6 rounded-full shrink-0 text-xs font-bold
                    ${done    ? 'bg-green-500 text-white'
                    : current ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-400'}`}
                >
                  {done ? <CheckCircle size={14} /> : i + 1}
                </div>
                <p
                  className={`text-[10px] leading-tight ml-1 truncate
                    ${done ? 'text-green-600' : current ? 'text-blue-600 font-semibold' : 'text-gray-400'}`}
                >
                  {statusLabel[step]}
                </p>
                {i < FLOW_STEPS.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 mx-1 rounded
                      ${done ? 'bg-green-400' : 'bg-gray-200'}`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Action area */}
        {!isFinished && nextSt && stepAction[r.status] && (
          <div className="space-y-2 pt-1">
            {stepHint[r.status] && (
              <p className="text-xs text-gray-500">{stepHint[r.status]}</p>
            )}
            <button
              onClick={onAdvance}
              disabled={advancing}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700
                disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl text-sm transition-colors"
            >
              {advancing ? (
                'Actualizando...'
              ) : (
                <>
                  {r.status === 'Atendiendo' && <CheckCircle size={16} />}
                  {stepAction[r.status]}
                  {stepNextLabel[r.status] && (
                    <span className="text-blue-200 text-xs font-normal">
                      → {stepNextLabel[r.status]}
                    </span>
                  )}
                </>
              )}
            </button>
            <button
              onClick={onCancel}
              className="w-full flex items-center justify-center gap-1.5 text-red-500 hover:text-red-700
                text-xs font-medium py-2 rounded-xl hover:bg-red-50 transition-colors"
            >
              <XCircle size={13} />
              Cancelar servicio
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
