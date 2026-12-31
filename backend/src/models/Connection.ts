import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export interface IConnection extends Document {
  senderId: Types.ObjectId;
  receiverId: Types.ObjectId;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const connectionSchema = new Schema<IConnection>(
  {
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    receiverId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, default: 'PENDING', index: true },
  },
  {
    timestamps: true,
  }
);

connectionSchema.index({ senderId: 1, receiverId: 1 }, { unique: true });

export const Connection: Model<IConnection> = mongoose.models.Connection || mongoose.model<IConnection>('Connection', connectionSchema);
