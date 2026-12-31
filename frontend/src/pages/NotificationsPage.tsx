import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  UserCheck,
  MessageSquare,
  Award,
  Briefcase,
  ExternalLink,
} from 'lucide-react';
import { notificationService } from '../services/aiService.js';
import { useSocket } from '../context/SocketContext.js';
import { Notification } from '../types/index.js';

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const { resetUnreadCount } = useSocket();

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const res = await notificationService.getNotifications();
      setNotifications(res.notifications);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkAll = async () => {
    try {
      await notificationService.markAllAsRead();
      resetUnreadCount();
      await loadNotifications();
    } catch (err) {
      alert('Failed to mark notifications');
    }
  };

  const handleMarkSingle = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      await loadNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'CONNECTION_REQUEST':
      case 'CONNECTION_ACCEPTED':
        return <UserCheck className="w-4 h-4 text-indigo-600" />;
      case 'NEW_MESSAGE':
        return <MessageSquare className="w-4 h-4 text-emerald-600" />;
      case 'MENTOR_REQUEST':
        return <Award className="w-4 h-4 text-purple-600" />;
      case 'PROJECT_INVITATION':
        return <Briefcase className="w-4 h-4 text-amber-600" />;
      default:
        return <Bell className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Notifications</h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time updates on your peer network, requests, and discussions
          </p>
        </div>

        {notifications.some((n) => !n.isRead) && (
          <button
            onClick={handleMarkAll}
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 animate-pulse">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Bell className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-800">No notifications yet</h3>
          <p className="text-xs text-slate-500">
            When peers send you connection requests or message you, notifications will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => handleMarkSingle(n.id)}
              className={`p-4 rounded-2xl border transition flex items-start justify-between cursor-pointer ${
                n.isRead
                  ? 'bg-white border-slate-200 text-slate-700'
                  : 'bg-indigo-50/40 border-indigo-200 text-slate-900 shadow-sm'
              }`}
            >
              <div className="flex items-start space-x-3">
                <div className="p-2 rounded-xl bg-white shadow-sm border border-slate-100 shrink-0 mt-0.5">
                  {getIcon(n.type)}
                </div>
                <div>
                  <div className="text-xs font-bold">{n.title}</div>
                  <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                  <span className="text-[10px] text-slate-400 mt-1.5 block">
                    {new Date(n.createdAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                {n.type.includes('CONNECTION') && (
                  <Link
                    to="/connections"
                    className="p-1.5 text-xs text-indigo-600 font-bold hover:text-indigo-800"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                )}
                {n.type === 'NEW_MESSAGE' && (
                  <Link
                    to="/chat"
                    className="p-1.5 text-xs text-indigo-600 font-bold hover:text-indigo-800"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                )}
                {!n.isRead && (
                  <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
