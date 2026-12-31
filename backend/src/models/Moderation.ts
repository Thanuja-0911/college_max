import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export interface IReport extends Document {
  reporterId: Types.ObjectId;
  reportedUserId: Types.ObjectId;
  reason: string;
  description?: string;
  status: string;
  createdAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reportedUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reason: { type: String, required: true },
    description: { type: String },
    status: { type: String, default: 'PENDING' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const Report: Model<IReport> = mongoose.models.Report || mongoose.model<IReport>('Report', reportSchema);

export interface IBlock extends Document {
  blockerId: Types.ObjectId;
  blockedUserId: Types.ObjectId;
  createdAt: Date;
}

const blockSchema = new Schema<IBlock>(
  {
    blockerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    blockedUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

blockSchema.index({ blockerId: 1, blockedUserId: 1 }, { unique: true });

export const Block: Model<IBlock> = mongoose.models.Block || mongoose.model<IBlock>('Block', blockSchema);
