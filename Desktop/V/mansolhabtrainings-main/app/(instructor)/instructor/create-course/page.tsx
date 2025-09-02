import CreateCourseForm from "@/components/courses/CreateCourseForm"
import { db } from "@/lib/db"
import { Plus, BookOpen } from "lucide-react"

const CreateCoursePage = async () => {
  const categories = await db.category.findMany({
    orderBy: {
      name: "asc"
    },
    include: {
      subCategories: true
    }
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-white/10 rounded-lg sm:rounded-xl">
              <Plus className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Create New Course</h1>
              <p className="text-blue-100 mt-1 text-sm sm:text-base">Start building your educational content</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-slate-50 to-blue-50 px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200">
            <div className="flex items-center gap-2 sm:gap-3">
              <BookOpen className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-slate-800">Course Details</h2>
                <p className="text-slate-600 text-xs sm:text-sm">Fill in the basic information to get started</p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            <CreateCourseForm categories={categories.map((category) => ({
              label: category.name,
              value: category.id,
              subCategories: category.subCategories.map((subcategory) => ({
                label: subcategory.name,
                value: subcategory.id
              }))
            }))} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default CreateCoursePage