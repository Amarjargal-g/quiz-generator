import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { geminiModel } from "@/lib/gemini";
import { prisma } from "@/lib/prisma";

function buildMockSummary(text: string) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  const sentences = cleaned
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const summary = sentences.slice(0, 3).join(". ") + (sentences.length ? "." : "");

  const keyPoints =
    sentences.slice(0, 5).map((s) => s.slice(0, 110)) ||
    ["Main idea from the article."];

  while (keyPoints.length < 5) {
    keyPoints.push(`Additional key point ${keyPoints.length + 1}.`);
  }

  return {
    summary: summary || cleaned.slice(0, 240),
    keyPoints,
    wordCount: cleaned.split(" ").filter(Boolean).length,
  };
}

function buildMockQuestions(text: string) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  const base = cleaned.slice(0, 80) || "the article";

  return Array.from({ length: 5 }).map((_, idx) => {
    const questionNumber = idx + 1;
    return {
      question: `Which statement best matches key idea ${questionNumber} from ${base}?`,
      options: [
        `Үндсэн санаа ${questionNumber} зөв байна`,
        `Үндсэн санаа ${questionNumber} хамааралгүй байна`,
        `Үндсэн санаа ${questionNumber} зөрчилтэй байна`,
        `Үндсэн санаа ${questionNumber} хэсэгчлэн зөв байна`,
      ],
      correctIndex: 0,
      explanation: `Option A reflects the intended key point for item ${questionNumber}.`,
    };
  });
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { text, title } = await req.json();

    if (!text || text.trim().length < 50) {
      return NextResponse.json(
        { error: "Please provide at least 50 characters of text." },
        { status: 400 },
      );
    }

    const useMockAI = process.env.USE_MOCK_AI === "true";

    let parsed: { summary: string; keyPoints: string[]; wordCount: number };
    let questions: {
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }[];

    if (useMockAI) {
      parsed = buildMockSummary(text);
      questions = buildMockQuestions(text);
    } else {
      const summaryPrompt = `
You are an expert summarizer. Summarize the following text clearly and concisely.

Return ONLY a valid JSON object with this structure, no markdown:
{
  "summary": "A concise paragraph summary of the text.",
  "keyPoints": ["Key point 1", "Key point 2", "Key point 3", "Key point 4", "Key point 5"],
  "wordCount": 120
}

Text to summarize:
${text}
    `.trim();

      const quizPrompt = `
You are a quiz generator. Based on the following text, generate exactly 5 multiple-choice questions.

Return ONLY a valid JSON array with this exact structure, no markdown, no explanation:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "explanation": "Brief explanation of why this is correct."
  }
]

Rules:
- Exactly 5 questions.
- Exactly 4 options per question.
- correctIndex must be between 0 and 3.
- All option texts must be in Mongolian.

Text to generate questions from:
${text}
    `.trim();

      const [summaryResult, quizResult] = await Promise.all([
        geminiModel.generateContent(summaryPrompt),
        geminiModel.generateContent(quizPrompt),
      ]);

      const summaryRaw = summaryResult.response.text().trim();
      const summaryJsonString = summaryRaw.replace(/```json|```/g, "").trim();
      parsed = JSON.parse(summaryJsonString);

      const quizRaw = quizResult.response.text().trim();
      const quizJsonString = quizRaw.replace(/```json|```/g, "").trim();
      questions = JSON.parse(quizJsonString);
      if (!Array.isArray(questions)) questions = [];

      questions = questions
        .slice(0, 5)
        .filter(
          (q: any) =>
            typeof q?.question === "string" &&
            Array.isArray(q?.options) &&
            q.options.length === 4 &&
            Number.isInteger(q?.correctIndex) &&
            q.correctIndex >= 0 &&
            q.correctIndex <= 3,
        );
    }

    // Upsert user
    const dbUser = await prisma.user.upsert({
      where: { clerkId: userId },
      update: {},
      create: {
        clerkId: userId,
        email: `${userId}@placeholder.com`,
      },
    });

    const summary = await prisma.summary.create({
      data: {
        userId: dbUser.id,
        title: title || "Untitled Summary",
        inputText: text,
        summary: parsed.summary,
      },
    });

    const quiz = await prisma.quiz.create({
      data: {
        userId: dbUser.id,
        title: title || "Untitled Quiz",
        inputText: text,
        questions,
      },
    });

    return NextResponse.json({ summary, quiz, result: parsed, questions });
  } catch (error) {
    console.error("[SUMMARIZE_ROUTE_ERROR]", error);
    const rawMessage =
      error instanceof Error ? error.message : "Failed to generate summary.";
    const isQuotaError =
      rawMessage.includes("429 Too Many Requests") ||
      rawMessage.toLowerCase().includes("quota exceeded");

    if (isQuotaError) {
      const retryMatch = rawMessage.match(/retryDelay":"(\d+)s"/);
      const retryInSeconds = retryMatch ? Number(retryMatch[1]) : null;
      const retryHint = retryInSeconds
        ? ` Please retry in about ${retryInSeconds} seconds.`
        : "";

      return NextResponse.json(
        {
          error:
            "Gemini API quota exceeded for your current key/project. Check billing/limits in Google AI Studio." +
            retryHint,
        },
        { status: 429 },
      );
    }

    return NextResponse.json(
      { error: rawMessage },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await prisma.user.findUnique({ where: { clerkId: userId } });
    if (!dbUser) return NextResponse.json({ summaries: [] });

    const summaries = await prisma.summary.findMany({
      where: { userId: dbUser.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        summary: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ summaries });
  } catch (error) {
    console.error("[SUMMARY_GET_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to fetch summaries." },
      { status: 500 },
    );
  }
}
