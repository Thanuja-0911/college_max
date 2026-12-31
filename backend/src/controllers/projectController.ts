import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { getIO } from '../services/socketService.js';

const projectSchema = z.object({
  title: z.string().min(2, 'Title is required'),
  description: z.string().min(5, 'Description is required'),
  technologies: z.string().default(''),
  githubUrl: z.string().optional(),
  liveUrl: z.string().optional(),
});

const joinRequestSchema = z.object({
  message: z.string().optional(),
});

export async function getAllProjects(req: AuthenticatedRequest, res: Response) {
  try {
    const { tech, q } = req.query;

    const whereClause: any = {};

    if (tech && tech !== 'ALL') {
      whereClause.technologies = { contains: tech as string };
    }

    if (q && typeof q === 'string' && q.trim()) {
      const term = q.trim();
      whereClause.OR = [
        { title: { contains: term } },
        { description: { contains: term } },
        { technologies: { contains: term } },
      ];
    }

    const projects = await prisma.project.findMany({
      where: whereClause,
      include: {
        user: {
          include: { profile: { include: { college: true } } },
        },
        members: {
          include: { user: { include: { profile: true } } },
        },
        requests: {
          include: { user: { include: { profile: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(res, projects);
  } catch (error: any) {
    return sendError(res, 'FETCH_PROJECTS_FAILED', error.message || 'Failed to fetch projects', 500);
  }
}

export async function createProject(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const validated = projectSchema.parse(req.body);
    const userId = req.user.id;

    const project = await prisma.project.create({
      data: {
        userId,
        ...validated,
        members: {
          create: [{ userId, role: 'LEAD' }],
        },
      },
      include: {
        members: { include: { user: { include: { profile: true } } } },
      },
    });

    return sendSuccess(res, project, 'Project created successfully', 201);
  } catch (error: any) {
    return sendError(res, 'CREATE_PROJECT_FAILED', error.message || 'Failed to create project', 500);
  }
}

export async function requestToJoinProject(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id: projectId } = req.params;
    const { message } = joinRequestSchema.parse(req.body);
    const userId = req.user.id;

    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return sendError(res, 'NOT_FOUND', 'Project not found', 404);

    if (project.userId === userId) {
      return sendError(res, 'INVALID', 'You are already the project lead', 400);
    }

    const member = await prisma.projectMember.findFirst({ where: { projectId, userId } });
    if (member) {
      return sendError(res, 'ALREADY_MEMBER', 'You are already a member of this project', 400);
    }

    const request = await prisma.projectRequest.upsert({
      where: { projectId_userId: { projectId, userId } },
      update: { message, status: 'PENDING' },
      create: { projectId, userId, message, status: 'PENDING' },
    });

    const studentProfile = await prisma.profile.findUnique({ where: { userId } });
    const notification = await prisma.notification.create({
      data: {
        userId: project.userId,
        type: 'PROJECT_INVITATION',
        title: 'Project Collaboration Request',
        message: `${studentProfile?.fullName || 'A student'} requested to join "${project.title}".`,
        relatedEntityId: request.id,
      },
    });

    try {
      const io = getIO();
      if (io) io.to(project.userId).emit('notification_new', notification);
    } catch {}

    return sendSuccess(res, request, 'Join request submitted', 201);
  } catch (error: any) {
    return sendError(res, 'REQUEST_FAILED', error.message || 'Failed to submit join request', 500);
  }
}

export async function handleProjectRequest(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id: projectId, requestId } = req.params;
    const { status } = req.body;
    const userId = req.user.id;

    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return sendError(res, 'NOT_FOUND', 'Project not found', 404);
    if (project.userId !== userId) {
      return sendError(res, 'FORBIDDEN', 'Only project lead can review join requests', 403);
    }

    const request = await prisma.projectRequest.findUnique({ where: { id: requestId } });
    if (!request) return sendError(res, 'NOT_FOUND', 'Request not found', 404);

    const updated = await prisma.projectRequest.update({
      where: { id: requestId },
      data: { status },
    });

    if (status === 'ACCEPTED') {
      await prisma.projectMember.upsert({
        where: { projectId_userId: { projectId, userId: request.userId } },
        update: { role: 'MEMBER' },
        create: { projectId, userId: request.userId, role: 'MEMBER' },
      });
    }

    const notification = await prisma.notification.create({
      data: {
        userId: request.userId,
        type: 'PROJECT_INVITATION',
        title: 'Project Request Update',
        message: `Your request to join "${project.title}" has been ${status.toLowerCase()}.`,
        relatedEntityId: projectId,
      },
    });

    try {
      const io = getIO();
      if (io) io.to(request.userId).emit('notification_new', notification);
    } catch {}

    return sendSuccess(res, null, `Request has been ${status.toLowerCase()}`);
  } catch (error: any) {
    return sendError(res, 'ACTION_FAILED', error.message || 'Failed to handle request', 500);
  }
}
