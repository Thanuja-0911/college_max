import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export interface IConversation extends Document {
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {},
  {
    timestamps: true,
  }
);

export const Conversation: Model<IConversation> = mongoose.models.Conversation || mongoose.model<IConversation>('Conversation', conversationSchema);

export interface IConversationMember extends Document {
  conversationId: Types.ObjectId;
  userId: Types.ObjectId;
}

const conversationMemberSchema = new Schema<IConversationMember>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  {
    timestamps: false,
  }
);

conversationMemberSchema.index({ conversationId: 1, userId: 1 }, { unique: true });

export const ConversationMember: Model<IConversationMember> = mongoose.models.ConversationMember || mongoose.model<IConversationMember>('ConversationMember', conversationMemberSchema);

export interface IMessage extends Document {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  content: string;
  messageType: string;
  createdAt: Date;
  readAt?: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    content: { type: String, required: true },
    messageType: { type: String, default: 'TEXT' },
    readAt: { type: Date },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const Message: Model<IMessage> = mongoose.models.Message || mongoose.model<IMessage>('Message', messageSchema);
