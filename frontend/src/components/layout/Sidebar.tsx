import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  MessageSquare,
  Award,
  Briefcase,
  User,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();

  const links = [
    { to: '/', label: 'Campus Feed', icon: LayoutDashboard },
    { to: '/discover', label: 'Find Students', icon: Users },
    { to: '/connections', label: 'My Connections', icon: UserCheck },
    { to: '/chat', label: 'Messages & Calls', icon: MessageSquare },
    { to: '/mentors', label: 'Mentorship Hub', icon: Award },
    { to: '/projects', label: 'Projects & Teams', icon: Briefcase },
    { to: `/profile/${user?.id || 'me'}`, label: 'My Profile', icon: User },
  ];

  return (
    <aside className="w-64 shrink-0 hidden md:block border-r border-slate-200 bg-white min-h-[calc(100vh-4rem)] p-4 space-y-6">
      {/* University card */}
      <div className="p-3 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl border border-indigo-100">
        <div className="text-[11px] font-bold text-indigo-700 tracking-wider uppercase">Campus Network</div>
        <div className="text-sm font-extrabold text-slate-800 mt-0.5">Mohan Babu University</div>
        <div className="text-xs text-slate-500 mt-1">Connecting 15,000+ students, mentors, and alumni.</div>
      </div>

      {/* Main navigation */}
      <nav className="space-y-1">
        <div className="px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
          Navigation
        </div>
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Campus Info Widget */}
      <div className="pt-4 border-t border-slate-100 px-3">
        <div className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>MBU Hackathon 2026</span>
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          Form your teams for the National Innovation Hackathon! Check the Projects tab to apply.
        </p>
      </div>
    </aside>
  );
};
