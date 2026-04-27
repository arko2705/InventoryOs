import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [stockEvents, setStockEvents] = useState([]);

  useEffect(() => {
    if (!user) return;

    const socket = io('http://localhost:5000', { transports: ['websocket'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join:brand', user.brand.id);
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('stock:updated', (data) => {
      setStockEvents((prev) => [{ type: 'updated', ...data, ts: Date.now() }, ...prev.slice(0, 49)]);
    });

    socket.on('stock:low', (data) => {
      setStockEvents((prev) => [{ type: 'low', ...data, ts: Date.now() }, ...prev.slice(0, 49)]);
    });

    socket.on('stock:out', (data) => {
      setStockEvents((prev) => [{ type: 'out', ...data, ts: Date.now() }, ...prev.slice(0, 49)]);
    });

    return () => socket.disconnect();
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected, stockEvents }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
