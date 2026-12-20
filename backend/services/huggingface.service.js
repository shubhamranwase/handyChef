import { InferenceClient } from "@huggingface/inference";
import { env } from "../config/env.js";
import {
  buildDishesMessages,
  buildPairingMessages,
  buildRecipeMessages,
  buildSwapMessages,
} from "../utils/prompts.js";

function getClient() {
  if (!env.hfApiKey) {
    const err = new Error("HF_API_KEY is not configured on the server.");
    err.statusCode = 500;
    err.publicMessage =
      "Server API key is missing. Set HF_API_KEY in backend/.env.";
    throw err;
  }
  return new InferenceClient(env.hfApiKey);
}

function mapInferenceError(err) {
  const status = err?.httpResponse?.status;
  if (status === 401 || status === 403) {
    const mapped = new Error(err.message);
    mapped.statusCode = 502;
    mapped.publicMessage =
      "Hugging Face rejected the server API key. Check HF_API_KEY in backend/.env.";
    return mapped;
  }
  if (status === 402) {
    const mapped = new Error(err.message);
    mapped.statusCode = 402;
    mapped.publicMessage =
      "Hugging Face inference credits are exhausted. Add credits or switch to another provider.";
    return mapped;
  }
  if (status === 429) {
    const mapped = new Error(err.message);
    mapped.statusCode = 429;
    mapped.publicMessage =
      "Rate limit reached on the model provider. Wait a moment and try again.";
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
  if (!Array.isArray(parsed?.dishes) || parsed.dishes.length === 0) {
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

async function completeMessages(messages, { maxTokens = 600, temperature, signal } = {}) {
  const client = getClient();
  try {
    const response = await client.chatCompletion(
      {
        model: env.hfModel,
        messages,
        max_tokens: maxTokens,
        ...(temperature !== undefined ? { temperature } : {}),
      },
      { signal }
    );
    return response?.choices?.[0]?.message?.content?.trim() || "";
  } catch (err) {
    throw mapInferenceError(err);
  }
}

export async function suggestDishes(payload, { signal } = {}) {
  const content = await completeMessages(buildDishesMessages(payload), {
    maxTokens: 600,
    temperature: 0.5,
    signal,
  });

  if (!content) {
    const err = new Error("Empty dish suggestions from Hugging Face.");
    err.statusCode = 502;
    err.publicMessage = "Could not generate dish ideas. Please try again.";
    throw err;
  }

  try {
    return parseDishesJson(content);
  } catch (err) {
    const parseErr = new Error(err.message);
    parseErr.statusCode = 502;
    parseErr.publicMessage =
      "Model returned an unexpected format for dish ideas. Please retry.";
    throw parseErr;
  }
}

export async function generateRecipeMarkdown(payload, { signal } = {}) {
  const content = await completeMessages(buildRecipeMessages(payload), {
    maxTokens: 1100,
    signal,
  });

  if (!content) {
    const err = new Error("Empty completion returned by Hugging Face.");
    err.statusCode = 502;
    err.publicMessage = "Model returned an empty recipe. Please try again.";
    throw err;
  }

  return content;
}

export async function* streamRecipeMarkdown(payload, { signal } = {}) {
  const client = getClient();
  try {
    const stream = client.chatCompletionStream(
      {
        model: env.hfModel,
        messages: buildRecipeMessages(payload),
        max_tokens: 1100,
      },
      { signal }
    );

    for await (const chunk of stream) {
      const token = chunk?.choices?.[0]?.delta?.content;
      if (token) {
        yield token;
      }
    }
  } catch (err) {
    throw mapInferenceError(err);
  }
}

export async function suggestSwap(payload, { signal } = {}) {
  const content = await completeMessages(buildSwapMessages(payload), {
    maxTokens: 180,
    temperature: 0.4,
    signal,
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
  const content = await completeMessages(buildPairingMessages(payload), {
    maxTokens: 250,
    temperature: 0.5,
    signal,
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
