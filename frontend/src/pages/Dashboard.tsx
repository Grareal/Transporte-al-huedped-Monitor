import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  ClipboardList, CheckCircle, XCircle, Clock, Car, Timer, TrendingUp, Truck, MapPin,
} from 'lucide-react';
import { getSummary, getChart, getZoneStats } from '../api/dashboard';
import { StatCard } from '../components/ui/StatCard';
import { Spinner } from '../components/ui/Spinner';
import { useSignalR } from '../hooks/useSignalR';
import type { DashboardSummary, ChartPoint, ZoneRequestStat } from '../types';

type GroupBy = 'Hour' | 'Day' | 'Week' | 'Month';
type ZoneDays = 7 | 30 | 90;

export function Dashboard() {
  const [summary, setSummary]     = useState<DashboardSummary | null>(null);
  const [chartData, setChartData] = useState<ChartPoint[]>([]);
  const [groupBy, setGroupBy]     = useState<GroupBy>('Day');
  const [zoneStats, setZoneStats] = useState<ZoneRequestStat[]>([]);
  const [zoneDays, setZoneDays]   = useState<ZoneDays>(30);
  const [loading, setLoading]     = useState(true);

  const load = async () => {
    try {
      const [s, c, z] = await Promise.all([
        getSummary(),
        getChart(groupBy),
        getZoneStats(zoneDays),
      ]);
      setSummary(s);
      setChartData(c);
      setZoneStats(z);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [groupBy, zoneDays]);

  useSignalR({
    ReceiveRequestCreated: () => load(),
    ReceiveRequestUpdated: () => load(),
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        <p className="text-sm">No se pudo cargar el dashboard. Verifica la conexión con el servidor.</p>
      </div>
    );
  }

  const s = summary;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500">Resumen operacional del día</p>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Solicitudes hoy"     value={s.requestsToday}      icon={<ClipboardList size={20} />} colorClass="bg-blue-50 text-blue-600" />
        <StatCard label="Activas"              value={s.activeRequests}     icon={<TrendingUp size={20} />}   colorClass="bg-indigo-50 text-indigo-600" />
        <StatCard label="Finalizadas hoy"      value={s.completedRequests}  icon={<CheckCircle size={20} />}  colorClass="bg-green-50 text-green-600" />
        <StatCard label="Canceladas hoy"       value={s.cancelledRequests}  icon={<XCircle size={20} />}      colorClass="bg-red-50 text-red-600" />
        <StatCard label="T. respuesta prom."   value={`${(s.averageResponseMinutes ?? 0).toFixed(1)} min`}  icon={<Timer size={20} />}   colorClass="bg-yellow-50 text-yellow-600"  sub="Pendiente → Asignada" />
        <StatCard label="T. llegada prom."     value={`${(s.averageArrivalMinutes  ?? 0).toFixed(1)} min`}  icon={<Clock size={20} />}   colorClass="bg-orange-50 text-orange-600"  sub="Asignada → Llegó al punto" />
        <StatCard label="Conductores activos"  value={s.activeDrivers}      icon={<Car size={20} />}          colorClass="bg-purple-50 text-purple-600" />
        <StatCard label="Vehículos disponibles" value={s.availableVehicles} icon={<Truck size={20} />}        colorClass="bg-teal-50 text-teal-600"  sub={`${s.busyVehicles} en servicio`} />
      </div>

      {/* Requests over time chart */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold text-gray-900">Solicitudes por período</h2>
          <div className="flex gap-1">
            {(['Hour', 'Day', 'Week', 'Month'] as GroupBy[]).map((g) => (
              <button
                key={g}
                onClick={() => setGroupBy(g)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  groupBy === g ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                {g === 'Hour' ? 'Hora' : g === 'Day' ? 'Día' : g === 'Week' ? 'Semana' : 'Mes'}
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" name="Solicitudes" fill="#3b82f6" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Zone origin chart */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <MapPin size={16} className="text-gray-400" />
            <h2 className="text-sm font-semibold text-gray-900">Solicitudes por zona de origen</h2>
          </div>
          <div className="flex gap-1">
            {([7, 30, 90] as ZoneDays[]).map((d) => (
              <button
                key={d}
                onClick={() => setZoneDays(d)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  zoneDays === d ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        {zoneStats.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-8">Sin datos en el período seleccionado</p>
        ) : (
          <>
            <ResponsiveContainer width="100%" height={Math.max(200, zoneStats.length * 50)}>
              <BarChart
                data={zoneStats}
                layout="vertical"
                margin={{ top: 0, right: 40, bottom: 0, left: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="zoneName"
                  width={160}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  formatter={(value, name) =>
                    [value, name === 'guestQrCount' ? 'QR Huésped' : name === 'internalCount' ? 'Interno' : 'Total']
                  }
                />
                <Bar dataKey="internalCount" name="Interno"    stackId="a" fill="#6366f1" radius={[0, 0, 0, 0]} />
                <Bar dataKey="guestQrCount"  name="QR Huésped" stackId="a" fill="#f59e0b" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>

            {/* Legend */}
            <div className="flex items-center gap-4 mt-3 justify-end">
              <span className="flex items-center gap-1.5 text-xs text-gray-500">
                <span className="w-3 h-3 rounded-sm bg-indigo-500 inline-block" />
                Solicitud interna
              </span>
              <span className="flex items-center gap-1.5 text-xs text-gray-500">
                <span className="w-3 h-3 rounded-sm bg-amber-400 inline-block" />
                QR Huésped
              </span>
            </div>

            {/* Summary table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left py-2 text-gray-500 font-medium">Zona</th>
                    <th className="text-right py-2 text-gray-500 font-medium">Total</th>
                    <th className="text-right py-2 text-gray-500 font-medium">QR Huésped</th>
                    <th className="text-right py-2 text-gray-500 font-medium">Interno</th>
                  </tr>
                </thead>
                <tbody>
                  {zoneStats.map((z) => (
                    <tr key={z.zoneName} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-2 text-gray-800 font-medium">{z.zoneName}</td>
                      <td className="py-2 text-right font-bold text-gray-900">{z.count}</td>
                      <td className="py-2 text-right text-amber-600">{z.guestQrCount}</td>
                      <td className="py-2 text-right text-indigo-600">{z.internalCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
