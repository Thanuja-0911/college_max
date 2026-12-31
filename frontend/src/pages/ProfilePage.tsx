import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  MapPin,
  Calendar,
  Briefcase,
  Award,
  BookOpen,
  UserCheck,
  Check,
  MessageCircle,
  Phone,
  Video,
  Camera,
  Edit3,
  Plus,
  Trash2,
  AlertOctagon,
  Shield,
  X,
} from 'lucide-react';
import { profileService } from '../services/profileService.js';
import { connectionService } from '../services/connectionService.js';
import { chatService } from '../services/chatService.js';
import { useAuth } from '../context/AuthContext.js';
import { useCall } from '../context/CallContext.js';
import { User, Skill, Project } from '../types/index.js';
import { API } from '../services/api.js';

export const ProfilePage: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const { user: currentUser, refreshProfile } = useAuth();
  const { startCall } = useCall();
  const navigate = useNavigate();

  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editForm, setEditForm] = useState<any>({});
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillProf, setNewSkillProf] = useState('INTERMEDIATE');
  const [showSkillModal, setShowSkillModal] = useState(false);
  const [showContextualModal, setShowContextualModal] = useState(false);
  const [contextualTopic, setContextualTopic] = useState('');
  const [contextualMessage, setContextualMessage] = useState('');

  const targetId = userId === 'me' || !userId ? currentUser?.id : userId;
  const isOwnProfile = currentUser?.id === targetId;

  const loadProfile = async () => {
    if (!targetId) return;
    try {
      setLoading(true);
      const data = await profileService.getProfile(targetId);
      setProfileUser(data);
      setEditForm({
        fullName: data.profile?.fullName || '',
        department: data.profile?.department || 'CSE',
        year: data.profile?.year || 1,
        bio: data.profile?.bio || '',
        currentStatus: data.profile?.currentStatus || '',
        currentActivity: data.profile?.currentActivity || '',
        location: data.profile?.location || 'Tirupati, AP',
      });
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [targetId]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await profileService.updateProfile(editForm);
      await refreshProfile();
      await loadProfile();
      setIsEditing(false);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update profile');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    try {
      await profileService.uploadPhoto(e.target.files[0]);
      await refreshProfile();
      await loadProfile();
    } catch (err: any) {
      alert('Photo upload failed: ' + (err.response?.data?.error?.message || err.message));
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    try {
      await profileService.addSkill(newSkillName.trim(), newSkillProf);
      setNewSkillName('');
      setShowSkillModal(false);
      await loadProfile();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to add skill');
    }
  };

  const handleRemoveSkill = async (skillId: string) => {
    if (!confirm('Remove this skill from your profile?')) return;
    try {
      await profileService.removeSkill(skillId);
      await loadProfile();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to remove skill');
    }
  };

  const handleConnect = async () => {
    if (!profileUser) return;
    try {
      await connectionService.sendRequest(profileUser.id);
      await loadProfile();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to send request');
    }
  };

  const handleStartConversation = async () => {
    if (!profileUser) return;
    try {
      const conv = await chatService.createConversation(profileUser.id);
      navigate(`/chat?conversationId=${conv.id}`);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to start conversation');
    }
  };

  const openContextualMessage = (skillName: string) => {
    setContextualTopic(skillName);
    setContextualMessage(
      `Hi ${profileUser?.profile?.fullName || 'there'},\nI noticed you have experience with ${skillName} at Mohan Babu University. I am currently preparing and would love to know how you approached this!`
    );
    setShowContextualModal(true);
  };

  const handleSendContextualMessage = async () => {
    if (!profileUser || !contextualMessage.trim()) return;
    try {
      const conv = await chatService.createConversation(profileUser.id);
      await chatService.sendMessage(conv.id, contextualMessage);
      setShowContextualModal(false);
      navigate(`/chat?conversationId=${conv.id}`);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to send message');
    }
  };

  const handleBlock = async () => {
    if (!confirm('Block this user? They will not be able to message you.')) return;
    try {
      await API.post('/moderation/block', { blockedUserId: profileUser?.id });
      alert('User blocked');
      navigate('/discover');
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to block user');
    }
  };

  const handleReport = async () => {
    const reason = prompt('Reason for reporting this profile:');
    if (!reason) return;
    try {
      await API.post('/moderation/report', {
        reportedUserId: profileUser?.id,
        reason,
      });
      alert('Report submitted for administrative review.');
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to submit report');
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-500 animate-pulse">Loading student profile...</div>;
  }

  if (!profileUser) {
    return <div className="p-12 text-center text-red-500 font-bold">Profile not found.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Profile Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-indigo-700 via-purple-700 to-indigo-900" />
        <div className="px-6 pb-6 pt-0 relative">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between -mt-14 mb-4 gap-4">
            <div className="relative">
              <div className="w-24 h-24 rounded-2xl bg-white p-1 shadow-lg border-2 border-slate-100 overflow-hidden">
                {profileUser.profile?.profilePhotoUrl ? (
                  <img
                    src={profileUser.profile.profilePhotoUrl}
                    alt={profileUser.profile.fullName}
                    className="w-full h-full object-cover rounded-xl"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-tr from-indigo-100 to-purple-100 text-indigo-700 font-black text-3xl flex items-center justify-center rounded-xl">
                    {profileUser.profile?.fullName?.charAt(0) || 'U'}
                  </div>
                )}
              </div>

              {isOwnProfile && (
                <label className="absolute bottom-1 right-1 bg-slate-900/80 text-white p-1.5 rounded-lg cursor-pointer hover:bg-slate-900 shadow">
                  <Camera className="w-3.5 h-3.5" />
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              )}
            </div>

            {/* Profile Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {isOwnProfile ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <>
                  {profileUser.connectionStatus === 'ACCEPTED' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Connected</span>
                    </span>
                  ) : profileUser.connectionStatus === 'PENDING' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">
                      Request Pending
                    </span>
                  ) : (
                    <button
                      onClick={handleConnect}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow transition flex items-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Connect</span>
                    </button>
                  )}

                  <button
                    onClick={handleStartConversation}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Message</span>
                  </button>

                  <button
                    onClick={() => startCall(profileUser.id, profileUser.profile?.fullName || 'Student', false)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                    title="Voice Call"
                  >
                    <Phone className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => startCall(profileUser.id, profileUser.profile?.fullName || 'Student', true)}
                    className="p-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition"
                    title="Video Call"
                  >
                    <Video className="w-4 h-4" />
                  </button>

                  <button
                    onClick={handleReport}
                    className="p-2 rounded-xl text-slate-400 hover:text-red-600 transition"
                    title="Report"
                  >
                    <AlertOctagon className="w-4 h-4" />
                  </button>

                  <button
                    onClick={handleBlock}
                    className="p-2 rounded-xl text-slate-400 hover:text-red-700 transition"
                    title="Block"
                  >
                    <Shield className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900">
                {profileUser.profile?.fullName}
              </h1>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                {profileUser.role}
              </span>
              {profileUser.isOnline && (
                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                  ONLINE
                </span>
              )}
            </div>

            <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-3">
              <span className="font-semibold text-slate-700">
                {profileUser.profile?.degree} in {profileUser.profile?.department} (Year {profileUser.profile?.year})
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                {profileUser.profile?.college?.name || 'Mohan Babu University'}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {profileUser.profile?.location || 'Tirupati, AP'}
              </span>
            </div>

            {profileUser.profile?.currentStatus && (
              <div className="mt-3 inline-block px-3 py-1 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-900 font-semibold">
                Status: {profileUser.profile.currentStatus}
              </div>
            )}

            <p className="mt-4 text-xs text-slate-700 leading-relaxed max-w-2xl whitespace-pre-line">
              {profileUser.profile?.bio || 'Student at Mohan Babu University.'}
            </p>
          </div>
        </div>
      </div>

      {/* Skills Section with Contextual Messaging Triggers */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-600" />
              <span>Skills & Technical Proficiencies</span>
            </h2>
            <p className="text-[11px] text-slate-500">
              {!isOwnProfile
                ? 'Click "Ask About" on any skill to start a contextual discussion'
                : 'Skills featured on your university profile'}
            </p>
          </div>

          {isOwnProfile && (
            <button
              onClick={() => setShowSkillModal(true)}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Skill</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          {profileUser.skills && profileUser.skills.length > 0 ? (
            profileUser.skills.map((s, idx) => (
              <div
                key={idx}
                className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800"
              >
                <span className="font-bold">{s.name}</span>
                {s.proficiency && (
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                    {s.proficiency}
                  </span>
                )}

                {!isOwnProfile ? (
                  <button
                    onClick={() => openContextualMessage(s.name)}
                    className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold ml-1 pl-1 border-l border-slate-200"
                    title={`Ask about ${s.name}`}
                  >
                    Ask About
                  </button>
                ) : (
                  <button
                    onClick={() => handleRemoveSkill(s.id)}
                    className="text-slate-400 hover:text-red-500 ml-1"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400 italic">No skills listed yet.</p>
          )}
        </div>
      </div>

      {/* Projects Section */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-indigo-600" />
          <span>Projects & Inventions</span>
        </h2>

        {profileUser.projects && profileUser.projects.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {profileUser.projects.map((p) => (
              <div key={p.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <h3 className="text-xs font-bold text-slate-900">{p.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{p.description}</p>
                <div className="text-[10px] font-mono text-indigo-700">{p.technologies}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">No projects added yet.</p>
        )}
      </div>

      {/* Experience & Achievements */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-indigo-600" />
            <span>Internships & Experience</span>
          </h2>
          {profileUser.experiences && profileUser.experiences.length > 0 ? (
            <div className="space-y-3">
              {profileUser.experiences.map((exp) => (
                <div key={exp.id} className="border-l-2 border-indigo-300 pl-3 space-y-0.5">
                  <div className="text-xs font-bold text-slate-900">{exp.role}</div>
                  <div className="text-xs text-indigo-600 font-semibold">{exp.organization}</div>
                  <div className="text-[10px] text-slate-400">{exp.startDate} - {exp.endDate || 'Present'}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No experience records added.</p>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            <span>Achievements & Awards</span>
          </h2>
          {profileUser.achievements && profileUser.achievements.length > 0 ? (
            <div className="space-y-3">
              {profileUser.achievements.map((ach) => (
                <div key={ach.id} className="border-l-2 border-amber-300 pl-3 space-y-0.5">
                  <div className="text-xs font-bold text-slate-900">{ach.title}</div>
                  <div className="text-xs text-slate-600">{ach.organization}</div>
                  <div className="text-[10px] text-slate-400">{ach.date}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No achievements added.</p>
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 max-w-lg w-full space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">Edit Profile</h3>
              <button onClick={() => setIsEditing(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Department
                  </label>
                  <select
                    value={editForm.department}
                    onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="CSE">CSE</option>
                    <option value="AI & DS">AI & DS</option>
                    <option value="IT">IT</option>
                    <option value="ECE">ECE</option>
                    <option value="MECH">MECH</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Year
                  </label>
                  <select
                    value={editForm.year}
                    onChange={(e) => setEditForm({ ...editForm, year: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value={1}>1st Year</option>
                    <option value={2}>2nd Year</option>
                    <option value={3}>3rd Year</option>
                    <option value={4}>4th Year</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Current Status
                </label>
                <input
                  type="text"
                  value={editForm.currentStatus}
                  onChange={(e) => setEditForm({ ...editForm, currentStatus: e.target.value })}
                  placeholder="e.g. Placed at TCS | Open to hackathons"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Bio
                </label>
                <textarea
                  rows={3}
                  value={editForm.bio}
                  onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Skill Modal */}
      {showSkillModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 max-w-sm w-full space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-extrabold text-sm text-slate-900">Add New Skill</h3>
              <button onClick={() => setShowSkillModal(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSkill} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Skill Name</label>
                <input
                  type="text"
                  required
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  placeholder="e.g. Docker, Flutter, C++"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Proficiency</label>
                <select
                  value={newSkillProf}
                  onChange={(e) => setNewSkillProf(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                  <option value="EXPERT">Expert</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow"
              >
                Add Skill
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Contextual Messaging Modal (Section 13) */}
      {showContextualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  Ask About {contextualTopic}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Contextual message to {profileUser.profile?.fullName}
                </p>
              </div>
              <button onClick={() => setShowContextualModal(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={4}
              value={contextualMessage}
              onChange={(e) => setContextualMessage(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs leading-relaxed"
            />

            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setShowContextualModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleSendContextualMessage}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow"
              >
                Send Message
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
