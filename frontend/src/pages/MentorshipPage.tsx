import React, { useState, useEffect } from 'react';
import { Award, Clock, Calendar, MessageSquare, Check, X, Plus } from 'lucide-react';
import { mentorshipService } from '../services/mentorshipService.js';
import { MentorProfile, MentorshipRequest } from '../types/index.js';
import { useAuth } from '../context/AuthContext.js';

export const MentorshipPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'mentors' | 'my'>('mentors');
  const [mentors, setMentors] = useState<MentorProfile[]>([]);
  const [myRequests, setMyRequests] = useState<{ asStudent: MentorshipRequest[]; asMentor: MentorshipRequest[] }>({
    asStudent: [],
    asMentor: [],
  });
  const [loading, setLoading] = useState(true);

  // Booking modal state
  const [selectedMentor, setSelectedMentor] = useState<MentorProfile | null>(null);
  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [mentorList, requests] = await Promise.all([
        mentorshipService.getMentors(),
        mentorshipService.getMy(),
      ]);
      setMentors(mentorList);
      setMyRequests(requests);
    } catch (err) {
      console.error('Failed to load mentorship data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleBookSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor || !bookingMessage.trim()) return;

    try {
      setBookingLoading(true);
      await mentorshipService.requestMentorship(selectedMentor.userId, bookingMessage);
      alert('Mentorship request sent successfully! The mentor has been notified.');
      setSelectedMentor(null);
      setBookingMessage('');
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to request mentorship');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleUpdateStatus = async (requestId: string, status: string) => {
    try {
      await mentorshipService.updateStatus(requestId, status);
      await loadData();
    } catch (err) {
      alert('Failed to update status');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            MBU Mentorship Hub
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Connect with certified faculty mentors and senior specialists at Mohan Babu University
          </p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
          <button
            onClick={() => setActiveTab('mentors')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'mentors'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Available Mentors ({mentors.length})
          </button>
          <button
            onClick={() => setActiveTab('my')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'my'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Sessions ({myRequests.asStudent.length + myRequests.asMentor.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 animate-pulse">Loading mentors...</div>
      ) : activeTab === 'mentors' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {mentors.map((m) => (
            <div
              key={m.id}
              className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-100 to-indigo-100 text-purple-700 font-extrabold flex items-center justify-center text-base">
                      {m.user?.profile?.fullName?.charAt(0) || 'M'}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">{m.user?.profile?.fullName}</h3>
                      <p className="text-xs text-purple-700 font-semibold">{m.user?.profile?.department}</p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                    Available
                  </span>
                </div>

                <p className="text-xs text-slate-600 mt-3.5 leading-relaxed line-clamp-3">
                  {m.description || 'Experienced mentor at Mohan Babu University.'}
                </p>

                <div className="mt-4 flex items-center gap-4 text-xs text-slate-500 font-medium pt-3 border-t border-slate-100">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {m.sessionDuration} mins / session
                  </span>
                  <span>•</span>
                  <span className="font-bold text-slate-800">
                    {m.hourlyRate === 0 ? 'Free (Campus Service)' : `₹${m.hourlyRate}`}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setSelectedMentor(m)}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow transition"
                >
                  Book 1-on-1 Session
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* My Sessions Tab */
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Sessions Booked by You
            </h2>
            {myRequests.asStudent.length === 0 ? (
              <div className="p-6 bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
                You haven't requested any mentorship sessions yet.
              </div>
            ) : (
              <div className="space-y-2">
                {myRequests.asStudent.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        Mentor: {req.mentor?.profile?.fullName || 'Faculty Mentor'}
                      </div>
                      <div className="text-xs text-slate-600 mt-1">{req.message}</div>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                        req.status === 'ACCEPTED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : req.status === 'PENDING'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* If the logged in user is a mentor, show requests received */}
          {user?.role === 'MENTOR' && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Student Requests Received
              </h2>
              {myRequests.asMentor.length === 0 ? (
                <div className="p-6 bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
                  No pending student mentorship requests.
                </div>
              ) : (
                <div className="space-y-2">
                  {myRequests.asMentor.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          Student: {req.student?.profile?.fullName}
                        </div>
                        <div className="text-xs text-slate-600 mt-1">{req.message}</div>
                      </div>
                      {req.status === 'PENDING' ? (
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleUpdateStatus(req.id, 'REJECTED')}
                            className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold"
                          >
                            Decline
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(req.id, 'ACCEPTED')}
                            className="px-3 py-1 bg-indigo-600 text-white rounded-lg text-xs font-bold shadow"
                          >
                            Accept
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-bold text-slate-500">{req.status}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Book Mentorship Modal */}
      {selectedMentor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  Book Session with {selectedMentor.user?.profile?.fullName}
                </h3>
                <p className="text-[11px] text-purple-700 font-semibold">
                  {selectedMentor.user?.profile?.department} • {selectedMentor.sessionDuration} minutes
                </p>
              </div>
              <button onClick={() => setSelectedMentor(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBookSession} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  What would you like guidance on?
                </label>
                <textarea
                  rows={4}
                  required
                  value={bookingMessage}
                  onChange={(e) => setBookingMessage(e.target.value)}
                  placeholder="e.g. Preparing for coding interviews in Java, reviewing my resume for internship applications..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedMentor(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow"
                >
                  {bookingLoading ? 'Sending...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
