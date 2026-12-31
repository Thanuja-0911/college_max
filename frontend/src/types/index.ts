export interface College {
  id: string;
  name: string;
  shortName: string;
  domain: string;
  logoUrl?: string;
}

export interface Profile {
  id: string;
  userId: string;
  fullName: string;
  profilePhotoUrl?: string;
  collegeId: string;
  college?: College;
  department: string;
  degree: string;
  year: number;
  graduationYear: number;
  bio?: string;
  currentStatus?: string;
  currentActivity?: string;
  location?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  proficiency?: string;
}

export interface Experience {
  id: string;
  organization: string;
  role: string;
  description?: string;
  startDate: string;
  endDate?: string;
  currentlyWorking: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description?: string;
  organization?: string;
  date?: string;
  url?: string;
}

export interface Project {
  id: string;
  userId: string;
  title: string;
  description: string;
  technologies: string;
  githubUrl?: string;
  liveUrl?: string;
  createdAt: string;
  user?: {
    id: string;
    email: string;
    profile?: Profile;
  };
  members?: Array<{
    id: string;
    userId: string;
    role: string;
    user?: {
      id: string;
      profile?: Profile;
    };
  }>;
  requests?: Array<{
    id: string;
    userId: string;
    message?: string;
    status: string;
    user?: {
      id: string;
      profile?: Profile;
    };
  }>;
}

export interface User {
  id: string;
  email: string;
  role: 'STUDENT' | 'ALUMNI' | 'MENTOR' | 'FACULTY' | 'ADMIN';
  isVerified: boolean;
  isOnline: boolean;
  lastSeen: string;
  profile?: Profile;
  skills?: Skill[];
  mentorProfile?: MentorProfile;
  experiences?: Experience[];
  achievements?: Achievement[];
  projects?: Project[];
  totalConnections?: number;
  connectionStatus?: 'PENDING' | 'ACCEPTED' | 'REJECTED' | null;
  connectionId?: string | null;
}

export interface MentorProfile {
  id: string;
  userId: string;
  isAvailable: boolean;
  description?: string;
  hourlyRate: number;
  sessionDuration: number;
  user?: User;
}

export interface MentorshipRequest {
  id: string;
  studentId: string;
  mentorId: string;
  message: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
  student?: User;
  mentor?: User;
}

export interface Connection {
  connectionId: string;
  connectedSince?: string;
  createdAt?: string;
  user: User;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  messageType: 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM';
  createdAt: string;
  readAt?: string | null;
  sender?: {
    id: string;
    profile?: Profile;
  };
}

export interface Conversation {
  id: string;
  updatedAt: string;
  otherUser: User | null;
  lastMessage: Message | null;
  unreadCount: number;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'CONNECTION_REQUEST' | 'CONNECTION_ACCEPTED' | 'NEW_MESSAGE' | 'MENTOR_REQUEST' | 'PROJECT_INVITATION' | 'MATCH' | 'SYSTEM';
  title: string;
  message: string;
  relatedEntityId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface TeamPost {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  hackathon: string;
  requiredSkills: string;
  teamSize: number;
  createdAt: string;
  creator?: User;
}
