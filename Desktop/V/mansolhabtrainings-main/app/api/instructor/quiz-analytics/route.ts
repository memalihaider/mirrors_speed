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

    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get("courseId");
    const studentId = searchParams.get("studentId");

    // Get all courses owned by the instructor
    const courses = await db.course.findMany({
      where: {
        instructorId: userId,
      },
      include: {
        sections: {
          include: {
            quizzes: {
              include: {
                questions: true,
                attempts: {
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
                },
              },
            },
          },
        },
      },
    });

    // Get quiz analytics data
    const quizAnalytics = [];

    for (const course of courses) {
      if (courseId && course.id !== courseId) continue;

      for (const section of course.sections) {
        for (const quiz of section.quizzes) {
          const attempts = quiz.attempts.filter(attempt => 
            !studentId || attempt.studentId === studentId
          );

          const totalAttempts = attempts.length;
          const passedAttempts = attempts.filter(attempt => attempt.isPassed).length;
          const averageScore = totalAttempts > 0 
            ? attempts.reduce((sum, attempt) => sum + attempt.score, 0) / totalAttempts 
            : 0;

          // Get student details for each attempt
          const attemptsWithStudents = await Promise.all(
            attempts.map(async (attempt) => {
              // Try to find student in our database first
              const student = await db.student.findUnique({
                where: { userId: attempt.studentId },
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  class: true,
                  section: true,
                },
              });

              return {
                ...attempt,
                student: student || {
                  id: attempt.studentId,
                  firstName: "Unknown",
                  lastName: "Student",
                  email: attempt.studentId,
                  class: null,
                  section: null,
                },
              };
            })
          );

          quizAnalytics.push({
            quiz: {
              id: quiz.id,
              title: quiz.title,
              description: quiz.description,
              passingScore: quiz.passingScore,
              isPublished: quiz.isPublished,
              questionsCount: quiz.questions.length,
            },
            section: {
              id: section.id,
              title: section.title,
            },
            course: {
              id: course.id,
              title: course.title,
            },
            stats: {
              totalAttempts,
              passedAttempts,
              failedAttempts: totalAttempts - passedAttempts,
              passRate: totalAttempts > 0 ? (passedAttempts / totalAttempts) * 100 : 0,
              averageScore: Math.round(averageScore * 10) / 10,
            },
            attempts: attemptsWithStudents.map(attempt => ({
              id: attempt.id,
              studentId: attempt.studentId,
              student: attempt.student,
              score: attempt.score,
              isPassed: attempt.isPassed,
              answers: attempt.answers,
              completedAt: attempt.completedAt,
            })),
          });
        }
      }
    }

    // Sort by most recent attempts
    quizAnalytics.sort((a, b) => {
      const aLatest = a.attempts.length > 0 
        ? new Date(Math.max(...a.attempts.map(att => new Date(att.completedAt).getTime())))
        : new Date(0);
      const bLatest = b.attempts.length > 0 
        ? new Date(Math.max(...b.attempts.map(att => new Date(att.completedAt).getTime())))
        : new Date(0);
      return bLatest.getTime() - aLatest.getTime();
    });

    return NextResponse.json(quizAnalytics);
  } catch (error) {
    logger.apiError("QUIZ_ANALYTICS", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};