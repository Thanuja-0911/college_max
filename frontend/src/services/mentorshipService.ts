import { API } from './api.js';
import { MentorProfile, MentorshipRequest } from '../types/index.js';

export const mentorshipService = {
  async getMentors(params?: { skill?: string; department?: string }): Promise<MentorProfile[]> {
    const res = await API.get('/mentorship/mentors', { params });
    return res.data.data;
  },

  async getMentorById(id: string): Promise<MentorProfile> {
    const res = await API.get(`/mentorship/mentors/${id}`);
    return res.data.data;
  },

  async requestMentorship(mentorId: string, message: string): Promise<MentorshipRequest> {
    const res = await API.post('/mentorship/request', { mentorId, message });
    return res.data.data;
  },

  async updateStatus(id: string, status: string): Promise<MentorshipRequest> {
    const res = await API.patch(`/mentorship/${id}`, { status });
    return res.data.data;
  },

  async getMy(): Promise<{ asStudent: MentorshipRequest[]; asMentor: MentorshipRequest[] }> {
    const res = await API.get('/mentorship/my');
    return res.data.data;
  },
};
