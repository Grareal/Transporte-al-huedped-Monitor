import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, Loader2, CheckCircle, Navigation, Search, User, Calendar } from 'lucide-react';
import {
  getGuestZones,
  createGuestRequest,
  lookupReservation,
  type GuestZone,
  type ReservationInfo,
} from '../api/guest';

type Step = 'form' | 'submitting' | 'done' | 'error';

export function Guest() {
  const [params] = useSearchParams();
  const fromZoneId = params.get('from') ? Number(params.get('from')) : undefined;

  const [zones, setZones]           = useState<GuestZone[]>([]);
  const [zonesLoading, setZonesLoading] = useState(true);

  // Reservation lookup
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching]     = useState(false);
  const [reservation, setReservation] = useState<ReservationInfo | null>(null);
  const [searchError, setSearchError] = useState('');

  // Form fields
  const [guestName, setGuestName] = useState('');
  const [room, setRoom]           = useState('');
  const [selectedDest, setSelectedDest] = useState<number | null>(null);
  const [gps, setGps]             = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'getting' | 'ok' | 'denied'>('idle');

  const [step, setStep]     = useState<Step>('form');
  const [folio, setFolio]   = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Load zones
  useEffect(() => {
    getGuestZones()
      .then(setZones)
      .catch(() => {})
      .finally(() => setZonesLoading(false));
  }, []);

  // Auto-request GPS
  useEffect(() => {
    if (!navigator.geolocation) return;
    setGpsStatus('getting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus('ok');
      },
      () => setGpsStatus('denied'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const originZone = fromZoneId ? zones.find((z) => z.zoneId === fromZoneId) : undefined;
  const destZones  = zones.filter((z) => z.zoneId !== fromZoneId);

  const handleLookup = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchError('');
    setReservation(null);
    try {
      const res = await lookupReservation(searchQuery.trim());
      setReservation(res);
      if (res.fullName)  setGuestName(res.fullName);
      if (res.room)      setRoom(res.room);
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { error?: string } } })?.response?.data?.error
        ?? 'No se encontró reserva. Verifica el número.';
      setSearchError(msg);
    }
    setSearching(false);
  };

  const handleSubmit = async () => {
    if (!selectedDest) return;
    setStep('submitting');
    try {
      const result = await createGuestRequest({
        guestName:   guestName.trim() || undefined,
        room:        room.trim() || undefined,
        originLatitude:  gps?.lat ?? 0,
        originLongitude: gps?.lng ?? 0,
        originZoneId:    fromZoneId,
        originDescription: originZone?.name,
        destinationZoneId: selectedDest,
        destinationDescription: zones.find((z) => z.zoneId === selectedDest)?.name,
        comments: reservation?.confirmationNo
          ? `Confirmación: ${reservation.confirmationNo}`
          : undefined,
      });
      setFolio(result.folio);
      setStep('done');
    } catch {
      setErrorMsg('Error al enviar la solicitud. Intenta de nuevo.');
      setStep('error');
    }
  };

  const reset = () => {
    setSelectedDest(null);
    setGuestName('');
    setRoom('');
    setReservation(null);
    setSearchQuery('');
    setSearchError('');
    setFolio('');
    setErrorMsg('');
    setStep('form');
  };

  if (step === 'done')  return <SuccessScreen folio={folio} onReset={reset} />;
  if (step === 'error') return <ErrorScreen msg={errorMsg} onReset={reset} />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-blue-950 flex flex-col">
      {/* Header */}
      <div className="px-6 pt-10 pb-6 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-white/10 rounded-2xl mb-4">
          <Navigation size={32} className="text-white" />
        </div>
        <h1 className="text-2xl font-bold text-white">Transporte Vidanta</h1>
        <p className="text-blue-200 text-sm mt-1">Solicitud de transporte · VINV</p>
      </div>

      {/* Card */}
      <div className="flex-1 bg-white rounded-t-3xl px-5 pt-6 pb-10 space-y-5 overflow-y-auto">

        {/* GPS / origin indicator */}
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm
            ${gpsStatus === 'ok' ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-600'}`}
        >
          <MapPin size={16} className="shrink-0" />
          <span className="flex-1">
            {originZone
              ? `Ubicación: ${originZone.name}`
              : gpsStatus === 'getting' ? 'Detectando ubicación...'
              : gpsStatus === 'ok'      ? 'Ubicación capturada'
              : gpsStatus === 'denied'  ? 'Ubicación no disponible'
              : 'Detectando ubicación...'}
          </span>
          {gpsStatus === 'getting' && <Loader2 size={14} className="animate-spin shrink-0" />}
        </div>

        {/* Reservation lookup */}
        <div className="space-y-3">
          <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
            Buscar reserva (opcional)
          </p>
          <div className="flex gap-2">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLookup()}
              placeholder="Habitación o No. de confirmación"
              className="flex-1 px-4 py-4 rounded-2xl border-2 border-gray-100 bg-gray-50 text-base focus:outline-none focus:border-blue-400"
            />
            <button
              onClick={handleLookup}
              disabled={searching || !searchQuery.trim()}
              className="flex items-center justify-center w-14 h-14 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-2xl transition-colors"
            >
              {searching ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
            </button>
          </div>

          {searchError && (
            <p className="text-sm text-red-500 px-1">{searchError}</p>
          )}

          {reservation && (
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-2">
                <User size={16} className="text-blue-600 shrink-0" />
                <p className="font-semibold text-gray-900">{reservation.fullName}</p>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
                {reservation.room && (
                  <span><span className="text-gray-400">Hab. </span>{reservation.room}</span>
                )}
                {reservation.roomType && (
                  <span><span className="text-gray-400">Tipo: </span>{reservation.roomType}</span>
                )}
                {reservation.resvStatus && (
                  <span className={`font-medium ${
                    reservation.resvStatus === 'CHECKEDIN' ? 'text-green-600' : 'text-blue-600'
                  }`}>
                    {reservation.resvStatus === 'CHECKEDIN' ? 'Hospedado' : reservation.resvStatus}
                  </span>
                )}
              </div>
              {(reservation.beginDate || reservation.endDate) && (
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <Calendar size={12} />
                  {reservation.beginDate && (
                    <span>Entrada: {new Date(reservation.beginDate).toLocaleDateString('es-MX')}</span>
                  )}
                  {reservation.endDate && (
                    <span>· Salida: {new Date(reservation.endDate).toLocaleDateString('es-MX')}</span>
                  )}
                </div>
              )}
              {reservation.accompanyingNames && (
                <p className="text-xs text-gray-500">
                  Acompañantes: {reservation.accompanyingNames}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Manual name/room (show if no reservation or to override) */}
        {!reservation && (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              Datos del huésped
            </p>
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Nombre (opcional)"
              className="w-full px-4 py-4 rounded-2xl border-2 border-gray-100 bg-gray-50 text-base focus:outline-none focus:border-blue-400"
            />
            <input
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Habitación o villa (opcional)"
              className="w-full px-4 py-4 rounded-2xl border-2 border-gray-100 bg-gray-50 text-base focus:outline-none focus:border-blue-400"
            />
          </div>
        )}

        {/* Destination selection */}
        <div>
          <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
            ¿A dónde quieres ir?
          </p>
          {zonesLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 size={28} className="animate-spin text-blue-400" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {destZones.map((zone) => {
                const selected = selectedDest === zone.zoneId;
                return (
                  <button
                    key={zone.zoneId}
                    onClick={() => setSelectedDest(zone.zoneId)}
                    className={`
                      relative flex flex-col items-center justify-center
                      h-28 rounded-2xl border-2 font-semibold text-base transition-all active:scale-95
                      ${selected
                        ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-md shadow-blue-100'
                        : 'border-gray-100 bg-gray-50 text-gray-700 hover:border-blue-200'}
                    `}
                  >
                    <MapPin size={20} className={`mb-1.5 ${selected ? 'text-blue-500' : 'text-gray-400'}`} />
                    <span className="text-center leading-snug px-2">{zone.name}</span>
                    {zone.description && (
                      <span className="text-[11px] text-gray-400 mt-0.5 px-2 text-center leading-tight">
                        {zone.description}
                      </span>
                    )}
                    {selected && (
                      <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-blue-500 rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={!selectedDest || step === 'submitting'}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed
            text-white font-bold py-5 rounded-2xl text-xl transition-all active:scale-95 shadow-lg shadow-blue-100"
        >
          {step === 'submitting' ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 size={20} className="animate-spin" />
              Enviando...
            </span>
          ) : 'Solicitar transporte'}
        </button>
      </div>
    </div>
  );
}

function SuccessScreen({ folio, onReset }: { folio: string; onReset: () => void }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-blue-950 flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center space-y-5">
        <div className="flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mx-auto">
          <CheckCircle size={40} className="text-green-500" />
        </div>
        <div className="space-y-1">
          <p className="text-2xl font-bold text-gray-900">¡Solicitud enviada!</p>
          <p className="text-gray-500 text-sm">Un conductor será asignado en breve</p>
        </div>
        <div className="bg-gray-50 rounded-2xl py-4 px-6">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-1">Folio</p>
          <p className="font-mono text-xl font-bold text-blue-700">{folio}</p>
        </div>
        <p className="text-xs text-gray-400">
          Muestra este folio al personal si necesitas ayuda con tu traslado.
        </p>
        <button
          onClick={onReset}
          className="w-full border-2 border-gray-200 text-gray-600 font-semibold py-4 rounded-2xl text-base hover:bg-gray-50"
        >
          Nueva solicitud
        </button>
      </div>
    </div>
  );
}

function ErrorScreen({ msg, onReset }: { msg: string; onReset: () => void }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-blue-950 flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center space-y-4">
        <p className="text-2xl font-bold text-red-600">Error</p>
        <p className="text-gray-600 text-sm">{msg}</p>
        <button
          onClick={onReset}
          className="w-full bg-blue-600 text-white font-semibold py-4 rounded-2xl text-lg"
        >
          Intentar de nuevo
        </button>
      </div>
    </div>
  );
}
