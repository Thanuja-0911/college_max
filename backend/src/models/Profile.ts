import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export interface IProfile extends Document {
  userId: Types.ObjectId;
  fullName: string;
  profilePhotoUrl?: string;
  collegeId: Types.ObjectId;
  department: string;
  degree: string;
  year: number;
  graduationYear: number;
  bio?: string;
  currentStatus?: string;
  currentActivity?: string;
  location?: string;
  createdAt: Date;
  updatedAt: Date;
}

const profileSchema = new Schema<IProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    fullName: { type: String, required: true },
    profilePhotoUrl: { type: String },
    collegeId: { type: Schema.Types.ObjectId, ref: 'College', required: true, index: true },
    department: { type: String, required: true, index: true },
    degree: { type: String, default: 'B.Tech' },
    year: { type: Number, default: 1, index: true },
    graduationYear: { type: Number, default: 2027 },
    bio: { type: String },
    currentStatus: { type: String },
    currentActivity: { type: String },
    location: { type: String, default: 'Tirupati, AP' },
  },
  {
    timestamps: true,
  }
);

export const Profile: Model<IProfile> = mongoose.models.Profile || mongoose.model<IProfile>('Profile', profileSchema);
