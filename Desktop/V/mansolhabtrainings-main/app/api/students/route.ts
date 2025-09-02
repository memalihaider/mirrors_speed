import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { logger } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const { userId } = await auth();

    
    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const students = await db.student.findMany({
      include: {
        enrollments: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(students);
  } catch (error) {
    logger.apiError("STUDENTS_GET", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};
