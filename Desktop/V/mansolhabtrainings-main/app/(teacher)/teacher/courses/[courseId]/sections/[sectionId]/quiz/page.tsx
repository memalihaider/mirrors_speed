import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ArrowLeft, BookOpen, HelpCircle, Plus } from "lucide-react";
import Link from "next/link";

import { db } from "@/lib/db";
import QuizForm from "@/components/instructor/QuizForm";

const TeacherSectionQuizPage = async ({
  params,
}: {
  params: { courseId: string; sectionId: string };
}) => {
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

  // Get course and ensure it belongs to this teacher
  const course = await db.course.findUnique({
    where: {
      id: params.courseId,
      instructorId: userId, // Ensure teacher can only access their own courses
    },
  });

  if (!course) {
    return redirect("/teacher/courses");
  }

  const section = await db.section.findUnique({
    where: {
      id: params.sectionId,
      courseId: params.courseId,
    },
    include: {
      quizzes: {
        include: {
          questions: {
            orderBy: {
              position: "asc",
            },
          },
        },
      },
    },
  });

  if (!section) {
    return redirect(`/teacher/courses/${params.courseId}/sections`);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex items-center gap-4 mb-4">
            <Link 
              href={`/teacher/courses/${params.courseId}/sections`}
              className="flex items-center gap-2 text-green-100 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="text-sm">Back to Sections</span>
            </Link>
          </div>
          
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-white/10 rounded-lg sm:rounded-xl">
              <HelpCircle className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Section Quiz</h1>
              <p className="text-green-100 mt-1 text-sm sm:text-base">
                Create and manage quiz for: {section.title}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-slate-50 to-green-50 px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200">
            <div className="flex items-center gap-2 sm:gap-3">
              <HelpCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-slate-800">Quiz Management</h2>
                <p className="text-slate-600 text-xs sm:text-sm">Create engaging quizzes to test student knowledge</p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            <QuizForm 
              sectionId={params.sectionId} 
              initialData={section.quizzes[0]} 
              userRole="teacher"
              courseId={params.courseId}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherSectionQuizPage;