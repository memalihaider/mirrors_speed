import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { BarChart3, Brain, Monitor, TrendingUp, Users, Eye, Award } from "lucide-react";
import StudentQuizAnalytics from "@/components/instructor/StudentQuizAnalytics";
import StudentVideoAnalytics from "@/components/instructor/StudentVideoAnalytics";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const AnalyticsOverviewPage = async () => {
  const { userId } = await auth();

  if (!userId) {
    return redirect("/sign-in");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-blue-50">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-indigo-600 via-purple-700 to-blue-800">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative px-3 sm:px-6 py-8 sm:py-12">
          <div className="max-w-7xl mx-auto">
            <div className="text-center">
              <div className="flex items-center justify-center w-16 h-16 bg-white/10 rounded-2xl mx-auto mb-6">
                <BarChart3 className="h-8 w-8 text-white" />
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-3 sm:mb-4">
                Complete Analytics Overview
              </h1>
              <p className="text-base sm:text-lg lg:text-xl text-purple-100 mb-4 sm:mb-6 max-w-3xl mx-auto px-4">
                Comprehensive dashboard combining quiz performance and video engagement analytics for complete student insights
              </p>

              {/* Quick Navigation */}
              <div className="flex flex-wrap justify-center gap-4 mt-8">
                <Link href="/instructor/quiz-analytics">
                  <Button className="bg-white/20 hover:bg-white/30 text-white border border-white/30">
                    <Brain className="h-4 w-4 mr-2" />
                    Quiz Analytics
                  </Button>
                </Link>
                <Link href="/instructor/video-analytics">
                  <Button className="bg-white/20 hover:bg-white/30 text-white border border-white/30">
                    <Monitor className="h-4 w-4 mr-2" />
                    Video Analytics
                  </Button>
                </Link>
                <Link href="/instructor/students">
                  <Button className="bg-white/20 hover:bg-white/30 text-white border border-white/30">
                    <Users className="h-4 w-4 mr-2" />
                    Student Management
                  </Button>
                </Link>
              </div>

              {/* Feature highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mt-8">
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-10 h-10 bg-purple-500/20 rounded-lg mx-auto mb-3">
                    <Brain className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-lg font-semibold text-white mb-2">Quiz Performance</div>
                  <div className="text-purple-100 text-sm">Track quiz scores, pass rates, and student attempts</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-10 h-10 bg-blue-500/20 rounded-lg mx-auto mb-3">
                    <Monitor className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-lg font-semibold text-white mb-2">Video Engagement</div>
                  <div className="text-purple-100 text-sm">Monitor watch time, completion rates, and viewing patterns</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-10 h-10 bg-indigo-500/20 rounded-lg mx-auto mb-3">
                    <TrendingUp className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-lg font-semibold text-white mb-2">Real-time Insights</div>
                  <div className="text-purple-100 text-sm">Live updates as students learn and engage</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* Quiz Analytics Section */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 px-6 py-4 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Brain className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-slate-800">Quiz Performance Analytics</h2>
                  <p className="text-slate-600 text-sm">Student quiz results, scores, and completion tracking</p>
                </div>
              </div>
              <Link href="/instructor/quiz-analytics">
                <Button variant="outline" size="sm">
                  <Eye className="h-4 w-4 mr-2" />
                  View Full Details
                </Button>
              </Link>
            </div>
          </div>
          <div className="p-6">
            <StudentQuizAnalytics />
          </div>
        </div>

        {/* Video Analytics Section */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Monitor className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-slate-800">Video Engagement Analytics</h2>
                  <p className="text-slate-600 text-sm">Watch time, completion rates, and viewing behavior analysis</p>
                </div>
              </div>
              <Link href="/instructor/video-analytics">
                <Button variant="outline" size="sm">
                  <Eye className="h-4 w-4 mr-2" />
                  View Full Details
                </Button>
              </Link>
            </div>
          </div>
          <div className="p-6">
            <StudentVideoAnalytics />
          </div>
        </div>

        {/* Quick Insights Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Performance Summary */}
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Award className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">Performance Summary</h3>
                  <p className="text-slate-600 text-sm">Key metrics at a glance</p>
                </div>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Brain className="h-5 w-5 text-purple-600" />
                    <span className="font-medium text-slate-800">Quiz Performance</span>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-purple-600">Active</div>
                    <div className="text-xs text-slate-600">Real-time tracking</div>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Monitor className="h-5 w-5 text-blue-600" />
                    <span className="font-medium text-slate-800">Video Engagement</span>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-blue-600">Active</div>
                    <div className="text-xs text-slate-600">Live monitoring</div>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    <span className="font-medium text-slate-800">Student Progress</span>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-green-600">Tracked</div>
                    <div className="text-xs text-slate-600">Individual insights</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 px-6 py-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 rounded-lg">
                  <BarChart3 className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">Quick Actions</h3>
                  <p className="text-slate-600 text-sm">Common analytics tasks</p>
                </div>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                <Link href="/instructor/quiz-analytics" className="block">
                  <div className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-purple-300 hover:bg-purple-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <Brain className="h-5 w-5 text-purple-600" />
                      <div>
                        <div className="font-medium text-slate-800">Detailed Quiz Analytics</div>
                        <div className="text-sm text-slate-600">View comprehensive quiz performance data</div>
                      </div>
                    </div>
                  </div>
                </Link>
                <Link href="/instructor/video-analytics" className="block">
                  <div className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <Monitor className="h-5 w-5 text-blue-600" />
                      <div>
                        <div className="font-medium text-slate-800">Detailed Video Analytics</div>
                        <div className="text-sm text-slate-600">Analyze video engagement and watch patterns</div>
                      </div>
                    </div>
                  </div>
                </Link>
                <Link href="/instructor/students" className="block">
                  <div className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-green-300 hover:bg-green-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <Users className="h-5 w-5 text-green-600" />
                      <div>
                        <div className="font-medium text-slate-800">Student Management</div>
                        <div className="text-sm text-slate-600">View individual student progress and analytics</div>
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsOverviewPage;