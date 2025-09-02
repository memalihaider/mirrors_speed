import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { optimizedDbOperation } from "@/lib/db-utils";

export const POST = async (req: NextRequest) => {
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

    // Check if user is an authorized teacher
    const teacher = await db.teacher.findFirst({
      where: {
        email: userEmail,
        isActive: true,
      },
    });

    if (!teacher) {
      return new NextResponse("Not authorized as teacher", { status: 403 });
    }

    const { requestIds, bulkRequestId } = await req.json();

    if (!requestIds || !Array.isArray(requestIds) || requestIds.length === 0) {
      return new NextResponse("Invalid request IDs", { status: 400 });
    }

    // Get all payment requests to validate they exist and are pending
    const paymentRequests = await db.manualPaymentRequest.findMany({
      where: {
        id: { in: requestIds },
        status: "pending",
        ...(bulkRequestId && { bulkRequestId }),
        course: {
          instructorId: userId, // Ensure it's teacher's courses
        },
      },
      include: {
        course: {
          select: {
            instructorId: true,
            title: true,
          },
        },
      },
    });

    if (paymentRequests.length !== requestIds.length) {
      return new NextResponse("Some payment requests not found, not pending, or not authorized", { status: 404 });
    }

    const approverName = `${teacher.firstName || ''} ${teacher.lastName || ''}`.trim() || userEmail;

    // Process all approvals in a transaction
    const results = await db.$transaction(async (tx) => {
      const approvedRequests = [];
      const createdPurchases = [];

      for (const request of paymentRequests) {
        // Update payment request status
        const updatedRequest = await tx.manualPaymentRequest.update({
          where: { id: request.id },
          data: {
            status: "approved",
            approvedBy: approverName,
          },
        });
        approvedRequests.push(updatedRequest);

        // Check if student exists, if not create one
        const existingStudent = await tx.student.findUnique({
          where: { email: request.studentEmail },
          select: { id: true },
        });

        let studentId: string;

        if (!existingStudent) {
          const studentName = request.studentName || "Unknown Student";
          const nameParts = studentName.split(" ");
          
          const newStudent = await tx.student.create({
            data: {
              userId: `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              email: request.studentEmail,
              firstName: nameParts[0] || "",
              lastName: nameParts.slice(1).join(" ") || "",
              addedById: userId,
            },
            select: { id: true },
          });
          studentId = newStudent.id;
        } else {
          studentId = existingStudent.id;
        }

        // Create purchase record to grant course access
        const purchase = await tx.purchase.create({
          data: {
            customerEmail: request.studentEmail,
            courseId: request.courseId,
            studentId: studentId,
            deviceFingerprint: request.deviceFingerprint || undefined,
            deviceInfo: request.deviceInfo || undefined,
            isDeviceLocked: true,
          },
        });
        createdPurchases.push(purchase);
      }

      return { approvedRequests, createdPurchases };
    });

    return NextResponse.json({ 
      message: `Successfully approved ${results.approvedRequests.length} payment requests and granted course access`,
      approvedCount: results.approvedRequests.length,
      coursesGranted: results.createdPurchases.length,
      bulkRequestId
    });
  });
};