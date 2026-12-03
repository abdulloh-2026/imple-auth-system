import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  listWords,
  createWord,
  seedStarterWords,
  lookupWord,
  updateWord,
  reviewWord,
  deleteWord,
  getWordsByLanguage
} from "../controllers/vocabController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listWords);
router.post("/", createWord);
router.post("/seed", seedStarterWords);
router.get("/lookup", lookupWord);
router.get("/language/:lang", getWordsByLanguage);
router.patch("/:id", updateWord);
router.post("/:id/review", reviewWord);
router.delete("/:id", deleteWord);

export default router;
