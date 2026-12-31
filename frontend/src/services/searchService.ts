import { API } from './api.js';
import { User } from '../types/index.js';

export interface SearchParams {
  q?: string;
  department?: string;
  year?: string;
  skill?: string;
  role?: string;
  mentor_available?: boolean;
  page?: number;
  limit?: number;
}

export interface SearchResponse {
  users: User[];
  total_count: number;
  pagination: {
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const searchService = {
  async searchUsers(params: SearchParams): Promise<SearchResponse> {
    const res = await API.get('/users/search', { params });
    return res.data.data;
  },

  async getRecommendations(limit = 8): Promise<any[]> {
    const res = await API.get('/users/recommendations', { params: { limit } });
    return res.data.data;
  },
};
