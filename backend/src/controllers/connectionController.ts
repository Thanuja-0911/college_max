import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { getIO } from '../services/socketService.js';

const requestSchema = z.object({
  receiverId: z.string().min(1, 'Receiver ID is required'),
});

export async function sendConnectionRequest(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { receiverId } = requestSchema.parse(req.body);
    const senderId = req.user.id;

    if (senderId === receiverId) {
      return sendError(res, 'INVALID_REQUEST', 'You cannot connect with yourself', 400);
    }

    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      include: { profile: true },
    });

    if (!receiver) return sendError(res, 'NOT_FOUND', 'Target user does not exist', 404);

    const isBlocked = await prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: senderId, blockedUserId: receiverId },
          { blockerId: receiverId, blockedUserId: senderId },
        ],
      },
    });

    if (isBlocked) return sendError(res, 'BLOCKED', 'Unable to connect with this user', 403);

    const existing = await prisma.connection.findFirst({
      where: {
        OR: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId },
        ],
      },
    });

    if (existing) {
      if (existing.status === 'ACCEPTED') return sendError(res, 'ALREADY_CONNECTED', 'You are already connected with this user', 400);
      if (existing.status === 'PENDING') return sendError(res, 'REQUEST_PENDING', 'A connection request is already pending', 400);
    }

    const connection = await prisma.connection.upsert({
      where: { senderId_receiverId: { senderId, receiverId } },
      update: { status: 'PENDING' },
      create: { senderId, receiverId, status: 'PENDING' },
    });

    const senderProfile = await prisma.profile.findUnique({ where: { userId: senderId } });
    const notification = await prisma.notification.create({
      data: {
        userId: receiverId,
        type: 'CONNECTION_REQUEST',
        title: 'New Connection Request',
        message: `${senderProfile?.fullName || 'A student'} wants to connect with you.`,
        relatedEntityId: connection.id,
      },
    });

    try {
      const io = getIO();
      if (io) io.to(receiverId).emit('notification_new', notification);
    } catch {}

    return sendSuccess(res, connection, 'Connection request sent successfully', 201);
  } catch (error: any) {
    return sendError(res, 'REQUEST_FAILED', error.message || 'Failed to send request', 500);
  }
}

export async function acceptConnection(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id } = req.params;
    const userId = req.user.id;

    const connection = await prisma.connection.findUnique({ where: { id } });
    if (!connection) return sendError(res, 'NOT_FOUND', 'Connection request not found', 404);
    if (connection.receiverId !== userId) return sendError(res, 'FORBIDDEN', 'Only the recipient can accept this connection', 403);

    const updated = await prisma.connection.update({
      where: { id },
      data: { status: 'ACCEPTED' },
    });

    let conversation = await prisma.conversation.findFirst({
      where: {
        AND: [
          { members: { some: { userId: connection.senderId } } },
          { members: { some: { userId: connection.receiverId } } },
        ],
      },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          members: {
            create: [
              { userId: connection.senderId },
              { userId: connection.receiverId },
            ],
          },
        },
      });
    }

    const receiverProfile = await prisma.profile.findUnique({ where: { userId } });
    const notification = await prisma.notification.create({
      data: {
        userId: connection.senderId,
        type: 'CONNECTION_ACCEPTED',
        title: 'Connection Accepted',
        message: `${receiverProfile?.fullName || 'A student'} accepted your connection request.`,
        relatedEntityId: connection.id,
      },
    });

    try {
      const io = getIO();
      if (io) io.to(connection.senderId).emit('notification_new', notification);
    } catch {}

    return sendSuccess(res, { connection: updated, conversationId: conversation.id }, 'Connection accepted');
  } catch (error: any) {
    return sendError(res, 'ACCEPT_FAILED', error.message || 'Failed to accept connection', 500);
  }
}

export async function rejectConnection(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id } = req.params;
    const userId = req.user.id;

    const connection = await prisma.connection.findUnique({ where: { id } });
    if (!connection) return sendError(res, 'NOT_FOUND', 'Connection request not found', 404);
    if (connection.receiverId !== userId) return sendError(res, 'FORBIDDEN', 'Only recipient can reject', 403);

    const updated = await prisma.connection.update({ where: { id }, data: { status: 'REJECTED' } });
    return sendSuccess(res, updated, 'Connection request rejected');
  } catch (error: any) {
    return sendError(res, 'REJECT_FAILED', error.message || 'Failed to reject connection', 500);
  }
}

export async function deleteConnection(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id } = req.params;
    const userId = req.user.id;

    const connection = await prisma.connection.findUnique({ where: { id } });
    if (!connection) return sendError(res, 'NOT_FOUND', 'Connection not found', 404);
    if (connection.senderId !== userId && connection.receiverId !== userId) {
      return sendError(res, 'FORBIDDEN', 'Unauthorized', 403);
    }

    await prisma.connection.delete({ where: { id } });
    return sendSuccess(res, null, 'Connection removed');
  } catch (error: any) {
    return sendError(res, 'DELETE_FAILED', error.message || 'Failed to remove connection', 500);
  }
}

export async function getConnections(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const userId = req.user.id;

    const connections = await prisma.connection.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      include: {
        sender: {
          include: { profile: { include: { college: true } }, userSkills: { include: { skill: true } } },
        },
        receiver: {
          include: { profile: { include: { college: true } }, userSkills: { include: { skill: true } } },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const connectedUsers = connections.map((c) => {
      const otherUser = c.senderId === userId ? c.receiver : c.sender;
      return {
        connectionId: c.id,
        connectedSince: c.updatedAt,
        user: {
          id: otherUser.id,
          email: otherUser.email,
          role: otherUser.role,
          isOnline: otherUser.isOnline,
          lastSeen: otherUser.lastSeen,
          profile: otherUser.profile,
          skills: otherUser.userSkills.map((s) => s.skill.name),
        },
      };
    });

    return sendSuccess(res, connectedUsers);
  } catch (error: any) {
    return sendError(res, 'FETCH_FAILED', error.message || 'Failed to fetch connections', 500);
  }
}

export async function getPendingConnections(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const userId = req.user.id;

    const [incoming, outgoing] = await Promise.all([
      prisma.connection.findMany({
        where: { receiverId: userId, status: 'PENDING' },
        include: {
          sender: {
            include: { profile: { include: { college: true } }, userSkills: { include: { skill: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.connection.findMany({
        where: { senderId: userId, status: 'PENDING' },
        include: {
          receiver: {
            include: { profile: { include: { college: true } }, userSkills: { include: { skill: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return sendSuccess(res, {
      incoming: incoming.map((c) => ({
        connectionId: c.id,
        createdAt: c.createdAt,
        user: {
          id: c.sender.id,
          email: c.sender.email,
          role: c.sender.role,
          profile: c.sender.profile,
          skills: c.sender.userSkills.map((s) => s.skill.name),
        },
      })),
      outgoing: outgoing.map((c) => ({
        connectionId: c.id,
        createdAt: c.createdAt,
        user: {
          id: c.receiver.id,
          email: c.receiver.email,
          role: c.receiver.role,
          profile: c.receiver.profile,
          skills: c.receiver.userSkills.map((s) => s.skill.name),
        },
      })),
    });
  } catch (error: any) {
    return sendError(res, 'FETCH_PENDING_FAILED', error.message || 'Failed to fetch pending requests', 500);
  }
}
