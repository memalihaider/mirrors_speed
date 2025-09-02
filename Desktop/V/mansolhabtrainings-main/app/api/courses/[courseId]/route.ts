import { db } from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/utils";

export const PATCH = async (
  req: NextRequest,
  { params }: { params: { courseId: string } }
) => {
  try {
    const { userId } = await auth();
    const { courseId } = params;
    const values = await req.json();

    if (!userId) {
      return new Response("Unauthorized", { status: 401 });
    }

    const course = await db.course.update({
      where: { id: courseId },
      data: { ...values },
    });

    return NextResponse.json(course, { status: 200 });
  } catch (err) {
    logger.apiError("courseId_PATCH", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};

export const DELETE = async (
  req: NextRequest,
  { params }: { params: { courseId: string } }
) => {
  try {
    const { userId } = await auth();
    const { courseId } = params;

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const course = await db.course.findUnique({
      where: { id: courseId },
      include: {
        sections: true
      }
    });

    if (!course) {
      return new NextResponse("Course not found", { status: 404 });
    }

    // Video file cleanup would be handled here if needed
    // For now, we'll keep the files on the server

    await db.course.delete({
      where: { id: courseId },
    });

    return new NextResponse("Course Deleted", { status: 200 });
  } catch (err) {
    logger.apiError("courseId_DELETE", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};
