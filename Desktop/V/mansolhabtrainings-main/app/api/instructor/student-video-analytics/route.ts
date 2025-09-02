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

    // Get all students who have progress in instructor's courses
    const progressData = await db.progress.findMany({
      where: {
        section: {
          course: {
            instructorId: userId,
            ...(courseId && { id: courseId }),
          },
        },
      },
      include: {
        section: {
          include: {
            course: true,
          },
        },
      },
    });

    // Group progress by student
    const studentMap = new Map();

    for (const progress of progressData) {
      const studentId = progress.studentId;
      
      if (!studentMap.has(studentId)) {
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
          totalVideos: 0,
          watchedVideos: 0,
          completedVideos: 0,
          totalWatchTime: 0,
          totalVideoDuration: 0,
          videoProgress: [],
          lastActivity: null,
        });
      }

      const studentData = studentMap.get(studentId);
      
      // Only count sections with videos
      if (progress.section.videoUrl) {
        studentData.totalVideos++;
        
        if (progress.watchTimeSeconds > 0) {
          studentData.watchedVideos++;
        }
        
        if (progress.isCompleted) {
          studentData.completedVideos++;
        }
        
        studentData.totalWatchTime += progress.watchTimeSeconds;
        studentData.totalVideoDuration += progress.videoDurationSeconds;
        
        // Update last activity
        const activityDate = progress.lastWatchedAt || progress.updatedAt;
        if (!studentData.lastActivity || new Date(activityDate) > new Date(studentData.lastActivity)) {
          studentData.lastActivity = activityDate;
        }
        
        // Add to video progress
        studentData.videoProgress.push({
          sectionId: progress.section.id,
          sectionTitle: progress.section.title,
          courseTitle: progress.section.course.title,
          watchTimeSeconds: progress.watchTimeSeconds,
          videoDurationSeconds: progress.videoDurationSeconds,
          watchPercentage: progress.watchPercentage,
          isCompleted: progress.isCompleted,
          lastWatchedAt: progress.lastWatchedAt,
          completedAt: progress.completedAt,
        });
      }
    }

    // Convert map to array and calculate averages
    const students = Array.from(studentMap.values()).map(student => ({
      ...student,
      averageWatchPercentage: student.totalVideos > 0 
        ? student.videoProgress.reduce((sum: number, video: any) => sum + video.watchPercentage, 0) / student.totalVideos
        : 0,
    }));

    // Sort by last activity (most recent first)
    students.sort((a, b) => {
      if (!a.lastActivity && !b.lastActivity) return 0;
      if (!a.lastActivity) return 1;
      if (!b.lastActivity) return -1;
      return new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime();
    });

    return NextResponse.json(students);
  } catch (error) {
    logger.apiError("STUDENT_VIDEO_ANALYTICS", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};