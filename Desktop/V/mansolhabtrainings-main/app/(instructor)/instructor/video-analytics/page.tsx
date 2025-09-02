import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { Play, Monitor, TrendingUp, Users, BarChart3, Eye } from "lucide-react";
import StudentVideoAnalytics from "@/components/instructor/StudentVideoAnalytics";

const VideoAnalyticsPage = async () => {
    const { userId } = await auth();

    if (!userId) {
        return redirect("/sign-in");
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
            {/* Hero Section */}
            <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800">
                <div className="absolute inset-0 bg-black/10"></div>
                <div className="relative px-3 sm:px-6 py-8 sm:py-12">
                    <div className="max-w-7xl mx-auto">
                        <div className="text-center">
                            <div className="flex items-center justify-center w-16 h-16 bg-white/10 rounded-2xl mx-auto mb-6">
                                <Monitor className="h-8 w-8 text-white" />
                            </div>
                            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-3 sm:mb-4">
                                Video Analytics Dashboard
                            </h1>
                            <p className="text-base sm:text-lg lg:text-xl text-blue-100 mb-4 sm:mb-6 max-w-3xl mx-auto px-4">
                                Monitor student video engagement, track viewing progress, and analyze learning patterns in real-time
                            </p>

                            {/* Feature highlights */}
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 sm:gap-6 mt-8">
                                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/20">
                                    <div className="flex items-center justify-center w-10 h-10 bg-blue-500/20 rounded-lg mx-auto mb-3">
                                        <Play className="h-5 w-5 text-white" />
                                    </div>
                                    <div className="text-lg font-semibold text-white mb-2">Watch Time Tracking</div>
                                    <div className="text-blue-100 text-sm">Monitor detailed viewing duration</div>
                                </div>

                                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/20">
                                    <div className="flex items-center justify-center w-10 h-10 bg-green-500/20 rounded-lg mx-auto mb-3">
                                        <TrendingUp className="h-5 w-5 text-white" />
                                    </div>
                                    <div className="text-lg font-semibold text-white mb-2">Completion Rates</div>
                                    <div className="text-blue-100 text-sm">Track video completion statistics</div>
                                </div>

                                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/20">
                                    <div className="flex items-center justify-center w-10 h-10 bg-purple-500/20 rounded-lg mx-auto mb-3">
                                        <Users className="h-5 w-5 text-white" />
                                    </div>
                                    <div className="text-lg font-semibold text-white mb-2">Student Engagement</div>
                                    <div className="text-blue-100 text-sm">Individual viewing behavior analysis</div>
                                </div>

                                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/20">
                                    <div className="flex items-center justify-center w-10 h-10 bg-orange-500/20 rounded-lg mx-auto mb-3">
                                        <Eye className="h-5 w-5 text-white" />
                                    </div>
                                    <div className="text-lg font-semibold text-white mb-2">Real-time Updates</div>
                                    <div className="text-blue-100 text-sm">Live viewing progress tracking</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
                <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 border-b border-slate-200">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                                <Monitor className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold text-slate-800">All Video Analytics</h2>
                                <p className="text-slate-600 text-sm">Comprehensive view of video engagement across all your courses</p>
                            </div>
                        </div>
                    </div>

                    <div className="p-6">
                        <StudentVideoAnalytics />
                    </div>
                </div>

                {/* Additional Insights Section */}
                <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Engagement Tips */}
                    <div className="bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden">
                        <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-4 border-b border-slate-200">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-green-100 rounded-lg">
                                    <TrendingUp className="h-5 w-5 text-green-600" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-slate-800">Engagement Insights</h3>
                                    <p className="text-slate-600 text-sm">Tips to improve video engagement</p>
                                </div>
                            </div>
                        </div>
                        <div className="p-6">
                            <div className="space-y-4">
                                <div className="flex items-start gap-3">
                                    <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                                    <div>
                                        <h4 className="font-medium text-slate-800">Optimal Video Length</h4>
                                        <p className="text-sm text-slate-600">Videos under 10 minutes typically have higher completion rates</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                                    <div>
                                        <h4 className="font-medium text-slate-800">Engagement Patterns</h4>
                                        <p className="text-sm text-slate-600">Monitor drop-off points to identify content improvements</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                                    <div>
                                        <h4 className="font-medium text-slate-800">Student Progress</h4>
                                        <p className="text-sm text-slate-600">Track individual student viewing habits for personalized support</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden">
                        <div className="bg-gradient-to-r from-purple-50 to-blue-50 px-6 py-4 border-b border-slate-200">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-purple-100 rounded-lg">
                                    <BarChart3 className="h-5 w-5 text-purple-600" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-slate-800">Quick Actions</h3>
                                    <p className="text-slate-600 text-sm">Common analytics tasks</p>
                                </div>
                            </div>
                        </div>
                        <div className="p-6">
                            <div className="space-y-3">
                                <button className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <Monitor className="h-5 w-5 text-blue-600" />
                                        <div>
                                            <div className="font-medium text-slate-800">Export Video Reports</div>
                                            <div className="text-sm text-slate-600">Download detailed analytics data</div>
                                        </div>
                                    </div>
                                </button>
                                <button className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-green-300 hover:bg-green-50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <Users className="h-5 w-5 text-green-600" />
                                        <div>
                                            <div className="font-medium text-slate-800">Student Engagement Report</div>
                                            <div className="text-sm text-slate-600">View individual student progress</div>
                                        </div>
                                    </div>
                                </button>
                                <button className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-purple-300 hover:bg-purple-50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <TrendingUp className="h-5 w-5 text-purple-600" />
                                        <div>
                                            <div className="font-medium text-slate-800">Performance Trends</div>
                                            <div className="text-sm text-slate-600">Analyze viewing patterns over time</div>
                                        </div>
                                    </div>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VideoAnalyticsPage;