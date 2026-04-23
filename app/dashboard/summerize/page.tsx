"use client";

import { useState } from "react";

interface SummaryResult {
  summary: string;
  keyPoints: string[];
  wordCount: number;
}

export default function Summarizer() {
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [result, setResult] = useState<SummaryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const summarize = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, title }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate summary.");
      setResult(data.result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold tracking-tight text-gray-800">
          Summarize Text
        </h2>

        <div className="space-y-3">
          <input
            type="text"
            placeholder="Summary title (optional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-gray-300 focus:border-transparent"
          />

          <textarea
            placeholder="Paste your text here (minimum 50 characters)..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={7}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-gray-300 focus:border-transparent resize-none"
          />
        </div>

        {error && (
          <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-2">
            {error}
          </p>
        )}

        <button
          onClick={summarize}
          disabled={loading || !text.trim()}
          className="w-full py-3 rounded-xl bg-gray-800 hover:bg-gray-900 disabled:bg-gray-300 text-white font-semibold text-sm transition-colors"
        >
          {loading ? "Summarizing..." : "Summarize"}
        </button>
      </div>

      {result && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 space-y-2">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-800">Summary</h3>
              <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
                ~{result.wordCount} words
              </span>
            </div>
            <p className="text-gray-700 text-sm leading-relaxed">
              {result.summary}
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
            <h3 className="font-semibold text-gray-800 mb-4">Key Points</h3>
            <ul className="space-y-2">
              {result.keyPoints.map((point, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 text-sm text-gray-700"
                >
                  <span className="shrink-0 w-5 h-5 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={() => {
              setResult(null);
              setText("");
              setTitle("");
            }}
            className="w-full py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Clear & start over
          </button>
        </div>
      )}
    </div>
  );
}
