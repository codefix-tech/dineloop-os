import { z } from "zod";
import { env } from "@/lib/env";

export interface ExtractedMenuItem {
  category: string;
  name: string;
  description: string;
  priceRupees: number;
  isVeg: boolean;
}

const rawItemSchema = z.object({
  category: z.string().trim().min(1).max(60).catch("Specials"),
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(240).optional().default(""),
  priceRupees: z.coerce.number().finite().positive().max(100_000),
  isVeg: z.boolean().optional().default(true),
});

const EXTRACTION_PROMPT = `You are a restaurant menu digitizer. Extract every dish and beverage from the uploaded menu image or PDF.

Return ONLY a valid JSON array (no markdown, no explanation) where each element has:
- "category": string (e.g., "Starters", "Main Course", "Breads", "Beverages", "Desserts"; max 60 chars)
- "name": string (exact dish name; max 100 chars)
- "description": string (if a description is printed on the menu, use/clean it; if missing, write a concise appetizing 8-16 word description based on the dish name; max 240 chars)
- "priceRupees": number (numeric price in INR without currency symbol, e.g., 240).
- IMPORTANT FOR SIZE/PORTION COLUMNS (e.g., S / M / B / L, S / M / L, Half / Full, Regular / Large, 250ml / 500ml): create a SEPARATE item for EACH size that has a price, appending the size in parentheses to "name", e.g. "Strawberry Lassi (S)" (120), "Strawberry Lassi (M)" (140), "Strawberry Lassi (B)" (170), "Strawberry Lassi (L)" (200).
- "isVeg": boolean (true for vegetarian dishes, breads, desserts, beverages; false for chicken, mutton, fish, prawn, seafood, egg/meat dishes)

Skip headers, phone numbers, addresses, GST notes, or items without a valid positive numeric price.`;

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBracket = trimmed.indexOf("[");
  const lastBracket = trimmed.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    return trimmed.slice(firstBracket, lastBracket + 1);
  }
  return trimmed;
}

/**
 * Parses and validates AI-returned JSON text into sanitized ExtractedMenuItem rows.
 */
export function parseExtractedMenuJson(rawText: string): ExtractedMenuItem[] {
  const jsonText = extractJsonText(rawText);
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(jsonText);
  } catch {
    throw new Error("Could not parse AI menu response as JSON.");
  }

  const candidateList = Array.isArray(parsedJson)
    ? parsedJson
    : parsedJson && typeof parsedJson === "object" && Array.isArray((parsedJson as { items?: unknown }).items)
      ? (parsedJson as { items: unknown[] }).items
      : null;

  if (!candidateList) {
    throw new Error("AI response did not contain a menu item list.");
  }

  const items: ExtractedMenuItem[] = [];
  for (const entry of candidateList) {
    const result = rawItemSchema.safeParse(entry);
    if (!result.success) continue;
    items.push({
      category: result.data.category,
      name: result.data.name,
      description: result.data.description || `Freshly prepared ${result.data.name}.`,
      priceRupees: Math.round(result.data.priceRupees * 100) / 100,
      isVeg: result.data.isVeg,
    });
    if (items.length >= 250) break;
  }

  return items;
}

const GEMINI_VISION_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
  "gemini-3.5-flash-lite",
];

async function extractWithGemini(base64: string, mimeType: string): Promise<string> {
  let lastError = "Gemini extraction failed.";

  for (const model of GEMINI_VISION_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY!)}`;
      const res = await fetch(endpoint, {
        method: "POST",
        signal: AbortSignal.timeout(25_000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: EXTRACTION_PROMPT },
                {
                  inlineData: {
                    mimeType,
                    data: base64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 8192,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        lastError = `Gemini (${model}) failed (${res.status}): ${errText.slice(0, 200)}`;
        if (
          res.status === 404 ||
          res.status === 429 ||
          res.status >= 500
        ) {
          continue;
        }
        throw new Error(lastError);
      }

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
      lastError = `Gemini (${model}) returned an empty response.`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Gemini request timed out.";
    }
  }

  throw new Error(lastError);
}

const GROQ_PREFERRED_VISION_MODELS = [
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "meta-llama/llama-4-maverick-17b-128e-instruct",
  "llama-3.2-90b-vision-preview",
  "llama-3.2-11b-vision-preview",
];

async function getAvailableGroqVisionModels(): Promise<string[]> {
  try {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      signal: AbortSignal.timeout(6_000),
      headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` },
    });
    if (!res.ok) return GROQ_PREFERRED_VISION_MODELS;
    const data = (await res.json()) as { data?: Array<{ id?: string }> };
    const availableIds = new Set(
      (data.data ?? []).map((m) => m.id).filter((id): id is string => Boolean(id))
    );

    const prioritized = GROQ_PREFERRED_VISION_MODELS.filter((id) => availableIds.has(id));
    const otherVision = Array.from(availableIds).filter(
      (id) =>
        !prioritized.includes(id) &&
        /(vision|llama-4|pixtral|llava)/i.test(id)
    );
    return [...prioritized, ...otherVision];
  } catch {
    return GROQ_PREFERRED_VISION_MODELS;
  }
}

async function extractWithGroq(base64: string, mimeType: string): Promise<string> {
  const models = await getAvailableGroqVisionModels();
  if (models.length === 0) {
    throw new Error(
      "Your Groq API key does not have a vision model enabled. Please add GEMINI_API_KEY in Vercel environment variables (supports both Menu Photos and PDFs)."
    );
  }

  let lastError = "Groq vision extraction failed.";
  for (const model of models) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(20_000),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 4096,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: EXTRACTION_PROMPT },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${base64}`,
                },
              },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      lastError = `Groq vision (${model}) failed (${res.status}): ${errText.slice(0, 200)}`;
      if (res.status === 404 || res.status === 400) {
        continue;
      }
      throw new Error(lastError);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content;
    if (text) return text;
  }

  throw new Error(lastError);
}

/**
 * Extracts structured dishes from a menu image or PDF using Gemini (images + PDF)
 * with Groq Vision fallback for images when GEMINI_API_KEY is not configured.
 */
export async function extractMenuFromFile(params: {
  base64: string;
  mimeType: string;
}): Promise<{ items: ExtractedMenuItem[]; provider: "gemini" | "groq" }> {
  const { base64, mimeType } = params;

  let geminiErr: Error | null = null;
  if (env.GEMINI_API_KEY) {
    try {
      const raw = await extractWithGemini(base64, mimeType);
      const items = parseExtractedMenuJson(raw);
      return { items, provider: "gemini" };
    } catch (err) {
      geminiErr = err instanceof Error ? err : new Error("Gemini extraction failed.");
    }
  }

  if (mimeType === "application/pdf") {
    if (geminiErr) throw geminiErr;
    throw new Error(
      "PDF menu import requires GEMINI_API_KEY to be configured. Please upload a PNG, JPG, or WebP photo/screenshot of your menu instead."
    );
  }

  if (env.GROQ_API_KEY) {
    const raw = await extractWithGroq(base64, mimeType);
    const items = parseExtractedMenuJson(raw);
    return { items, provider: "groq" };
  }

  if (geminiErr) throw geminiErr;
  throw new Error("AI menu extraction is not configured. Please add GEMINI_API_KEY or GROQ_API_KEY.");
}
