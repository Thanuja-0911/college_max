import mongoose, { Document, Schema, Model } from 'mongoose';

export interface ICollege extends Document {
  name: string;
  shortName: string;
  domain: string;
  logoUrl?: string;
  createdAt: Date;
}

const collegeSchema = new Schema<ICollege>(
  {
    name: { type: String, required: true },
    shortName: { type: String, required: true },
    domain: { type: String, required: true },
    logoUrl: { type: String },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Only createdAt in Prisma
  }
);

export const College: Model<ICollege> = mongoose.models.College || mongoose.model<ICollege>('College', collegeSchema);
