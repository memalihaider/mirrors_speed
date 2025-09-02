import TeacherEditCourseForm from "@/components/courses/TeacherEditCourseForm";
import AlertBanner from "@/components/custom/AlertBanner";
import { db } from "@/lib/db";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Settings, CheckCircle, AlertCircle, BookOpen } from "lucide-react";

const TeacherCourseBasics = async ({ params }: { params: { courseId: string } }) => {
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
    include: {
      sections: true,
    },
  });

  if (!course) {
    return redirect("/teacher/courses");
  }

  const categories = await db.category.findMany({
    orderBy: {
      name: "asc",
    },
    include: {
      subCategories: true,
    },
  });

  const levels = await db.level.findMany();

  const requiredFields = [
    course.title,
    course.description,
    course.categoryId,
    course.subCategoryId,
    course.levelId,
    course.imageUrl,
    course.price,
    course.sections.some((section) => section.isPublished),
  ];
  const requiredFieldsCount = requiredFields.length;
  const missingFields = requiredFields.filter((field) => !Boolean(field));
  const missingFieldsCount = missingFields.length;
  const isCompleted = requiredFields.every(Boolean);
  const completionPercentage = Math.round(((requiredFieldsCount - missingFieldsCount) / requiredFieldsCount) * 100);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-white/10 rounded-lg sm:rounded-xl">
              <Settings className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Course Settings</h1>
              <p className="text-green-100 mt-1 text-sm sm:text-base">Configure your course basic information</p>
            </div>
          </div>

          {/* Progress Indicator */}
          <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-4 sm:p-6 border border-white/20">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <span className="text-xs sm:text-sm font-medium">Course Completion</span>
              <span className="text-xs sm:text-sm font-bold">{completionPercentage}%</span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-green-400 to-emerald-500 h-2 rounded-full transition-all duration-500"
                style={{ width: `${completionPercentage}%` }}
              ></div>
            </div>
            <div className="flex items-center gap-2 mt-2 sm:mt-3">
              {isCompleted ? (
                <>
                  <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 text-green-400" />
                  <span className="text-xs sm:text-sm text-green-100">Course is ready to publish!</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-400" />
                  <span className="text-xs sm:text-sm text-yellow-100">{missingFieldsCount} field(s) remaining</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Alert Banner */}
        <div className="mb-6 sm:mb-8">
          <AlertBanner
            isCompleted={isCompleted}
            missingFieldsCount={missingFieldsCount}
            requiredFieldsCount={requiredFieldsCount}
          />
        </div>

        {/* Course Form */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-slate-50 to-green-50 px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200">
            <div className="flex items-center gap-2 sm:gap-3">
              <BookOpen className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-slate-800">Course Information</h2>
                <p className="text-slate-600 text-xs sm:text-sm">Fill in the details to create an engaging course</p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            <TeacherEditCourseForm
              course={course}
              categories={categories.map((category) => ({
                label: category.name,
                value: category.id,
                subCategories: category.subCategories.map((subcategory) => ({
                  label: subcategory.name,
                  value: subcategory.id,
                })),
              }))}
              levels={levels.map((level) => ({
                label: level.name,
                value: level.id,
              }))}
              isCompleted={isCompleted}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherCourseBasics;