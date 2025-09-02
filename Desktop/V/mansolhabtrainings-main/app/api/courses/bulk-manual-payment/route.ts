import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { getServerDeviceInfo } from "@/lib/deviceFingerprint";
import { logger } from "@/lib/utils";

export const POST = async (req: NextRequest) => {
  try {
    const body = await req.json();
    const {
      studentEmail,
      studentName,
      fatherName,
      phoneNumber,
      whatsappNumber,
      cnicNumber,
      dateOfBirth,
      address,
      city,
      qualification,
      occupation,
      courseIds,
      totalPrice,
      bankDetails,
      transactionImage,
      idCardFrontImage,
      idCardBackImage,
      personalPhoto,
      deviceFingerprint,
      deviceInfo,
      notes
    } = body;

    if (!studentEmail || !studentName || !phoneNumber || !courseIds || !Array.isArray(courseIds) || courseIds.length === 0 || !transactionImage || !idCardFrontImage || !idCardBackImage || !personalPhoto) {
      return new NextResponse("Missing required fields including identity verification images", { status: 400 });
    }

    // Get server-side device info
    const serverDeviceInfo = getServerDeviceInfo(req);

    // Check if courses exist and are published
    const courses = await db.course.findMany({
      where: { 
        id: { in: courseIds }, 
        isPublished: true 
      },
    });

    if (courses.length !== courseIds.length) {
      return new NextResponse("Some courses not found or not published", { status: 404 });
    }

    // Check if user already purchased any of these courses
    const existingPurchases = await db.purchase.findMany({
      where: {
        customerEmail: studentEmail,
        courseId: { in: courseIds },
      },
    });

    if (existingPurchases.length > 0) {
      const purchasedCourseIds = existingPurchases.map(p => p.courseId);
      const purchasedCourses = courses.filter(c => purchasedCourseIds.includes(c.id));
      
      return NextResponse.json(
        { 
          error: "ALREADY_PURCHASED",
          message: `You have already purchased some of these courses: ${purchasedCourses.map(c => c.title).join(', ')}`,
          purchasedCourses: purchasedCourses.map(c => ({ id: c.id, title: c.title }))
        }, 
        { status: 409 }
      );
    }

    // Check if payment requests already exist and are pending for any of these courses
    const existingRequests = await db.manualPaymentRequest.findMany({
      where: {
        studentEmail,
        courseId: { in: courseIds },
        status: "pending"
      },
      include: {
        course: {
          select: {
            title: true
          }
        }
      }
    });

    if (existingRequests.length > 0) {
      const pendingCourses = existingRequests.map(r => r.course.title);
      
      return NextResponse.json(
        { 
          error: "PENDING_APPROVAL",
          message: `You already have pending payment requests for some of these courses: ${pendingCourses.join(', ')}. Please wait for approval.`,
          pendingCourses: existingRequests.map(r => ({ id: r.courseId, title: r.course.title }))
        }, 
        { status: 409 }
      );
    }

    // Generate a unique bulk request ID
    const bulkRequestId = `bulk-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Create payment requests for each course
    const paymentRequests = await Promise.all(
      courseIds.map(async (courseId: string) => {
        return await db.manualPaymentRequest.create({
          data: {
            studentEmail,
            studentName,
            fatherName: fatherName || null,
            phoneNumber,
            whatsappNumber: whatsappNumber || null,
            cnicNumber: cnicNumber || null,
            dateOfBirth: dateOfBirth || null,
            address: address || null,
            city: city || null,
            qualification: qualification || null,
            occupation: occupation || null,
            courseId,
            transactionImage,
            idCardFrontImage: idCardFrontImage || null,
            idCardBackImage: idCardBackImage || null,
            personalPhoto: personalPhoto || null,
            bankDetails,
            status: "pending",
            bulkRequestId,
            deviceFingerprint: deviceFingerprint || null,
            deviceInfo: deviceInfo ? JSON.parse(deviceInfo) : null,
            notes: `${notes || ''}\n\n[BULK PURCHASE] Part of bulk purchase with ${courseIds.length} courses. Total amount: PKR ${totalPrice}`.trim()
          }
        });
      })
    );

    logger.info(`Bulk payment requests created successfully for ${courseIds.length} courses`);

    return NextResponse.json({ 
      message: "Bulk payment requests submitted successfully",
      requestIds: paymentRequests.map(r => r.id),
      bulkRequestId,
      totalCourses: courseIds.length,
      totalAmount: totalPrice
    });
  } catch (error) {
    logger.apiError("BULK_MANUAL_PAYMENT_POST", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
};