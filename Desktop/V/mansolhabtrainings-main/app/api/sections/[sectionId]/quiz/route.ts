import { db } from "@/lib/db";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/utils";

export async function POST(
  req: NextRequest,
  { params }: { params: { sectionId: string } }
) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { title, description, passingScore, questions } = await req.json();

    // Verify the instructor owns the course containing this section
    const section = await db.section.findUnique({
      where: {
        id: params.sectionId,
      },
      include: {
        course: true,
      },
    });

    if (!section || section.course.instructorId !== userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Create the quiz
    const quiz = await db.quiz.create({
      data: {
        title,
        description,
        passingScore,
        isPublished: true, // Auto-publish the quiz when created
        sectionId: params.sectionId,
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
        questions: true,
      },
    });

    return NextResponse.json(quiz);
  } catch (error) {
    logger.apiError("QUIZ_CREATE", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: { sectionId: string } }
) {
  try {
    const { userId } = await auth();
    const user = await currentUser();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Get quiz for this section
    const quiz = await db.quiz.findFirst({
      where: {
        sectionId: params.sectionId,
      },
      include: {
        questions: {
          orderBy: {
            position: "asc",
          },
        },
        section: {
          include: {
            course: true,
          },
        },
      },
    });

    if (!quiz) {
      return new NextResponse("Quiz not found", { status: 404 });
    }

    // Check if user is the instructor or has access to the course
    const isInstructor = quiz.section.course.instructorId === userId;
    
    let hasAccess = isInstructor;
    
    // If not instructor, check if student has purchased the course or section is free
    if (!isInstructor) {
      if (quiz.section.isFree) {
        hasAccess = true;
      } else {
        // Check if student has purchased the course
        const customerEmail = user?.emailAddresses?.[0]?.emailAddress;
        if (customerEmail) {
          const purchase = await db.purchase.findFirst({
            where: {
              courseId: quiz.section.courseId,
              customerEmail: customerEmail,
            },
          });
          hasAccess = !!purchase;
        }
      }
    }

    if (!hasAccess) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    return NextResponse.json(quiz);
  } catch (error) {
    logger.apiError("QUIZ_GET", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}