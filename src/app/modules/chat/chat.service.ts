import httpStatus from "http-status";
import { HydratedDocument, Types } from "mongoose";
import AppError from "../../errors/AppError";
import { UserRole } from "../user/user.enums";
import { User } from "../user/user.model";
import { Conversation, Message, TMessage } from "./chat.model";

type TAuthUser = { userId: string; role: string };

const PAGE_SIZE = 30;
const PEER_FIELDS = "name profileImage role status isDeleted";

const isActive = (u: { status: string; isDeleted: boolean }) => u.status === "active" && !u.isDeleted;

const toMessage = (m: HydratedDocument<TMessage>, userId: string) => ({
  _id: m._id,
  text: m.text,
  mine: String(m.senderId) === userId,
  createdAt: m.createdAt,
  readAt: m.readAt,
  clientKey: m.clientKey,
});

/**
 * Threads are addressed by the other person's id. A client can open a thread with any active artist,
 * an artist only sees clients who have already written to them.
 */
const openThread = async (user: TAuthUser, peerId: string) => {
  const isClient = user.role === UserRole.CLIENT;
  const notFound = new AppError(httpStatus.NOT_FOUND, isClient ? "Artist not found" : "Conversation not found");
  if (!Types.ObjectId.isValid(peerId)) throw notFound;

  const pair = isClient ? { clientId: user.userId, artistId: peerId } : { clientId: peerId, artistId: user.userId };
  const [peer, conversation] = await Promise.all([
    User.findOne({ _id: peerId, role: isClient ? UserRole.ARTIST : UserRole.CLIENT }).select(PEER_FIELDS),
    Conversation.findOne(pair),
  ]);
  const started = !!conversation?.lastMessageAt;
  if (!peer || (!started && !(isClient && isActive(peer)))) throw notFound;
  return { pair, peer, conversation };
};

const getConversations = async (user: TAuthUser) => {
  const isClient = user.role === UserRole.CLIENT;
  const conversations = await Conversation.find({
    [isClient ? "clientId" : "artistId"]: user.userId,
    lastMessageAt: { $exists: true },
  }).sort({ lastMessageAt: -1 });

  const peerIdOf = (c: (typeof conversations)[number]) => (isClient ? c.artistId : c.clientId);
  const [peers, unread] = await Promise.all([
    User.find({ _id: { $in: conversations.map(peerIdOf) } }).select("name profileImage"),
    Message.aggregate<{ _id: Types.ObjectId; count: number }>([
      {
        $match: {
          conversationId: { $in: conversations.map((c) => c._id) },
          readAt: null,
          senderId: { $ne: new Types.ObjectId(user.userId) },
        },
      },
      { $group: { _id: "$conversationId", count: { $sum: 1 } } },
    ]),
  ]);
  const peerById = new Map(peers.map((p) => [String(p._id), p]));
  const unreadById = new Map(unread.map((u) => [String(u._id), u.count]));

  return conversations.flatMap((c) => {
    const peer = peerById.get(String(peerIdOf(c)));
    if (!peer) return [];
    return [{
      _id: c._id,
      peer: { _id: peer._id, name: peer.name, profileImage: peer.profileImage },
      lastMessage: c.lastMessage,
      lastMessageMine: String(c.lastSenderId) === user.userId,
      lastMessageAt: c.lastMessageAt,
      unread: unreadById.get(String(c._id)) ?? 0,
    }];
  });
};

/** Newest page first; `before` is the oldest message id the caller already has. Messages are oldest to newest. */
const getMessages = async (user: TAuthUser, peerId: string, before?: unknown) => {
  if (before !== undefined && !(typeof before === "string" && Types.ObjectId.isValid(before))) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid message id");
  }
  const { peer, conversation } = await openThread(user, peerId);
  const found = conversation
    ? await Message.find({ conversationId: conversation._id, ...(before ? { _id: { $lt: before } } : {}) })
        .sort({ _id: -1 })
        .limit(PAGE_SIZE + 1)
    : [];
  return {
    peer: { _id: peer._id, name: peer.name, profileImage: peer.profileImage },
    canSend: isActive(peer),
    hasMore: found.length > PAGE_SIZE,
    messages: found.slice(0, PAGE_SIZE).reverse().map((m) => toMessage(m, user.userId)),
  };
};

const sendMessage = async (user: TAuthUser, peerId: string, text: string, clientKey?: string) => {
  const { pair, peer, conversation: existing } = await openThread(user, peerId);
  if (!isActive(peer)) throw new AppError(httpStatus.FORBIDDEN, "This account is no longer active.");

  const conversation =
    existing ?? (await Conversation.findOneAndUpdate(pair, { $setOnInsert: pair }, { upsert: true, new: true }).orFail());
  const sender = { conversationId: conversation._id, senderId: user.userId };
  let message: HydratedDocument<TMessage>;
  try {
    message = await Message.create({ ...sender, text, clientKey });
  } catch (err: any) {
    if (err?.code !== 11000 || !clientKey) throw err;
    // a retry of a message that did arrive the first time
    return toMessage(await Message.findOne({ ...sender, clientKey }).orFail(), user.userId);
  }
  await Conversation.updateOne(
    { _id: conversation._id },
    { lastMessage: message.text.slice(0, 120), lastSenderId: user.userId, lastMessageAt: message.createdAt },
  );
  return toMessage(message, user.userId);
};

/** Marks the other person's messages as read, up to the newest one the caller has on screen. */
const markRead = async (user: TAuthUser, peerId: string, upTo: string) => {
  const { conversation } = await openThread(user, peerId);
  if (!conversation) return;
  await Message.updateMany(
    { conversationId: conversation._id, senderId: { $ne: user.userId }, readAt: null, _id: { $lte: upTo } },
    { readAt: new Date() },
  );
};

export const ChatServices = { getConversations, getMessages, sendMessage, markRead };
