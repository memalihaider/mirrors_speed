import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { Brain, BarChart3, TrendingUp, Users } from "lucide-react";
import StudentQuizAnalytics from "@/components/instructor/StudentQuizAnalytics";

const QuizAnalyticsPage = async () => {
  const { userId } = await auth();

  if (!userId) {
    return redirect("/sign-in");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-blue-50">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-purple-600 via-purple-700 to-blue-800">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative px-3 sm:px-6 py-8 sm:py-12">
          <div className="max-w-7xl mx-auto">
            <div className="text-center">
              <div className="flex items-center justify-center w-16 h-16 bg-white/10 rounded-2xl mx-auto mb-6">
                <Brain className="h-8 w-8 text-white" />
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-3 sm:mb-4">
                Quiz Analytics Dashboard
              </h1>
              <p className="text-base sm:text-lg lg:text-xl text-purple-100 mb-4 sm:mb-6 max-w-3xl mx-auto px-4">
                Monitor student quiz performance, track progress, and analyze learning outcomes in real-time
              </p>

              {/* Feature highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mt-8">
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-10 h-10 bg-purple-500/20 rounded-lg mx-auto mb-3">
                    <BarChart3 className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-lg font-semibold text-white mb-2">Performance Tracking</div>
                  <div className="text-purple-100 text-sm">Monitor quiz scores and pass rates</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-10 h-10 bg-blue-500/20 rounded-lg mx-auto mb-3">
                    <TrendingUp className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-lg font-semibold text-white mb-2">Real-time Updates</div>
                  <div className="text-purple-100 text-sm">Live quiz results as students complete</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-10 h-10 bg-indigo-500/20 rounded-lg mx-auto mb-3">
                    <Users className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-lg font-semibold text-white mb-2">Student Insights</div>
                  <div className="text-purple-100 text-sm">Individual student performance analysis</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 px-6 py-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Brain className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-800">All Quiz Analytics</h2>
                <p className="text-slate-600 text-sm">Comprehensive view of all quiz performance across your courses</p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <StudentQuizAnalytics />
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizAnalyticsPage;