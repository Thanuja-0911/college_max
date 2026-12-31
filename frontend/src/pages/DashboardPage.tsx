import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Sparkles,
  UserCheck,
  Award,
  Briefcase,
  ArrowRight,
  TrendingUp,
  Clock,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { searchService } from '../services/searchService.js';
import { connectionService } from '../services/connectionService.js';
import { projectService } from '../services/projectService.js';
import { Project } from '../types/index.js';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestedUserIds, setRequestedUserIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [recs, projects] = await Promise.all([
          searchService.getRecommendations(6),
          projectService.getAllProjects(),
        ]);
        setRecommendations(recs);
        setRecentProjects(projects.slice(0, 4));
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleConnect = async (targetUserId: string) => {
    try {
      await connectionService.sendRequest(targetUserId);
      setRequestedUserIds((prev) => new Set(prev).add(targetUserId));
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to send connection request');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur text-purple-200 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Mohan Babu University Campus Network</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.profile?.fullName || 'Student'}! 👋
          </h1>
          <p className="mt-2 text-sm text-indigo-100 leading-relaxed">
            {user?.profile?.department} • Year {user?.profile?.year} • {user?.profile?.currentStatus || 'Collaborate with your campus peers, find mentors, and build projects together.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/discover"
              className="px-4 py-2 bg-white text-indigo-900 rounded-xl font-bold text-xs hover:bg-indigo-50 shadow transition flex items-center gap-1.5"
            >
              <Users className="w-4 h-4" />
              <span>Find MBU Students</span>
            </Link>
            <Link
              to="/mentors"
              className="px-4 py-2 bg-indigo-700/60 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs backdrop-blur border border-indigo-500/30 transition flex items-center gap-1.5"
            >
              <Award className="w-4 h-4 text-amber-300" />
              <span>Book Mentorship</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Recommended Peers for You (Real Backend Scoring Algorithm) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
              <span>Recommended Students & Mentors</span>
            </h2>
            <p className="text-xs text-slate-500">
              Matched by your department ({user?.profile?.department}), skills, and campus seniority
            </p>
          </div>
          <Link
            to="/discover"
            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 bg-slate-100 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : recommendations.length === 0 ? (
          <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">
            No recommendations right now. Explore students on the Discover page!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recommendations.map((rec) => {
              const isSent = requestedUserIds.has(rec.id);
              return (
                <div
                  key={rec.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <Link to={`/profile/${rec.id}`} className="flex items-center space-x-3">
                        <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-indigo-100 to-purple-100 text-indigo-700 font-extrabold flex items-center justify-center border border-indigo-200">
                          {rec.profile?.fullName?.charAt(0) || 'U'}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-slate-800 hover:text-indigo-600 transition">
                            {rec.profile?.fullName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {rec.profile?.department} • Year {rec.profile?.year}
                          </div>
                        </div>
                      </Link>

                      {rec.isOnline && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Online
                        </span>
                      )}
                    </div>

                    {/* Match Reason Badges */}
                    {rec.matchReasons && rec.matchReasons.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {rec.matchReasons.map((reason: string, rIdx: number) => (
                          <span
                            key={rIdx}
                            className="text-[10px] bg-indigo-50 text-indigo-700 font-semibold px-2 py-0.5 rounded-full"
                          >
                            ✓ {reason}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="text-xs text-slate-600 mt-2.5 line-clamp-2 leading-relaxed">
                      {rec.profile?.bio || 'MBU student eager to collaborate.'}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <Link
                      to={`/profile/${rec.id}`}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                    >
                      View Profile
                    </Link>

                    <button
                      onClick={() => handleConnect(rec.id)}
                      disabled={isSent}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-sm ${
                        isSent
                          ? 'bg-slate-100 text-slate-500 border border-slate-200'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      }`}
                    >
                      {isSent ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Request Sent</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Connect</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Collaborative Campus Projects */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              <span>Active Student Projects</span>
            </h2>
            <p className="text-xs text-slate-500">Collaborate with peers across MBU departments</p>
          </div>
          <Link
            to="/projects"
            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
          >
            <span>Explore all projects</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {recentProjects.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                    Lead: {p.user?.profile?.fullName || 'Student'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {p.members?.length || 1} team member(s)
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 mt-2">{p.title}</h3>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                  {p.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {p.technologies.split(',').map((tech, tIdx) => (
                    <span
                      key={tIdx}
                      className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono"
                    >
                      {tech.trim()}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  to="/projects"
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
                >
                  View Details & Apply →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
