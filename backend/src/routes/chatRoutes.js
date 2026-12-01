import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  getStatus,
  listThreads,
  createThread,
  getThread,
  deleteThread,
  sendMessage
} from "../controllers/chatController.js";

const router = Router();

router.use(requireAuth);

router.get("/status", getStatus);
router.get("/threads", listThreads);
router.post("/threads", createThread);
router.get("/threads/:id", getThread);
router.delete("/threads/:id", deleteThread);
router.post("/message", sendMessage);

export default router;
