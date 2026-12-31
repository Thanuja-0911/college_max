import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';

const teamPostSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  hackathon: z.string().min(2),
  requiredSkills: z.string().min(2),
  teamSize: z.number().int().min(2).max(10).default(4),
});

export async function getTeamPosts(req: AuthenticatedRequest, res: Response) {
  try {
    const { hackathon, skill } = req.query;

    const whereClause: any = {};
    if (hackathon && hackathon !== 'ALL') {
      whereClause.hackathon = { contains: hackathon as string };
    }
    if (skill && skill !== 'ALL') {
      whereClause.requiredSkills = { contains: skill as string };
    }

    const posts = await prisma.teamPost.findMany({
      where: whereClause,
      include: {
        creator: {
          include: { profile: { include: { college: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(res, posts);
  } catch (error: any) {
    return sendError(res, 'FETCH_FAILED', error.message || 'Failed to fetch team posts', 500);
  }
}

export async function createTeamPost(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const validated = teamPostSchema.parse(req.body);
    const post = await prisma.teamPost.create({
      data: { creatorId: req.user.id, ...validated },
      include: { creator: { include: { profile: true } } },
    });

    return sendSuccess(res, post, 'Team post created successfully', 201);
  } catch (error: any) {
    return sendError(res, 'CREATE_FAILED', error.message || 'Failed to create team post', 500);
  }
}
