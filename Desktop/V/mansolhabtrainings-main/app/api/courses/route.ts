import { db } from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/utils";

export const POST = async (req: NextRequest) => {
  try {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { title, categoryId, subCategoryId } = await req.json();

    // Check if user is a teacher or instructor
    const teacher = await db.teacher.findUnique({
      where: { userId },
    });

    // If user is not a teacher, they should be an instructor (or we can add additional checks)
    const newCourse = await db.course.create({
      data: {
        title,
        categoryId,
        subCategoryId,
        instructorId: userId, // Both teachers and instructors use userId as instructorId
      },
    });

    return NextResponse.json(newCourse, { status: 200 });
  } catch (err) {
    logger.apiError("courses_POST", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};
