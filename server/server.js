import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// Allow your GitHub Pages site to call this backend
app.use(cors({
  origin: [
    "https://taneruk2.github.io",
    "https://taneruk2.github.io/ai-powered-qa-test-document-generator/",
    "https://www.ai.qa.documantation.builder.co.uk"
  ]
}));



app.use(express.json());

// ✅ Init Gemini client (use GEMINI_API_KEY now)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Simple health check
app.get("/", (req, res) => {
  res.send("QA Docs backend is running (Gemini)");
});

// 👇 AI endpoint: take text + context and return improved version
app.post("/api/ai-edit", async (req, res) => {
  try {
    const { section, text, planType } = req.body;

    if (!text) {
      return res.status(400).json({ error: "Missing 'text' field." });
    }

    const prompt = `
You are a senior QA engineer. Improve the following test plan section.

Section: ${section || "N/A"}
Plan type: ${planType || "N/A"}

Text:
"""${text}"""

Rewrite it to be:
- clear and concise
- professional QA language
- bullet points where useful

Return only the improved text.
    `.trim();

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(prompt);
    const improved = result.response.text().trim() || text;

    res.json({ improved });

  } catch (err) {
    console.error("AI error", err?.response?.data || err.message || err);
    res.status(500).json({ error: "AI request failed" });
  }
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
