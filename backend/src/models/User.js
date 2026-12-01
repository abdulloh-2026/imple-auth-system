import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, default: null },
  googleId: { type: String, default: null, index: true },
  avatar: { type: String, default: null },
  authProvider: { type: String, enum: ["local", "google"], default: "local" },
  refreshTokenHash: { type: String, default: null }
}, { timestamps: true });

export default mongoose.model("User", userSchema);
