import { API } from './api.js';
import { Conversation, Message } from '../types/index.js';

export const chatService = {
  async getConversations(): Promise<Conversation[]> {
    const res = await API.get('/conversations');
    return res.data.data;
  },

  async createConversation(recipientId: string): Promise<any> {
    const res = await API.post('/conversations', { recipientId });
    return res.data.data;
  },

  async getMessages(conversationId: string): Promise<Message[]> {
    const res = await API.get(`/conversations/${conversationId}/messages`);
    return res.data.data;
  },

  async sendMessage(conversationId: string, content: string, messageType = 'TEXT'): Promise<Message> {
    const res = await API.post(`/conversations/${conversationId}/messages`, {
      content,
      messageType,
    });
    return res.data.data;
  },

  async markAsRead(messageId: string): Promise<void> {
    await API.patch(`/messages/${messageId}/read`);
  },
};
