import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { sendCourseApprovalEmail } from "@/lib/resend-email";
import { logger } from "@/lib/utils";

export const POST = async (
  req: NextRequest,
  { params }: { params: { requestId: string } }
) => {
  try {
    const { userId } = await auth();
    const { courseId, studentEmail } = await req.json();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Get the course (allow any instructor to approve)
    const course = await db.course.findFirst({
      where: {
        id: courseId
      }
    });

    if (!course) {
      return new NextResponse("Course not found", { status: 404 });
    }

    // Get the payment request
    const paymentRequest = await db.manualPaymentRequest.findUnique({
      where: { id: params.requestId }
    });

    if (!paymentRequest) {
      return new NextResponse("Payment request not found", { status: 404 });
    }

    // Find or create student record
    let studentRecord = await db.student.findFirst({
      where: {
        email: studentEmail
      }
    });

    if (!studentRecord) {
      // If no Student record exists, find the Clerk user ID and create one
      const { clerkClient } = await import('@clerk/nextjs/server');
      
      try {
        const client = await clerkClient();
        const usersResponse = await client.users.getUserList({
          emailAddress: [studentEmail]
        });
        
        if (usersResponse.data && usersResponse.data.length > 0) {
          const clerkUser = usersResponse.data[0];
          
          // Create Student record
          studentRecord = await db.student.create({
            data: {
              userId: clerkUser.id,
              email: studentEmail,
              firstName: clerkUser.firstName,
              lastName: clerkUser.lastName,
              addedById: userId
            }
          });
        }
      } catch (clerkError) {
        logger.apiError("INSTRUCTOR_PAYMENT_REQUESTS_APPROVE_CLERK_USER_LOOKUP", clerkError);
      }
    }

    logger.info("Creating purchase with:", {
      customerEmail: studentEmail,
      courseId: courseId,
      studentId: studentRecord?.id
    });

    // Check if purchase already exists
    const existingPurchase = await db.purchase.findUnique({
      where: {
        customerEmail_courseId: {
          customerEmail: studentEmail,
          courseId: courseId
        }
      }
    });

    if (existingPurchase) {
      // Update payment request status
      await db.manualPaymentRequest.update({
        where: { id: params.requestId },
        data: {
          status: "approved",
          approvedBy: userId
        }
      });

      // Send course approval email even if student already has access
      try {
        const emailResult = await sendCourseApprovalEmail({
          studentEmail: paymentRequest.studentEmail,
          studentName: paymentRequest.studentName || 'Student',
          courseName: course.title,
          coursePrice: course.price || 0,
          requestId: params.requestId,
          courseId: courseId
        });

        if (emailResult.success) {
          logger.info('Course approval email sent successfully (existing access)');
        } else {
          logger.apiError("INSTRUCTOR_PAYMENT_REQUESTS_APPROVE_EMAIL_SEND_FAILED", emailResult.error);
        }
      } catch (emailError) {
        logger.apiError("INSTRUCTOR_PAYMENT_REQUESTS_APPROVE_EMAIL_ERROR", emailError);
      }
      
      return NextResponse.json({ 
        message: "Payment approved - student already has access",
        shouldRefresh: true 
      });
    }

    // Update payment request status
    await db.manualPaymentRequest.update({
      where: { id: params.requestId },
      data: {
        status: "approved",
        approvedBy: userId
      }
    });

    // Create purchase record
    const newPurchase = await db.purchase.create({
      data: {
        customerEmail: studentEmail, // Changed from customerId to customerEmail
        courseId: courseId,
        studentId: studentRecord?.id,
        isDeviceLocked: true,
      }
    });

    logger.info("Purchase created:", newPurchase);

    // Send course approval email
    try {
      const emailResult = await sendCourseApprovalEmail({
        studentEmail: paymentRequest.studentEmail,
        studentName: paymentRequest.studentName || 'Student',
        courseName: course.title,
        coursePrice: course.price || 0,
        requestId: params.requestId,
        courseId: courseId
      });

      if (emailResult.success) {
        logger.info('Course approval email sent successfully');
      } else {
        logger.apiError("INSTRUCTOR_PAYMENT_REQUESTS_APPROVE_EMAIL_SEND_FAILED", emailResult.error);
      }
    } catch (emailError) {
      logger.apiError("INSTRUCTOR_PAYMENT_REQUESTS_APPROVE_EMAIL_ERROR", emailError);
      // Don't fail the approval process if email fails
    }

    return NextResponse.json({ 
      message: "Payment approved and course access granted successfully!",
      shouldRefresh: true,
      customerEmail: studentEmail
    });
  } catch (error) {
    logger.apiError("APPROVE_PAYMENT_REQUEST", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};