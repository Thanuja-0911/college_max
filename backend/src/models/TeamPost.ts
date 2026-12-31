import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export interface ITeamPost extends Document {
  creatorId: Types.ObjectId;
  title: string;
  description: string;
  hackathon: string;
  requiredSkills: string;
  teamSize: number;
  createdAt: Date;
}

const teamPostSchema = new Schema<ITeamPost>(
  {
    creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    hackathon: { type: String, required: true },
    requiredSkills: { type: String, required: true },
    teamSize: { type: Number, default: 4 },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const TeamPost: Model<ITeamPost> = mongoose.models.TeamPost || mongoose.model<ITeamPost>('TeamPost', teamPostSchema);
