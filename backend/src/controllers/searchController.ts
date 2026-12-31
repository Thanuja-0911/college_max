import { Response } from 'express';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { getRecommendationsForUser } from '../services/recommendationService.js';

export async function searchUsers(req: AuthenticatedRequest, res: Response) {
  try {
    const {
      q,
      department,
      year,
      skill,
      role,
      mentor_available,
      college,
      page = '1',
      limit = '12',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string) || 12));
    const skip = (pageNum - 1) * limitNum;

    const whereClause: any = {};

    if (role && typeof role === 'string' && role !== 'ALL') {
      whereClause.role = role.toUpperCase();
    }

    if (mentor_available === 'true') {
      whereClause.mentorProfile = { isAvailable: true };
    }

    const profileConditions: any = {};

    if (department && typeof department === 'string' && department !== 'ALL') {
      profileConditions.department = department;
    }

    if (year && typeof year === 'string' && year !== 'ALL') {
      const parsedYear = parseInt(year);
      if (!isNaN(parsedYear)) profileConditions.year = parsedYear;
    }

    if (college && typeof college === 'string') {
      profileConditions.college = { shortName: { equals: college } };
    }

    if (q && typeof q === 'string' && q.trim().length > 0) {
      const term = q.trim();
      whereClause.OR = [
        { profile: { fullName: { contains: term } } },
        { profile: { bio: { contains: term } } },
        { profile: { department: { contains: term } } },
        { userSkills: { some: { skill: { name: { contains: term } } } } },
      ];
    }

    if (skill && typeof skill === 'string' && skill !== 'ALL') {
      whereClause.userSkills = {
        some: { skill: { name: { contains: skill } } },
      };
    }

    if (Object.keys(profileConditions).length > 0) {
      whereClause.profile = { ...(whereClause.profile || {}), ...profileConditions };
    }

    const [users, totalCount] = await Promise.all([
      prisma.user.findMany({
        where: whereClause,
        include: {
          profile: { include: { college: true } },
          userSkills: { include: { skill: true } },
          mentorProfile: true,
        },
        skip,
        take: limitNum,
        orderBy: [{ isOnline: 'desc' }, { lastSeen: 'desc' }],
      }),
      prisma.user.count({ where: whereClause }),
    ]);

    const sanitizedUsers = users.map((u) => ({
      id: u.id,
      email: u.email,
      role: u.role,
      isOnline: u.isOnline,
      lastSeen: u.lastSeen,
      profile: u.profile,
      skills: u.userSkills.map((s) => ({
        id: s.skill.id,
        name: s.skill.name,
        category: s.skill.category,
        proficiency: s.proficiency,
      })),
      mentorProfile: u.mentorProfile,
    }));

    return sendSuccess(res, {
      users: sanitizedUsers,
      total_count: totalCount,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalCount / limitNum),
      },
      filters: {
        q: q || '',
        department: department || 'ALL',
        year: year || 'ALL',
        skill: skill || 'ALL',
        role: role || 'ALL',
      },
    });
  } catch (error: any) {
    console.error('Search error:', error);
    return sendError(res, 'SEARCH_FAILED', error.message || 'Error executing search', 500);
  }
}

export async function getRecommendations(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }

    const limit = parseInt(req.query.limit as string) || 8;
    const recommendations = await getRecommendationsForUser(req.user.id, limit);

    return sendSuccess(res, recommendations);
  } catch (error: any) {
    return sendError(res, 'RECOMMENDATION_FAILED', error.message || 'Error fetching recommendations', 500);
  }
}
