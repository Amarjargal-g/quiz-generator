import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { geminiModel } from "@/lib/gemini";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { text, title, numQuestions = 5 } = await req.json();

    if (!text || text.trim().length < 50) {
      return NextResponse.json(
        { error: "Please provide at least 50 characters of text." },
        { status: 400 },
      );
    }

    const prompt = `
You are a quiz generator. Based on the following text, generate exactly ${numQuestions} multiple-choice questions.

Return ONLY a valid JSON array with this exact structure, no markdown, no explanation:
[
  {
    "question": "Question text here?",
    "options": ["Хариулт A", "Хариулт B", "Хариулт C", "Хариулт D"],
    "correctIndex": 0,
    "explanation": "Brief explanation of why this is correct."
  }
]

All option texts must be in Mongolian.

Text to generate questions from:
${text}
    `.trim();

    const result = await geminiModel.generateContent(prompt);
    const raw = result.response.text().trim();

    const jsonString = raw.replace(/```json|```/g, "").trim();
    const questions = JSON.parse(jsonString);

    // Upsert user
    const dbUser = await prisma.user.upsert({
      where: { clerkId: userId },
      update: {},
      create: {
        clerkId: userId,
        email: `${userId}@placeholder.com`,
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

    return NextResponse.json({ quiz, questions });
  } catch (error) {
    console.error("[QUIZ_ROUTE_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to generate quiz." },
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
    if (!dbUser) return NextResponse.json({ quizzes: [] });

    const quizzes = await prisma.quiz.findMany({
      where: { userId: dbUser.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        score: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ quizzes });
  } catch (error) {
    console.error("[QUIZ_GET_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to fetch quizzes." },
      { status: 500 },
    );
  }
}
