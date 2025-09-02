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

    // Get all quiz attempts for instructor's courses
    const quizAttempts = await db.quizAttempt.findMany({
      where: {
        quiz: {
          section: {
            course: {
              instructorId: userId,
              ...(courseId && { id: courseId }),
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
    });

    // Get all quizzes for instructor's courses to calculate total available quizzes per student
    const allQuizzes = await db.quiz.findMany({
      where: {
        section: {
          course: {
            instructorId: userId,
            ...(courseId && { id: courseId }),
          },
        },
        isPublished: true,
      },
      include: {
        section: {
          include: {
            course: true,
          },
        },
      },
    });

    // Group attempts by student
    const studentMap = new Map();

    // First, initialize all students who have access to quizzes
    const uniqueStudentIds = new Set(quizAttempts.map(attempt => attempt.studentId));

    for (const studentId of Array.from(uniqueStudentIds)) {
      // Try to find student in our database first
      const student = await db.student.findUnique({
        where: { userId: studentId },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      });

      studentMap.set(studentId, {
        id: studentId,
        studentName: student 
          ? `${student.firstName} ${student.lastName}` 
          : "Unknown Student",
        studentEmail: student?.email || studentId,
        userId: studentId,
        totalQuizzes: allQuizzes.length,
        attemptedQuizzes: 0,
        passedQuizzes: 0,
        totalScore: 0,
        quizAttempts: [],
        lastActivity: null,
      });
    }

    // Process quiz attempts
    for (const attempt of quizAttempts) {
      const studentId = attempt.studentId;
      const studentData = studentMap.get(studentId);
      
      if (studentData) {
        studentData.attemptedQuizzes++;
        studentData.totalScore += attempt.score;
        
        if (attempt.isPassed) {
          studentData.passedQuizzes++;
        }
        
        // Update last activity
        const activityDate = attempt.completedAt;
        if (!studentData.lastActivity || new Date(activityDate) > new Date(studentData.lastActivity)) {
          studentData.lastActivity = activityDate;
        }
        
        // Add to quiz attempts
        studentData.quizAttempts.push({
          quizId: attempt.quiz.id,
          quizTitle: attempt.quiz.title,
          sectionTitle: attempt.quiz.section.title,
          courseTitle: attempt.quiz.section.course.title,
          score: attempt.score,
          isPassed: attempt.isPassed,
          passingScore: attempt.quiz.passingScore,
          attemptedAt: attempt.completedAt,
          answers: attempt.answers as number[],
          totalQuestions: (attempt.answers as number[])?.length || 0,
        });
      }
    }

    // Convert map to array and calculate averages
    const students = Array.from(studentMap.values()).map(student => ({
      ...student,
      averageScore: student.attemptedQuizzes > 0 
        ? student.totalScore / student.attemptedQuizzes
        : 0,
      overallPassRate: student.attemptedQuizzes > 0 
        ? (student.passedQuizzes / student.attemptedQuizzes) * 100
        : 0,
    }));

    // Remove totalScore as it's not needed in the response
    students.forEach(student => {
      delete (student as any).totalScore;
    });

    // Sort by last activity (most recent first)
    students.sort((a, b) => {
      if (!a.lastActivity && !b.lastActivity) return 0;
      if (!a.lastActivity) return 1;
      if (!b.lastActivity) return -1;
      return new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime();
    });

    return NextResponse.json(students);
  } catch (error) {
    logger.apiError("STUDENT_QUIZ_ANALYTICS", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};