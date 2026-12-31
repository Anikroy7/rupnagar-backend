import { Schema, model, Types } from "mongoose";

export const MAX_MESSAGE_LENGTH = 2000;

export type TConversation = {
  clientId: Types.ObjectId;
  artistId: Types.ObjectId;
  lastMessage?: string;
  lastSenderId?: Types.ObjectId;
  lastMessageAt?: Date; // unset until the first message is stored
};

const conversationSchema = new Schema<TConversation>(
  {
    clientId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    artistId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    lastMessage: { type: String },
    lastSenderId: { type: Schema.Types.ObjectId, ref: "User" },
    lastMessageAt: { type: Date },
  },
  { timestamps: true },
);
// one thread per client and artist
conversationSchema.index({ clientId: 1, artistId: 1 }, { unique: true });
conversationSchema.index({ clientId: 1, lastMessageAt: -1 });
conversationSchema.index({ artistId: 1, lastMessageAt: -1 });

export type TMessage = {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  text: string;
  readAt: Date | null; // when the other person saw it
  clientKey?: string; // set by the sender's app, so a retry is not stored twice
  createdAt: Date;
};

const messageSchema = new Schema<TMessage>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true, maxlength: MAX_MESSAGE_LENGTH },
    readAt: { type: Date, default: null },
    clientKey: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
messageSchema.index({ conversationId: 1, _id: -1 });
messageSchema.index(
  { conversationId: 1, senderId: 1, clientKey: 1 },
  { unique: true, partialFilterExpression: { clientKey: { $type: "string" } } },
);
// unread counts
messageSchema.index({ conversationId: 1, readAt: 1, senderId: 1 });

export const Conversation = model<TConversation>("Conversation", conversationSchema);
export const Message = model<TMessage>("Message", messageSchema);
