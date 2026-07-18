import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { createMessage, getInbox, getMessageById } from "./message.service.js";

const router = Router();

router.post("/", async (req, res, next) => {
  try {
    const result = await createMessage(req.body);
    res.status(201).json({
      message: "Message sent successfully",
      result,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/", authMiddleware, async (req, res, next) => {
  try {
    const result = await getInbox(req.user._id);
    res.json({
      message: "Inbox loaded successfully",
      result,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", authMiddleware, async (req, res, next) => {
  try {
    const result = await getMessageById(req.user._id, req.params.id);
    res.json({
      message: "Message loaded successfully",
      result,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
