import { useEffect, useState } from 'react';
import { FileSpreadsheet, Download, Search, RefreshCw } from 'lucide-react';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { getRequestsReport, type RequestReportRow, type ReportFilter } from '../api/reports';
import { listZones } from '../api/zones';
import { Spinner } from '../components/ui/Spinner';
import type { Zone } from '../types';

const ALL_STATUSES = [
  '', 'Pendiente', 'Asignada', 'EnCamino', 'LlegoAlPunto', 'Atendiendo', 'Finalizada', 'Cancelada',
] as const;

const STATUS_LABEL: Record<string, string> = {
  Pendiente:    'Pendiente',
  Asignada:     'Asignada',
  EnCamino:     'En Camino',
  LlegoAlPunto: 'Llegó al Punto',
  Atendiendo:   'Atendiendo',
  Finalizada:   'Finalizada',
  Cancelada:    'Cancelada',
};

const STATUS_COLOR: Record<string, string> = {
  Pendiente:    'bg-yellow-100 text-yellow-800',
  Asignada:     'bg-blue-100 text-blue-800',
  EnCamino:     'bg-indigo-100 text-indigo-800',
  LlegoAlPunto: 'bg-purple-100 text-purple-800',
  Atendiendo:   'bg-orange-100 text-orange-800',
  Finalizada:   'bg-green-100 text-green-800',
  Cancelada:    'bg-red-100 text-red-800',
};

