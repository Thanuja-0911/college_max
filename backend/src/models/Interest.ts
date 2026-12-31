import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export interface IInterest extends Document {
  name: string;
}

const interestSchema = new Schema<IInterest>(
  {
    name: { type: String, required: true, unique: true },
  },
  {
    timestamps: false,
  }
);

export const Interest: Model<IInterest> = mongoose.models.Interest || mongoose.model<IInterest>('Interest', interestSchema);

export interface IUserInterest extends Document {
  userId: Types.ObjectId;
  interestId: Types.ObjectId;
}

const userInterestSchema = new Schema<IUserInterest>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    interestId: { type: Schema.Types.ObjectId, ref: 'Interest', required: true, index: true },
  },
  {
    timestamps: false,
  }
);

userInterestSchema.index({ userId: 1, interestId: 1 }, { unique: true });

export const UserInterest: Model<IUserInterest> = mongoose.models.UserInterest || mongoose.model<IUserInterest>('UserInterest', userInterestSchema);
