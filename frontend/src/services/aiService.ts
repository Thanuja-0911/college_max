import { API } from './api.js';

export interface AIChatResponse {
  reply: string;
  toolCalled: string | null;
  data: any[];
}

export const aiService = {
  async chat(message: string, history: Array<{ role: string; content: string }> = []): Promise<AIChatResponse> {
    const res = await API.post('/ai/chat', { message, history });
    return res.data.data;
  },
};

export const notificationService = {
  async getNotifications(): Promise<{ notifications: any[]; unreadCount: number }> {
    const res = await API.get('/notifications');
    return res.data.data;
  },

  async markAsRead(id: string): Promise<void> {
    await API.patch(`/notifications/${id}/read`);
  },

  async markAllAsRead(): Promise<void> {
    await API.patch('/notifications/read-all');
  },
};
