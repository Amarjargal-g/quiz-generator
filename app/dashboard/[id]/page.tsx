"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";

type QuizQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
};

type ArticlePayload = {
  id: string;
  title: string;
  content: string;
  summary: string;
  quiz?: {
    id: string;
    title: string;
    score: number | null;
    createdAt: string;
    questions: QuizQuestion[];
  };
};

export default function DashboardArticlePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<ArticlePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(`/api/articles/get[id]?id=${params.id}`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Failed to load article result.");
        }
        setData(json);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Failed to load article result.";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    if (params?.id) fetchData();
  }, [params?.id]);

  const questions = useMemo(
    () => (Array.isArray(data?.quiz?.questions) ? data?.quiz?.questions : []),
    [data?.quiz?.questions],
  );

  const score = useMemo(() => {
    return questions.reduce((acc, q, idx) => {
      const chosen = answers[idx];
      return chosen === q.correctIndex ? acc + 1 : acc;
    }, 0);
  }, [answers, questions]);

  const currentQuestion = questions[currentIndex];
  const isFinished = questions.length > 0 && currentIndex >= questions.length;

  if (loading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-muted-foreground shadow-sm">
        Loading result...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
        No article data found.
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-[40px] font-semibold leading-none text-black">
            <Sparkles className="h-5 w-5 text-gray-700" />
            Quick test
          </h2>
          <p className="mt-2 text-[26px] text-gray-500">
            Take a quick test about your knowledge from your content
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-500 hover:bg-gray-50"
        >
          X
        </button>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        {isFinished ? (
          <div className="space-y-3">
            <h3 className="text-2xl font-semibold text-gray-900">Quiz completed</h3>
            <p className="text-lg text-gray-600">
              You scored {score} out of {questions.length}.
            </p>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Back to dashboard
            </button>
          </div>
        ) : currentQuestion ? (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <p className="text-[36px] font-medium leading-tight text-gray-900">
                {currentQuestion.question}
              </p>
              <p className="shrink-0 text-[30px] text-gray-600">
                {currentIndex + 1} / {questions.length}
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {currentQuestion.options.map((option, optIdx) => (
                <button
                  key={`${currentIndex}-${optIdx}`}
                  type="button"
                  className="rounded-md border border-gray-200 bg-white px-4 py-2.5 text-[23px] font-medium text-gray-700 hover:bg-gray-50"
                  onClick={() => {
                    if (answers[currentIndex] !== undefined) return;
                    setAnswers((prev) => ({ ...prev, [currentIndex]: optIdx }));
                    setTimeout(() => {
                      setCurrentIndex((prev) => prev + 1);
                    }, 250);
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500">No quiz questions available.</p>
        )}
      </section>
    </div>
  );
}
