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

    const { reason } = await req.json();

    if (!reason || !reason.trim()) {
      return new NextResponse("Rejection reason is required", { status: 400 });
    }

    // Single optimized query to verify and get teacher info
    const [paymentRequest, teacher] = await Promise.all([
      db.manualPaymentRequest.findFirst({
        where: {
          id: params.requestId,
          course: {
            instructorId: userId, // Ensure it's teacher's course
          },
        },
        select: {
          id: true,
          status: true,
        },
      }),
      db.teacher.findFirst({
        where: {
          email: userEmail,
          isActive: true,
        },
        select: {
          firstName: true,
          lastName: true,
        },
      }),
    ]);

    if (!paymentRequest) {
      return new NextResponse("Payment request not found or not authorized", { status: 404 });
    }

    if (!teacher) {
      return new NextResponse("Not authorized as teacher", { status: 403 });
    }

    if (paymentRequest.status !== "pending") {
      return new NextResponse("Payment request is not pending", { status: 400 });
    }

    // Update payment request status
    await db.manualPaymentRequest.update({
      where: { id: params.requestId },
      data: {
        status: "rejected",
        rejectionReason: reason,
        approvedBy: `${teacher.firstName || ''} ${teacher.lastName || ''}`.trim() || userEmail, // Track who rejected it
      },
    });

    return NextResponse.json({ message: "Payment request rejected" });
  });
};