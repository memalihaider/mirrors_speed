import { db } from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/utils";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { sectionId: string; quizId: string } }
) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { title, description, passingScore, questions } = await req.json();

    // Verify the instructor owns the course containing this section
    const quiz = await db.quiz.findUnique({
      where: {
        id: params.quizId,
        sectionId: params.sectionId,
      },
      include: {
        section: {
          include: {
            course: true,
          },
        },
      },
    });

    if (!quiz || quiz.section.course.instructorId !== userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Delete existing questions
    await db.quizQuestion.deleteMany({
      where: {
        quizId: params.quizId,
      },
    });

    // Update the quiz with new data
    const updatedQuiz = await db.quiz.update({
      where: {
        id: params.quizId,
      },
      data: {
        title,
        description,
        passingScore,
        isPublished: true, // Keep quiz published when updated
        questions: {
          create: questions.map((question: any, index: number) => ({
            question: question.question,
            options: question.options,
            correctAnswer: question.correctAnswer,
            explanation: question.explanation,
            position: index,
          })),
        },
      },
      include: {
        questions: {
          orderBy: {
            position: "asc",
          },
        },
      },
    });

    return NextResponse.json(updatedQuiz);
  } catch (error) {
    logger.apiError("QUIZ_UPDATE", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { sectionId: string; quizId: string } }
) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Verify the instructor owns the course containing this section
    const quiz = await db.quiz.findUnique({
      where: {
        id: params.quizId,
        sectionId: params.sectionId,
      },
      include: {
        section: {
          include: {
            course: true,
          },
        },
      },
    });

    if (!quiz || quiz.section.course.instructorId !== userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Delete the quiz (questions will be deleted due to cascade)
    await db.quiz.delete({
      where: {
        id: params.quizId,
      },
    });

    return NextResponse.json({ message: "Quiz deleted" });
  } catch (error) {
    logger.apiError("QUIZ_DELETE", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { sectionId: string; quizId: string } }
) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Toggle quiz published status
    const quiz = await db.quiz.findUnique({
      where: {
        id: params.quizId,
        sectionId: params.sectionId,
      },
      include: {
        section: {
          include: {
            course: true,
          },
        },
      },
    });

    if (!quiz || quiz.section.course.instructorId !== userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const updatedQuiz = await db.quiz.update({
      where: {
        id: params.quizId,
      },
      data: {
        isPublished: !quiz.isPublished,
      },
    });

    return NextResponse.json({ message: "Quiz published" });
  } catch (error) {
    logger.apiError("QUIZ_PUBLISH", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
