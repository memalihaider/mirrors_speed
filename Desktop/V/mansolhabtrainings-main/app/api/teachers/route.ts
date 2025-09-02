import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/utils";
import { auth } from "@clerk/nextjs/server";
import { safeDbOperation } from "@/lib/db-utils";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const teachers = await safeDbOperation(async () => {
      return await db.teacher.findMany({
        orderBy: {
          createdAt: "desc",
        },
      });
    });

    return NextResponse.json(teachers);
  } catch (error) {
    logger.apiError("TEACHERS_GET", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};