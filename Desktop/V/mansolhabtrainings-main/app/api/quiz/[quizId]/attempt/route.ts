import { db } from "@/lib/db";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/utils";

export async function POST(
  req: NextRequest,
  { params }: { params: { quizId: string } }
) {
  try {
    const { userId } = await auth();
    const user = await currentUser();

    if (!userId || !user?.emailAddresses?.[0]?.emailAddress) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const customerEmail = user.emailAddresses[0].emailAddress;
    const { answers } = await req.json();

    // Get the quiz with questions
    const quiz = await db.quiz.findUnique({
      where: {
        id: params.quizId,
        isPublished: true,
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

    // Check if student has access to this course (free section or purchased)
    if (!quiz.section.isFree) {
      const purchase = await db.purchase.findFirst({
        where: {
          courseId: quiz.section.courseId,
          customerEmail: customerEmail,
        },
      });

      if (!purchase) {
        return new NextResponse("Access denied", { status: 403 });
      }
    }

    // Check if student already attempted this quiz
    const existingAttempt = await db.quizAttempt.findUnique({
      where: {
        studentId_quizId: {
          studentId: userId,
          quizId: params.quizId,
        },
      },
    });

    if (existingAttempt) {
      return new NextResponse("Quiz already attempted", { status: 400 });
    }

    // Calculate score
    let correctAnswers = 0;
    const totalQuestions = quiz.questions.length;

    quiz.questions.forEach((question, index) => {
      if (answers[index] === question.correctAnswer) {
        correctAnswers++;
      }
    });

    const score = (correctAnswers / totalQuestions) * 100;
    const isPassed = score >= quiz.passingScore;

    // Create quiz attempt
    const attempt = await db.quizAttempt.create({
      data: {
        studentId: userId,
        quizId: params.quizId,
        answers,
        score,
        isPassed,
      },
    });

    // Return results with correct answers for review
    const results = {
      attempt,
      results: quiz.questions.map((question, index) => ({
        question: question.question,
        options: question.options,
        correctAnswer: question.correctAnswer,
        studentAnswer: answers[index],
        isCorrect: answers[index] === question.correctAnswer,
        explanation: question.explanation,
      })),
      totalQuestions,
      correctAnswers,
      score,
      isPassed,
      passingScore: quiz.passingScore,
    };

    return NextResponse.json(results);
  } catch (error) {
    logger.apiError("QUIZ_ATTEMPT", error);
     return NextResponse.json({ error: "Failed to submit quiz attempt" }, { status: 500 });
  }
};

export const GET = async (
  req: NextRequest,
  { params }: { params: { quizId: string } }
) => {
  try {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Get student's attempt for this quiz
    const attempt = await db.quizAttempt.findUnique({
      where: {
        studentId_quizId: {
          studentId: userId,
          quizId: params.quizId,
        },
      },
      include: {
        quiz: {
          include: {
            questions: {
              orderBy: {
                position: "asc",
              },
            },
          },
        },
      },
    });

    if (!attempt) {
      return new NextResponse("No attempt found", { status: 404 });
    }

    // Return results with correct answers for review
    const results = {
      attempt,
      results: attempt.quiz.questions.map((question, index) => ({
        question: question.question,
        options: question.options,
        correctAnswer: question.correctAnswer,
        studentAnswer: (attempt.answers as number[])[index],
        isCorrect: (attempt.answers as number[])[index] === question.correctAnswer,
        explanation: question.explanation,
      })),
      totalQuestions: attempt.quiz.questions.length,
      correctAnswers: attempt.quiz.questions.filter((question, index) => 
        (attempt.answers as number[])[index] === question.correctAnswer
      ).length,
      score: attempt.score,
      isPassed: attempt.isPassed,
      passingScore: attempt.quiz.passingScore,
    };

    return NextResponse.json(results);
  } catch (error) {
    logger.apiError("QUIZ_ATTEMPT_GET", error);
     return NextResponse.json({ error: "Failed to fetch quiz attempt" }, { status: 500 });
  }
};