import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import {
  buildDishesMessages,
  buildPairingMessages,
  buildRecipeMessages,
  buildSwapMessages,
} from "../utils/prompts.js";

function getClient() {
  if (!env.geminiApiKey) {
    const err = new Error("GEMINI_API_KEY is not configured.");
    err.statusCode = 500;
    err.publicMessage =
      "Server API key is missing. Set GEMINI_API_KEY in backend/.env.";
    throw err;
  }
  return new GoogleGenAI({ apiKey: env.geminiApiKey });
}

function splitMessages(messages) {
  const systemInstruction =
    messages.find((m) => m.role === "system")?.content || "";
  const contents = messages.find((m) => m.role === "user")?.content || "";
  return { systemInstruction, contents };
}

function mapGeminiError(err) {
  const status = err?.status || err?.statusCode;
  if (status === 400 || status === 401 || status === 403) {
    const mapped = new Error(err.message);
    mapped.statusCode = 502;
    mapped.publicMessage =
      "Gemini rejected the server API key. Check GEMINI_API_KEY in backend/.env.";
    return mapped;
  }
  if (status === 429) {
    const mapped = new Error(err.message);
    mapped.statusCode = 429;
    mapped.publicMessage =
      "Gemini rate limit reached. Wait a moment and try again.";
    return mapped;
  }
  return err;
}

function parseDishesJson(rawText) {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Invalid JSON structure from model.");
  }

  const parsed = JSON.parse(cleaned.slice(start, end + 1));
  const invalidItems = Array.isArray(parsed?.invalidItems)
    ? parsed.invalidItems
        .map((item) => String(item).trim())
        .filter(Boolean)
        .slice(0, 10)
    : [];
  const hasModelError =
    typeof parsed?.error === "string" && parsed.error.trim().length > 0;
  const hasDishes = Array.isArray(parsed?.dishes) && parsed.dishes.length > 0;

  if (hasModelError || (!hasDishes && invalidItems.length > 0)) {
    const baseMsg = hasModelError
      ? parsed.error.trim()
      : "Please enter real, edible food ingredients (for example: Paneer, Onion, Tomato).";
    const mentionsItem = invalidItems.some((item) =>
      baseMsg.toLowerCase().includes(item.toLowerCase())
    );
    const detail =
      invalidItems.length > 0 && !mentionsItem
        ? ` Unrecognized items: ${invalidItems.join(", ")}.`
        : "";
    const validationErr = new Error(
      `Invalid ingredients: ${invalidItems.join(", ") || baseMsg}`
    );
    validationErr.statusCode = 400;
    validationErr.publicMessage = `${baseMsg}${detail}`;
    throw validationErr;
  }

  if (!hasDishes) {
    throw new Error("Missing dishes array in model response.");
  }

  return parsed.dishes.slice(0, 3).map((dish, idx) => ({
    id: dish.id ?? idx + 1,
    title: String(dish.title || `Dish ${idx + 1}`).trim(),
    summary: String(dish.summary || "").trim(),
    prepTime: String(dish.prepTime || "25 min").trim(),
    matchPercent: Math.min(
      100,
      Math.max(10, Number(dish.matchPercent) || 80)
    ),
    missing: Array.isArray(dish.missing)
      ? dish.missing.map((m) => String(m).trim()).filter(Boolean).slice(0, 4)
      : [],
  }));
}

async function generateText(messages, { config = {} } = {}) {
  const ai = getClient();
  const { systemInstruction, contents } = splitMessages(messages);
  try {
    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents,
      config: {
        systemInstruction,
        ...config,
      },
    });
    return response?.text?.trim() || "";
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function suggestDishes(payload, { signal } = {}) {
  const content = await generateText(buildDishesMessages(payload), {
    config: {
      responseMimeType: "application/json",
      temperature: 0.5,
      maxOutputTokens: 700,
      abortSignal: signal,
    },
  });

  if (!content) {
    const err = new Error("Empty dish suggestions from Gemini.");
    err.statusCode = 502;
    err.publicMessage = "Could not generate dish ideas. Please try again.";
    throw err;
  }

  try {
    return parseDishesJson(content);
  } catch (err) {
    if (err.statusCode === 400) {
      throw err;
    }
    const parseErr = new Error(err.message);
    parseErr.statusCode = 502;
    parseErr.publicMessage =
      "Model returned an unexpected format for dish ideas. Please retry.";
    throw parseErr;
  }
}

export async function generateRecipeMarkdown(payload, { signal } = {}) {
  const content = await generateText(buildRecipeMessages(payload), {
    config: {
      maxOutputTokens: 1400,
      abortSignal: signal,
    },
  });

  if (!content) {
    const err = new Error("Empty completion returned by Gemini.");
    err.statusCode = 502;
    err.publicMessage = "Model returned an empty recipe. Please try again.";
    throw err;
  }

  return content;
}

export async function* streamRecipeMarkdown(payload, { signal } = {}) {
  const ai = getClient();
  const { systemInstruction, contents } = splitMessages(
    buildRecipeMessages(payload)
  );
  try {
    const stream = await ai.models.generateContentStream({
      model: env.geminiModel,
      contents,
      config: {
        systemInstruction,
        maxOutputTokens: 1400,
        abortSignal: signal,
      },
    });

    for await (const chunk of stream) {
      if (chunk?.text) {
        yield chunk.text;
      }
    }
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function suggestSwap(payload, { signal } = {}) {
  const content = await generateText(buildSwapMessages(payload), {
    config: {
      temperature: 0.4,
      maxOutputTokens: 200,
      abortSignal: signal,
    },
  });

  if (!content) {
    const err = new Error("Empty swap suggestion returned.");
    err.statusCode = 502;
    err.publicMessage = "Could not suggest a substitute. Please try again.";
    throw err;
  }

  return content;
}

export async function suggestPairings(payload, { signal } = {}) {
  const content = await generateText(buildPairingMessages(payload), {
    config: {
      temperature: 0.5,
      maxOutputTokens: 250,
      abortSignal: signal,
    },
  });

  if (!content) {
    const err = new Error("Empty pairing ideas returned.");
    err.statusCode = 502;
    err.publicMessage = "Could not load pairing ideas. Please try again.";
    throw err;
  }

  return content
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 4);
}
