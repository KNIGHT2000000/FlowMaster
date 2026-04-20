import SockJS from 'sockjs-client/dist/sockjs.min.js';
import { Client } from '@stomp/stompjs';
import { useEffect } from 'react';

export function useWebSocket(onJobUpdate, onConnect, onDisconnect) {
  useEffect(() => {
    const endpoint = import.meta.env.VITE_WS_URL || 'http://localhost:8080/ws';
    const client = new Client({
      webSocketFactory: () => new SockJS(endpoint),
      reconnectDelay: 3000,
      onConnect: () => {
        onConnect?.();
        client.subscribe('/topic/job-status', (msg) => {
          try {
            const job = JSON.parse(msg.body);
            onJobUpdate?.(job);
          } catch (error) {
            console.error('Invalid websocket payload', error);
          }
        });
      },
      onDisconnect: () => {
        onDisconnect?.();
      },
      onStompError: () => {
        onDisconnect?.();
      }
    });

    client.activate();
    return () => client.deactivate();
  }, [onJobUpdate, onConnect, onDisconnect]);
}
