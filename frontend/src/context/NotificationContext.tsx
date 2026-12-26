import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';
import api from '../services/api';
import type { IMessage } from '@stomp/stompjs';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  referenceId?: string;
  read: boolean;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  type: string;
  actorId?: string;
  actorName: string;
  roomId?: string;
  roomName?: string;
  privateRoom?: boolean;
  summary: string;
  createdAt: string;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  activities: ActivityItem[];
  hasMoreActivities: boolean;
  loadingMoreActivities: boolean;
  loadMoreActivities: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, token } = useAuth();
  const { getStompClient, connectionStatus } = useSocket();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [activityPage, setActivityPage] = useState(0);
  const [hasMoreActivities, setHasMoreActivities] = useState(false);
  const [loadingMoreActivities, setLoadingMoreActivities] = useState(false);
  const subscriptionRef = useRef<any>(null);
  const publicActivitySubRef = useRef<any>(null);
  const userActivitySubRef = useRef<any>(null);

  useEffect(() => {
    // Request browser notification permission
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission();
      }
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await api.get('/api/notifications');
      setNotifications(response.data);
    } catch (error) {
      console.error('Failed to fetch notifications', error);
    }
  }, []);

  const fetchActivities = useCallback(async () => {
    try {
      const response = await api.get('/api/activities?page=0&size=15');
      const items: ActivityItem[] = Array.isArray(response.data?.items) ? response.data.items : [];
      setActivities(items);
      setActivityPage(0);
      setHasMoreActivities(Boolean(response.data?.hasMore));
    } catch (error) {
      console.error('Failed to fetch workspace activities', error);
    }
  }, []);

  const loadMoreActivities = useCallback(async () => {
    if (loadingMoreActivities || !hasMoreActivities) return;
    setLoadingMoreActivities(true);
    try {
      const nextPage = activityPage + 1;
      const response = await api.get(`/api/activities?page=${nextPage}&size=15`);
      const nextItems: ActivityItem[] = Array.isArray(response.data?.items) ? response.data.items : [];
      setActivities((prev) => {
        const seen = new Set(prev.map((a) => a.id));
        const filtered = nextItems.filter((a) => !seen.has(a.id));
        return [...prev, ...filtered];
      });
      setActivityPage(nextPage);
      setHasMoreActivities(Boolean(response.data?.hasMore));
    } catch (error) {
      console.error('Failed to load more activities', error);
    } finally {
      setLoadingMoreActivities(false);
    }
  }, [activityPage, hasMoreActivities, loadingMoreActivities]);

  useEffect(() => {
    if (user && token) {
      fetchNotifications();
      fetchActivities();
    } else {
      setNotifications([]);
      setActivities([]);
      setHasMoreActivities(false);
    }
  }, [user, token, fetchNotifications, fetchActivities]);

  useEffect(() => {
    const client = getStompClient();

    const handleIncomingActivity = (message: IMessage) => {
      try {
        const item: ActivityItem = JSON.parse(message.body);
        if (!item?.id) return;
        setActivities((prev) => {
          if (prev.some((existing) => existing.id === item.id)) {
            return prev;
          }
          return [item, ...prev].slice(0, 100);
        });
      } catch (e) {
        console.error('Error parsing activity update', e);
      }
    };
    
    if (client && connectionStatus === 'CONNECTED' && user) {
      if (!subscriptionRef.current) {
        subscriptionRef.current = client.subscribe(`/topic/user/${user.id}/notifications`, (message: IMessage) => {
          try {
            const notification: Notification = JSON.parse(message.body);
            setNotifications((prev) => [notification, ...prev]);
            
            // Show browser notification
            if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
              new Notification(notification.title, {
                body: notification.message,
                icon: '/chat.png'
              });
            }
          } catch (e) {
            console.error('Error parsing notification', e);
          }
        });
      }
      if (!publicActivitySubRef.current) {
        publicActivitySubRef.current = client.subscribe('/topic/activity', handleIncomingActivity);
      }
      if (!userActivitySubRef.current) {
        userActivitySubRef.current = client.subscribe(`/topic/user/${user.id}/activity`, handleIncomingActivity);
      }
    }

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
      }
      if (publicActivitySubRef.current) {
        publicActivitySubRef.current.unsubscribe();
        publicActivitySubRef.current = null;
      }
      if (userActivitySubRef.current) {
        userActivitySubRef.current.unsubscribe();
        userActivitySubRef.current = null;
      }
    };
  }, [getStompClient, connectionStatus, user]);

  const markAsRead = async (id: string) => {
    try {
      await api.post(`/api/notifications/${id}/read`);
      setNotifications((prev) => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (e) {
      console.error('Failed to mark notification as read', e);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.post(`/api/notifications/read-all`);
      setNotifications((prev) => prev.map(n => ({ ...n, read: true })));
    } catch (e) {
      console.error('Failed to mark all as read', e);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        activities,
        hasMoreActivities,
        loadingMoreActivities,
        loadMoreActivities,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};

