import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.geminiAPI);

export async function analyzeResume(text) {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-pro",
  });

  const prompt = `
Return ONLY valid JSON. 
Do NOT add markdown, backticks, or code blocks.

Output format EXACTLY like this:

{
  "name": "string",
  "skills": ["string", "string"],
  "summary": "string",
  "roles": ["string", "string"]
}

Important rules:
- "roles" MUST be an array of STRINGS ONLY (NO objects, NO descriptions).
- "skills" MUST be simple skill names ONLY.
- Do NOT generate role descriptions.
- Do NOT generate internship objects.
- Do NOT wrap JSON in backticks.

Resume:
${text}
`;

  const result = await model.generateContent(prompt);
  let output = result.response.text().trim();

  // Remove Markdown code fences if Gemini adds them
  output = output.replace(/```json/gi, "");
  output = output.replace(/```/g, "");
  output = output.trim();

  // Ensure it's valid JSON
  try {
    return JSON.parse(output);
  } catch (err) {
    console.error("Gemini Raw Output:", output);
    throw new Error("AI did not return valid JSON");
  }
}
