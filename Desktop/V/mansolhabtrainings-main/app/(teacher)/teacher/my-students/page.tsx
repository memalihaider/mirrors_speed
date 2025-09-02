import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Users, BookOpen, GraduationCap, TrendingUp } from "lucide-react";
import { Student, Course, Purchase } from "@prisma/client";

import { db } from "@/lib/db";

// Define types for better TypeScript support
type CourseWithPurchases = Course & {
  purchases: (Purchase & {
    student: Student | null;
  })[];
};

type CourseStudentMap = {
  course: CourseWithPurchases;
  students: Student[];
};

const TeacherStudentsPage = async () => {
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

  // Get courses created by this teacher
  const teacherCourses: CourseWithPurchases[] = await db.course.findMany({
    where: {
      instructorId: userId,
    },
    include: {
      purchases: {
        include: {
          student: true,
        },
      },
    },
  });

  // Extract unique students who bought teacher's courses
  const studentsMap = new Map<string, Student>();
  const courseStudentMap = new Map<string, CourseStudentMap>();

  teacherCourses.forEach((course) => {
    course.purchases.forEach((purchase) => {
      if (purchase.student) {
        studentsMap.set(purchase.student.id, purchase.student);

        if (!courseStudentMap.has(course.id)) {
          courseStudentMap.set(course.id, {
            course: course,
            students: []
          });
        }
        courseStudentMap.get(course.id)!.students.push(purchase.student);
      }
    });
  });

  const uniqueStudents: Student[] = Array.from(studentsMap.values());
  const coursesWithStudents: CourseStudentMap[] = Array.from(courseStudentMap.values());

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-green-600 via-green-700 to-emerald-800">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative px-4 sm:px-6 py-8 sm:py-12">
          <div className="max-w-7xl mx-auto">
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-3 sm:mb-4">
                My Students
              </h1>
              <p className="text-base sm:text-lg lg:text-xl text-green-100 mb-6 sm:mb-8 max-w-2xl mx-auto px-2">
                Students who have enrolled in your courses
              </p>

              {/* Stats Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6 mt-6 sm:mt-8">
                <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-4 sm:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-green-500/20 rounded-lg mx-auto mb-3 sm:mb-4">
                    <Users className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-white">{uniqueStudents.length}</div>
                  <div className="text-green-100 text-xs sm:text-sm">Total Students</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-4 sm:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-blue-500/20 rounded-lg mx-auto mb-3 sm:mb-4">
                    <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-white">{teacherCourses.length}</div>
                  <div className="text-green-100 text-xs sm:text-sm">My Courses</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-4 sm:p-6 border border-white/20 col-span-2 lg:col-span-1">
                  <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-purple-500/20 rounded-lg mx-auto mb-3 sm:mb-4">
                    <GraduationCap className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-white">
                    {teacherCourses.reduce((acc, course) => acc + course.purchases.length, 0)}
                  </div>
                  <div className="text-green-100 text-xs sm:text-sm">Total Enrollments</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Students by Course */}
        <div className="space-y-6">
          {coursesWithStudents.length > 0 ? (
            coursesWithStudents.map(({ course, students }) => (
              <div key={course.id} className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
                <div className="bg-gradient-to-r from-slate-50 to-green-50 px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <BookOpen className="h-5 w-5 text-green-600" />
                      <div>
                        <h3 className="text-base sm:text-lg font-semibold text-slate-800">{course.title}</h3>
                        <p className="text-slate-600 text-xs sm:text-sm">{students.length} enrolled students</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Users className="h-4 w-4" />
                      <span>{students.length}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 sm:p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {students.map((student) => (
                      <div key={student.id} className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                            <span className="text-white font-semibold text-sm">
                              {student.firstName?.charAt(0) || student.email.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-slate-800 truncate">
                              {student.firstName && student.lastName
                                ? `${student.firstName} ${student.lastName}`
                                : student.email
                              }
                            </h4>
                            <p className="text-sm text-slate-600 truncate">{student.email}</p>
                            {student.class && (
                              <p className="text-xs text-slate-500">
                                Class: {student.class} {student.section && `- ${student.section}`}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
              <div className="text-center py-12">
                <div className="flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mx-auto mb-4">
                  <Users className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-800 mb-2">No students yet</h3>
                <p className="text-slate-600 mb-6 px-4">
                  Students will appear here once they enroll in your courses
                </p>
              </div>
            </div>
          )}
        </div>

        {/* All Students Summary */}
        {uniqueStudents.length > 0 && (
          <div className="mt-8 bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-slate-50 to-green-50 px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200">
              <h3 className="text-base sm:text-lg font-semibold text-slate-800">All My Students</h3>
              <p className="text-slate-600 text-xs sm:text-sm">Complete list of students across all courses</p>
            </div>

            <div className="p-4 sm:p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {uniqueStudents.map((student) => (
                  <div key={student.id} className="bg-slate-50 rounded-lg p-4 border border-slate-200 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                        <span className="text-white font-semibold text-sm">
                          {student.firstName?.charAt(0) || student.email.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-slate-800 truncate">
                          {student.firstName && student.lastName
                            ? `${student.firstName} ${student.lastName}`
                            : student.email
                          }
                        </h4>
                        <p className="text-sm text-slate-600 truncate">{student.email}</p>
                        {student.class && (
                          <p className="text-xs text-slate-500">
                            Class: {student.class} {student.section && `- ${student.section}`}
                          </p>
                        )}
                      </div>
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

export default TeacherStudentsPage;