import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';

const JWT_SECRET = process.env.JWT_SECRET || 'collegemax_super_secret_jwt_key_2026_mbu';

const registerSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().min(2, 'Full name is required'),
  role: z.enum(['STUDENT', 'ALUMNI', 'MENTOR', 'FACULTY']).default('STUDENT'),
  department: z.string().default('CSE'),
  year: z.number().int().min(1).max(4).default(1),
  skills: z.array(z.string()).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function register(req: AuthenticatedRequest, res: Response) {
  try {
    const validated = registerSchema.parse(req.body);
    const email = validated.email.toLowerCase();

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return sendError(res, 'EMAIL_EXISTS', 'An account with this email already exists', 400);
    }

    const passwordHash = await bcrypt.hash(validated.password, 12);

    // Ensure default college exists
    let college = await prisma.college.findFirst({ where: { shortName: 'MBU' } });
    if (!college) {
      college = await prisma.college.create({
        data: {
          name: 'Mohan Babu University',
          shortName: 'MBU',
          domain: 'mbu.asia',
          logoUrl: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=120&auto=format&fit=crop&q=60',
        },
      });
    }

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: validated.role,
        isVerified: true,
        profile: {
          create: {
            fullName: validated.fullName,
            collegeId: college.id,
            department: validated.department,
            year: validated.year,
            graduationYear: new Date().getFullYear() + (4 - validated.year),
          },
        },
      },
      include: {
        profile: { include: { college: true } },
        userSkills: { include: { skill: true } },
        mentorProfile: true,
      },
    });

    // Assign skills if provided
    if (validated.skills && validated.skills.length > 0) {
      for (const skillName of validated.skills) {
        let skill = await prisma.skill.findFirst({ where: { name: { equals: skillName, mode: 'insensitive' } } });
        if (!skill) {
          skill = await prisma.skill.create({ data: { name: skillName } });
        }
        await prisma.userSkill.upsert({
          where: { userId_skillId: { userId: user.id, skillId: skill.id } },
          update: {},
          create: { userId: user.id, skillId: skill.id },
        });
      }
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    return sendSuccess(res, {
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        profile: user.profile,
      },
    }, 'Registration successful', 201);
  } catch (error: any) {
    return sendError(res, 'REGISTRATION_FAILED', error.message || 'Registration failed', 500);
  }
}

export async function login(req: AuthenticatedRequest, res: Response) {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        profile: { include: { college: true } },
        userSkills: { include: { skill: true } },
        mentorProfile: true,
      },
    });

    if (!user) {
      return sendError(res, 'INVALID_CREDENTIALS', 'Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return sendError(res, 'INVALID_CREDENTIALS', 'Invalid email or password', 401);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { isOnline: true, lastSeen: new Date() },
    });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    return sendSuccess(res, {
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        isOnline: true,
        lastSeen: new Date(),
        profile: user.profile,
        skills: user.userSkills.map((s) => s.skill.name),
        mentorProfile: user.mentorProfile,
      },
    }, 'Login successful');
  } catch (error: any) {
    return sendError(res, 'LOGIN_FAILED', error.message || 'Login failed', 500);
  }
}

export async function getMe(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        profile: { include: { college: true } },
        userSkills: { include: { skill: true } },
        mentorProfile: true,
        experiences: true,
        achievements: true,
      },
    });

    if (!user) return sendError(res, 'NOT_FOUND', 'User not found', 404);

    return sendSuccess(res, {
      id: user.id,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      isOnline: user.isOnline,
      lastSeen: user.lastSeen,
      createdAt: user.createdAt,
      profile: user.profile,
      skills: user.userSkills.map((s) => ({ id: s.skill.id, name: s.skill.name, category: s.skill.category, proficiency: s.proficiency })),
      mentorProfile: user.mentorProfile,
      experiences: user.experiences,
      achievements: user.achievements,
    });
  } catch (error: any) {
    return sendError(res, 'FETCH_FAILED', error.message || 'Failed to fetch profile', 500);
  }
}

export async function logout(req: AuthenticatedRequest, res: Response) {
  try {
    if (req.user) {
      await prisma.user.update({
        where: { id: req.user.id },
        data: { isOnline: false, lastSeen: new Date() },
      }).catch(() => {});
    }
    return sendSuccess(res, null, 'Logged out successfully');
  } catch (error: any) {
    return sendError(res, 'LOGOUT_FAILED', error.message || 'Logout failed', 500);
  }
}
