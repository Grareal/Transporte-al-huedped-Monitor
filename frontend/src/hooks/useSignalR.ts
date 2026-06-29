import { useEffect, useRef } from 'react';
import * as signalR from '@microsoft/signalr';
import { useAuthStore } from '../store/authStore';

export function useSignalR(
  handlers: Record<string, (...args: unknown[]) => void>,
  enabled = true
) {
  const token    = useAuthStore((s) => s.accessToken);
  const role     = useAuthStore((s) => s.role);
  const driverId = useAuthStore((s) => s.driverId);
  const connectionRef = useRef<signalR.HubConnection | null>(null);

  useEffect(() => {
    if (!enabled || !token) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${window.location.origin}/hubs/dispatch`, {
        accessTokenFactory: () => token ?? '',
        skipNegotiation: true,
        transport: signalR.HttpTransportType.WebSockets,
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.None)
      .build();

    Object.entries(handlers).forEach(([event, handler]) => {
      connection.on(event, handler);
    });

    connection
      .start()
      .then(async () => {
        // Drivers join their personal group for targeted notifications
        if (role === 'Conductor' && driverId) {
          await connection.invoke('JoinDriverGroup', driverId).catch(() => {});
        }
      })
      .catch(() => {});

    connectionRef.current = connection;

    return () => {
      if (role === 'Conductor' && driverId && connection.state === signalR.HubConnectionState.Connected) {
        connection.invoke('LeaveDriverGroup', driverId).catch(() => {});
      }
      connection.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, enabled]);

  return connectionRef;
}
