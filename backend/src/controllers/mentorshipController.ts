import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { getIO } from '../services/socketService.js';

const requestSchema = z.object({
  mentorId: z.string().min(1, 'Mentor ID is required'),
  message: z.string().min(5, 'Please provide a message explaining what you would like mentorship on'),
});

const updateStatusSchema = z.object({
  status: z.enum(['PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED', 'CANCELLED']),
});

export async function getMentors(req: AuthenticatedRequest, res: Response) {
  try {
    const { skill, department } = req.query;

    const whereClause: any = { isAvailable: true };

    if (department && department !== 'ALL') {
      whereClause.user = { profile: { department: department as string } };
    }

    if (skill && skill !== 'ALL') {
      whereClause.user = {
        ...(whereClause.user || {}),
        userSkills: { some: { skill: { name: { contains: skill as string } } } },
      };
    }

    const mentors = await prisma.mentorProfile.findMany({
      where: whereClause,
      include: {
        user: {
          include: {
            profile: { include: { college: true } },
            userSkills: { include: { skill: true } },
            experiences: true,
          },
        },
      },
    });

    const formatted = mentors.map((m) => ({
      id: m.id,
      userId: m.userId,
      isAvailable: m.isAvailable,
      description: m.description,
      hourlyRate: m.hourlyRate,
      sessionDuration: m.sessionDuration,
      user: {
        id: m.user.id,
        email: m.user.email,
        role: m.user.role,
        profile: m.user.profile,
        skills: m.user.userSkills.map((s) => ({
          name: s.skill.name,
          proficiency: s.proficiency,
        })),
        experiences: m.user.experiences,
      },
    }));

    return sendSuccess(res, formatted);
  } catch (error: any) {
    return sendError(res, 'FETCH_MENTORS_FAILED', error.message || 'Failed to fetch mentors', 500);
  }
}

export async function getMentorById(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;

    const mentor = await prisma.mentorProfile.findUnique({
      where: { id },
      include: {
        user: {
          include: {
            profile: { include: { college: true } },
            userSkills: { include: { skill: true } },
            experiences: true,
            projects: true,
          },
        },
      },
    });

    if (!mentor) return sendError(res, 'NOT_FOUND', 'Mentor profile not found', 404);
    return sendSuccess(res, mentor);
  } catch (error: any) {
    return sendError(res, 'FETCH_FAILED', error.message || 'Failed to fetch mentor', 500);
  }
}

export async function requestMentorship(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { mentorId, message } = requestSchema.parse(req.body);
    const studentId = req.user.id;

    if (studentId === mentorId) {
      return sendError(res, 'INVALID', 'You cannot request mentorship from yourself', 400);
    }

    const mentorUser = await prisma.user.findUnique({
      where: { id: mentorId },
      include: { mentorProfile: true },
    });

    if (!mentorUser || !mentorUser.mentorProfile) {
      return sendError(res, 'NOT_FOUND', 'Mentor not found', 404);
    }

    const mentorshipRequest = await prisma.mentorshipRequest.create({
      data: { studentId, mentorId, message, status: 'PENDING' },
    });

    const studentProfile = await prisma.profile.findUnique({ where: { userId: studentId } });
    const notification = await prisma.notification.create({
      data: {
        userId: mentorId,
        type: 'MENTOR_REQUEST',
        title: 'New Mentorship Request',
        message: `${studentProfile?.fullName || 'A student'} requested a mentorship session.`,
        relatedEntityId: mentorshipRequest.id,
      },
    });

    try {
      const io = getIO();
      if (io) io.to(mentorId).emit('notification_new', notification);
    } catch {}

    return sendSuccess(res, mentorshipRequest, 'Mentorship request sent successfully', 201);
  } catch (error: any) {
    return sendError(res, 'REQUEST_FAILED', error.message || 'Failed to request mentorship', 500);
  }
}

export async function updateMentorshipStatus(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id } = req.params;
    const { status } = updateStatusSchema.parse(req.body);
    const userId = req.user.id;

    const request = await prisma.mentorshipRequest.findUnique({ where: { id } });
    if (!request) return sendError(res, 'NOT_FOUND', 'Mentorship request not found', 404);

    if (request.mentorId !== userId && request.studentId !== userId) {
      return sendError(res, 'FORBIDDEN', 'Access denied', 403);
    }

    const updated = await prisma.mentorshipRequest.update({ where: { id }, data: { status } });

    const targetUserId = userId === request.mentorId ? request.studentId : request.mentorId;
    const notification = await prisma.notification.create({
      data: {
        userId: targetUserId,
        type: 'MENTOR_REQUEST',
        title: 'Mentorship Request Update',
        message: `Your mentorship session status is now ${status}.`,
        relatedEntityId: id,
      },
    });

    try {
      const io = getIO();
      if (io) io.to(targetUserId).emit('notification_new', notification);
    } catch {}

    return sendSuccess(res, updated, 'Mentorship status updated');
  } catch (error: any) {
    return sendError(res, 'UPDATE_FAILED', error.message || 'Failed to update mentorship', 500);
  }
}

export async function getMyMentorships(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const userId = req.user.id;

    const [asStudent, asMentor] = await Promise.all([
      prisma.mentorshipRequest.findMany({
        where: { studentId: userId },
        include: { mentor: { include: { profile: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.mentorshipRequest.findMany({
        where: { mentorId: userId },
        include: { student: { include: { profile: true } } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return sendSuccess(res, { asStudent, asMentor });
  } catch (error: any) {
    return sendError(res, 'FETCH_FAILED', error.message || 'Failed to fetch mentorship requests', 500);
  }
}
