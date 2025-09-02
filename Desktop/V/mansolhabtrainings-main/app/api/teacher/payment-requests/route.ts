import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { optimizedDbOperation } from "@/lib/db-utils";
import { logger } from "@/lib/utils";

export const GET = async (req: NextRequest) => {
  return optimizedDbOperation(async () => {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Get current user to access email
    const user = await currentUser();
    const userEmail = user?.emailAddresses?.[0]?.emailAddress;

    if (!userEmail) {
      return new NextResponse("User email not found", { status: 400 });
    }

    // Check if user is an authorized teacher
    const teacher = await db.teacher.findFirst({
      where: {
        email: userEmail,
        isActive: true,
      },
    });

    if (!teacher) {
      return new NextResponse("Not authorized as teacher", { status: 403 });
    }

    // Get payment requests for courses created by this teacher only
    const paymentRequests = await db.manualPaymentRequest.findMany({
      where: {
        course: {
          instructorId: userId, // Teacher's courses are stored with their userId as instructorId
        },
      },
      include: {
        course: {
          select: {
            title: true,
            price: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Get student progress for each request
    const requestsWithProgress = await Promise.all(
      paymentRequests.map(async (request) => {
        let studentProgress = null;

        // Only get progress if the request is approved
        if (request.status === "approved") {
          try {
            // Get student record
            const student = await db.student.findUnique({
              where: { email: request.studentEmail },
            });

            if (student) {
              // Get course sections
              const sections = await db.section.findMany({
                where: { courseId: request.courseId },
                orderBy: { position: "asc" },
              });

              // Get student progress for each section
              const sectionProgress = await Promise.all(
                sections.map(async (section) => {
                  const progress = await db.progress.findUnique({
                    where: {
                      studentId_sectionId: {
                        studentId: student.id,
                        sectionId: section.id,
                      },
                    },
                  });

                  return {
                    sectionId: section.id,
                    sectionTitle: section.title,
                    sectionPosition: section.position,
                    isCompleted: progress?.isCompleted || false,
                    completedAt: progress?.completedAt?.toISOString() || "",
                    hasVideo: !!section.videoUrl,
                    watchTimeSeconds: progress?.watchTimeSeconds || 0,
                    watchPercentage: progress?.watchPercentage || 0,
                    lastWatchedAt: progress?.lastWatchedAt?.toISOString() || null,
                  };
                })
              );

              // Calculate overall progress
              const completedSections = sectionProgress.filter((s) => s.isCompleted).length;
              const totalSections = sections.length;
              const progressPercentage = totalSections > 0 ? Math.round((completedSections / totalSections) * 100) : 0;

              // Calculate video watch progress
              const totalWatchTimeMinutes = sectionProgress.reduce((acc, s) => acc + Math.floor(s.watchTimeSeconds / 60), 0);
              const totalVideoDurationMinutes = sectionProgress.reduce((acc, s) => acc + Math.floor(s.watchTimeSeconds / (s.watchPercentage / 100) / 60), 0);
              const overallWatchPercentage = sectionProgress.length > 0 
                ? Math.round(sectionProgress.reduce((acc, s) => acc + s.watchPercentage, 0) / sectionProgress.length) 
                : 0;

              // Get last activity
              const lastActivity = sectionProgress
                .filter((s) => s.lastWatchedAt)
                .sort((a, b) => new Date(b.lastWatchedAt!).getTime() - new Date(a.lastWatchedAt!).getTime())[0]?.lastWatchedAt || null;

              studentProgress = {
                totalSections,
                completedSections,
                progressPercentage,
                lastActivity,
                totalStudyTime: totalWatchTimeMinutes,
                totalWatchTimeMinutes,
                totalVideoDurationMinutes,
                overallWatchPercentage,
                sectionProgress,
              };
            }
          } catch (error) {
            logger.apiError("TEACHER_PAYMENT_REQUESTS_PROGRESS", error);
          }
        }

        return {
          ...request,
          studentProgress,
        };
      })
    );

    return NextResponse.json(requestsWithProgress);
  });
};