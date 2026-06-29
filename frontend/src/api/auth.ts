import api from './axios';
import type { LoginResponse } from '../types';

export const login = (username: string, password: string) =>
  api.post<LoginResponse>('/auth/login', { username, password }).then((r) => r.data);

export const refresh = (refreshToken: string) =>
  api.post<{ accessToken: string }>('/auth/refresh', { refreshToken }).then((r) => r.data);

export const revoke = (refreshToken: string) =>
  api.post('/auth/revoke', { refreshToken });

export const changePassword = (currentPassword: string, newPassword: string) =>
  api.post('/auth/change-password', { currentPassword, newPassword });
