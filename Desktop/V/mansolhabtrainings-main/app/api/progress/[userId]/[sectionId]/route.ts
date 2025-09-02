import { db } from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/utils";

export const GET = async (
  req: NextRequest,
  { params }: { params: { userId: string; sectionId: string } }
) => {
  try {
    const { userId: authUserId } = await auth();

    if (!authUserId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { userId, sectionId } = params;

    // Ensure user can only access their own progress
    if (authUserId !== userId) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const progress = await db.progress.findUnique({
      where: {
        studentId_sectionId: {
          studentId: userId,
          sectionId,
        },
      },
    });

    return NextResponse.json(progress);
  } catch (error) {
    logger.apiError("PROGRESS_GET", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};