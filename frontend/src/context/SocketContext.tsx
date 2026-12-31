import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext.js';
import { Notification } from '../types/index.js';

interface SocketContextType {
  socket: Socket | null;
  onlineUserIds: Set<string>;
  unreadNotificationCount: number;
  incrementUnreadCount: () => void;
  resetUnreadCount: () => void;
  latestNotification: Notification | null;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [unreadNotificationCount, setUnreadNotificationCount] = useState<number>(0);
  const [latestNotification, setLatestNotification] = useState<Notification | null>(null);

  useEffect(() => {
    if (!token || !user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    // Connect to Socket.io server
    const newSocket = io({
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    newSocket.on('connect', () => {
      console.log('⚡ Connected to CollegeMax Realtime Gateway');
    });

    newSocket.on('user_presence_change', ({ userId, isOnline }: { userId: string; isOnline: boolean }) => {
      setOnlineUserIds((prev) => {
        const updated = new Set(prev);
        if (isOnline) {
          updated.add(userId);
        } else {
          updated.delete(userId);
        }
        return updated;
      });
    });

    newSocket.on('notification_new', (notif: Notification) => {
      setUnreadNotificationCount((prev) => prev + 1);
      setLatestNotification(notif);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [token, user?.id]);

  const incrementUnreadCount = () => setUnreadNotificationCount((prev) => prev + 1);
  const resetUnreadCount = () => setUnreadNotificationCount(0);

  return (
    <SocketContext.Provider
      value={{
        socket,
        onlineUserIds,
        unreadNotificationCount,
        incrementUnreadCount,
        resetUnreadCount,
        latestNotification,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
