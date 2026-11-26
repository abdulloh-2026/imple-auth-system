
import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Atlas ulandi!");
  } catch (error) {
    console.error("MongoDB ulanmadi:", error.message);
    throw error;
  }
};
