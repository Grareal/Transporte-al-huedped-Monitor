import api from './axios';
import type { User, CreateUserDto, PagedResult } from '../types';

export const listUsers = (params?: { page?: number; pageSize?: number }) =>
  api.get<PagedResult<User>>('/users', { params }).then((r) => r.data);

export const createUser = (dto: CreateUserDto) =>
  api.post<User>('/users', dto).then((r) => r.data);

export const deactivateUser = (id: number) =>
  api.delete(`/users/${id}`);
