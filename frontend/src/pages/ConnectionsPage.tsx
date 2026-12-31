import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  UserCheck,
  Check,
  X,
  MessageCircle,
  Phone,
  Video,
  ExternalLink,
  UserPlus,
  Clock,
} from 'lucide-react';
import { connectionService } from '../services/connectionService.js';
import { chatService } from '../services/chatService.js';
import { useCall } from '../context/CallContext.js';
import { Connection } from '../types/index.js';

export const ConnectionsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'accepted' | 'pending'>('accepted');
  const [connections, setConnections] = useState<Connection[]>([]);
  const [incoming, setIncoming] = useState<any[]>([]);
  const [outgoing, setOutgoing] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const { startCall } = useCall();
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      const [connList, pendingList] = await Promise.all([
        connectionService.getConnections(),
        connectionService.getPending(),
      ]);
      setConnections(connList);
      setIncoming(pendingList.incoming);
      setOutgoing(pendingList.outgoing);
    } catch (err) {
      console.error('Failed to load connections:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAccept = async (connId: string) => {
    try {
      const res = await connectionService.acceptConnection(connId);
      await loadData();
      navigate(`/chat?conversationId=${res.conversationId}`);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to accept connection');
    }
  };

  const handleReject = async (connId: string) => {
    try {
      await connectionService.rejectConnection(connId);
      await loadData();
    } catch (err: any) {
      alert('Failed to reject connection');
    }
  };

  const handleRemove = async (connId: string) => {
    if (!confirm('Remove this peer connection?')) return;
    try {
      await connectionService.deleteConnection(connId);
      await loadData();
    } catch (err) {
      alert('Failed to remove connection');
    }
  };

  const handleStartChat = async (userId: string) => {
    try {
      const conv = await chatService.createConversation(userId);
      navigate(`/chat?conversationId=${conv.id}`);
    } catch (err) {
      alert('Failed to open chat');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Campus Network & Connections
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage your Mohan Babu University academic & peer relationships
          </p>
        </div>

        {/* Tab toggle */}
        <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
          <button
            onClick={() => setActiveTab('accepted')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'accepted'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Connected ({connections.length})
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'pending'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Pending Requests</span>
            {incoming.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center">
                {incoming.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 animate-pulse">Loading connections...</div>
      ) : activeTab === 'accepted' ? (
        /* Connected Peers */
        connections.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
            <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <UserPlus className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800">You have no connections yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Browse the campus directory and send connection requests to peers from your department or classes.
            </p>
            <Link
              to="/discover"
              className="inline-block mt-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow"
            >
              Explore Students
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {connections.map((c) => (
              <div
                key={c.connectionId}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <Link to={`/profile/${c.user.id}`} className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 font-extrabold flex items-center justify-center text-sm">
                        {c.user.profile?.fullName?.charAt(0) || 'U'}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900 hover:text-indigo-600 transition">
                          {c.user.profile?.fullName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {c.user.profile?.department} • Year {c.user.profile?.year}
                        </div>
                      </div>
                    </Link>

                    {c.user.isOnline && (
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-50" title="Online" />
                    )}
                  </div>

                  <p className="text-xs text-slate-600 mt-3 line-clamp-2 leading-relaxed">
                    {c.user.profile?.bio || 'MBU student.'}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => handleStartChat(c.user.id)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-700 transition"
                      title="Open Chat"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => startCall(c.user.id, c.user.profile?.fullName || 'Student', false)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-600 text-slate-700 transition"
                      title="Voice Call"
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => startCall(c.user.id, c.user.profile?.fullName || 'Student', true)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-purple-50 hover:text-purple-600 text-slate-700 transition"
                      title="Video Call"
                    >
                      <Video className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    onClick={() => handleRemove(c.connectionId)}
                    className="text-[11px] font-semibold text-slate-400 hover:text-red-600"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Pending Requests Tab */
        <div className="space-y-6">
          {/* Incoming invitations */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Incoming Requests ({incoming.length})
            </h2>
            {incoming.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center text-xs text-slate-500">
                No pending requests from other students.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {incoming.map((item) => (
                  <div
                    key={item.connectionId}
                    className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between"
                  >
                    <Link to={`/profile/${item.user.id}`} className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">
                        {item.user.profile?.fullName?.charAt(0) || 'U'}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{item.user.profile?.fullName}</div>
                        <div className="text-[11px] text-slate-500">
                          {item.user.profile?.department} • Year {item.user.profile?.year}
                        </div>
                      </div>
                    </Link>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleReject(item.connectionId)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 transition"
                        title="Decline"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleAccept(item.connectionId)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow transition flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Outgoing invitations */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Sent Requests ({outgoing.length})
            </h2>
            {outgoing.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center text-xs text-slate-500">
                You have no active pending requests sent.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {outgoing.map((item) => (
                  <div
                    key={item.connectionId}
                    className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between"
                  >
                    <Link to={`/profile/${item.user.id}`} className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs">
                        {item.user.profile?.fullName?.charAt(0) || 'U'}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{item.user.profile?.fullName}</div>
                        <div className="text-[11px] text-slate-500">
                          {item.user.profile?.department} • Year {item.user.profile?.year}
                        </div>
                      </div>
                    </Link>

                    <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-xl flex items-center gap-1 border border-amber-200">
                      <Clock className="w-3 h-3" />
                      <span>Pending</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
