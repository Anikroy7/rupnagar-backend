import express from "express";
import httpStatus from "http-status";
import { z } from "zod";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { UserRole } from "../user/user.enums";
import { MAX_MESSAGE_LENGTH } from "./chat.model";
import { ChatServices } from "./chat.service";

const router = express.Router();

router.use(auth(UserRole.CLIENT, UserRole.ARTIST));

const sendSchema = z.object({
  body: z.object({
    text: z.string().trim().min(1, "Please type a message").max(MAX_MESSAGE_LENGTH, "This message is too long"),
    clientKey: z.string().min(8).max(64).optional(),
  }),
});
const readSchema = z.object({ body: z.object({ upTo: z.string().regex(/^[0-9a-f]{24}$/i) }) });

router.get(
  "/",
  catchAsync(async (req, res) => {
    const data = await ChatServices.getConversations((req as any).user);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Conversations retrieved", data });
  }),
);

router.get(
  "/:peerId/messages",
  catchAsync(async (req, res) => {
    const data = await ChatServices.getMessages((req as any).user, req.params.peerId, req.query.before);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Messages retrieved", data });
  }),
);

router.post(
  "/:peerId/messages",
  validateRequest(sendSchema),
  catchAsync(async (req, res) => {
    const data = await ChatServices.sendMessage((req as any).user, req.params.peerId, req.body.text, req.body.clientKey);
    sendResponse(res, { success: true, statusCode: httpStatus.CREATED, message: "Message sent", data });
  }),
);

router.patch(
  "/:peerId/read",
  validateRequest(readSchema),
  catchAsync(async (req, res) => {
    await ChatServices.markRead((req as any).user, req.params.peerId, req.body.upTo);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Messages marked as read", data: null });
  }),
);

export const ChatRoutes = router;
