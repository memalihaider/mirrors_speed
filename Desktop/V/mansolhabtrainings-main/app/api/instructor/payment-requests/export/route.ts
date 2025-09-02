import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/utils";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import ExcelJS from 'exceljs';

export async function GET(req: NextRequest) {
    try {
        const { userId } = await auth();

        if (!userId) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        // Fetch all payment requests with detailed student progress
        const paymentRequests = await db.manualPaymentRequest.findMany({
            include: {
                course: {
                    select: {
                        title: true,
                        price: true,
                        sections: {
                            select: {
                                id: true,
                                title: true,
                                position: true,
                                videoUrl: true
                            },
                            orderBy: {
                                position: 'asc'
                            }
                        }
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        // Get student progress for approved students
        const approvedRequests = paymentRequests.filter(req => req.status === 'approved');
        const studentProgressData = new Map();

        for (const request of approvedRequests) {
            try {
                // Get student progress
                const progress = await db.progress.findMany({
                    where: {
                        studentId: request.studentEmail,
                        section: {
                            courseId: request.courseId
                        }
                    },
                    include: {
                        section: {
                            select: {
                                id: true,
                                title: true,
                                position: true,
                                videoUrl: true
                            }
                        }
                    },
                    orderBy: {
                        section: {
                            position: 'asc'
                        }
                    }
                });

                // Calculate progress statistics
                const totalSections = request.course.sections.length;
                const completedSections = progress.filter(p => p.isCompleted).length;
                const progressPercentage = totalSections > 0 ? Math.round((completedSections / totalSections) * 100) : 0;

                // Calculate video watch statistics
                const totalWatchTimeSeconds = progress.reduce((sum, p) => sum + p.watchTimeSeconds, 0);
                const totalVideoDurationSeconds = progress.reduce((sum, p) => sum + p.videoDurationSeconds, 0);
                const overallWatchPercentage = totalVideoDurationSeconds > 0
                    ? Math.round((totalWatchTimeSeconds / totalVideoDurationSeconds) * 100)
                    : 0;

                // Get last activity
                const lastActivity = progress
                    .filter(p => p.lastWatchedAt)
                    .sort((a, b) => new Date(b.lastWatchedAt!).getTime() - new Date(a.lastWatchedAt!).getTime())[0]?.lastWatchedAt;

                studentProgressData.set(request.studentEmail, {
                    totalSections,
                    completedSections,
                    progressPercentage,
                    totalWatchTimeSeconds,
                    totalVideoDurationSeconds,
                    overallWatchPercentage,
                    lastActivity,
                    sectionProgress: progress
                });
            } catch (error) {
                logger.apiError("INSTRUCTOR_PAYMENT_REQUESTS_EXPORT_PROGRESS", error);
                // Continue with other students even if one fails
            }
        }



        // Prepare data for Excel export
        const excelData = paymentRequests.map((request, index) => {
            const progress = studentProgressData.get(request.studentEmail);

            return {
                'Student Name': request.studentName || 'N/A',
                'Email': request.studentEmail,
                'Father Name': request.fatherName || 'N/A',
                'Phone Number': request.phoneNumber || 'N/A',
                'WhatsApp Number': request.whatsappNumber || 'N/A',
                'CNIC Number': request.cnicNumber || 'N/A',
                'Date of Birth': request.dateOfBirth || 'N/A',
                'Address': request.address || 'N/A',
                'City': request.city || 'N/A',
                'Qualification': request.qualification || 'N/A',
                'Occupation': request.occupation || 'N/A',
                'Notes': request.notes || 'N/A',
                'Course Title': request.course.title,
                'Course Price (PKR)': request.course.price || 0,
                'Payment Status': request.status,
                'Bank Details': request.bankDetails,
                'Transaction Image URL': request.transactionImage || 'N/A',
                'Request Date': new Date(request.createdAt).toLocaleDateString(),
                'Last Updated': new Date(request.updatedAt).toLocaleDateString(),
                'Approved By': request.approvedBy || 'N/A',
                'Rejection Reason': request.rejectionReason || 'N/A',

                // Progress data (only for approved students)
                'Total Sections': progress?.totalSections || 0,
                'Completed Sections': progress?.completedSections || 0,
                'Progress Percentage': progress?.progressPercentage || 0,
                'Total Watch Time (Minutes)': progress ? Math.round(progress.totalWatchTimeSeconds / 60) : 0,
                'Total Video Duration (Minutes)': progress ? Math.round(progress.totalVideoDurationSeconds / 60) : 0,
                'Video Watch Percentage': progress?.overallWatchPercentage || 0,
                'Last Activity': progress?.lastActivity ? new Date(progress.lastActivity).toLocaleDateString() : 'No activity'
            };
        });

        // Create workbook and worksheet using ExcelJS
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Student Payment Data');

        // Add headers
        const headers = Object.keys(excelData[0] || {});
        worksheet.addRow(headers);

        // Style the header row
        const headerRow = worksheet.getRow(1);
        headerRow.font = { bold: true };
        headerRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFE0E0E0' }
        };

        // Add data rows
        excelData.forEach((rowData) => {
            worksheet.addRow(Object.values(rowData));
        });

        // Auto-size columns
        headers.forEach((header, index) => {
            const column = worksheet.getColumn(index + 1);
            column.width = Math.max(header.length, 15);
        });

        // Generate Excel buffer
        const excelBuffer = await workbook.xlsx.writeBuffer();

        // Create filename with current date
        const currentDate = new Date().toISOString().split('T')[0];
        const filename = `student-payment-data-${currentDate}.xlsx`;

        // Return Excel file
        return new NextResponse(excelBuffer, {
            status: 200,
            headers: {
                'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'Content-Disposition': `attachment; filename="${filename}"`,
                'Content-Length': excelBuffer.byteLength.toString(),
            },
        });

    } catch (error) {
        logger.apiError("INSTRUCTOR_PAYMENT_REQUESTS_EXPORT_GET", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}