import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';

const updateProfileSchema = z.object({
  fullName: z.string().min(2).optional(),
  bio: z.string().optional(),
  currentStatus: z.string().optional(),
  currentActivity: z.string().optional(),
  location: z.string().optional(),
  degree: z.string().optional(),
  year: z.number().int().min(1).max(4).optional(),
  graduationYear: z.number().int().optional(),
  department: z.string().optional(),
});

const skillSchema = z.object({
  skillName: z.string().min(1),
  proficiency: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']).default('INTERMEDIATE'),
});

const experienceSchema = z.object({
  organization: z.string().min(1),
  role: z.string().min(1),
  description: z.string().optional(),
  startDate: z.string().min(1),
  endDate: z.string().optional(),
  currentlyWorking: z.boolean().default(false),
});

const achievementSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  organization: z.string().optional(),
  date: z.string().optional(),
  url: z.string().optional(),
});

const projectSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(5),
  technologies: z.string().default(''),
  githubUrl: z.string().optional(),
  liveUrl: z.string().optional(),
});

// Alias used by profileRoutes.ts as getProfile
export async function getProfile(req: AuthenticatedRequest, res: Response) {
  return getUserProfile(req, res);
}

export async function getMyProfile(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        profile: { include: { college: true } },
        userSkills: { include: { skill: true } },
        userInterests: { include: { interest: true } },
        experiences: true,
        achievements: true,
        mentorProfile: true,
        projects: {
          include: {
            members: { include: { user: { include: { profile: true } } } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!user) return sendError(res, 'NOT_FOUND', 'User not found', 404);

    return sendSuccess(res, user);
  } catch (error: any) {
    return sendError(res, 'FETCH_FAILED', error.message || 'Failed to fetch profile', 500);
  }
}

export async function getUserProfile(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        profile: { include: { college: true } },
        userSkills: { include: { skill: true } },
        experiences: true,
        achievements: true,
        mentorProfile: true,
        projects: {
          include: { members: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!user) return sendError(res, 'NOT_FOUND', 'User not found', 404);

    // Hide password hash
    const { passwordHash: _, ...safeUser } = user as any;
    return sendSuccess(res, safeUser);
  } catch (error: any) {
    return sendError(res, 'FETCH_FAILED', error.message || 'Failed to fetch profile', 500);
  }
}

export async function updateProfile(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const validated = updateProfileSchema.parse(req.body);

    const profile = await prisma.profile.update({
      where: { userId: req.user.id },
      data: validated,
      include: { college: true },
    });

    return sendSuccess(res, profile, 'Profile updated successfully');
  } catch (error: any) {
    return sendError(res, 'UPDATE_FAILED', error.message || 'Failed to update profile', 500);
  }
}

export async function addSkill(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { skillName, proficiency } = skillSchema.parse(req.body);

    let skill = await prisma.skill.findFirst({ where: { name: { equals: skillName, mode: 'insensitive' } } });
    if (!skill) {
      skill = await prisma.skill.create({ data: { name: skillName } });
    }

    const userSkill = await prisma.userSkill.upsert({
      where: { userId_skillId: { userId: req.user.id, skillId: skill.id } },
      update: { proficiency },
      create: { userId: req.user.id, skillId: skill.id, proficiency },
      include: { skill: true },
    });

    return sendSuccess(res, userSkill, 'Skill added successfully', 201);
  } catch (error: any) {
    return sendError(res, 'ADD_SKILL_FAILED', error.message || 'Failed to add skill', 500);
  }
}

export async function removeSkill(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { skillId } = req.params;

    await prisma.userSkill.deleteMany({
      where: { userId: req.user.id, skillId },
    });

    return sendSuccess(res, null, 'Skill removed successfully');
  } catch (error: any) {
    return sendError(res, 'REMOVE_SKILL_FAILED', error.message || 'Failed to remove skill', 500);
  }
}

export async function addExperience(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const validated = experienceSchema.parse(req.body);

    const experience = await prisma.experience.create({
      data: { userId: req.user.id, ...validated },
    });

    return sendSuccess(res, experience, 'Experience added successfully', 201);
  } catch (error: any) {
    return sendError(res, 'ADD_EXPERIENCE_FAILED', error.message || 'Failed to add experience', 500);
  }
}

