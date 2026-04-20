import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

let client = null;
let subscribers = [];

export function connectWebSocket(onJobUpdate) {
  if (client && client.connected) return;

  client = new Client({
    webSocketFactory: () => new SockJS('/ws'),
    reconnectDelay: 5000,
    heartbeatIncoming: 4000,
    heartbeatOutgoing: 4000,
    debug: () => {},
    onConnect: () => {
      console.log('[WS] Connected');
      notifyConnectionChange(true);
      client.subscribe('/topic/job-status', (message) => {
        try {
          const job = JSON.parse(message.body);
          if (onJobUpdate) onJobUpdate(job);
        } catch (e) {
          console.error('[WS] Parse error', e);
        }
      });
    },
    onDisconnect: () => {
      console.log('[WS] Disconnected');
      notifyConnectionChange(false);
    },
    onStompError: (frame) => {
      console.error('[WS] STOMP error', frame);
      notifyConnectionChange(false);
    }
  });

  client.activate();
}

export function disconnectWebSocket() {
  if (client) {
    client.deactivate();
    client = null;
  }
}

export function isConnected() {
  return client && client.connected;
}

// Connection state listeners
const connectionListeners = [];

export function onConnectionChange(listener) {
  connectionListeners.push(listener);
  return () => {
    const idx = connectionListeners.indexOf(listener);
    if (idx >= 0) connectionListeners.splice(idx, 1);
  };
}

function notifyConnectionChange(connected) {
  connectionListeners.forEach(l => l(connected));
}
