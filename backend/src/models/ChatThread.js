import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true
    },
    content: {
      type: String,
      required: true
    },
    source: {
      type: String,
      default: "ai"
    }
  },
  { timestamps: true }
);

const chatThreadSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      default: "Yangi suhbat",
      trim: true
    },
    messages: {
      type: [chatMessageSchema],
      default: []
    }
  },
  { timestamps: true }
);

export default mongoose.model("ChatThread", chatThreadSchema);