export async function removeExperience(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id } = req.params;
    const exp = await prisma.experience.findUnique({ where: { id } });
    if (!exp || exp.userId !== req.user.id) {
      return sendError(res, 'NOT_FOUND', 'Experience not found', 404);
    }

    await prisma.experience.delete({ where: { id } });
    return sendSuccess(res, null, 'Experience removed');
  } catch (error: any) {
    return sendError(res, 'REMOVE_EXPERIENCE_FAILED', error.message || 'Failed to remove experience', 500);
  }
}

export async function addAchievement(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const validated = achievementSchema.parse(req.body);

    const achievement = await prisma.achievement.create({
      data: { userId: req.user.id, ...validated },
    });

    return sendSuccess(res, achievement, 'Achievement added', 201);
  } catch (error: any) {
    return sendError(res, 'ADD_ACHIEVEMENT_FAILED', error.message || 'Failed to add achievement', 500);
  }
}

export async function removeAchievement(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id } = req.params;
    const ach = await prisma.achievement.findUnique({ where: { id } });
    if (!ach || ach.userId !== req.user.id) {
      return sendError(res, 'NOT_FOUND', 'Achievement not found', 404);
    }

    await prisma.achievement.delete({ where: { id } });
    return sendSuccess(res, null, 'Achievement removed');
  } catch (error: any) {
    return sendError(res, 'REMOVE_ACHIEVEMENT_FAILED', error.message || 'Failed to remove achievement', 500);
  }
}

export async function addProject(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const validated = projectSchema.parse(req.body);

    const project = await prisma.project.create({
      data: {
        userId: req.user.id,
        ...validated,
        members: {
          create: [{ userId: req.user.id, role: 'LEAD' }],
        },
      },
      include: { members: { include: { user: { include: { profile: true } } } } },
    });

    return sendSuccess(res, project, 'Project added', 201);
  } catch (error: any) {
    return sendError(res, 'ADD_PROJECT_FAILED', error.message || 'Failed to add project', 500);
  }
}

export async function updateProject(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id } = req.params;
    const project = await prisma.project.findUnique({ where: { id } });
    if (!project || project.userId !== req.user.id) {
      return sendError(res, 'NOT_FOUND', 'Project not found or access denied', 404);
    }

    const validated = projectSchema.partial().parse(req.body);
    const updated = await prisma.project.update({ where: { id }, data: validated });
    return sendSuccess(res, updated, 'Project updated');
  } catch (error: any) {
    return sendError(res, 'UPDATE_PROJECT_FAILED', error.message || 'Failed to update project', 500);
  }
}

export async function deleteProject(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id } = req.params;
    const project = await prisma.project.findUnique({ where: { id } });
    if (!project || project.userId !== req.user.id) {
      return sendError(res, 'NOT_FOUND', 'Project not found or access denied', 404);
    }

    await prisma.projectMember.deleteMany({ where: { projectId: id } });
    await prisma.projectRequest.deleteMany({ where: { projectId: id } });
    await prisma.project.delete({ where: { id } });

    return sendSuccess(res, null, 'Project deleted');
  } catch (error: any) {
    return sendError(res, 'DELETE_PROJECT_FAILED', error.message || 'Failed to delete project', 500);
  }
}

// Route aliases for experience/achievement deletion
export const deleteExperience = removeExperience;
export const deleteAchievement = removeAchievement;

// uploadProfilePhoto stub — multer handles the file, we just store the URL
export async function uploadProfilePhoto(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
    const file = (req as any).file;
    if (!file) return sendError(res, 'NO_FILE', 'No file uploaded', 400);
    const photoUrl = `/uploads/${file.filename}`;
    const profile = await prisma.profile.update({
      where: { userId: req.user.id },
      data: { profilePhotoUrl: photoUrl },
    });
    return sendSuccess(res, { profilePhotoUrl: photoUrl, profile }, 'Profile photo updated');
  } catch (error: any) {
    return sendError(res, 'UPLOAD_FAILED', error.message || 'Failed to upload photo', 500);
  }
}

export async function updateMentorProfile(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { isAvailable, description, hourlyRate, sessionDuration } = req.body;

    const mentorProfile = await prisma.mentorProfile.upsert({
      where: { userId: req.user.id },
      update: { isAvailable, description, hourlyRate, sessionDuration },
      create: { userId: req.user.id, isAvailable, description, hourlyRate, sessionDuration },
    });

    return sendSuccess(res, mentorProfile, 'Mentor profile updated');
  } catch (error: any) {
    return sendError(res, 'UPDATE_MENTOR_FAILED', error.message || 'Failed to update mentor profile', 500);
  }
}
