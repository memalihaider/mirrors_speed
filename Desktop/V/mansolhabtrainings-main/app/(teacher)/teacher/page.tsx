import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Users, Calendar, TrendingUp, UserCheck, UserX, Clock, BookOpen, GraduationCap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

const TeacherDashboard = async () => {
  const { userId } = await auth();

  if (!userId) {
    return redirect("/sign-in");
  }

  // Get the current user to access email
  const user = await currentUser();
  const userEmail = user?.emailAddresses?.[0]?.emailAddress;

  if (!userEmail) {
    return redirect("/");
  }

  // Get teacher details with assigned class and section
  const teacher = await db.teacher.findFirst({
    where: {
      email: userEmail,
      isActive: true,
    },
  });

  if (!teacher) {
    return redirect("/");
  }

  // Get students from teacher's assigned class and section
  const assignedStudents = await db.student.findMany({
    where: {
      class: teacher.assignedClass,
      section: teacher.assignedSection,
      isActive: true,
    },
    orderBy: {
      firstName: "asc",
    },
  });

  // Get today's attendance for assigned students
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayAttendance = await db.attendance.findMany({
    where: {
      teacherId: teacher.id,
      date: {
        gte: today,
        lt: tomorrow,
      },
      student: {
        class: teacher.assignedClass,
        section: teacher.assignedSection,
      },
    },
    include: {
      student: true,
    },
  });

  // Calculate stats
  const totalStudents = assignedStudents.length;
  const presentToday = todayAttendance.filter(a => a.isPresent).length;
  const absentToday = todayAttendance.filter(a => !a.isPresent).length;
  const attendanceRate = totalStudents > 0 ? ((presentToday / totalStudents) * 100).toFixed(1) : 0;

  // Get recent attendance activity
  const recentAttendance = await db.attendance.findMany({
    where: {
      teacherId: teacher.id,
      student: {
        class: teacher.assignedClass,
        section: teacher.assignedSection,
      },
    },
    include: {
      student: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 5,
  });

  // Get teacher's courses
  const teacherCourses = await db.course.findMany({
    where: {
      instructorId: userId,
    },
    include: {
      purchases: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 3, // Show only recent 3 courses
  });

  const totalCourses = teacherCourses.length;
  const publishedCourses = teacherCourses.filter(course => course.isPublished).length;
  const totalCourseStudents = teacherCourses.reduce((acc, course) => acc + course.purchases.length, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center justify-center w-12 h-12 bg-white/10 rounded-xl">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Teacher Dashboard</h1>
              <p className="text-blue-100 mt-1">
                Welcome back, {teacher.firstName} {teacher.lastName}!
              </p>
              <div className="flex items-center gap-4 mt-2">
                <Badge className="bg-white/20 text-white border-white/30">
                  Class: {teacher.assignedClass}
                </Badge>
                <Badge className="bg-white/20 text-white border-white/30">
                  Section: {teacher.assignedSection}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white shadow-lg border-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Class Students</CardTitle>
              <Users className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-800">{totalStudents}</div>
              <p className="text-xs text-slate-500">In your class & section</p>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-lg border-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">My Courses</CardTitle>
              <BookOpen className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{totalCourses}</div>
              <p className="text-xs text-slate-500">{publishedCourses} published</p>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-lg border-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Course Students</CardTitle>
              <GraduationCap className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">{totalCourseStudents}</div>
              <p className="text-xs text-slate-500">Enrolled in courses</p>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-lg border-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Attendance Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-indigo-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-indigo-600">{attendanceRate}%</div>
              <p className="text-xs text-slate-500">Today&apos;s rate</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Quick Actions */}
          <Card className="bg-white shadow-lg border-0">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-slate-800">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/teacher/courses">
                <Button className="w-full justify-start h-auto p-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700">
                  <BookOpen className="h-5 w-5 mr-3" />
                  <div className="text-left">
                    <div className="font-medium">Manage My Courses</div>
                    <div className="text-sm text-green-100">Create and manage your courses</div>
                  </div>
                </Button>
              </Link>

              <Link href="/teacher/attendance">
                <Button className="w-full justify-start h-auto p-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700">
                  <Calendar className="h-5 w-5 mr-3" />
                  <div className="text-left">
                    <div className="font-medium">Mark Today&apos;s Attendance</div>
                    <div className="text-sm text-blue-100">Record student attendance for today</div>
                  </div>
                </Button>
              </Link>

              <Link href="/teacher/students">
                <Button variant="outline" className="w-full justify-start h-auto p-4 border-2">
                  <Users className="h-5 w-5 mr-3" />
                  <div className="text-left">
                    <div className="font-medium">View My Students</div>
                    <div className="text-sm text-slate-600">Manage students in your class</div>
                  </div>
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Recent Courses */}
          <Card className="bg-white shadow-lg border-0">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-xl font-semibold text-slate-800">My Recent Courses</CardTitle>
              <Link href="/teacher/courses">
                <Button variant="outline" size="sm">View All</Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {teacherCourses.length > 0 ? (
                  teacherCourses.map((course) => (
                    <Link key={course.id} href={`/teacher/courses/${course.id}`}>
                      <div className="flex items-center space-x-4 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer">
                        <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
                          <BookOpen className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-slate-800 truncate">
                            {course.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge className={`text-xs ${course.isPublished
                              ? 'bg-green-100 text-green-700'
                              : 'bg-yellow-100 text-yellow-700'
                              }`}>
                              {course.isPublished ? 'Published' : 'Draft'}
                            </Badge>
                            <span className="text-xs text-slate-500">
                              {course.purchases.length} students
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <BookOpen className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-slate-500 mb-2">No courses yet</p>
                    <Link href="/teacher/create-course">
                      <Button size="sm" className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700">
                        Create Your First Course
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Attendance Activity */}
        {recentAttendance.length > 0 && (
          <div className="mt-8">
            <Card className="bg-white shadow-lg border-0">
              <CardHeader>
                <CardTitle className="text-xl font-semibold text-slate-800">Recent Attendance Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentAttendance.map((attendance) => (
                    <div key={attendance.id} className="flex items-center space-x-4 p-3 bg-slate-50 rounded-lg">
                      <div className={`w-3 h-3 rounded-full ${attendance.isPresent ? 'bg-green-500' : 'bg-red-500'
                        }`}></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-800">
                          {attendance.student.firstName} {attendance.student.lastName} -
                          <span className={attendance.isPresent ? 'text-green-600' : 'text-red-600'}>
                            {attendance.isPresent ? ' Present' : ' Absent'}
                          </span>
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDate(attendance.date)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherDashboard;
