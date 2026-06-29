import api from './axios';
import type { Zone, CreateZoneDto } from '../types';

export const listZones = () =>
  api.get<Zone[]>('/zones').then((r) => r.data);

export const createZone = (dto: CreateZoneDto) =>
  api.post<Zone>('/zones', dto).then((r) => r.data);

export const deactivateZone = (id: number) =>
  api.delete(`/zones/${id}`);
