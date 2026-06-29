export interface LoginResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  userId: number;
  username: string;
  fullName: string;
  role: string;
  driverId: number | null;
}

export interface User {
  userId: number;
  role: string;
  username: string;
  email: string;
  fullName: string;
  phone?: string;
  roomOrLocation?: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateUserDto {
  role: string;
  username: string;
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  roomOrLocation?: string;
}

export interface Driver {
  driverId: number;
  userId: number;
  fullName: string;
  email: string;
  licenseNumber: string;
  vehicleId?: number;
  vehiclePlate?: string;
  vehicleBrand?: string;
  vehicleModel?: string;
  status: DriverStatus;
  currentLatitude?: number;
  currentLongitude?: number;
  currentSpeed?: number;
  lastLocationUpdate?: string;
  isActive: boolean;
}

export type DriverStatus = 'Disponible' | 'Ocupado' | 'Inactivo';

export interface CreateDriverDto {
  userId: number;
  licenseNumber: string;
  vehicleId?: number;
}

export interface Vehicle {
  vehicleId: number;
  plate: string;
  brand: string;
  model: string;
  year?: number;
  color?: string;
  vehicleType?: string;
  capacity?: number;
  status: VehicleStatus;
  isActive: boolean;
}

export type VehicleStatus = 'Disponible' | 'EnServicio' | 'Mantenimiento' | 'Inactivo';

export interface CreateVehicleDto {
  plate: string;
  brand: string;
  model: string;
  year?: number;
  color?: string;
  vehicleType?: string;
  capacity?: number;
}

export interface Zone {
  zoneId: number;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface CreateZoneDto {
  name: string;
  description?: string;
}

export interface TransportRequest {
  requestId: number;
  folio: string;
  requesterUserId: number;
  requesterName: string;
  assignedDriverId?: number;
  assignedDriverName?: string;
  vehicleId?: number;
  vehiclePlate?: string;
  assignedByUserName?: string;
  originZoneId?: number;
  originZoneName?: string;
  destinationZoneId?: number;
  destinationZoneName?: string;
  originDescription?: string;
  destinationDescription?: string;
  originLatitude?: number;
  originLongitude?: number;
  destinationLatitude?: number;
  destinationLongitude?: number;
  requestType?: string;
  priority: RequestPriority;
  status: RequestStatus;
  comments?: string;
  cancellationReason?: string;
  createdAt: string;
  assignedAt?: string;
  startedAt?: string;
  arrivedAt?: string;
  attendingAt?: string;
  finishedAt?: string;
  cancelledAt?: string;
  isActive: boolean;
}

export type RequestStatus =
  | 'Pendiente'
  | 'Asignada'
  | 'EnCamino'
  | 'LlegoAlPunto'
  | 'Atendiendo'
  | 'Finalizada'
  | 'Cancelada';

export type RequestPriority = 'Normal' | 'Alta' | 'Urgente';

export interface StatusHistoryEntry {
  historyId: number;
  status: RequestStatus;
  changedAt: string;
  changedByUserName: string;
  comments?: string;
}

export interface CreateRequestDto {
  originZoneId?: number;
  destinationZoneId?: number;
  originDescription?: string;
  destinationDescription?: string;
  requestType?: string;
  priority?: RequestPriority;
  comments?: string;
}

export interface AssignDriverDto {
  driverId: number;
}

export interface UpdateStatusDto {
  status: string;
  comments?: string;
}

export interface CancelRequestDto {
  reason: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DashboardSummary {
  requestsToday: number;
  activeRequests: number;
  cancelledRequests: number;
  completedRequests: number;
  averageResponseMinutes: number;
  averageArrivalMinutes: number;
  activeDrivers: number;
  availableVehicles: number;
  busyVehicles: number;
}

export interface ChartPoint {
  label: string;
  count: number;
}

export interface DriverLocationDto {
  driverId: number;
  driverName: string;
  status: DriverStatus;
  vehicleId?: number;
  vehiclePlate?: string;
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  recordedAt: string;
  activeRequestId?: number;
}

export interface ZoneRequestStat {
  zoneName: string;
  count: number;
  guestQrCount: number;
  internalCount: number;
}

export const ROLES = [
  { value: 'Administrador',      label: 'Administrador' },
  { value: 'OperadorCentral',    label: 'Operador Central' },
  { value: 'Conductor',          label: 'Conductor' },
  { value: 'UsuarioSolicitante', label: 'Usuario Solicitante' },
] as const;
