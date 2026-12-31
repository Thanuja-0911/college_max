import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export interface IExperience extends Document {
  userId: Types.ObjectId;
  organization: string;
  role: string;
  description?: string;
  startDate: string;
  endDate?: string;
  currentlyWorking: boolean;
  createdAt: Date;
}

const experienceSchema = new Schema<IExperience>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    organization: { type: String, required: true },
    role: { type: String, required: true },
    description: { type: String },
    startDate: { type: String, required: true },
    endDate: { type: String },
    currentlyWorking: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const Experience: Model<IExperience> = mongoose.models.Experience || mongoose.model<IExperience>('Experience', experienceSchema);

export interface IAchievement extends Document {
  userId: Types.ObjectId;
  title: string;
  description?: string;
  organization?: string;
  date?: string;
  url?: string;
  createdAt: Date;
}

const achievementSchema = new Schema<IAchievement>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    description: { type: String },
    organization: { type: String },
    date: { type: String },
    url: { type: String },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const Achievement: Model<IAchievement> = mongoose.models.Achievement || mongoose.model<IAchievement>('Achievement', achievementSchema);
