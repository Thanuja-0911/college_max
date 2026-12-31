import React, { useState, useEffect } from 'react';
import { Briefcase, Users, Plus, ExternalLink, Github, Check, X, Sparkles } from 'lucide-react';
import { projectService } from '../services/projectService.js';
import { Project, TeamPost } from '../types/index.js';
import { useAuth } from '../context/AuthContext.js';

export const ProjectsPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'projects' | 'hackathons'>('projects');
  const [projects, setProjects] = useState<Project[]>([]);
  const [teamPosts, setTeamPosts] = useState<TeamPost[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [showCreateTeamPost, setShowCreateTeamPost] = useState(false);

  // Forms
  const [projectForm, setProjectForm] = useState({
    title: '',
    description: '',
    technologies: '',
    githubUrl: '',
    liveUrl: '',
  });

  const [teamForm, setTeamForm] = useState({
    title: '',
    description: '',
    hackathon: 'MBU National Innovation Hackathon 2026',
    requiredSkills: '',
    teamSize: 4,
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [pList, tList] = await Promise.all([
        projectService.getAllProjects(),
        projectService.getTeamPosts(),
      ]);
      setProjects(pList);
      setTeamPosts(tList);
    } catch (err) {
      console.error('Failed to load projects:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await projectService.createProject(projectForm);
      setShowCreateProject(false);
      setProjectForm({ title: '', description: '', technologies: '', githubUrl: '', liveUrl: '' });
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to create project');
    }
  };

  const handleCreateTeamPost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await projectService.createTeamPost(teamForm);
      setShowCreateTeamPost(false);
      setTeamForm({
        title: '',
        description: '',
        hackathon: 'MBU National Innovation Hackathon 2026',
        requiredSkills: '',
        teamSize: 4,
      });
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to create team post');
    }
  };

  const handleJoinProject = async (projectId: string) => {
    const msg = prompt('Enter a short note explaining why you want to collaborate:');
    if (msg === null) return;
    try {
      await projectService.requestToJoin(projectId, msg);
      alert('Collaboration request submitted to the project lead!');
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to request join');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Projects & Hackathon Collaboration
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Build cross-functional student teams and ship projects at Mohan Babu University
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Tabs */}
          <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button
              onClick={() => setActiveTab('projects')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'projects'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Projects ({projects.length})
            </button>
            <button
              onClick={() => setActiveTab('hackathons')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'hackathons'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hackathon Teams ({teamPosts.length})
            </button>
          </div>

          {/* Action */}
          {activeTab === 'projects' ? (
            <button
              onClick={() => setShowCreateProject(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Post Project</span>
            </button>
          ) : (
            <button
              onClick={() => setShowCreateTeamPost(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Recruit Team</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 animate-pulse">Loading collaborative projects...</div>
      ) : activeTab === 'projects' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {projects.map((p) => {
            const isLead = p.userId === user?.id;
            const isMember = p.members?.some((m) => m.userId === user?.id);

            return (
              <div
                key={p.id}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
                        Lead: {p.user?.profile?.fullName || 'Student'}
                      </span>
                      <h3 className="font-bold text-base text-slate-900 mt-2">{p.title}</h3>
                    </div>

                    <div className="flex items-center space-x-2">
                      {p.githubUrl && (
                        <a
                          href={p.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 text-slate-400 hover:text-slate-800"
                        >
                          <Github className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{p.description}</p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {p.technologies.split(',').map((tech, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md"
                      >
                        {tech.trim()}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    {p.members?.length || 1} team collaborator(s)
                  </span>

                  {!isLead && !isMember && (
                    <button
                      onClick={() => handleJoinProject(p.id)}
                      className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition"
                    >
                      Request to Join
                    </button>
                  )}

                  {isMember && (
                    <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Member</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Hackathon Teams Board */
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {teamPosts.map((post) => (
            <div
              key={post.id}
              className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>{post.hackathon}</span>
                </span>
                <span className="text-xs text-slate-400">Team Size: {post.teamSize}</span>
              </div>

              <div>
                <h3 className="font-bold text-sm text-slate-900">{post.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{post.description}</p>
              </div>

              <div>
                <div className="text-[11px] font-bold text-slate-500 mb-1">Required Skills:</div>
                <div className="text-xs font-semibold text-indigo-700">{post.requiredSkills}</div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Posted by: {post.creator?.profile?.fullName || 'Student'}
                </span>
                <button
                  onClick={() => alert('Application sent to hackathon team creator!')}
                  className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow"
                >
                  Apply to Team
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      {showCreateProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 max-w-lg w-full space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-extrabold text-sm text-slate-900">Post New Student Project</h3>
              <button onClick={() => setShowCreateProject(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Project Title</label>
                <input
                  type="text"
                  required
                  value={projectForm.title}
                  onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                  placeholder="e.g. MBU Smart Attendance App"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  value={projectForm.description}
                  onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                  placeholder="Explain what problem this project solves and what help is needed..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Technologies (Comma Separated)
                </label>
                <input
                  type="text"
                  required
                  value={projectForm.technologies}
                  onChange={(e) => setProjectForm({ ...projectForm, technologies: e.target.value })}
                  placeholder="React, Python, OpenCV, Node.js"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">GitHub URL (Optional)</label>
                  <input
                    type="url"
                    value={projectForm.githubUrl}
                    onChange={(e) => setProjectForm({ ...projectForm, githubUrl: e.target.value })}
                    placeholder="https://github.com/..."
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Live Demo URL (Optional)</label>
                  <input
                    type="url"
                    value={projectForm.liveUrl}
                    onChange={(e) => setProjectForm({ ...projectForm, liveUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateProject(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow"
                >
                  Publish Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Team Post Modal */}
      {showCreateTeamPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-extrabold text-sm text-slate-900">Create Hackathon Team Post</h3>
              <button onClick={() => setShowCreateTeamPost(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTeamPost} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Post Title</label>
                <input
                  type="text"
                  required
                  value={teamForm.title}
                  onChange={(e) => setTeamForm({ ...teamForm, title: e.target.value })}
                  placeholder="e.g. Need Full Stack Dev for MBU Hackathon"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Hackathon Event</label>
                <input
                  type="text"
                  required
                  value={teamForm.hackathon}
                  onChange={(e) => setTeamForm({ ...teamForm, hackathon: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Team Requirements</label>
                <textarea
                  rows={3}
                  required
                  value={teamForm.description}
                  onChange={(e) => setTeamForm({ ...teamForm, description: e.target.value })}
                  placeholder="Explain what your team is building and the roles you need..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Skills Needed</label>
                  <input
                    type="text"
                    required
                    value={teamForm.requiredSkills}
                    onChange={(e) => setTeamForm({ ...teamForm, requiredSkills: e.target.value })}
                    placeholder="React, PyTorch"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Team Size</label>
                  <input
                    type="number"
                    min={2}
                    max={10}
                    value={teamForm.teamSize}
                    onChange={(e) => setTeamForm({ ...teamForm, teamSize: parseInt(e.target.value) })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateTeamPost(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold shadow"
                >
                  Publish Post
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
