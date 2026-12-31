import { prisma } from '../config/prisma.js';

export interface ScoredUser {
  id: string;
  email: string;
  role: string;
  isOnline: boolean;
  lastSeen: Date;
  profile: any;
  userSkills: any[];
  mentorProfile: any;
  score: number;
  matchReasons: string[];
}

export async function getRecommendationsForUser(userId: string, limit = 10): Promise<ScoredUser[]> {
  const currentUser = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      userSkills: { include: { skill: true } },
    },
  });

  if (!currentUser || !currentUser.profile) return [];

  const myDept = currentUser.profile.department;
  const myCollegeId = currentUser.profile.collegeId;
  const myYear = currentUser.profile.year;
  const mySkillNames = new Set(currentUser.userSkills.map((s) => s.skill.name.toLowerCase()));

  const existingConnections = await prisma.connection.findMany({
    where: { OR: [{ senderId: userId }, { receiverId: userId }] },
  });

  const excludedUserIds = new Set<string>([userId]);
  existingConnections.forEach((conn) => {
    excludedUserIds.add(conn.senderId);
    excludedUserIds.add(conn.receiverId);
  });

  const candidates = await prisma.user.findMany({
    where: { id: { notIn: Array.from(excludedUserIds) } },
    include: {
      profile: { include: { college: true } },
      userSkills: { include: { skill: true } },
      experiences: true,
      mentorProfile: true,
    },
    take: 100,
  });

  const scored: ScoredUser[] = [];

  for (const candidate of candidates) {
    if (!candidate.profile) continue;

    let score = 0;
    const matchReasons: string[] = [];

    if (candidate.profile.collegeId === myCollegeId) {
      score += 30;
      matchReasons.push('Mohan Babu University Peer');
    }

    if (candidate.profile.department === myDept) {
      score += 20;
      matchReasons.push(`Same Department (${myDept})`);
    }

    const candidateSkills = candidate.userSkills.map((s) => s.skill.name.toLowerCase());
    const sharedSkills = candidateSkills.filter((s) => mySkillNames.has(s));
    if (sharedSkills.length > 0) {
      score += 25;
      matchReasons.push(`Shared Skills: ${sharedSkills.slice(0, 3).join(', ')}`);
    }

    if (candidate.profile.year > myYear) {
      score += 15;
      matchReasons.push(`Senior (${candidate.profile.year}th Year)`);
    }

    if (candidate.experiences && candidate.experiences.length > 0) {
      score += 10;
      matchReasons.push(`Industry Experience at ${candidate.experiences[0].organization}`);
    }

    if (candidate.mentorProfile && candidate.mentorProfile.isAvailable) {
      score += 10;
      matchReasons.push('Available for Mentorship');
    }

    scored.push({
      id: candidate.id,
      email: candidate.email,
      role: candidate.role,
      isOnline: candidate.isOnline,
      lastSeen: candidate.lastSeen,
      profile: candidate.profile,
      userSkills: candidate.userSkills,
      mentorProfile: candidate.mentorProfile,
      score,
      matchReasons,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
