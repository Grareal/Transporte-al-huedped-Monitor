import { useEffect, useState, useRef } from 'react';
import { MapPin, Wifi, Navigation, List, Map as MapIcon, ExternalLink } from 'lucide-react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import { getLiveLocations } from '../api/dashboard';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
import { useSignalR } from '../hooks/useSignalR';
import { timeAgo, driverStatusColor } from '../utils/formatters';
import type { DriverLocationDto } from '../types';

// Fix Leaflet default icon paths broken by Vite bundling
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon   from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl:       markerIcon,
  shadowUrl:     markerShadow,
});

/** Colored circle icon based on driver status */
function makeDriverIcon(status: string) {
  const color =
    status === 'Disponible' ? '#22c55e'
    : status === 'Ocupado'  ? '#3b82f6'
    : '#9ca3af';

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44">
      <circle cx="18" cy="18" r="16" fill="${color}" stroke="white" stroke-width="3"/>
      <path d="M18 36 L10 24 Q5 16 18 12 Q31 16 26 24 Z" fill="${color}" opacity="0.7"/>
      <text x="18" y="22" text-anchor="middle" font-size="13" font-family="sans-serif"
            font-weight="bold" fill="white">🚗</text>
    </svg>`;

  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -44],
  });
}

/** Fly/fit map to show all driver markers */
function FitBounds({ locations }: { locations: DriverLocationDto[] }) {
  const map = useMap();
  const fittedRef = useRef(false);

  useEffect(() => {
    const valid = locations.filter(
      (l) => Number(l.latitude) !== 0 && Number(l.longitude) !== 0,
    );
    if (valid.length === 0 || fittedRef.current) return;

    if (valid.length === 1) {
      map.setView([Number(valid[0].latitude), Number(valid[0].longitude)], 15);
    } else {
      const bounds = L.latLngBounds(
        valid.map((l) => [Number(l.latitude), Number(l.longitude)]),
      );
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 16 });
    }
    fittedRef.current = true;
  }, [locations, map]);

  return null;
}

type ViewMode = 'cards' | 'map' | 'split';

export function Mapa() {
  const [locations, setLocations] = useState<DriverLocationDto[]>([]);
  const [loading, setLoading]     = useState(true);
  const [view, setView]           = useState<ViewMode>('split');
  const [selected, setSelected]   = useState<DriverLocationDto | null>(null);

  const load = async () => {
    try {
      const data = await getLiveLocations();
      setLocations(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  useSignalR({
    ReceiveLocationUpdated: () => load(),
    ReceiveRequestUpdated:  () => load(),
  });

  const active   = locations.filter((l) => l.status !== 'Inactivo');
  const inactive = locations.filter((l) => l.status === 'Inactivo');
  const mapLocations = locations.filter(
    (l) => Number(l.latitude) !== 0 && Number(l.longitude) !== 0,
  );

  // Default center = Nuevo Vallarta (fallback when no coords)
  const defaultCenter: [number, number] = [20.71, -105.30];

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Mapa en Vivo</h1>
          <p className="text-sm text-gray-500">
            Ubicación en tiempo real · {active.length} activos
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs text-green-600 font-medium">
            <Wifi size={12} />
            Tiempo real
          </span>
          {/* View toggle */}
          <div className="flex bg-gray-100 rounded-lg p-0.5">
            {([
              { mode: 'cards' as ViewMode, icon: <List size={14} />,    label: 'Tarjetas' },
              { mode: 'split' as ViewMode, icon: <Navigation size={14} />, label: 'Split' },
              { mode: 'map'   as ViewMode, icon: <MapIcon size={14} />, label: 'Mapa' },
            ] as const).map(({ mode, icon, label }) => (
              <button
                key={mode}
                onClick={() => setView(mode)}
                title={label}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  view === mode
                    ? 'bg-white shadow text-gray-900'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {icon}
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
          <button
            onClick={load}
            className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-100"
          >
            Actualizar
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : locations.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <MapPin size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-sm font-medium">Sin ubicaciones activas</p>
          <p className="text-xs mt-1">Los conductores aparecerán aquí cuando compartan su ubicación</p>
        </div>
      ) : (
        <div
          className={`flex gap-4 ${
            view === 'split' ? 'flex-row' : 'flex-col'
          }`}
          style={{ minHeight: 480 }}
        >
          {/* Cards panel */}
          {(view === 'cards' || view === 'split') && (
            <div
              className={`space-y-3 overflow-y-auto ${
                view === 'split' ? 'w-80 shrink-0' : 'w-full'
              }`}
            >
              {active.length > 0 && (
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Activos
                </p>
              )}
              {active.map((loc) => (
                <DriverCard
                  key={loc.driverId}
                  loc={loc}
                  isSelected={selected?.driverId === loc.driverId}
                  onClick={() =>
                    setSelected((s) => (s?.driverId === loc.driverId ? null : loc))
                  }
                />
              ))}
              {inactive.length > 0 && (
                <>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mt-4">
                    Inactivos
                  </p>
                  {inactive.map((loc) => (
                    <DriverCard
                      key={loc.driverId}
                      loc={loc}
                      isSelected={selected?.driverId === loc.driverId}
                      onClick={() =>
                        setSelected((s) => (s?.driverId === loc.driverId ? null : loc))
                      }
                    />
                  ))}
                </>
              )}
            </div>
          )}

          {/* Map panel */}
          {(view === 'map' || view === 'split') && (
            <div className="flex-1 rounded-xl overflow-hidden border border-gray-200 shadow-sm" style={{ minHeight: 460 }}>
              <MapContainer
                center={defaultCenter}
                zoom={14}
                style={{ height: '100%', width: '100%' }}
                scrollWheelZoom
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <FitBounds locations={mapLocations} />

                {mapLocations.map((loc) => (
                  <Marker
                    key={loc.driverId}
                    position={[Number(loc.latitude), Number(loc.longitude)]}
                    icon={makeDriverIcon(loc.status)}
                    eventHandlers={{
                      click: () => setSelected(loc),
                    }}
                  >
                    <Popup maxWidth={260}>
                      <DriverPopup loc={loc} />
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Driver Card ─────────────────────────────────────────────────────────── */
function DriverCard({
  loc,
  isSelected,
  onClick,
}: {
  loc: DriverLocationDto;
  isSelected: boolean;
  onClick: () => void;
}) {
  const lat = Number(loc.latitude);
  const lng = Number(loc.longitude);
  const hasCoords = lat !== 0 && lng !== 0;
  const gmapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl border shadow-sm p-4 cursor-pointer transition-all ${
        isSelected
          ? 'border-blue-400 ring-2 ring-blue-100'
          : 'border-gray-100 hover:border-gray-200'
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <div>
          <p className="font-semibold text-gray-900 text-sm">{loc.driverName}</p>
          {loc.vehiclePlate && (
            <p className="text-xs text-gray-400 mt-0.5">{loc.vehiclePlate}</p>
          )}
          {loc.activeRequestId && (
            <p className="text-xs font-mono text-blue-600 mt-0.5">
              Req #{loc.activeRequestId}
            </p>
          )}
        </div>
        <Badge label={loc.status} colorClass={driverStatusColor[loc.status]} />
      </div>

      <div className="space-y-1.5">
        {hasCoords && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <MapPin size={11} className="text-gray-400 shrink-0" />
              <span className="font-mono">{lat.toFixed(5)}, {lng.toFixed(5)}</span>
            </div>
            <a
              href={gmapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-700 font-medium"
              title="Abrir en Google Maps"
            >
              <ExternalLink size={11} />
              Maps
            </a>
          </div>
        )}

        {loc.speed != null && Number(loc.speed) > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <Navigation size={11} className="text-gray-400 shrink-0" />
            <span>{Number(loc.speed).toFixed(1)} km/h</span>
          </div>
        )}

        <p className="text-xs text-gray-400">
          Actualizado {timeAgo(loc.recordedAt)}
        </p>
      </div>
    </div>
  );
}

/* ── Map Popup ───────────────────────────────────────────────────────────── */
function DriverPopup({ loc }: { loc: DriverLocationDto }) {
  const lat = Number(loc.latitude);
  const lng = Number(loc.longitude);
  const gmapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;

  return (
    <div className="text-sm space-y-1.5 min-w-[180px]">
      <p className="font-bold text-gray-900">{loc.driverName}</p>
      {loc.vehiclePlate && (
        <p className="text-xs text-gray-500">{loc.vehiclePlate}</p>
      )}
      <p className={`text-xs font-medium ${
        loc.status === 'Disponible' ? 'text-green-600'
        : loc.status === 'Ocupado'  ? 'text-blue-600'
        : 'text-gray-400'
      }`}>{loc.status}</p>
      {loc.activeRequestId && (
        <p className="text-xs text-blue-600 font-mono">Req #{loc.activeRequestId}</p>
      )}
      {loc.speed != null && Number(loc.speed) > 0 && (
        <p className="text-xs text-gray-500">{Number(loc.speed).toFixed(1)} km/h</p>
      )}
      <p className="text-xs text-gray-400">{timeAgo(loc.recordedAt)}</p>
      <a
        href={gmapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1 text-xs text-blue-600 hover:underline font-medium mt-2"
      >
        <ExternalLink size={11} />
        Abrir en Google Maps
      </a>
    </div>
  );
}
