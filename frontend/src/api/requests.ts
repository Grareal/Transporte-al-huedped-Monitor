import api from './axios';
import type {
  TransportRequest,
  PagedResult,
  StatusHistoryEntry,
  CreateRequestDto,
  AssignDriverDto,
  UpdateStatusDto,
  CancelRequestDto,
} from '../types';

export const listRequests = (params?: {
  page?: number;
  pageSize?: number;
  status?: string;
}) =>
  api.get<PagedResult<TransportRequest>>('/transportrequests', { params }).then((r) => r.data);

export const getActiveRequests = () =>
  api.get<TransportRequest[]>('/transportrequests/active').then((r) => r.data);

export const getRequest = (id: number) =>
  api.get<TransportRequest>(`/transportrequests/${id}`).then((r) => r.data);

export const getRequestHistory = (id: number) =>
  api.get<StatusHistoryEntry[]>(`/transportrequests/${id}/history`).then((r) => r.data);

export const getMyRequests = () =>
  api.get<TransportRequest[]>('/transportrequests/my-requests').then((r) => r.data);

export const createRequest = (dto: CreateRequestDto) =>
  api.post<TransportRequest>('/transportrequests', dto).then((r) => r.data);

export const assignDriver = (id: number, dto: AssignDriverDto) =>
  api.post<TransportRequest>(`/transportrequests/${id}/assign`, dto).then((r) => r.data);

export const reassignDriver = (id: number, dto: AssignDriverDto) =>
  api.post<TransportRequest>(`/transportrequests/${id}/reassign`, dto).then((r) => r.data);

export const updateStatus = (id: number, dto: UpdateStatusDto) =>
  api.patch<TransportRequest>(`/transportrequests/${id}/status`, { status: dto.status, comments: dto.comments }).then((r) => r.data);

export const cancelRequest = (id: number, dto: CancelRequestDto) =>
  api.post<TransportRequest>(`/transportrequests/${id}/cancel`, { reason: dto.reason }).then((r) => r.data);
