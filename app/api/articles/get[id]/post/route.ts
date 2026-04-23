import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { geminiModel } from "@/lib/gemini";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  console.log("User id:", userId);

  const { title, content } = await req.json();
  if (!title || !content) {
    return NextResponse.json(
      { message: "All fields are required!" },
      { status: 400 },
    );
  }
  console.log("title:", title, "content:", content);

  try {
    const summaryPrompt = `Please provide a concise summary of the following article: ${content}`;
    const quizPrompt = `Generate 5 multiple choice questions based on this article: ${content}
Return ONLY a valid JSON array:
[
  {
    "question": "Question text here",
    "options": ["Хариулт 1", "Хариулт 2", "Хариулт 3", "Хариулт 4"],
    "correctIndex": 0,
    "explanation": "Brief explanation of why this is correct."
  }
]
All option texts must be in Mongolian.`;

    const [summaryRes, quizRes] = await Promise.all([
      geminiModel.generateContent(summaryPrompt),
      geminiModel.generateContent(quizPrompt),
    ]);

    const summary = summaryRes.response.text().trim();
    const quizRaw = quizRes.response.text().trim();

    console.log("summary:", summary);
    console.log("quiz raw:", quizRaw);

    let quizzes: {
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }[] = [];
    try {
      const cleaned = quizRaw.replace(/```json|```/g, "").trim();
      quizzes = JSON.parse(cleaned);
    } catch (parseError) {
      console.error("Quiz JSON parse failed:", parseError);
    }

    const dbUser = await prisma.user.upsert({
      where: { clerkId: userId },
      update: {},
      create: {
        clerkId: userId,
        email: `${userId}@placeholder.com`,
      },
    });

    const summaryRow = await prisma.summary.create({
      data: {
        userId: dbUser.id,
        title,
        inputText: content,
        summary,
      },
    });

    const quizRow = await prisma.quiz.create({
      data: {
        userId: dbUser.id,
        title,
        inputText: content,
        questions: quizzes.slice(0, 5),
      },
    });

    return NextResponse.json({
      id: summaryRow.id,
      summary: summaryRow.summary,
      quizzes: quizRow.questions,
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: `${error}` }, { status: 500 });
  }
}
