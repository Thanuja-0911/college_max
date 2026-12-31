import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';

const reportSchema = z.object({
  reportedUserId: z.string().min(1),
  reason: z.string().min(3),
  description: z.string().optional(),
});

const blockSchema = z.object({
  blockedUserId: z.string().min(1),
});

export async function reportUser(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { reportedUserId, reason, description } = reportSchema.parse(req.body);
    const reporterId = req.user.id;

    if (reporterId === reportedUserId) {
      return sendError(res, 'INVALID', 'You cannot report yourself', 400);
    }

    const report = await prisma.report.create({
      data: { reporterId, reportedUserId, reason, description },
    });

    return sendSuccess(res, report, 'Report submitted successfully. Our team will review it.', 201);
  } catch (error: any) {
    return sendError(res, 'REPORT_FAILED', error.message || 'Failed to submit report', 500);
  }
}

export async function blockUser(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { blockedUserId } = blockSchema.parse(req.body);
    const blockerId = req.user.id;

    if (blockerId === blockedUserId) {
      return sendError(res, 'INVALID', 'You cannot block yourself', 400);
    }

    const block = await prisma.block.upsert({
      where: { blockerId_blockedUserId: { blockerId, blockedUserId } },
      update: {},
      create: { blockerId, blockedUserId },
    });

    return sendSuccess(res, block, 'User blocked successfully');
  } catch (error: any) {
    return sendError(res, 'BLOCK_FAILED', error.message || 'Failed to block user', 500);
  }
}

export async function unblockUser(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { blockedUserId } = req.params;
    const blockerId = req.user.id;

    await prisma.block.deleteMany({ where: { blockerId, blockedUserId } });
    return sendSuccess(res, null, 'User unblocked');
  } catch (error: any) {
    return sendError(res, 'UNBLOCK_FAILED', error.message || 'Failed to unblock user', 500);
  }
}

export async function getAdminStats(req: AuthenticatedRequest, res: Response) {
  try {
    const [totalUsers, verifiedUsers, activeUsers, connections, messages, reports, projects, mentors] =
      await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { isVerified: true } }),
        prisma.user.count({ where: { isOnline: true } }),
        prisma.connection.count({ where: { status: 'ACCEPTED' } }),
        prisma.message.count(),
        prisma.report.count(),
        prisma.project.count(),
        prisma.mentorProfile.count({ where: { isAvailable: true } }),
      ]);

    return sendSuccess(res, { totalUsers, verifiedUsers, activeUsers, connections, messages, reports, projects, mentors });
  } catch (error: any) {
    return sendError(res, 'ADMIN_STATS_FAILED', error.message || 'Failed to get stats', 500);
  }
}

export async function getAdminReports(req: AuthenticatedRequest, res: Response) {
  try {
    const reports = await prisma.report.findMany({
      include: {
        reporter: { include: { profile: true } },
        reportedUser: { include: { profile: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(res, reports);
  } catch (error: any) {
    return sendError(res, 'FAILED', error.message || 'Failed to fetch reports', 500);
  }
}
