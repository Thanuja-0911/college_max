import { API } from './api.js';
import { Project, TeamPost } from '../types/index.js';

export const projectService = {
  async getAllProjects(params?: { tech?: string; q?: string }): Promise<Project[]> {
    const res = await API.get('/projects', { params });
    return res.data.data;
  },

  async createProject(project: {
    title: string;
    description: string;
    technologies: string;
    githubUrl?: string;
    liveUrl?: string;
  }): Promise<Project> {
    const res = await API.post('/projects', project);
    return res.data.data;
  },

  async requestToJoin(projectId: string, message?: string): Promise<any> {
    const res = await API.post(`/projects/${projectId}/join`, { message });
    return res.data.data;
  },

  async handleJoinRequest(projectId: string, requestId: string, status: 'ACCEPTED' | 'REJECTED'): Promise<any> {
    const res = await API.patch(`/projects/${projectId}/requests/${requestId}`, { status });
    return res.data.data;
  },

  async getTeamPosts(params?: { hackathon?: string; skill?: string }): Promise<TeamPost[]> {
    const res = await API.get('/hackathons', { params });
    return res.data.data;
  },

  async createTeamPost(data: {
    title: string;
    description: string;
    hackathon: string;
    requiredSkills: string;
    teamSize: number;
  }): Promise<TeamPost> {
    const res = await API.post('/hackathons', data);
    return res.data.data;
  },
};
