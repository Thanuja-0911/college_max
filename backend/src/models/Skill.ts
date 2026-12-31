import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export interface ISkill extends Document {
  name: string;
  category: string;
}

const skillSchema = new Schema<ISkill>(
  {
    name: { type: String, required: true, unique: true, index: true },
    category: { type: String, default: 'Technical' },
  },
  {
    timestamps: false,
  }
);

export const Skill: Model<ISkill> = mongoose.models.Skill || mongoose.model<ISkill>('Skill', skillSchema);

export interface IUserSkill extends Document {
  userId: Types.ObjectId;
  skillId: Types.ObjectId;
  proficiency: string;
}

const userSkillSchema = new Schema<IUserSkill>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    skillId: { type: Schema.Types.ObjectId, ref: 'Skill', required: true, index: true },
    proficiency: { type: String, default: 'INTERMEDIATE' },
  },
  {
    timestamps: false,
  }
);

userSkillSchema.index({ userId: 1, skillId: 1 }, { unique: true });

export const UserSkill: Model<IUserSkill> = mongoose.models.UserSkill || mongoose.model<IUserSkill>('UserSkill', userSkillSchema);
