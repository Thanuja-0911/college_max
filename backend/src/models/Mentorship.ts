import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export interface IMentorProfile extends Document {
  userId: Types.ObjectId;
  isAvailable: boolean;
  description?: string;
  hourlyRate: number;
  sessionDuration: number;
  createdAt: Date;
}

const mentorProfileSchema = new Schema<IMentorProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    isAvailable: { type: Boolean, default: true },
    description: { type: String },
    hourlyRate: { type: Number, default: 0.0 },
    sessionDuration: { type: Number, default: 30 },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const MentorProfile: Model<IMentorProfile> = mongoose.models.MentorProfile || mongoose.model<IMentorProfile>('MentorProfile', mentorProfileSchema);

export interface IMentorshipRequest extends Document {
  studentId: Types.ObjectId;
  mentorId: Types.ObjectId;
  message: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const mentorshipRequestSchema = new Schema<IMentorshipRequest>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mentorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    message: { type: String, required: true },
    status: { type: String, default: 'PENDING' },
  },
  {
    timestamps: true,
  }
);

export const MentorshipRequest: Model<IMentorshipRequest> = mongoose.models.MentorshipRequest || mongoose.model<IMentorshipRequest>('MentorshipRequest', mentorshipRequestSchema);
