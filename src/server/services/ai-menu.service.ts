import { db } from "@/server/db";
import { env } from "@/lib/env";
import { formatPaiseToInr } from "@/lib/currency";
import { logger } from "@/lib/logger";

export interface MenuItemContext {
  name: string;
  category: string;
  description: string | null;
  pricePaise: number;
  isVeg: boolean;
}

export function findMatchingMenuItems(
  items: MenuItemContext[],
  question: string,
): MenuItemContext[] {
  const q = question.toLowerCase();
  const vegOnly = q.includes("veg") && !q.includes("non-veg") && !q.includes("non veg");
  const tokens = q
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !["what", "have", "your", "with", "menu", "veg", "hai", "kya"].includes(t));

  const pool = vegOnly ? items.filter((i) => i.isVeg) : items;
  if (tokens.length === 0) return pool.slice(0, 3);

  const scored = pool
    .map((item) => {
      const hay = `${item.name} ${item.category} ${item.description ?? ""}`.toLowerCase();
      const score = tokens.reduce((acc, tok) => (hay.includes(tok) ? acc + 1 : acc), 0);
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((s) => s.item).slice(0, 3);
}

export async function answerMenuQuestion(params: {
  restaurantSlug: string;
  question: string;
}): Promise<{ answer: string; mode: "gemini" | "fallback" }> {
  const restaurant = await db.restaurant.findFirst({
    where: { slug: params.restaurantSlug, isActive: true },
    include: {
      menuItems: {
        where: { isAvailable: true },
        orderBy: [{ category: "asc" }, { name: "asc" }],
      },
    },
  });

  if (!restaurant) {
    throw new Error("Restaurant not found");
  }

  if (restaurant.menuItems.length === 0) {
    return {
      answer: `${restaurant.name} hasn't published available menu items yet. Please ask your server!`,
      mode: "fallback",
    };
  }

  if (env.GEMINI_API_KEY) {
    try {
      const menuText = restaurant.menuItems
        .map(
          (m) =>
            `- [${m.isVeg ? "Veg" : "Non-Veg"}] ${m.name} (${m.category}) - ${formatPaiseToInr(m.pricePaise)}${m.description ? `: ${m.description}` : ""}`,
        )
        .join("\n");

      const prompt = [
        `You are a friendly cafe assistant for "${restaurant.name}".`,
        "Answer the guest's question in natural English or Hinglish (matching their tone) in at most 3 short sentences.",
        "ONLY recommend dishes listed in the menu below. Never invent items or prices.",
        "",
        "MENU:",
        menuText,
        "",
        `GUEST QUESTION: ${params.question}`,
      ].join("\n");

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
        {
          method: "POST",
          signal: AbortSignal.timeout(10_000),
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 180 },
          }),
        },
      );

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return { answer: text, mode: "gemini" };
        }
      }
    } catch (err) {
      logger.warn({ err }, "Gemini menu assistant failed; falling back to keyword matcher");
    }
  }

  const matches = findMatchingMenuItems(restaurant.menuItems, params.question);
  if (matches.length === 0) {
    const popular = restaurant.menuItems
      .slice(0, 3)
      .map((m) => `${m.name} (${formatPaiseToInr(m.pricePaise)})`)
      .join(", ");
    return {
      answer: `We couldn't find an exact match for that on ${restaurant.name}'s menu. Currently available: ${popular}.`,
      mode: "fallback",
    };
  }

  const formatted = matches
    .map((m) => `${m.name} (${formatPaiseToInr(m.pricePaise)})`)
    .join(", ");

  return {
    answer: `You might enjoy: ${formatted}. Tap any item below or ask our staff for customizations!`,
    mode: "fallback",
  };
}
