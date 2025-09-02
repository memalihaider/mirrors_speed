import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logger } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get recent video-related activities for instructor's courses
    const recentVideoActivities = await db.progress.findMany({
      where: {
        section: {
          course: {
            instructorId: userId
          }
        },
        lastWatchedAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      },
      include: {
        section: {
          include: {
            course: {
              select: {
                title: true
              }
            }
          }
        }
      },
      orderBy: {
        lastWatchedAt: 'desc'
      },
      take: 10
    });

    // Format notifications
    const notifications = recentVideoActivities.map(activity => ({
      id: activity.id,
      type: 'video_progress',
      message: `Student made progress in "${activity.section.title}" (${Math.round(activity.watchPercentage)}% watched)`,
      course: activity.section.course.title,
      timestamp: activity.lastWatchedAt,
      isRead: false
    }));

    return NextResponse.json(notifications);
  } catch (error) {
    logger.apiError("VIDEO_NOTIFICATIONS", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}