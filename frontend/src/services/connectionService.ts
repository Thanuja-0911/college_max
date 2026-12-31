import { API } from './api.js';
import { Connection } from '../types/index.js';

export const connectionService = {
  async sendRequest(receiverId: string): Promise<any> {
    const res = await API.post('/connections/request', { receiverId });
    return res.data.data;
  },

  async acceptConnection(id: string): Promise<{ connection: any; conversationId: string }> {
    const res = await API.post(`/connections/${id}/accept`);
    return res.data.data;
  },

  async rejectConnection(id: string): Promise<any> {
    const res = await API.post(`/connections/${id}/reject`);
    return res.data.data;
  },

  async deleteConnection(id: string): Promise<void> {
    await API.delete(`/connections/${id}`);
  },

  async getConnections(): Promise<Connection[]> {
    const res = await API.get('/connections');
    return res.data.data;
  },

  async getPending(): Promise<{ incoming: any[]; outgoing: any[] }> {
    const res = await API.get('/connections/pending');
    return res.data.data;
  },
};
