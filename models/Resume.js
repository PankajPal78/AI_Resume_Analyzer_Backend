import mongoose from "mongoose";

const ResumeSchema = new mongoose.Schema({
    name: String,
    skills: [String],
    summary: String,
    roles: [String],
    createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Resume", ResumeSchema);
