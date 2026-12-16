import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { API_BASE_URL, socketUrl } from '../services/api';
import { useAuth } from './AuthContext';

const liveUpdatesAvailable = !API_BASE_URL.startsWith('/');
const SocketContext = createContext({ connected: false, available: liveUpdatesAvailable, subscribe: () => () => {} });

const LIVE_EVENTS = [
  'attendance:updated',
  'employee:attendance:updated',
  'employee:location:update',
  'employee:tracking:started',
  'employee:tracking:stopped',
  'task:updated',
  'project:updated',
  'notification:new',
  'work:update',
];

export function SocketProvider({ children }) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);
  const listenersRef = useRef(new Map());

  useEffect(() => {
    if (!token || !liveUpdatesAvailable) {
      setConnected(false);
      return undefined;
    }
    const socket = io(socketUrl(), {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['tracking'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['teams'] });
    };
    socket.on('connect', () => {
      setConnected(true);
      queryClient.invalidateQueries({ queryKey: ['tracking'] });
    });
    socket.on('disconnect', () => setConnected(false));
    const relays = LIVE_EVENTS.map((event) => {
      const relay = (payload) => {
        refresh();
        for (const handler of listenersRef.current.get(event) || []) handler(payload);
      };
      socket.on(event, relay);
      return [event, relay];
    });
    return () => {
      relays.forEach(([event, relay]) => socket.off(event, relay));
      socket.disconnect();
    };
  }, [token, queryClient]);

  const subscribe = useMemo(() => (event, handler) => {
    const set = listenersRef.current.get(event) || new Set();
    set.add(handler);
    listenersRef.current.set(event, set);
    return () => set.delete(handler);
  }, []);

  const value = useMemo(() => ({ connected, available: liveUpdatesAvailable, subscribe }), [connected, subscribe]);
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  return useContext(SocketContext);
}
