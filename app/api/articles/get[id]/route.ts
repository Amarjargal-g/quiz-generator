import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Missing article id" },
        { status: 400 },
      );
    }

    const dbUser = await prisma.user.findUnique({ where: { clerkId: userId } });
    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const summary = await prisma.summary.findFirst({
      where: { id, userId: dbUser.id },
    });

    if (!summary) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    const quiz = await prisma.quiz.findFirst({
      where: {
        userId: dbUser.id,
        inputText: summary.inputText,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        title: true,
        questions: true,
        score: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      id: summary.id,
      title: summary.title,
      content: summary.inputText,
      summary: summary.summary,
      quiz,
    });
  } catch (error) {
    console.error("Database Error:", error);
    return NextResponse.json(
      { error_message: "Internal Server Error" },
      { status: 500 },
    );
  }
}
