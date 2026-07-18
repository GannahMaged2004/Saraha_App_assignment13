import { AppError } from "../../middlewares/error.middleware.js";
import User from "../user/user.model.js";
import Message from "./message.model.js";

export const createMessage = async ({ receiverId, content }) => {
  if (!receiverId || !content?.trim()) {
    throw new AppError("Receiver and message content are required", 400);
  }

  const receiver = await User.findById(receiverId);
  if (!receiver) {
    throw new AppError("Receiver not found", 404);
  }

  return Message.create({
    receiverId,
    content: content.trim(),
  });
};

export const getInbox = async (userId) =>
  Message.find({ receiverId: userId }).sort({ createdAt: -1 });

export const getMessageById = async (userId, messageId) => {
  const message = await Message.findOne({
    _id: messageId,
    receiverId: userId,
  });

  if (!message) {
    throw new AppError("Message not found", 404);
  }

  return message;
};
