import mongoose from "mongoose";

const wordSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    term: {
      type: String,
      required: true,
      trim: true
    },
    translation: {
      type: String,
      required: true,
      trim: true
    },
    partOfSpeech: {
      type: String,
      enum: ["noun", "verb", "adjective", "adverb", "phrase", "other"],
      default: "other"
    },
    level: {
      type: String,
      enum: ["A1", "A2", "B1", "B2", "C1", "C2"],
      default: "B1"
    },
    category: {
      type: String,
      default: "General",
      trim: true
    },
    phonetic: {
      type: String,
      default: "",
      trim: true
    },
    example: {
      type: String,
      default: "",
      trim: true
    },
    notes: {
      type: String,
      default: "",
      trim: true
    },
    mastered: {
      type: Boolean,
      default: false
    },
    reviewCount: {
      type: Number,
      default: 0
    },
    correctCount: {
      type: Number,
      default: 0
    },
    lastReviewedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

wordSchema.index({ user: 1, term: 1 });

export default mongoose.model("Word", wordSchema);
