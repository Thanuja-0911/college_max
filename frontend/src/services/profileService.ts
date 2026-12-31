import { API } from './api.js';
import { User, Profile, Skill, Project } from '../types/index.js';

export const profileService = {
  async getProfile(userId: string): Promise<User> {
    const res = await API.get(`/profile/${userId}`);
    return res.data.data;
  },

  async updateProfile(data: Partial<Profile>): Promise<Profile> {
    const res = await API.put('/profile', data);
    return res.data.data;
  },

  async uploadPhoto(file: File): Promise<{ profilePhotoUrl: string }> {
    const formData = new FormData();
    formData.append('photo', file);
    const res = await API.post('/profile/upload-photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  async addSkill(name: string, proficiency = 'INTERMEDIATE'): Promise<Skill> {
    const res = await API.post('/profile/skills', { name, proficiency });
    return res.data.data;
  },

  async removeSkill(skillId: string): Promise<void> {
    await API.delete(`/profile/skills/${skillId}`);
  },

  async addProject(project: Partial<Project>): Promise<Project> {
    const res = await API.post('/profile/projects', project);
    return res.data.data;
  },

  async updateProject(id: string, project: Partial<Project>): Promise<Project> {
    const res = await API.put(`/profile/projects/${id}`, project);
    return res.data.data;
  },

  async deleteProject(id: string): Promise<void> {
    await API.delete(`/profile/projects/${id}`);
  },
};
