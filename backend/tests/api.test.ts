import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import mongoose from 'mongoose';
import { User } from '../src/models/User.js';

describe('CollegeMax Full-Stack Backend Integration Tests', () => {
  let studentAToken = '';
  let studentAId = '';
  let studentBToken = '';
  let studentBId = '';
  let connectionId = '';
  let conversationId = '';

  const studentAEmail = `test.studentA.${Date.now()}@mbu.asia`;
  const studentBEmail = `test.studentB.${Date.now()}@mbu.asia`;

  beforeAll(async () => {
    // Connect to database if not already connected
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/collegemax');
    }
  });

  afterAll(async () => {
    // Clean up test records
    await User.deleteMany({
      email: { $in: [studentAEmail.toLowerCase(), studentBEmail.toLowerCase()] },
    });
    await mongoose.disconnect();
  });

  // 1. Authentication Tests
  describe('Authentication API', () => {
    it('should register Student A successfully', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: studentAEmail,
          password: 'Password123!',
          fullName: 'Test Student A',
          role: 'STUDENT',
          department: 'CSE',
          year: 4,
          skills: ['Java', 'React'],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.email).toBe(studentAEmail.toLowerCase());

      studentAToken = res.body.data.token;
      studentAId = res.body.data.user.id;
    });

    it('should register Student B successfully', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: studentBEmail,
          password: 'Password123!',
          fullName: 'Test Student B',
          role: 'STUDENT',
          department: 'AI & DS',
          year: 2,
          skills: ['Python', 'Machine Learning'],
        });

      expect(res.status).toBe(201);
      studentBToken = res.body.data.token;
      studentBId = res.body.data.user.id;
    });

    it('should reject registration with duplicate email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: studentAEmail,
          password: 'Password123!',
          fullName: 'Duplicate Student',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('EMAIL_EXISTS');
    });

    it('should login Student A with correct credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: studentAEmail,
          password: 'Password123!',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
    });

    it('should reject login with wrong password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: studentAEmail,
          password: 'WrongPassword!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject unauthenticated access to /api/auth/me', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return authenticated profile on /api/auth/me', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${studentAToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe(studentAEmail.toLowerCase());
      expect(res.body.data.profile.department).toBe('CSE');
    });
  });

  // 2. Profile Management & Authorization Tests
  describe('Profile API & Authorization', () => {
    it('should allow Student A to update their own profile', async () => {
      const res = await request(app)
        .put('/api/profile')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          bio: 'Updated bio: Building high-performance backend systems at MBU.',
          currentStatus: 'Ready for campus hackathons',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.bio).toContain('Building high-performance');
    });

    it('should allow Student A to add a project', async () => {
      const res = await request(app)
        .post('/api/profile/projects')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          title: 'Student A Real-Time Portal',
          description: 'A full-stack collaborative platform built for MBU.',
          technologies: 'Node.js, React, Socket.io',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.title).toBe('Student A Real-Time Portal');
    });
  });

  // 3. Search & Discovery Tests
  describe('People Search API', () => {
    it('should search students by skill and department', async () => {
      const res = await request(app)
        .get('/api/users/search')
        .query({ q: 'Java', department: 'CSE' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.users).toBeInstanceOf(Array);
      expect(res.body.data.total_count).toBeGreaterThanOrEqual(1);
    });

    it('should support pagination in search', async () => {
      const res = await request(app)
        .get('/api/users/search')
        .query({ page: 1, limit: 5 });

      expect(res.status).toBe(200);
      expect(res.body.data.pagination.limit).toBe(5);
      expect(res.body.data.pagination.page).toBe(1);
    });
  });

  // 4. Connection System & Social Graph
  describe('Connection & Notification API', () => {
    it('should allow Student A to send connection request to Student B', async () => {
      const res = await request(app)
        .post('/api/connections/request')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ receiverId: studentBId });

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('PENDING');
      connectionId = res.body.data._id || res.body.data.id;
    });

    it('should prevent duplicate connection requests', async () => {
      const res = await request(app)
        .post('/api/connections/request')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ receiverId: studentBId });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('REQUEST_PENDING');
    });

    it('should deliver real notification to Student B', async () => {
      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${studentBToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.unreadCount).toBeGreaterThanOrEqual(1);
      const notif = res.body.data.notifications.find(
        (n: any) => n.type === 'CONNECTION_REQUEST'
      );
      expect(notif).toBeDefined();
    });

    it('should allow Student B to accept connection and create conversation', async () => {
      const res = await request(app)
        .post(`/api/connections/${connectionId}/accept`)
        .set('Authorization', `Bearer ${studentBToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.connection.status).toBe('ACCEPTED');
      expect(res.body.data.conversationId).toBeDefined();
      conversationId = res.body.data.conversationId;
    });
  });

  // 5. Messaging & Privacy Tests
  describe('Messaging API', () => {
    it('should allow Student A to send a message in the accepted conversation', async () => {
      const res = await request(app)
        .post(`/api/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          content: 'Hey Student B! Excited to collaborate on our MBU project!',
          messageType: 'TEXT',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.content).toContain('Excited to collaborate');
    });

    it('should retrieve conversation messages for member Student B', async () => {
      const res = await request(app)
        .get(`/api/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${studentBToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].content).toContain('Excited to collaborate');
    });

    it('should block non-members from accessing private conversations', async () => {
      // Create random third user
      const thirdUserEmail = `third.${Date.now()}@mbu.asia`;
      const regRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: thirdUserEmail,
          password: 'Password123!',
          fullName: 'Third Party',
        });
      const thirdToken = regRes.body.data.token;

      const res = await request(app)
        .get(`/api/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${thirdToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');

      await User.deleteOne({ email: thirdUserEmail.toLowerCase() });
    });
  });

  // 6. AI Assistant Database Tool Calling Test
  describe('AI Assistant API', () => {
    it('should query real database when asking for seniors with Java', async () => {
      const res = await request(app)
        .post('/api/ai/chat')
        .set('Authorization', `Bearer ${studentBToken}`)
        .send({
          message: 'Find a senior who knows Java at Mohan Babu University',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.reply).toBeDefined();
      expect(res.body.data.toolCalled).toBe('search_users');
      expect(res.body.data.data).toBeInstanceOf(Array);
    });
  });
});
