"use client";

import { useState, useEffect } from "react";
import { 
  Brain, 
  TrendingUp, 
  Users, 
  CheckCircle, 
  XCircle, 
  Award,
  Clock,
  BookOpen,
  BarChart3,
  Eye
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { logger } from "@/lib/utils";

interface QuizAnalyticsProps {
  courseId?: string;
  studentId?: string;
}

interface QuizAttempt {
  id: string;
  studentId: string;
  student: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    class: string | null;
    section: string | null;
  };
  score: number;
  isPassed: boolean;
  answers: number[];
  completedAt: string;
}

interface QuizAnalytic {
  quiz: {
    id: string;
    title: string;
    description?: string;
    passingScore: number;
    isPublished: boolean;
    questionsCount: number;
  };
  section: {
    id: string;
    title: string;
  };
  course: {
    id: string;
    title: string;
  };
  stats: {
    totalAttempts: number;
    passedAttempts: number;
    failedAttempts: number;
    passRate: number;
    averageScore: number;
  };
  attempts: QuizAttempt[];
}

const QuizAnalytics = ({ courseId, studentId }: QuizAnalyticsProps) => {
  const [analytics, setAnalytics] = useState<QuizAnalytic[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuiz, setSelectedQuiz] = useState<QuizAnalytic | null>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const params = new URLSearchParams();
        if (courseId) params.append("courseId", courseId);
        if (studentId) params.append("studentId", studentId);
        
        const response = await fetch(`/api/instructor/quiz-analytics?${params}`);
        if (response.ok) {
          const data = await response.json();
          setAnalytics(data);
        }
      } catch (error) {
        logger.error("Error fetching quiz analytics:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [courseId, studentId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (analytics.length === 0) {
    return (
      <div className="text-center py-8">
        <Brain className="h-12 w-12 text-slate-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-slate-800 mb-2">No Quiz Data</h3>
        <p className="text-slate-600">No quiz attempts found for the selected criteria.</p>
      </div>
    );
  }

  // Calculate overall stats
  const totalQuizzes = analytics.length;
  const totalAttempts = analytics.reduce((sum, quiz) => sum + quiz.stats.totalAttempts, 0);
  const totalPassed = analytics.reduce((sum, quiz) => sum + quiz.stats.passedAttempts, 0);
  const overallPassRate = totalAttempts > 0 ? (totalPassed / totalAttempts) * 100 : 0;
  const averageScore = totalAttempts > 0 
    ? analytics.reduce((sum, quiz) => sum + (quiz.stats.averageScore * quiz.stats.totalAttempts), 0) / totalAttempts 
    : 0;

  return (
    <div className="space-y-6">
      {/* Overall Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Brain className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-purple-600">{totalQuizzes}</div>
                <div className="text-sm text-slate-600">Total Quizzes</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-600">{totalAttempts}</div>
                <div className="text-sm text-slate-600">Total Attempts</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">{overallPassRate.toFixed(1)}%</div>
                <div className="text-sm text-slate-600">Pass Rate</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Award className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-600">{averageScore.toFixed(1)}%</div>
                <div className="text-sm text-slate-600">Avg Score</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quiz List */}
      <div className="space-y-4">
        {analytics.map((quizData) => (
          <Card key={quizData.quiz.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <Brain className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{quizData.quiz.title}</CardTitle>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <BookOpen className="h-4 w-4" />
                      <span>{quizData.course.title} → {quizData.section.title}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={quizData.quiz.isPublished ? "default" : "secondary"}>
                    {quizData.quiz.isPublished ? "Published" : "Draft"}
                  </Badge>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setSelectedQuiz(quizData)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <Brain className="h-5 w-5 text-purple-600" />
                          {quizData.quiz.title} - Detailed Results
                        </DialogTitle>
                        <DialogDescription>
                          Quiz performance analysis and student attempts
                        </DialogDescription>
                      </DialogHeader>
                      
                      {selectedQuiz && (
                        <div className="space-y-6">
                          {/* Quiz Info */}
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="text-center p-3 bg-slate-50 rounded-lg">
                              <div className="text-lg font-bold text-slate-800">{selectedQuiz.quiz.questionsCount}</div>
                              <div className="text-sm text-slate-600">Questions</div>
                            </div>
                            <div className="text-center p-3 bg-slate-50 rounded-lg">
                              <div className="text-lg font-bold text-slate-800">{selectedQuiz.quiz.passingScore}%</div>
                              <div className="text-sm text-slate-600">Pass Score</div>
                            </div>
                            <div className="text-center p-3 bg-green-50 rounded-lg">
                              <div className="text-lg font-bold text-green-600">{selectedQuiz.stats.passedAttempts}</div>
                              <div className="text-sm text-green-700">Passed</div>
                            </div>
                            <div className="text-center p-3 bg-red-50 rounded-lg">
                              <div className="text-lg font-bold text-red-600">{selectedQuiz.stats.failedAttempts}</div>
                              <div className="text-sm text-red-700">Failed</div>
                            </div>
                          </div>

                          {/* Student Attempts */}
                          <div>
                            <h4 className="text-lg font-semibold mb-4">Student Attempts</h4>
                            <div className="space-y-3">
                              {selectedQuiz.attempts.map((attempt) => (
                                <div key={attempt.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                                  <div className="flex items-center gap-3">
                                    <div className={`w-3 h-3 rounded-full ${
                                      attempt.isPassed ? 'bg-green-500' : 'bg-red-500'
                                    }`}></div>
                                    <div>
                                      <div className="font-medium">
                                        {attempt.student.firstName} {attempt.student.lastName}
                                      </div>
                                      <div className="text-sm text-slate-600">
                                        {attempt.student.email}
                                        {attempt.student.class && attempt.student.section && (
                                          <span> • {attempt.student.class} - {attempt.student.section}</span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className={`text-lg font-bold ${
                                      attempt.isPassed ? 'text-green-600' : 'text-red-600'
                                    }`}>
                                      {attempt.score.toFixed(1)}%
                                    </div>
                                    <div className="text-sm text-slate-600">
                                      {new Date(attempt.completedAt).toLocaleDateString()}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{quizData.stats.totalAttempts}</div>
                  <div className="text-sm text-slate-600">Attempts</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{quizData.stats.passedAttempts}</div>
                  <div className="text-sm text-slate-600">Passed</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">{quizData.stats.failedAttempts}</div>
                  <div className="text-sm text-slate-600">Failed</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">{quizData.stats.averageScore.toFixed(1)}%</div>
                  <div className="text-sm text-slate-600">Avg Score</div>
                </div>
              </div>

              {/* Pass Rate Progress */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Pass Rate</span>
                  <span className="font-medium">{quizData.stats.passRate.toFixed(1)}%</span>
                </div>
                <Progress value={quizData.stats.passRate} className="h-2" />
              </div>

              {/* Recent Attempts */}
              {quizData.attempts.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-slate-700 mb-2">Recent Attempts</h4>
                  <div className="space-y-2">
                    {quizData.attempts.slice(0, 3).map((attempt) => (
                      <div key={attempt.id} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          {attempt.isPassed ? (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-600" />
                          )}
                          <span>{attempt.student.firstName} {attempt.student.lastName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`font-medium ${
                            attempt.isPassed ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {attempt.score.toFixed(1)}%
                          </span>
                          <Clock className="h-3 w-3 text-slate-400" />
                          <span className="text-slate-500">
                            {new Date(attempt.completedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default QuizAnalytics;