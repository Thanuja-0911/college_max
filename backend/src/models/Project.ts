import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export interface IProject extends Document {
  userId: Types.ObjectId;
  title: string;
  description: string;
  technologies: string;
  githubUrl?: string;
  liveUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    technologies: { type: String, required: true },
    githubUrl: { type: String },
    liveUrl: { type: String },
  },
  {
    timestamps: true,
  }
);

export const Project: Model<IProject> = mongoose.models.Project || mongoose.model<IProject>('Project', projectSchema);

export interface IProjectMember extends Document {
  projectId: Types.ObjectId;
  userId: Types.ObjectId;
  role: string;
  createdAt: Date;
}

const projectMemberSchema = new Schema<IProjectMember>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, default: 'MEMBER' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

projectMemberSchema.index({ projectId: 1, userId: 1 }, { unique: true });

export const ProjectMember: Model<IProjectMember> = mongoose.models.ProjectMember || mongoose.model<IProjectMember>('ProjectMember', projectMemberSchema);

export interface IProjectRequest extends Document {
  projectId: Types.ObjectId;
  userId: Types.ObjectId;
  message?: string;
  status: string;
  createdAt: Date;
}

const projectRequestSchema = new Schema<IProjectRequest>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    message: { type: String },
    status: { type: String, default: 'PENDING' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

projectRequestSchema.index({ projectId: 1, userId: 1 }, { unique: true });

export const ProjectRequest: Model<IProjectRequest> = mongoose.models.ProjectRequest || mongoose.model<IProjectRequest>('ProjectRequest', projectRequestSchema);
