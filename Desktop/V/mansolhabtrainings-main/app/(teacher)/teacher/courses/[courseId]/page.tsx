import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BookOpen, Users, Settings, Play } from "lucide-react";

import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";

interface TeacherCourseDetailPageProps {
  params: {
    courseId: string;
  };
}

const TeacherCourseDetailPage = async ({ params }: TeacherCourseDetailPageProps) => {
  const { userId } = await auth();

  if (!userId) {
    return redirect("/sign-in");
  }

  // Verify user is a teacher
  const teacher = await db.teacher.findUnique({
    where: { userId },
  });

  if (!teacher) {
    return redirect("/");
  }

  // Get course details - ensure it belongs to this teacher
  const course = await db.course.findUnique({
    where: {
      id: params.courseId,
      instructorId: userId, // Ensure teacher can only access their own courses
    },
    include: {
      category: true,
      subCategory: true,
      sections: {
        orderBy: {
          position: "asc",
        },
      },
      purchases: {
        include: {
          student: true,
        },
      },
    },
  });

  if (!course) {
    return redirect("/teacher/courses");
  }

  const totalSections = course.sections.length;
  const publishedSections = course.sections.filter(section => section.isPublished).length;
  const totalStudents = course.purchases.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex items-center gap-4 mb-4">
            <Link 
              href="/teacher/courses"
              className="flex items-center gap-2 text-green-100 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="text-sm">Back to Courses</span>
            </Link>
          </div>
          
          <div className="flex items-start gap-4">
            <div className="flex items-center justify-center w-12 h-12 bg-white/10 rounded-xl">
              <BookOpen className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold mb-2">{course.title}</h1>
              <p className="text-green-100 text-sm sm:text-base">
                {course.category.name} • {course.subCategory.name}
              </p>
              <div className="flex items-center gap-4 mt-3">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  course.isPublished 
                    ? "bg-green-500/20 text-green-100 border border-green-400/30" 
                    : "bg-yellow-500/20 text-yellow-100 border border-yellow-400/30"
                }`}>
                  {course.isPublished ? "Published" : "Draft"}
                </span>
                {course.price && (
                  <span className="text-green-100 text-sm">
                    ${course.price}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-lg border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Play className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">Sections</h3>
                <p className="text-2xl font-bold text-slate-900">{publishedSections}/{totalSections}</p>
                <p className="text-sm text-slate-600">Published</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Users className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">Students</h3>
                <p className="text-2xl font-bold text-slate-900">{totalStudents}</p>
                <p className="text-sm text-slate-600">Enrolled</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Settings className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">Status</h3>
                <p className="text-lg font-bold text-slate-900">
                  {course.isPublished ? "Live" : "Draft"}
                </p>
                <p className="text-sm text-slate-600">Course Status</p>
              </div>
            </div>
          </div>
        </div>

        {/* Course Sections */}
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-slate-50 to-green-50 px-6 py-4 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-800">Course Sections</h2>
            <p className="text-slate-600 text-sm">Manage your course content</p>
          </div>

          <div className="p-6">
            {course.sections.length > 0 ? (
              <div className="space-y-4">
                {course.sections.map((section, index) => (
                  <div key={section.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                        <span className="text-sm font-semibold text-green-600">{index + 1}</span>
                      </div>
                      <div>
                        <h3 className="font-medium text-slate-800">{section.title}</h3>
                        {section.description && (
                          <p className="text-sm text-slate-600 mt-1">{section.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        section.isPublished 
                          ? "bg-green-100 text-green-700" 
                          : "bg-yellow-100 text-yellow-700"
                      }`}>
                        {section.isPublished ? "Published" : "Draft"}
                      </span>
                      {section.isFree && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                          Free
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Play className="h-8 w-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-semibold text-slate-800 mb-2">No sections yet</h3>
                <p className="text-slate-600 mb-4">Start adding sections to build your course content</p>
              </div>
            )}
          </div>
        </div>

        {/* Enrolled Students */}
        {course.purchases.length > 0 && (
          <div className="mt-8 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-slate-50 to-green-50 px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-800">Enrolled Students</h2>
              <p className="text-slate-600 text-sm">{totalStudents} students enrolled in this course</p>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {course.purchases.map((purchase) => (
                  <div key={purchase.id} className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-semibold text-sm">
                        {purchase.student?.firstName?.charAt(0) || purchase.customerEmail.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-slate-800 truncate">
                        {purchase.student?.firstName && purchase.student?.lastName 
                          ? `${purchase.student.firstName} ${purchase.student.lastName}`
                          : purchase.customerEmail
                        }
                      </h4>
                      <p className="text-sm text-slate-600 truncate">{purchase.customerEmail}</p>
                      <p className="text-xs text-slate-500">
                        Enrolled: {formatDate(purchase.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherCourseDetailPage;