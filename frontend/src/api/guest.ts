import axios from 'axios';

const guestApi = axios.create({
  baseURL: 'http://localhost:5069/api',
  headers: { 'Content-Type': 'application/json' },
});

export interface GuestZone {
  zoneId: number;
  name: string;
  description?: string;
}

export interface GuestRequestPayload {
  guestName?: string;
  room?: string;
  originLatitude: number;
  originLongitude: number;
  originZoneId?: number;
  originDescription?: string;
  destinationZoneId: number;
  destinationDescription?: string;
  comments?: string;
}

export interface ReservationInfo {
  confirmationNo?: string;
  resvStatus?: string;
  room?: string;
  roomType?: string;
  roomClass?: string;
  fullName?: string;
  accompanyingNames?: string;
  beginDate?: string;
  endDate?: string;
}

export const getGuestZones = () =>
  guestApi.get<GuestZone[]>('/guest/zones').then((r) => r.data);

export const lookupReservation = (query: string) =>
  guestApi.get<ReservationInfo>('/guest/lookup', { params: { query } }).then((r) => r.data);

export const createGuestRequest = (dto: GuestRequestPayload) =>
  guestApi
    .post<{ folio: string; requestId: number }>('/guest/request', dto)
    .then((r) => r.data);
