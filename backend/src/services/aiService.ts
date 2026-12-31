import { prisma } from '../config/prisma.js';

export async function toolSearchUsers(params: { query?: string; department?: string; year?: number; skill?: string }) {
  const whereClause: any = {};

  if (params.department && params.department !== 'ALL') {
    whereClause.profile = { department: params.department };
  }

  if (params.year) {
    whereClause.profile = { ...(whereClause.profile || {}), year: params.year };
  }

  if (params.skill) {
    whereClause.userSkills = {
      some: { skill: { name: { contains: params.skill } } },
    };
  }

  if (params.query) {
    const term = params.query.trim();
    whereClause.OR = [
      { profile: { fullName: { contains: term } } },
      { profile: { bio: { contains: term } } },
      { userSkills: { some: { skill: { name: { contains: term } } } } },
    ];
  }

  const users = await prisma.user.findMany({
    where: whereClause,
    include: {
      profile: { include: { college: true } },
      userSkills: { include: { skill: true } },
      mentorProfile: true,
    },
    take: 6,
  });

  return users.map((u) => ({
    id: u.id,
    fullName: u.profile?.fullName || 'Student',
    department: u.profile?.department || 'CSE',
    year: u.profile?.year || 1,
    college: (u.profile?.college as any)?.name || 'Mohan Babu University',
    bio: u.profile?.bio || '',
    skills: u.userSkills.map((s) => s.skill.name),
    isMentor: !!u.mentorProfile?.isAvailable,
  }));
}

export async function toolSearchMentors(params: { skill?: string; department?: string }) {
  const whereClause: any = { isAvailable: true };

  if (params.department) {
    whereClause.user = { profile: { department: params.department } };
  }

  if (params.skill) {
    whereClause.user = {
      ...(whereClause.user || {}),
      userSkills: { some: { skill: { name: { contains: params.skill } } } },
    };
  }

  const mentors = await prisma.mentorProfile.findMany({
    where: whereClause,
    include: {
      user: {
        include: {
          profile: true,
          userSkills: { include: { skill: true } },
        },
      },
    },
    take: 6,
  });

  return mentors.map((m) => ({
    id: m.id,
    userId: m.userId,
    name: m.user.profile?.fullName || 'Mentor',
    department: m.user.profile?.department || 'Engineering',
    description: m.description,
    sessionDuration: m.sessionDuration,
    hourlyRate: m.hourlyRate,
    skills: m.user.userSkills.map((s) => s.skill.name),
  }));
}

export async function toolSearchProjects(params: { technology?: string; query?: string }) {
  const whereClause: any = {};

  if (params.technology) {
    whereClause.technologies = { contains: params.technology };
  }

  if (params.query) {
    const term = params.query;
    whereClause.OR = [
      { title: { contains: term } },
      { description: { contains: term } },
    ];
  }

  const projects = await prisma.project.findMany({
    where: whereClause,
    include: {
      user: { include: { profile: true } },
      members: true,
    },
    take: 6,
  });

  return projects.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    technologies: p.technologies,
    lead: p.user.profile?.fullName || 'Student',
    teamSize: p.members.length,
    githubUrl: p.githubUrl,
  }));
}

export async function processAIChat(userPrompt: string, _history: Array<{ role: string; content: string }> = []) {
  const geminiApiKey = process.env.GEMINI_API_KEY;
  const promptLower = userPrompt.toLowerCase();

  let toolType: 'USERS' | 'MENTORS' | 'PROJECTS' | 'GENERAL' = 'GENERAL';
  let detectedSkill: string | undefined;
  let detectedDept: string | undefined;
  let detectedYear: number | undefined;

  const skillsCatalog = ['java', 'python', 'react', 'c++', 'javascript', 'ai', 'machine learning', 'flutter', 'aws', 'sql', 'node', 'dsa', 'data structures'];
  for (const s of skillsCatalog) {
    if (promptLower.includes(s)) { detectedSkill = s.toUpperCase(); break; }
  }

  const deptCatalog = ['cse', 'ai & ds', 'ece', 'it', 'mech', 'civil'];
  for (const d of deptCatalog) {
    if (promptLower.includes(d)) { detectedDept = d.toUpperCase(); break; }
  }

  if (promptLower.includes('4th year') || promptLower.includes('senior') || promptLower.includes('final year')) detectedYear = 4;
  else if (promptLower.includes('3rd year')) detectedYear = 3;
  else if (promptLower.includes('2nd year')) detectedYear = 2;
  else if (promptLower.includes('1st year') || promptLower.includes('freshman')) detectedYear = 1;

  if (promptLower.includes('mentor') || promptLower.includes('mentorship') || promptLower.includes('guide')) toolType = 'MENTORS';
  else if (promptLower.includes('project') || promptLower.includes('collaboration') || promptLower.includes('hackathon')) toolType = 'PROJECTS';
  else if (promptLower.includes('find') || promptLower.includes('senior') || promptLower.includes('student') || detectedSkill || detectedDept) toolType = 'USERS';

  let toolResults: any[] = [];
  let toolName = '';

  if (toolType === 'USERS') { toolName = 'search_users'; toolResults = await toolSearchUsers({ skill: detectedSkill, department: detectedDept, year: detectedYear }); }
  else if (toolType === 'MENTORS') { toolName = 'search_mentors'; toolResults = await toolSearchMentors({ skill: detectedSkill, department: detectedDept }); }
  else if (toolType === 'PROJECTS') { toolName = 'search_projects'; toolResults = await toolSearchProjects({ technology: detectedSkill, query: userPrompt }); }

  if (geminiApiKey && geminiApiKey.trim().length > 10) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              role: 'user',
              parts: [{ text: `You are the MBU Campus Assistant. User query: "${userPrompt}". DB results: ${JSON.stringify(toolResults, null, 2)}. Provide helpful grounded response.` }],
            }],
          }),
        }
      );
      const json = (await response.json()) as any;
      const aiReply = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (aiReply) return { reply: aiReply, toolCalled: toolName || null, data: toolResults };
    } catch {}
  }

  let replyText = '';
  if (toolType === 'USERS') replyText = toolResults.length > 0 ? `Found **${toolResults.length} MBU student(s)** matching your request.` : `No students found matching those criteria. Try broader search.`;
  else if (toolType === 'MENTORS') replyText = toolResults.length > 0 ? `Found **${toolResults.length} verified MBU mentor(s)** ready to assist you.` : `No active mentors found with those criteria.`;
  else if (toolType === 'PROJECTS') replyText = toolResults.length > 0 ? `Found **${toolResults.length} collaborative student project(s)** at MBU.` : `No projects match that topic. Create a new project to invite collaborators!`;
  else replyText = `Hello! I'm the **CollegeMax Campus AI Assistant** for Mohan Babu University 🎓\n\nAsk me to:\n- **Find peers** — "Find a 4th year CSE senior who knows Java"\n- **Find mentors** — "Show me mentors for React or DSA"\n- **Explore projects** — "Find ML projects to collaborate on"`;

  return { reply: replyText, toolCalled: toolName || null, data: toolResults };
}
