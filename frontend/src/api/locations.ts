import api from './axios';

export interface GpsPingDto {
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  timestamp: string;
}

export const pingLocation = (driverId: number, dto: GpsPingDto) =>
  api.post(`/locations/ping/${driverId}`, dto);
