/**
 * WebSocket manager with automatic reconnection.
 * Handles connection, disconnection, message routing,
 * and exponential backoff reconnection.
 */

class WebSocketConnection {
  constructor(path, handlers = {}) {
    this.path = path;
    this.handlers = handlers;
    this.ws = null;
    this.retryCount = 0;
    this.maxRetries = 8;
    this.baseDelay = 1000;
    this.maxDelay = 30000;
    this.intentionalClose = false;
    this._pingInterval = null;
  }

  connect() {
    if (this.ws?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = import.meta.env.VITE_WS_HOST || window.location.host;
    let url = `${protocol}//${host}${this.path}`;

    const token = localStorage.getItem('access_token');
    if (token) {
      const sep = url.includes('?') ? '&' : '?';
      url = `${url}${sep}token=${token}`;
    }

    try {
      this.ws = new WebSocket(url);
    } catch (err) {
      this._scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      this.retryCount = 0;
      this.handlers.onConnect?.();
      this._startPing();
      this._dispatchStatus('connected');
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'pong') return;
        this.handlers.onMessage?.(data);
      } catch {
        // Non-JSON message, ignore
      }
    };

    this.ws.onclose = (event) => {
      this._stopPing();
      if (!this.intentionalClose) {
        this.handlers.onDisconnect?.();
        this._dispatchStatus('disconnected');
        this._scheduleReconnect();
      }
    };

    this.ws.onerror = () => {
      this._dispatchStatus('error');
    };
  }

  _dispatchStatus(status) {
    window.dispatchEvent(new CustomEvent('ws:status', { detail: { path: this.path, status } }));
  }

  send(data) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  close() {
    this.intentionalClose = true;
    this._stopPing();
    this.ws?.close();
  }

  _scheduleReconnect() {
    if (this.retryCount >= this.maxRetries) return;
    const delay = Math.min(
      this.baseDelay * Math.pow(2, this.retryCount),
      this.maxDelay
    );
    this.retryCount++;
    setTimeout(() => {
      if (!this.intentionalClose) this.connect();
    }, delay);
  }

  _startPing() {
    this._pingInterval = setInterval(() => {
      this.send({ type: 'ping' });
    }, 30000);
  }

  _stopPing() {
    if (this._pingInterval) {
      clearInterval(this._pingInterval);
      this._pingInterval = null;
    }
  }
}

class WebSocketManager {
  constructor() {
    this.connections = {};
    this._initialized = false;
  }

  initialize() {
    if (this._initialized) return;
    this._initialized = true;

    this.connections.dashboard = new WebSocketConnection('/ws/dashboard/', {
      onConnect: () => this._log('Dashboard WS connected'),
      onDisconnect: () => this._log('Dashboard WS disconnected'),
      onMessage: (data) => this._handleDashboard(data),
    });

    this.connections.notifications = new WebSocketConnection('/ws/notifications/', {
      onConnect: () => this._log('Notifications WS connected'),
      onMessage: (data) => this._handleNotification(data),
    });

    this.connections.threatFeed = new WebSocketConnection('/ws/threat-feed/', {
      onConnect: () => this._log('ThreatFeed WS connected'),
      onMessage: (data) => this._handleThreatFeed(data),
    });

    this.connections.enterpriseDefense = new WebSocketConnection('/ws/enterprise-defense/', {
      onConnect: () => this._log('EnterpriseDefense WS connected'),
      onMessage: (data) => this._handleEnterpriseDefense(data),
    });

    Object.values(this.connections).forEach((conn) => conn.connect());
  }

  connectBluetooth() {
    if (this.connections.bluetooth) return;
    this.connections.bluetooth = new WebSocketConnection('/ws/bluetooth/', {
      onConnect: () => this._log('Bluetooth WS connected'),
      onMessage: (data) => this._handleBluetooth(data),
    });
    this.connections.bluetooth.connect();
  }

  connectBlockchain() {
    if (this.connections.blockchain) return;
    this.connections.blockchain = new WebSocketConnection('/ws/blockchain/', {
      onConnect: () => this._log('Blockchain WS connected'),
      onMessage: (data) => this._handleBlockchain(data),
    });
    this.connections.blockchain.connect();
  }

  disconnectAll() {
    Object.values(this.connections).forEach((conn) => conn.close());
    this.connections = {};
    this._initialized = false;
  }
  
  reconnectAll() {
    Object.values(this.connections).forEach((conn) => {
      conn.intentionalClose = false;
      conn.retryCount = 0;
      conn.connect();
    });
  }

  _handleDashboard(data) {
    const event = new CustomEvent('ws:dashboard', { detail: data });
    window.dispatchEvent(event);
  }

  _handleNotification(data) {
    const event = new CustomEvent('ws:notification', { detail: data });
    window.dispatchEvent(event);
  }

  _handleThreatFeed(data) {
    const event = new CustomEvent('ws:threat', { detail: data });
    window.dispatchEvent(event);
  }

  _handleEnterpriseDefense(data) {
    const event = new CustomEvent('ws:enterpriseDefense', { detail: data });
    window.dispatchEvent(event);
  }

  _handleBlockchain(data) {
    const event = new CustomEvent('ws:blockchain', { detail: data });
    window.dispatchEvent(event);
  }

  _handleBluetooth(data) {
    const event = new CustomEvent('ws:bluetooth', { detail: data });
    window.dispatchEvent(event);
  }

  _log(msg) {
    if (import.meta.env.DEV) {
      console.info(`[WebSocket] ${msg}`);
    }
  }
}

export const wsManager = new WebSocketManager();

export function useWebSocketEvent(eventName, handler) {
  // Usage: useWebSocketEvent('ws:dashboard', (data) => {...})
  // Import { useEffect } from 'react';
  // useEffect(() => {
  //   const listener = (e) => handler(e.detail);
  //   window.addEventListener(eventName, listener);
  //   return () => window.removeEventListener(eventName, listener);
  // }, [eventName, handler]);
}
