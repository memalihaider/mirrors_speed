import { db } from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/utils";

export const GET = async (req: NextRequest) => {
  try {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Verify user is a teacher
    const teacher = await db.teacher.findUnique({
      where: { userId },
    });

    if (!teacher) {
      return new NextResponse("Not authorized as teacher", { status: 403 });
    }

    // Get courses created by this teacher only
    const courses = await db.course.findMany({
      where: {
        instructorId: userId, // Teacher's courses are stored with their userId as instructorId
      },
      include: {
        purchases: {
          include: {
            student: true, // Include student details for each purchase
          },
        },
        category: true,
        subCategory: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(courses, { status: 200 });
  } catch (err) {
    logger.apiError("teacher_courses_GET", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};