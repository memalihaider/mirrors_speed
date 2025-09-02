import { db } from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Get recent quiz attempts for instructor's courses
    const recentAttempts = await db.quizAttempt.findMany({
      where: {
        quiz: {
          section: {
            course: {
              instructorId: userId,
            },
          },
        },
      },
      include: {
        quiz: {
          include: {
            section: {
              include: {
                course: true,
              },
            },
          },
        },
      },
      orderBy: {
        completedAt: "desc",
      },
      take: 50, // Get last 50 attempts
    });

    // Transform to notification format
    const notifications = await Promise.all(
      recentAttempts.map(async (attempt) => {
        // Try to find student in our database first
        const student = await db.student.findUnique({
          where: { userId: attempt.studentId },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        });

        return {
          id: attempt.id,
          studentName: student 
            ? `${student.firstName} ${student.lastName}` 
            : "Unknown Student",
          studentEmail: student?.email || attempt.studentId,
          quizTitle: attempt.quiz.title,
          courseTitle: attempt.quiz.section.course.title,
          sectionTitle: attempt.quiz.section.title,
          score: attempt.score,
          isPassed: attempt.isPassed,
          completedAt: attempt.completedAt.toISOString(),
          isRead: false, // In a real app, you'd track this in the database
        };
      })
    );

    return NextResponse.json(notifications);
  } catch (error) {
    logger.apiError("QUIZ_NOTIFICATIONS", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};