import api from './axios';
import type { Driver, CreateDriverDto, PagedResult } from '../types';

export const listDrivers = (params?: { page?: number; pageSize?: number; status?: string }) =>
  api.get<PagedResult<Driver>>('/drivers', { params }).then((r) => r.data);

export const getDriver = (id: number) =>
  api.get<Driver>(`/drivers/${id}`).then((r) => r.data);

export const createDriver = (dto: CreateDriverDto) =>
  api.post<Driver>('/drivers', dto).then((r) => r.data);

export const updateDriver = (id: number, dto: Partial<CreateDriverDto>) =>
  api.put<Driver>(`/drivers/${id}`, dto).then((r) => r.data);

export const deactivateDriver = (id: number) =>
  api.delete(`/drivers/${id}`);

export const assignVehicle = (driverId: number, vehicleId: number) =>
  api.patch(`/drivers/${driverId}/vehicle`, { vehicleId });
