import { GoogleGenerativeAI } from "@google/generative-ai";
import logger from "../middleware/logger.js";
import { CrmRecord } from "../types/index.js";
import { buildCrmPrompt } from "../prompts/crm.prompt.js";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export type AiBatchResult = {
  records: CrmRecord[];
  latencyMs: number;
};

export async function extractWithGemini(
  rows: Record<string, string>[]
): Promise<AiBatchResult> {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: {
      temperature: 0.1,
      responseMimeType: "application/json",
    },
  });

  const prompt = buildCrmPrompt(rows);

  const start = Date.now();

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  console.log("result:",text)

  const latencyMs = Date.now() - start;

  let records: CrmRecord[];
  try {
    records = JSON.parse(text);
    console.log("records:", records);
    
    if (!Array.isArray(records)) {
      throw new Error("Response is not an array");
    }
  } catch (parseErr) {
    logger.warn({ parseErr, text }, "Gemini returned invalid JSON");
    throw new Error("Failed to parse AI response as JSON array");
  }

  logger.debug(
    { batchSize: rows.length, latencyMs, recordsCount: records.length },
    "Gemini batch processed"
  );

  return { records, latencyMs };
}
