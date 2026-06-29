import api from './axios';

export interface RequestReportRow {
  requestId:          number;
  folio:              string;
  createdAt:          string;
  status:             string;
  priority:           string;
  requestType:        string;
  requesterName:      string;
  originZone:         string;
  destinationZone:    string;
  originDescription?: string;
  destDescription?:   string;
  driverName:         string;
  vehiclePlate:       string;
  assignedAt?:        string;
  startedAt?:         string;
  arrivedAt?:         string;
  finishedAt?:        string;
  cancelledAt?:       string;
  cancellationReason?:string;
  comments?:          string;
  responseMinutes?:   number;
  arrivalMinutes?:    number;
  totalMinutes?:      number;
}

export interface ReportFilter {
  from?:        string;
  to?:          string;
  status?:      string;
  zoneId?:      number;
  requestType?: string;
}

export const getRequestsReport = (filter: ReportFilter) =>
  api
    .get<RequestReportRow[]>('/reports/requests', {
      params: {
        from:        filter.from        || undefined,
        to:          filter.to          || undefined,
        status:      filter.status      || undefined,
        zoneId:      filter.zoneId      || undefined,
        requestType: filter.requestType || undefined,
      },
    })
    .then((r) => r.data);
