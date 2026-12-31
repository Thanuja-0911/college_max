import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Bell,
  Sparkles,
  LogOut,
  User,
  ShieldAlert,
  CheckCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import { useSocket } from '../../context/SocketContext.js';

interface NavbarProps {
  onOpenAI: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenAI }) => {
  const { user, logout } = useAuth();
  const { unreadNotificationCount, latestNotification } = useSocket();
  const navigate = useNavigate();
  const [showToast, setShowToast] = useState(false);

  React.useEffect(() => {
    if (latestNotification) {
      setShowToast(true);
      const timer = setTimeout(() => setShowToast(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [latestNotification]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left Branding */}
        <div className="flex items-center space-x-3">
          <Link to="/" className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-200">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="font-extrabold text-xl text-slate-900 tracking-tight flex items-center gap-1.5">
                College<span className="text-indigo-600">Max</span>
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
                Mohan Babu University
              </span>
            </div>
          </Link>
        </div>

        {/* Center / Action Buttons */}
        <div className="flex items-center space-x-3">
          <button
            onClick={onOpenAI}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 text-white hover:from-purple-600 hover:to-indigo-700 shadow-sm transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>MBU AI Assistant</span>
          </button>

          {/* Notifications Link */}
          <Link
            to="/notifications"
            className="relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadNotificationCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
              </span>
            )}
          </Link>

          {/* Admin link if Admin */}
          {user?.role === 'ADMIN' && (
            <Link
              to="/admin"
              className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>Admin</span>
            </Link>
          )}

          {/* User Profile dropdown or avatar */}
          {user && (
            <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
              <Link
                to={`/profile/${user.id}`}
                className="flex items-center space-x-2 p-1 rounded-lg hover:bg-slate-50 transition"
              >
                <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center border border-indigo-200">
                  {user.profile?.fullName ? user.profile.fullName.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="hidden md:block text-left">
                  <div className="text-xs font-semibold text-slate-800 leading-tight">
                    {user.profile?.fullName || user.email.split('@')[0]}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {user.profile?.department || 'Student'} • Yr {user.profile?.year || 1}
                  </div>
                </div>
              </Link>

              <button
                onClick={handleLogout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                title="Log Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Real-time Notification Toast popup */}
      {showToast && latestNotification && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-start space-x-3 border border-slate-700 animate-bounce">
          <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold text-slate-200">{latestNotification.title}</div>
            <div className="text-xs text-slate-400">{latestNotification.message}</div>
          </div>
          <button
            onClick={() => setShowToast(false)}
            className="text-slate-400 hover:text-white text-xs ml-2"
          >
            ✕
          </button>
        </div>
      )}
    </header>
  );
};