function fmtDate(d?: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleString('es-MX', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}
function fmtMin(m?: number | null) {
  if (m == null) return '—';
  return `${m.toFixed(1)} min`;
}

export function Reportes() {
  const today  = new Date().toISOString().slice(0, 10);
  const month  = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);

  const [filter, setFilter]     = useState<ReportFilter>({ from: month, to: today });
  const [rows, setRows]         = useState<RequestReportRow[]>([]);
  const [zones, setZones]       = useState<Zone[]>([]);
  const [loading, setLoading]   = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    listZones().then(setZones).catch(() => {});
  }, []);

  const handleSearch = async () => {
    setLoading(true);
    setSearched(true);
    try {
      const data = await getRequestsReport(filter);
      setRows(data);
    } catch {}
    setLoading(false);
  };

  const exportExcel = () => {
    if (rows.length === 0) return;

    const data = rows.map((r) => ({
      'Folio':              r.folio,
      'Fecha solicitud':    fmtDate(r.createdAt),
      'Estado':             STATUS_LABEL[r.status] ?? r.status,
      'Prioridad':          r.priority,
      'Tipo':               r.requestType,
      'Solicitante':        r.requesterName,
      'Zona origen':        r.originZone,
      'Descripción origen': r.originDescription ?? '',
      'Zona destino':       r.destinationZone,
      'Desc. destino':      r.destDescription ?? '',
      'Conductor':          r.driverName,
      'Placa':              r.vehiclePlate,
      'Asignado':           fmtDate(r.assignedAt),
      'En camino':          fmtDate(r.startedAt),
      'Llegó al punto':     fmtDate(r.arrivedAt),
      'Finalizado':         fmtDate(r.finishedAt),
      'Cancelado':          fmtDate(r.cancelledAt),
      'Motivo cancelación': r.cancellationReason ?? '',
      'Comentarios':        r.comments ?? '',
      'T. respuesta (min)': r.responseMinutes?.toFixed(1) ?? '',
      'T. llegada (min)':   r.arrivalMinutes?.toFixed(1)  ?? '',
      'T. total (min)':     r.totalMinutes?.toFixed(1)    ?? '',
    }));

    const ws = XLSX.utils.json_to_sheet(data);

    // Column widths
    ws['!cols'] = [
      { wch: 22 }, { wch: 18 }, { wch: 14 }, { wch: 10 }, { wch: 14 },
      { wch: 22 }, { wch: 18 }, { wch: 20 }, { wch: 18 }, { wch: 20 },
      { wch: 22 }, { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 18 },
      { wch: 18 }, { wch: 18 }, { wch: 24 }, { wch: 24 },
      { wch: 16 }, { wch: 16 }, { wch: 14 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Solicitudes');

    // Summary sheet
    const totalCount      = rows.length;
    const finishedCount   = rows.filter((r) => r.status === 'Finalizada').length;
    const cancelledCount  = rows.filter((r) => r.status === 'Cancelada').length;
    const guestCount      = rows.filter((r) => r.requestType === 'Huésped QR').length;
    const avgResponse     = rows.filter((r) => r.responseMinutes != null)
                               .reduce((s, r) => s + r.responseMinutes!, 0) /
                           (rows.filter((r) => r.responseMinutes != null).length || 1);
    const avgTotal        = rows.filter((r) => r.totalMinutes != null)
                               .reduce((s, r) => s + r.totalMinutes!, 0) /
                           (rows.filter((r) => r.totalMinutes != null).length || 1);

    const summary = [
      ['Reporte SmartTransportDispatch · Vidanta'],
      ['Período', `${filter.from} a ${filter.to}`],
      [],
      ['Indicador', 'Valor'],
      ['Total solicitudes',         totalCount],
      ['Finalizadas',               finishedCount],
      ['Canceladas',                cancelledCount],
      ['Huésped QR',                guestCount],
      ['Solicitudes internas',      totalCount - guestCount],
      ['T. respuesta prom. (min)',   avgResponse.toFixed(1)],
      ['T. total prom. (min)',       avgTotal.toFixed(1)],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summary);
    wsSummary['!cols'] = [{ wch: 28 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');

    const now = new Date().toISOString().slice(0, 10);
    const blob = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([blob], { type: 'application/octet-stream' }), `Reporte_Transporte_${now}.xlsx`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Reportería</h1>
          <p className="text-sm text-gray-500">Historial y exportación de solicitudes de transporte</p>
        </div>
        <button
          onClick={exportExcel}
          disabled={rows.length === 0}
          className="flex items-center gap-2 bg-green-600 hover:bg-green-700 disabled:opacity-40
            text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <FileSpreadsheet size={16} />
          Exportar Excel
          {rows.length > 0 && (
            <span className="bg-green-500 text-xs px-1.5 py-0.5 rounded-full">{rows.length}</span>
          )}
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Filtros</p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* From */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Desde</label>
            <input
              type="date"
              value={filter.from ?? ''}
              onChange={(e) => setFilter((f) => ({ ...f, from: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>
          {/* To */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Hasta</label>
            <input
              type="date"
              value={filter.to ?? ''}
              onChange={(e) => setFilter((f) => ({ ...f, to: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>
          {/* Status */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Estado</label>
            <select
              value={filter.status ?? ''}
              onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value || undefined }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>{s === '' ? 'Todos' : STATUS_LABEL[s] ?? s}</option>
              ))}
            </select>
          </div>
          {/* Zone */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Zona</label>
            <select
              value={filter.zoneId ?? ''}
              onChange={(e) => setFilter((f) => ({ ...f, zoneId: e.target.value ? +e.target.value : undefined }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="">Todas</option>
              {zones.filter((z) => z.isActive).map((z) => (
                <option key={z.zoneId} value={z.zoneId}>{z.name}</option>
              ))}
            </select>
          </div>
          {/* Type */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Tipo</label>
            <select
              value={filter.requestType ?? ''}
              onChange={(e) => setFilter((f) => ({ ...f, requestType: e.target.value || undefined }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="">Todos</option>
              <option value="Huésped QR">Huésped QR</option>
              <option value="General">General</option>
              <option value="Traslado huésped">Traslado huésped</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={handleSearch}
            disabled={loading}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50
              text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
          >
            {loading ? <RefreshCw size={14} className="animate-spin" /> : <Search size={14} />}
            {loading ? 'Cargando...' : 'Generar reporte'}
          </button>
          <button
            onClick={() => {
              setFilter({ from: month, to: today });
              setRows([]);
              setSearched(false);
            }}
            className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-100"
          >
            Limpiar
          </button>
          {rows.length > 0 && (
            <span className="text-xs text-gray-400">{rows.length} registros</span>
          )}
        </div>
      </div>

      {/* KPI Summary */}
      {rows.length > 0 && <ReportSummary rows={rows} />}

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : searched && rows.length === 0 ? (
        <div className="text-center py-12 text-gray-400 text-sm">
          Sin resultados para los filtros seleccionados
        </div>
      ) : rows.length > 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 font-medium">
                <tr>
                  {[
                    'Folio', 'Fecha', 'Estado', 'Tipo', 'Solicitante',
                    'Origen', 'Destino', 'Conductor', 'Placa',
                    'T. Resp.', 'T. Llegada', 'T. Total',
                  ].map((h) => (
                    <th key={h} className="text-left px-3 py-2.5 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {rows.map((r) => (
                  <tr key={r.requestId} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3 py-2.5 font-mono text-gray-500 whitespace-nowrap">{r.folio}</td>
                    <td className="px-3 py-2.5 text-gray-600 whitespace-nowrap">{fmtDate(r.createdAt)}</td>
                    <td className="px-3 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${STATUS_COLOR[r.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {STATUS_LABEL[r.status] ?? r.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-gray-600 whitespace-nowrap">{r.requestType}</td>
                    <td className="px-3 py-2.5 font-medium text-gray-800 max-w-[130px] truncate">{r.requesterName}</td>
                    <td className="px-3 py-2.5 text-gray-600 max-w-[120px] truncate">
                      {r.originZone}
                      {r.originDescription && <span className="text-gray-400"> · {r.originDescription}</span>}
                    </td>
                    <td className="px-3 py-2.5 text-gray-600 max-w-[120px] truncate">{r.destinationZone}</td>
                    <td className="px-3 py-2.5 text-gray-700 max-w-[110px] truncate">{r.driverName}</td>
                    <td className="px-3 py-2.5 text-gray-500 font-mono whitespace-nowrap">{r.vehiclePlate}</td>
                    <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">{fmtMin(r.responseMinutes)}</td>
                    <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">{fmtMin(r.arrivalMinutes)}</td>
                    <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">{fmtMin(r.totalMinutes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Download footer */}
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-xs text-gray-400">{rows.length} registros · máx. 5,000</span>
            <button
              onClick={exportExcel}
              className="flex items-center gap-1.5 text-xs text-green-700 hover:text-green-800 font-medium"
            >
              <Download size={12} />
              Descargar Excel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ReportSummary({ rows }: { rows: RequestReportRow[] }) {
  const total     = rows.length;
  const finished  = rows.filter((r) => r.status === 'Finalizada').length;
  const cancelled = rows.filter((r) => r.status === 'Cancelada').length;
  const guest     = rows.filter((r) => r.requestType === 'Huésped QR').length;
  const withResp  = rows.filter((r) => r.responseMinutes != null);
  const withTotal = rows.filter((r) => r.totalMinutes != null);
  const avgResp   = withResp.length > 0
    ? withResp.reduce((s, r) => s + r.responseMinutes!, 0) / withResp.length : null;
  const avgTotal  = withTotal.length > 0
    ? withTotal.reduce((s, r) => s + r.totalMinutes!, 0) / withTotal.length : null;

  const kpis = [
    { label: 'Total',          value: total,                           color: 'text-gray-900' },
    { label: 'Finalizadas',    value: finished,                        color: 'text-green-700' },
    { label: 'Canceladas',     value: cancelled,                       color: 'text-red-600' },
    { label: 'Huésped QR',     value: guest,                           color: 'text-amber-600' },
    { label: 'T. respuesta',   value: avgResp   ? `${avgResp.toFixed(1)} min`  : '—', color: 'text-blue-700' },
    { label: 'T. total prom.', value: avgTotal  ? `${avgTotal.toFixed(1)} min` : '—', color: 'text-indigo-700' },
  ];

  return (
    <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
      {kpis.map((k) => (
        <div key={k.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
          <p className={`text-xl font-bold ${k.color}`}>{k.value}</p>
          <p className="text-xs text-gray-400 mt-0.5">{k.label}</p>
        </div>
      ))}
    </div>
  );
}
