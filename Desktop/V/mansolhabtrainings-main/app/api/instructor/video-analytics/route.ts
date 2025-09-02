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
        ...(courseId && { id: courseId }),
      },
      include: {
        sections: {
          where: {
            isPublished: true,
            videoUrl: {
              not: null,
            },
          },
          include: {
            progress: {
              ...(studentId && {
                where: {
                  studentId: studentId,
                },
              }),
              include: {
                section: true,
              },
            },

          },
          orderBy: {
            position: "asc",
          },
        },
      },
    });

    // Get video analytics data
    const videoAnalytics = [];

    for (const course of courses) {
      for (const section of course.sections) {
        const progressRecords = section.progress;
        
        // Calculate statistics
        const totalViews = progressRecords.length;
        const completedViews = progressRecords.filter(p => p.isCompleted).length;
        const averageWatchTime = totalViews > 0 
          ? progressRecords.reduce((sum, p) => sum + p.watchTimeSeconds, 0) / totalViews 
          : 0;
        const averageWatchPercentage = totalViews > 0 
          ? progressRecords.reduce((sum, p) => sum + p.watchPercentage, 0) / totalViews 
          : 0;
        const totalWatchTime = progressRecords.reduce((sum, p) => sum + p.watchTimeSeconds, 0);

        // Get student details for each progress record
        const progressWithStudents = await Promise.all(
          progressRecords.map(async (progress) => {
            // Try to find student in our database first
            const student = await db.student.findUnique({
              where: { userId: progress.studentId },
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
              ...progress,
              student: student || {
                id: progress.studentId,
                firstName: "Unknown",
                lastName: "Student",
                email: progress.studentId,
                class: null,
                section: null,
              },
            };
          })
        );

        videoAnalytics.push({
          section: {
            id: section.id,
            title: section.title,
            description: section.description,
            videoUrl: section.videoUrl,
            position: section.position,
            isPublished: section.isPublished,
            isFree: section.isFree,
            videoDuration: section.progress.length > 0 
              ? Math.max(...section.progress.map(p => p.videoDurationSeconds)) 
              : 0,
          },
          course: {
            id: course.id,
            title: course.title,
          },
          stats: {
            totalViews,
            completedViews,
            incompletedViews: totalViews - completedViews,
            completionRate: totalViews > 0 ? (completedViews / totalViews) * 100 : 0,
            averageWatchTime: Math.round(averageWatchTime),
            averageWatchPercentage: Math.round(averageWatchPercentage * 10) / 10,
            totalWatchTime: Math.round(totalWatchTime),
          },
          viewingData: progressWithStudents.map(progress => ({
            id: progress.id,
            studentId: progress.studentId,
            student: progress.student,
            watchTimeSeconds: progress.watchTimeSeconds,
            videoDurationSeconds: progress.videoDurationSeconds,
            watchPercentage: progress.watchPercentage,
            lastWatchedPosition: progress.lastWatchedPosition,
            isCompleted: progress.isCompleted,
            completedAt: progress.completedAt,
            lastWatchedAt: progress.lastWatchedAt,
            createdAt: progress.createdAt,
            updatedAt: progress.updatedAt,
          })),
        });
      }
    }

    // Sort by most recent activity
    videoAnalytics.sort((a, b) => {
      const aLatest = a.viewingData.length > 0 
        ? new Date(Math.max(...a.viewingData.map(v => new Date(v.updatedAt || v.createdAt).getTime())))
        : new Date(0);
      const bLatest = b.viewingData.length > 0 
        ? new Date(Math.max(...b.viewingData.map(v => new Date(v.updatedAt || v.createdAt).getTime())))
        : new Date(0);
      return bLatest.getTime() - aLatest.getTime();
    });

    return NextResponse.json(videoAnalytics);
  } catch (error) {
    logger.apiError("VIDEO_ANALYTICS", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};