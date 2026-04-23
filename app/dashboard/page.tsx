"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { FileText, LoaderCircle, Sparkles } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Page() {
  const [body, setBody] = useState({ title: "", content: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setBody((prev) => ({ ...prev, [name]: value }));
  };

  const isDisabled = !body.title.trim() || !body.content.trim() || isLoading;

  const handleGenerate = async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: body.content, title: body.title }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Generation failed.");

      const articleId = String(data.summary.id);
      router.push(`/dashboard/${articleId}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="rounded-xl border border-gray-200 bg-[#f9f9f9] p-6 shadow-sm">
        <div className="space-y-2">
          <h2 className="flex items-center gap-2 text-4xl font-semibold leading-none text-black">
            <Sparkles className="h-5 w-5 text-gray-700" />
            Article Quiz Generator
          </h2>
          <p className="max-w-2xl text-[15px] leading-snug text-gray-500">
            Paste your article below to generate a summarize and quiz question.
            Your articles will saved in the sidebar for future reference.
          </p>
        </div>

        <div className="mt-6 space-y-5">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-600">
              <FileText className="h-4 w-4" /> Article Title
            </label>
            <Input
              placeholder="Enter a title for your article..."
              name="title"
              value={body.title}
              onChange={handleInputChange}
              className="h-11 rounded-md border-gray-300 bg-white text-sm"
            />
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-600">
              <FileText className="h-4 w-4" /> Article Content
            </label>
            <Textarea
              placeholder="Paste your article content here..."
              className="min-h-36 rounded-md border-gray-300 bg-white text-sm"
              name="content"
              value={body.content}
              onChange={handleInputChange}
            />
          </div>
        </div>

        {error && (
          <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-2">
            {error}
          </p>
        )}

        <div className="mt-3 flex justify-end">
          <Button
            onClick={handleGenerate}
            disabled={isDisabled}
            className="h-11 gap-2 rounded-lg bg-gray-800 px-5 font-medium text-white hover:bg-gray-900 disabled:bg-gray-300 disabled:text-white"
          >
            {isLoading ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {isLoading ? "Generating..." : "Generate summary"}
          </Button>
        </div>
      </div>
    </div>
  );
}
