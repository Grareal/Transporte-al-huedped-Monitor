import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import type { RequestStatus, RequestPriority, DriverStatus, VehicleStatus } from '../types';

export const formatDate = (date: string) =>
  format(new Date(date), 'dd/MM/yyyy HH:mm', { locale: es });

export const formatDateShort = (date: string) =>
  format(new Date(date), 'dd/MM HH:mm', { locale: es });

export const timeAgo = (date: string) =>
  formatDistanceToNow(new Date(date), { addSuffix: true, locale: es });

export const statusLabel: Record<RequestStatus, string> = {
  Pendiente: 'Pendiente',
  Asignada: 'Asignada',
  EnCamino: 'En Camino',
  LlegoAlPunto: 'Llegó al Punto',
  Atendiendo: 'Atendiendo',
  Finalizada: 'Finalizada',
  Cancelada: 'Cancelada',
};

export const statusColor: Record<RequestStatus, string> = {
  Pendiente: 'bg-yellow-100 text-yellow-800',
  Asignada: 'bg-blue-100 text-blue-800',
  EnCamino: 'bg-indigo-100 text-indigo-800',
  LlegoAlPunto: 'bg-purple-100 text-purple-800',
  Atendiendo: 'bg-orange-100 text-orange-800',
  Finalizada: 'bg-green-100 text-green-800',
  Cancelada: 'bg-red-100 text-red-800',
};

export const priorityLabel: Record<RequestPriority, string> = {
  Normal: 'Normal',
  Alta: 'Alta',
  Urgente: 'Urgente',
};

export const priorityColor: Record<RequestPriority, string> = {
  Normal: 'bg-gray-100 text-gray-700',
  Alta: 'bg-orange-100 text-orange-700',
  Urgente: 'bg-red-100 text-red-700',
};

export const driverStatusColor: Record<DriverStatus, string> = {
  Disponible: 'bg-green-100 text-green-800',
  Ocupado: 'bg-red-100 text-red-800',
  Inactivo: 'bg-gray-100 text-gray-600',
};

export const vehicleStatusColor: Record<VehicleStatus, string> = {
  Disponible: 'bg-green-100 text-green-800',
  EnServicio: 'bg-blue-100 text-blue-800',
  Mantenimiento: 'bg-yellow-100 text-yellow-800',
  Inactivo: 'bg-gray-100 text-gray-600',
};

export const nextStatusOptions: Record<RequestStatus, RequestStatus[]> = {
  Pendiente: [],
  Asignada: ['EnCamino'],
  EnCamino: ['LlegoAlPunto'],
  LlegoAlPunto: ['Atendiendo'],
  Atendiendo: ['Finalizada'],
  Finalizada: [],
  Cancelada: [],
};

export const nextStatusLabel: Record<RequestStatus, string> = {
  EnCamino: 'Iniciar viaje',
  LlegoAlPunto: 'Llegué al punto',
  Atendiendo: 'Iniciar atención',
  Finalizada: 'Finalizar servicio',
  Pendiente: '',
  Asignada: '',
  Cancelada: '',
};
