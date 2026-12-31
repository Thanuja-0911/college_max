import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { AuthUser } from '../types/index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'collegemax_super_secret_jwt_key_2026_mbu';

let io: SocketIOServer | null = null;
const userSocketMap = new Map<string, string>(); // userId -> socketId

export function initSocketIO(httpServer: HTTPServer) {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Socket authentication middleware
  io.use(async (socket: Socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = jwt.verify(token, JWT_SECRET) as AuthUser;
      (socket as any).user = decoded;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket: Socket) => {
    const user = (socket as any).user as AuthUser;
    if (!user) return;

    userSocketMap.set(user.id, socket.id);
    socket.join(user.id); // personal user room for direct notifications & calls

    // Update DB presence
    await prisma.user.update({
      where: { id: user.id },
      data: { isOnline: true, lastSeen: new Date() },
    }).catch(() => {});

    // Broadcast user presence change
    io?.emit('user_presence_change', {
      userId: user.id,
      isOnline: true,
      lastSeen: new Date(),
    });

    console.log(`[Socket] User connected: ${user.id} (socket: ${socket.id})`);

    // Join conversation room
    socket.on('join_conversation', (conversationId: string) => {
      socket.join(`conv_${conversationId}`);
    });

    socket.on('leave_conversation', (conversationId: string) => {
      socket.leave(`conv_${conversationId}`);
    });

    // Typing indicators (transient)
    socket.on('typing_start', ({ conversationId, userName }: { conversationId: string; userName: string }) => {
      socket.to(`conv_${conversationId}`).emit('user_typing', {
        conversationId,
        userId: user.id,
        userName,
        isTyping: true,
      });
    });

    socket.on('typing_stop', ({ conversationId }: { conversationId: string }) => {
      socket.to(`conv_${conversationId}`).emit('user_typing', {
        conversationId,
        userId: user.id,
        isTyping: false,
      });
    });

    // WebRTC Signaling for 1-on-1 Voice & Video Calls
    socket.on('call_user', ({ to, offer, isVideo, callerName }: { to: string; offer: any; isVideo: boolean; callerName: string }) => {
      console.log(`[WebRTC] Call offer from ${user.id} to ${to} (video: ${isVideo})`);
      io?.to(to).emit('incoming_call', {
        from: user.id,
        callerName,
        offer,
        isVideo,
      });
    });

    socket.on('call_accepted', ({ to, answer }: { to: string; answer: any }) => {
      console.log(`[WebRTC] Call accepted by ${user.id} for ${to}`);
      io?.to(to).emit('call_accepted', {
        from: user.id,
        answer,
      });
    });

    socket.on('call_rejected', ({ to }: { to: string }) => {
      console.log(`[WebRTC] Call rejected by ${user.id}`);
      io?.to(to).emit('call_rejected', { from: user.id });
    });

    socket.on('ice_candidate', ({ to, candidate }: { to: string; candidate: any }) => {
      io?.to(to).emit('ice_candidate', {
        from: user.id,
        candidate,
      });
    });

    socket.on('end_call', ({ to }: { to: string }) => {
      console.log(`[WebRTC] Call ended between ${user.id} and ${to}`);
      io?.to(to).emit('call_ended', { from: user.id });
    });

    // Disconnect handler
    socket.on('disconnect', async () => {
      userSocketMap.delete(user.id);
      const lastSeen = new Date();

      await prisma.user.update({
        where: { id: user.id },
        data: { isOnline: false, lastSeen },
      }).catch(() => {});

      io?.emit('user_presence_change', {
        userId: user.id,
        isOnline: false,
        lastSeen,
      });

      console.log(`[Socket] User disconnected: ${user.id}`);
    });
  });

  return io;
}

export function getIO(): SocketIOServer | null {
  return io;
}
