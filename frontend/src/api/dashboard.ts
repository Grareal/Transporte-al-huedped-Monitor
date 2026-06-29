import api from './axios';
import type { DashboardSummary, ChartPoint, DriverLocationDto, ZoneRequestStat } from '../types';

export const getSummary = () =>
  api.get<DashboardSummary>('/dashboard/summary').then((r) => r.data);

export const getChart = (groupBy: 'Hour' | 'Day' | 'Week' | 'Month' = 'Day') =>
  api.get<ChartPoint[]>('/dashboard/chart/requests', { params: { granularity: groupBy } }).then((r) => r.data);

export const getLiveLocations = () =>
  api.get<DriverLocationDto[]>('/locations/live').then((r) => r.data);

export const getZoneStats = (days = 30) =>
  api.get<ZoneRequestStat[]>('/dashboard/zone-requests', { params: { days } }).then((r) => r.data);
