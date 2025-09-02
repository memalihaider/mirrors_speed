import { auth, currentUser } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, BookOpen, Users, TrendingUp, Clock } from "lucide-react";


import { db } from "@/lib/db";
import { DataTable } from "@/components/custom/DataTable";
import { teacherColumns } from "@/components/courses/TeacherColumns";

const TeacherCoursesPage = async () => {
  const { userId } = await auth();

  if (!userId) {
    return redirect("/sign-in");
  }

  // Get current user to access email (same as layout)
  const user = await currentUser();
  const userEmail = user?.emailAddresses?.[0]?.emailAddress;

  if (!userEmail) {
    return redirect("/");
  }

  // Check if user is an authorized teacher (same as layout)
  const teacher = await db.teacher.findFirst({
    where: {
      email: userEmail,
      isActive: true,
    },
  });

  if (!teacher) {
    return redirect("/");
  }

  // Get courses created by this teacher only
  const courses = await db.course.findMany({
    where: {
      instructorId: userId, // Teacher's courses are stored with their userId as instructorId
    },
    include: {
      purchases: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const publishedCourses = courses.filter(course => course.isPublished);
  const draftCourses = courses.filter(course => !course.isPublished);
  const totalStudents = courses.reduce((acc, course) => acc + (course.purchases?.length || 0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-green-600 via-green-700 to-emerald-800">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative px-4 sm:px-6 py-8 sm:py-12">
          <div className="max-w-7xl mx-auto">
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-3 sm:mb-4">
                Teacher Dashboard
              </h1>
              <p className="text-base sm:text-lg lg:text-xl text-green-100 mb-6 sm:mb-8 max-w-2xl mx-auto px-2">
                Manage your courses and track your students&apos; progress
              </p>

              {/* Stats Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mt-6 sm:mt-8">
                <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-4 sm:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-green-500/20 rounded-lg mx-auto mb-3 sm:mb-4">
                    <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-white">{courses.length}</div>
                  <div className="text-green-100 text-xs sm:text-sm">My Courses</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-4 sm:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-blue-500/20 rounded-lg mx-auto mb-3 sm:mb-4">
                    <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-white">{publishedCourses.length}</div>
                  <div className="text-green-100 text-xs sm:text-sm">Published</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-4 sm:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-yellow-500/20 rounded-lg mx-auto mb-3 sm:mb-4">
                    <Clock className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-white">{draftCourses.length}</div>
                  <div className="text-green-100 text-xs sm:text-sm">Drafts</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-4 sm:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-purple-500/20 rounded-lg mx-auto mb-3 sm:mb-4">
                    <Users className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-white">{totalStudents}</div>
                  <div className="text-green-100 text-xs sm:text-sm">Students</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Action Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 sm:mb-8">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800 mb-1 sm:mb-2">My Courses</h2>
            <p className="text-sm sm:text-base text-slate-600">Create, edit, and manage your educational content</p>
          </div>

          <Link
            href="/teacher/create-course"
            className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg sm:rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center gap-2 text-sm sm:text-base w-full sm:w-auto justify-center sm:justify-start"
          >
            <Plus className="h-4 w-4 sm:h-5 sm:w-5" />
            Create New Course
          </Link>
        </div>

        {/* Courses Table */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-slate-50 to-green-50 px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200">
            <h3 className="text-base sm:text-lg font-semibold text-slate-800">Your Courses</h3>
            <p className="text-slate-600 text-xs sm:text-sm mt-1">Manage and track all your educational content</p>
          </div>

          <div className="p-4 sm:p-6">
            {courses.length > 0 ? (
              <div className="overflow-x-auto">
                <DataTable columns={teacherColumns} data={courses} />
              </div>
            ) : (
              <div className="text-center py-8 sm:py-12">
                <div className="flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 bg-green-100 rounded-full mx-auto mb-3 sm:mb-4">
                  <BookOpen className="h-6 w-6 sm:h-8 sm:w-8 text-green-600" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-slate-800 mb-2">No courses yet</h3>
                <p className="text-sm sm:text-base text-slate-600 mb-4 sm:mb-6 px-4">Start creating your first course to share your knowledge</p>
                <Link
                  href="/teacher/create-course"
                  className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg sm:rounded-xl inline-flex items-center gap-2 text-sm sm:text-base"
                >
                  <Plus className="h-4 w-4 sm:h-5 sm:w-5" />
                  Create Your First Course
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherCoursesPage;