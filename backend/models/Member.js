import mongoose from "mongoose";

const MemberSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  mobile: { type: String },
  age: { type: Number },
  screenshot: { type: String }, // stored file path or URL
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("Member", MemberSchema);
