import api from './axios';
import type { Vehicle, CreateVehicleDto, PagedResult } from '../types';

export const listVehicles = (params?: { page?: number; pageSize?: number }) =>
  api.get<PagedResult<Vehicle>>('/vehicles', { params }).then((r) => r.data);

export const createVehicle = (dto: CreateVehicleDto) =>
  api.post<Vehicle>('/vehicles', dto).then((r) => r.data);

export const updateVehicle = (id: number, dto: Partial<CreateVehicleDto>) =>
  api.put<Vehicle>(`/vehicles/${id}`, dto).then((r) => r.data);

export const deactivateVehicle = (id: number) =>
  api.delete(`/vehicles/${id}`);
