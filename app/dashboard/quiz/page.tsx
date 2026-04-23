"use client";

import { useEffect, useState } from "react";

type QuizItem = {
  id: string;
  title: string;
  score: number | null;
  createdAt: string;
};

export default function QuizPage() {
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadQuizzes = async () => {
      try {
        const res = await fetch("/api/quiz");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load quizzes.");
        setQuizzes(Array.isArray(data.quizzes) ? data.quizzes : []);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Failed to load quizzes.";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    loadQuizzes();
  }, []);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Quiz History</h1>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading quizzes...</p>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {!loading && !error && quizzes.length === 0 ? (
        <div className="rounded-xl border bg-white p-4 text-sm text-gray-600">
          No quizzes yet. Generate one from the dashboard.
        </div>
      ) : null}

      <div className="space-y-3">
        {quizzes.map((quiz) => (
          <div
            key={quiz.id}
            className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
          >
            <p className="font-medium">{quiz.title}</p>
            <p className="mt-1 text-sm text-gray-500">
              Score: {quiz.score ?? "Not attempted"}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              {new Date(quiz.createdAt).toLocaleDateString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
