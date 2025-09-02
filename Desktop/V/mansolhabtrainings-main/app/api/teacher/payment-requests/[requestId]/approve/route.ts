import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { optimizedDbOperation } from "@/lib/db-utils";

export const POST = async (
  req: NextRequest,
  { params }: { params: { requestId: string } }
) => {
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

      const { courseId, studentEmail } = await req.json();

      // Single query to get all needed data
      const result = await db.manualPaymentRequest.findFirst({
        where: {
          id: params.requestId,
          courseId: courseId,
          course: {
            instructorId: userId, // Ensure it's teacher's course
          },
        },
        include: {
          course: {
            select: {
              instructorId: true,
            },
          },
        },
      });

      if (!result) {
        return new NextResponse("Payment request not found or not authorized", {
          status: 404,
        });
      }

      if (result.status !== "pending") {
        return new NextResponse("Payment request is not pending", {
          status: 400,
        });
      }

      // Get teacher info
      const teacher = await db.teacher.findFirst({
        where: {
          email: userEmail,
          isActive: true,
        },
        select: {
          firstName: true,
          lastName: true,
        },
      });

      if (!teacher) {
        return new NextResponse("Not authorized as teacher", { status: 403 });
      }

      // Optimized transaction with fewer queries
      await db.$transaction(async (tx) => {
        // Update payment request status
        await tx.manualPaymentRequest.update({
          where: { id: params.requestId },
          data: {
            status: "approved",
            approvedBy:
              `${teacher.firstName || ""} ${teacher.lastName || ""}`.trim() ||
              userEmail,
          },
        });

        // Check if student exists, if not create one
        const existingStudent = await tx.student.findUnique({
          where: { email: studentEmail },
          select: { id: true },
        });

        let studentId: string;

        if (!existingStudent) {
          const studentName = result.studentName || "Unknown Student";
          const nameParts = studentName.split(" ");

          const newStudent = await tx.student.create({
            data: {
              userId: `temp_${Date.now()}`, // Temporary userId until they sign up
              email: studentEmail,
              firstName: nameParts[0] || "",
              lastName: nameParts.slice(1).join(" ") || "",
              addedById: userId, // Teacher who approved the request
            },
            select: { id: true },
          });
          studentId = newStudent.id;
        } else {
          studentId = existingStudent.id;
        }

        // Create purchase record to grant course access
        await tx.purchase.create({
          data: {
            customerEmail: studentEmail,
            courseId: courseId,
            studentId: studentId,
            deviceFingerprint: result.deviceFingerprint || undefined,
            deviceInfo: result.deviceInfo || undefined,
            isDeviceLocked: true,
          },
        });
      });

      return NextResponse.json({
        message: "Payment approved and course access granted",
      });
    });
};
