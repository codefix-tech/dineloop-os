"use client";

import { useState } from "react";
import { Bot, Send } from "lucide-react";

const SAMPLE_PROMPTS = [
  "Strong cold coffee options?",
  "Veg snacks kya hai?",
];

export function AiMenuAssistant({ restaurantSlug }: { restaurantSlug: string }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function ask(text: string) {
    const trimmed = text.trim();
    if (trimmed.length < 2) return;
    setLoading(true);
    setAnswer(null);
    try {
      const res = await fetch("/api/public/ai-menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantSlug, question: trimmed }),
      });
      const data = await res.json();
      setAnswer(res.ok ? data.answer : data.error || "Could not fetch recommendation.");
    } catch {
      setAnswer("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex items-center gap-2 text-slate-900">
        <Bot className="h-4 w-4 shrink-0 text-emerald-800" />
        <h2 className="text-sm font-bold">Ask Menu AI (English / Hinglish)</h2>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {SAMPLE_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              setQuestion(p);
              void ask(p);
            }}
            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
          >
            {p}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(question);
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about spice, veg, or coffee..."
          className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-base outline-none focus:border-emerald-700 sm:text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-900 px-3.5 py-2 text-white transition hover:bg-emerald-800 disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      {loading && <p className="mt-3 text-xs text-slate-500">Checking menu...</p>}
      {answer && (
        <p className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2.5 text-xs leading-relaxed text-slate-800">
          {answer}
        </p>
      )}
    </div>
  );
}
