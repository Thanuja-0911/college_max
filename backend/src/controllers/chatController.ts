import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { getIO } from '../services/socketService.js';

const startConvSchema = z.object({
  recipientId: z.string().min(1, 'Recipient ID is required'),
});

const sendMessageSchema = z.object({
  content: z.string().min(1, 'Message content cannot be empty'),
  messageType: z.enum(['TEXT', 'IMAGE', 'FILE', 'SYSTEM']).default('TEXT'),
});

export async function getConversations(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const userId = req.user.id;

    const conversations = await prisma.conversation.findMany({
      where: { members: { some: { userId } } },
      include: {
        members: {
          include: {
            user: { include: { profile: true } },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const formatted = await Promise.all(
      conversations.map(async (conv) => {
        const otherMember = conv.members.find((m) => m.userId !== userId);
        const lastMessage = conv.messages[0] || null;

        const unreadCount = await prisma.message.count({
          where: {
            conversationId: conv.id,
            senderId: { not: userId },
            readAt: null,
          },
        });

        return {
          id: conv.id,
          updatedAt: conv.updatedAt,
          otherUser: otherMember
            ? {
                id: otherMember.user.id,
                email: otherMember.user.email,
                role: otherMember.user.role,
                isOnline: otherMember.user.isOnline,
                lastSeen: otherMember.user.lastSeen,
                profile: otherMember.user.profile,
              }
            : null,
          lastMessage,
          unreadCount,
        };
      })
    );

    return sendSuccess(res, formatted);
  } catch (error: any) {
    return sendError(res, 'FETCH_CONVERSATIONS_FAILED', error.message || 'Failed to fetch conversations', 500);
  }
}

export async function createConversation(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { recipientId } = startConvSchema.parse(req.body);
    const userId = req.user.id;

    if (userId === recipientId) {
      return sendError(res, 'INVALID', 'Cannot start conversation with yourself', 400);
    }

    const isBlocked = await prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: userId, blockedUserId: recipientId },
          { blockerId: recipientId, blockedUserId: userId },
        ],
      },
    });

    if (isBlocked) return sendError(res, 'BLOCKED', 'Cannot start conversation with this user', 403);

    const existing = await prisma.conversation.findFirst({
      where: {
        AND: [
          { members: { some: { userId } } },
          { members: { some: { userId: recipientId } } },
        ],
      },
      include: {
        members: { include: { user: { include: { profile: true } } } },
      },
    });

    if (existing) return sendSuccess(res, existing, 'Conversation already exists');

    const conversation = await prisma.conversation.create({
      data: {
        members: {
          create: [{ userId }, { userId: recipientId }],
        },
      },
      include: {
        members: { include: { user: { include: { profile: true } } } },
      },
    });

    return sendSuccess(res, conversation, 'Conversation started', 201);
  } catch (error: any) {
    return sendError(res, 'CREATE_CONV_FAILED', error.message || 'Failed to start conversation', 500);
  }
}

export async function getMessages(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id: conversationId } = req.params;
    const userId = req.user.id;

    const isMember = await prisma.conversationMember.findFirst({
      where: { conversationId, userId },
    });

    if (!isMember) return sendError(res, 'FORBIDDEN', 'You do not have access to this conversation', 403);

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: { include: { profile: true } },
      },
    });

    await prisma.message.updateMany({
      where: { conversationId, senderId: { not: userId }, readAt: null },
      data: { readAt: new Date() },
    });

    return sendSuccess(res, messages);
  } catch (error: any) {
    return sendError(res, 'FETCH_MESSAGES_FAILED', error.message || 'Failed to fetch messages', 500);
  }
}

export async function sendMessage(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id: conversationId } = req.params;
    const { content, messageType } = sendMessageSchema.parse(req.body);
    const senderId = req.user.id;

    const membership = await prisma.conversationMember.findFirst({
      where: { conversationId, userId: senderId },
    });

    if (!membership) return sendError(res, 'FORBIDDEN', 'You are not a member of this conversation', 403);

    const message = await prisma.message.create({
      data: { conversationId, senderId, content, messageType },
      include: { sender: { include: { profile: true } } },
    });

    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    const io = getIO();
    if (io) {
      io.to(`conv_${conversationId}`).emit('receive_message', message);

      const otherMember = await prisma.conversationMember.findFirst({
        where: { conversationId, userId: { not: senderId } },
      });

      if (otherMember) {
        io.to(otherMember.userId).emit('new_message_notification', {
          conversationId,
          message,
        });
      }
    }

    return sendSuccess(res, message, 'Message sent', 201);
  } catch (error: any) {
    return sendError(res, 'SEND_MESSAGE_FAILED', error.message || 'Failed to send message', 500);
  }
}

export async function markMessageAsRead(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id } = req.params;
    const message = await prisma.message.findUnique({ where: { id } });
    if (!message) return sendError(res, 'NOT_FOUND', 'Message not found', 404);

    const updated = await prisma.message.update({
      where: { id },
      data: { readAt: new Date() },
    });

    return sendSuccess(res, updated, 'Message marked as read');
  } catch (error: any) {
    return sendError(res, 'MARK_READ_FAILED', error.message || 'Failed to mark read', 500);
  }
}
