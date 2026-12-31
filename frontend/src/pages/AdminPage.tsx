import React, { useState, useEffect } from 'react';
import { Shield, Users, MessageSquare, AlertCircle, Award, Briefcase, UserCheck } from 'lucide-react';
import { API } from '../services/api.js';

export const AdminPage: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAdminData() {
      try {
        setLoading(true);
        const [statsRes, reportsRes] = await Promise.all([
          API.get('/moderation/admin/stats'),
          API.get('/moderation/admin/reports'),
        ]);
        setStats(statsRes.data.data);
        setReports(reportsRes.data.data);
      } catch (err) {
        console.error('Failed to load admin metrics:', err);
      } finally {
        setLoading(false);
      }
    }
    loadAdminData();
  }, []);

  if (loading) {
    return <div className="p-12 text-center text-slate-400 animate-pulse">Loading administration data...</div>;
  }

  const statCards = [
    { label: 'Total MBU Students', value: stats?.totalUsers || 0, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Verified Campus Accounts', value: stats?.verifiedUsers || 0, icon: UserCheck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Currently Online', value: stats?.activeUsers || 0, icon: Shield, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Accepted Connections', value: stats?.connections || 0, icon: UserCheck, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Messages Exchanged', value: stats?.messages || 0, icon: MessageSquare, color: 'text-sky-600', bg: 'bg-sky-50' },
    { label: 'Active Projects', value: stats?.projects || 0, icon: Briefcase, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Campus Mentors', value: stats?.mentors || 0, icon: Award, color: 'text-violet-600', bg: 'bg-violet-50' },
    { label: 'Reports Filed', value: stats?.reports || 0, icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50' },
  ];

  return (
    <div className="space-y-8 animate-fade-in max-w-6xl mx-auto">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200 mb-2">
          <Shield className="w-3.5 h-3.5 text-amber-600" />
          <span>Campus Administrator Portal</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Mohan Babu University Administration & Safety
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Platform-wide telemetry, user verifications, and community moderation
        </p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div key={idx} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">{card.label}</span>
                <div className={`p-2 rounded-xl ${card.bg}`}>
                  <Icon className={`w-4 h-4 ${card.color}`} />
                </div>
              </div>
              <div className="text-2xl font-extrabold text-slate-900">{card.value}</div>
            </div>
          );
        })}
      </div>

      {/* Moderation Reports */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-500" />
          <span>Moderation & Incident Reports ({reports.length})</span>
        </h2>

        {reports.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            No incident reports submitted by students.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                <tr>
                  <th className="pb-3">Reporter</th>
                  <th className="pb-3">Reported User</th>
                  <th className="pb-3">Reason</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3 font-semibold text-slate-800">
                      {r.reporter?.profile?.fullName || 'Student'}
                    </td>
                    <td className="py-3 text-red-600 font-semibold">
                      {r.reportedUser?.profile?.fullName || 'Student'}
                    </td>
                    <td className="py-3 text-slate-700 font-medium">{r.reason}</td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-bold border border-amber-200">
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 text-slate-400">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
