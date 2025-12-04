import express from "express";
import cors from "cors";
import multer from "multer";
import fs from "fs";
import mongoose from "mongoose";
import dotenv from "dotenv";

import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

import Resume from "./models/Resume.js";
import { analyzeResume } from "./ai.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose
  .connect(process.env.MONGO_URL)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log("MongoDB Error:", err));

// Multer for File Upload
const upload = multer({ dest: "uploads/" });

// API endpoint
app.post("/api/analyze", upload.single("file"), async (req, res) => {
  try {
    let text = "";

    // If a file is uploaded
    if (req.file) {
      const filePath = req.file.path;

      if (req.file.mimetype === "application/pdf") {
        const dataBuffer = fs.readFileSync(filePath);

          // PDF extraction using pdfjs-dist
        const uint8Array = new Uint8Array(dataBuffer); 
        const pdf = await pdfjs.getDocument({ data: uint8Array }).promise;
        let extractedText = "";

        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          extractedText += textContent.items.map(item => item.str).join(" ");
        }

        text = extractedText;

      } else {
        text = fs.readFileSync(filePath, "utf8");
      }

      fs.unlinkSync(filePath); // cleanup
    }

    // If user pasted text
    if (req.body.text) {
      text = req.body.text;
    }

    if (!text.trim()) {
      return res.status(400).json({ error: "No resume data provided." });
    }

    // AI Processing
    const aiResult = await analyzeResume(text);

    // Save to MongoDB
    // Ensure roles are always strings
    let roles = aiResult.roles || [];
    roles = roles.map(r =>
    typeof r === "string"
        ? r
        : (r.title || JSON.stringify(r))  // convert objects → strings
    );

    const saved = await Resume.create({
    name: aiResult.name,
    skills: aiResult.skills,
    summary: aiResult.summary,
    roles: roles
    });


    return res.json(saved);

  } catch (err) {
    console.error("Backend Error:", err);
    return res.status(500).json({ error: "Failed to analyze resume." });
  }
});

// Start Server
app.listen(process.env.PORT, () => {
  console.log(`🚀 Server running on port ${process.env.PORT}`);
});
