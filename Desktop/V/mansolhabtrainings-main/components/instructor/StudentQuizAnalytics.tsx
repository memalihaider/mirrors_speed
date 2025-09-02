"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Eye, User, Brain, CheckCircle, XCircle, TrendingUp, Award } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import axios from "axios";
import toast from "react-hot-toast";
import { logger } from "@/lib/utils";

interface StudentQuizData {
  id: string;
  studentName: string;
  studentEmail: string;
  userId: string;
  totalQuizzes: number;
  attemptedQuizzes: number;
  passedQuizzes: number;
  averageScore: number;
  overallPassRate: number;
  lastActivity: string | null;
  quizAttempts: {
    quizId: string;
    quizTitle: string;
    sectionTitle: string;
    courseTitle: string;
    score: number;
    isPassed: boolean;
    passingScore: number;
    attemptedAt: string;
    answers: number[];
    totalQuestions: number;
  }[];
}

interface StudentQuizAnalyticsProps {
  courseId?: string;
}

const StudentQuizAnalytics = ({ courseId }: StudentQuizAnalyticsProps) => {
  const [students, setStudents] = useState<StudentQuizData[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<StudentQuizData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<StudentQuizData | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchStudentQuizData = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (courseId) params.append("courseId", courseId);
      
      const response = await axios.get(`/api/instructor/student-quiz-analytics?${params}`);
      setStudents(response.data);
      setFilteredStudents(response.data);
    } catch (error) {
      logger.error("Failed to fetch student quiz data:", error);
      toast.error("Failed to load student quiz analytics");
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchStudentQuizData();
  }, [fetchStudentQuizData]);

  // Handle search
  const handleSearch = useCallback((term: string) => {
    setSearchTerm(term);
    if (!term) {
      setFilteredStudents(students);
      return;
    }

    const searchLower = term.toLowerCase();
    const filtered = students.filter((student) =>
      student.studentName?.toLowerCase().includes(searchLower) ||
      student.studentEmail?.toLowerCase().includes(searchLower)
    );
    setFilteredStudents(filtered);
  }, [students]);

  const getScoreBadge = (score: number, passingScore: number) => {
    if (score >= passingScore) {
      if (score >= 90) return <Badge variant="outline" className="text-green-600 border-green-600">Excellent</Badge>;
      if (score >= 80) return <Badge variant="outline" className="text-blue-600 border-blue-600">Good</Badge>;
      return <Badge variant="outline" className="text-purple-600 border-purple-600">Passed</Badge>;
    }
    return <Badge variant="outline" className="text-red-600 border-red-600">Failed</Badge>;
  };

  const getOverallPerformanceBadge = (passRate: number, avgScore: number) => {
    if (passRate === 0) return <Badge variant="outline" className="text-gray-600 border-gray-600">No Attempts</Badge>;
    if (passRate === 100 && avgScore >= 90) return <Badge variant="outline" className="text-green-600 border-green-600">Excellent</Badge>;
    if (passRate >= 80) return <Badge variant="outline" className="text-blue-600 border-blue-600">Good</Badge>;
    if (passRate >= 60) return <Badge variant="outline" className="text-orange-600 border-orange-600">Average</Badge>;
    return <Badge variant="outline" className="text-red-600 border-red-600">Needs Improvement</Badge>;
  };

  const getAttemptProgressBadge = (attempted: number, total: number) => {
    const percentage = total > 0 ? (attempted / total) * 100 : 0;
    if (percentage === 0) return <Badge variant="outline" className="text-gray-600 border-gray-600">Not Started</Badge>;
    if (percentage < 25) return <Badge variant="outline" className="text-red-600 border-red-600">Just Started</Badge>;
    if (percentage < 50) return <Badge variant="outline" className="text-orange-600 border-orange-600">In Progress</Badge>;
    if (percentage < 75) return <Badge variant="outline" className="text-blue-600 border-blue-600">Good Progress</Badge>;
    if (percentage < 100) return <Badge variant="outline" className="text-purple-600 border-purple-600">Almost Done</Badge>;
    return <Badge variant="outline" className="text-green-600 border-green-600">All Attempted</Badge>;
  };

  if (isLoading) {
    return <div className="flex justify-center p-8">Loading student quiz analytics...</div>;
  }

  return (
    <div className="space-y-4 sm:space-y-6 px-2 sm:px-0">
      {/* Search Bar */}
      <div className="flex gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search students by name or email..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Student Quiz Analytics
          </CardTitle>
          <CardDescription>
            Monitor student quiz performance and scores across all courses
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredStudents.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {students.length === 0 ? "No student quiz data found" : "No students found matching your search"}
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden lg:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Quiz Progress</TableHead>
                      <TableHead>Average Score</TableHead>
                      <TableHead>Pass Rate</TableHead>
                      <TableHead>Performance</TableHead>
                      <TableHead>Last Activity</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStudents.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex flex-col">
                              <span className="font-medium">{student.studentName}</span>
                              <span className="text-sm text-gray-500">{student.studentEmail}</span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                              <Progress value={student.totalQuizzes > 0 ? (student.attemptedQuizzes / student.totalQuizzes) * 100 : 0} className="w-16 h-2" />
                              <span className="text-xs">{student.attemptedQuizzes}/{student.totalQuizzes}</span>
                            </div>
                            {getAttemptProgressBadge(student.attemptedQuizzes, student.totalQuizzes)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">{student.averageScore.toFixed(1)}%</span>
                            <span className="text-sm text-gray-500">{student.passedQuizzes} passed</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                              <Progress value={student.overallPassRate} className="w-16 h-2" />
                              <span className="text-xs">{student.overallPassRate.toFixed(1)}%</span>
                            </div>
                            <span className="text-xs text-gray-500">{student.passedQuizzes}/{student.attemptedQuizzes}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getOverallPerformanceBadge(student.overallPassRate, student.averageScore)}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {student.lastActivity 
                              ? new Date(student.lastActivity).toLocaleDateString()
                              : 'No activity'
                            }
                          </span>
                        </TableCell>
                        <TableCell>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => setSelectedStudent(student)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                View
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                  <Brain className="h-5 w-5" />
                                  Quiz Analytics - {student.studentName}
                                </DialogTitle>
                              </DialogHeader>
                              {selectedStudent && (
                                <div className="space-y-6">
                                  {/* Student Information */}
                                  <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                                    <h3 className="font-semibold text-base sm:text-lg mb-3 flex items-center gap-2">
                                      <User className="h-4 w-4" />
                                      Student Information
                                    </h3>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                                      <div>
                                        <Label className="font-medium">Full Name</Label>
                                        <p className="text-sm">{selectedStudent.studentName}</p>
                                      </div>
                                      <div>
                                        <Label className="font-medium">Email Address</Label>
                                        <p className="text-sm">{selectedStudent.studentEmail}</p>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Quiz Statistics */}
                                  <div className="bg-purple-50 p-3 sm:p-4 rounded-lg">
                                    <h3 className="font-semibold text-base sm:text-lg mb-3 flex items-center gap-2">
                                      <TrendingUp className="h-4 w-4" />
                                      Quiz Performance Statistics
                                    </h3>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
                                      <div>
                                        <Label className="font-medium">Total Quizzes</Label>
                                        <p className="text-sm font-semibold">{selectedStudent.totalQuizzes}</p>
                                      </div>
                                      <div>
                                        <Label className="font-medium">Attempted</Label>
                                        <p className="text-sm font-semibold">{selectedStudent.attemptedQuizzes}</p>
                                      </div>
                                      <div>
                                        <Label className="font-medium">Passed</Label>
                                        <p className="text-sm font-semibold text-green-600">{selectedStudent.passedQuizzes}</p>
                                      </div>
                                      <div>
                                        <Label className="font-medium">Average Score</Label>
                                        <p className="text-sm font-semibold">{selectedStudent.averageScore.toFixed(1)}%</p>
                                      </div>
                                    </div>
                                    <div className="mt-4">
                                      <Label className="font-medium">Overall Pass Rate</Label>
                                      <div className="flex items-center gap-2 mt-1">
                                        <Progress value={selectedStudent.overallPassRate} className="flex-1" />
                                        <span className="text-sm font-medium">{selectedStudent.overallPassRate.toFixed(1)}%</span>
                                      </div>
                                      <div className="mt-1 scale-90 origin-left">{getOverallPerformanceBadge(selectedStudent.overallPassRate, selectedStudent.averageScore)}</div>
                                    </div>
                                  </div>

                                  {/* Quiz Attempts Details */}
                                  {selectedStudent.quizAttempts && selectedStudent.quizAttempts.length > 0 && (
                                    <div className="bg-blue-50 p-3 sm:p-4 rounded-lg">
                                      <h3 className="font-semibold text-base sm:text-lg mb-3 flex items-center gap-2">
                                        <Award className="h-4 w-4" />
                                        Quiz Attempts Details
                                      </h3>
                                      <div className="space-y-2 max-h-60 overflow-y-auto">
                                        {selectedStudent.quizAttempts.map((attempt, index) => (
                                          <div key={`${attempt.quizId}-${index}`} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 bg-white rounded border gap-2">
                                            <div className="flex-1">
                                              <p className="text-sm font-medium">{attempt.quizTitle}</p>
                                              <p className="text-xs text-gray-500">{attempt.courseTitle} → {attempt.sectionTitle}</p>
                                            </div>
                                            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                                              <div className="flex items-center gap-2">
                                                {attempt.isPassed ? (
                                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                                ) : (
                                                  <XCircle className="h-4 w-4 text-red-600" />
                                                )}
                                                <span className={`text-sm font-medium ${
                                                  attempt.isPassed ? 'text-green-600' : 'text-red-600'
                                                }`}>
                                                  {attempt.score.toFixed(1)}%
                                                </span>
                                              </div>
                                              <div className="text-xs text-gray-600">
                                                Pass: {attempt.passingScore}%
                                              </div>
                                              {getScoreBadge(attempt.score, attempt.passingScore)}
                                            </div>
                                            <div className="text-xs text-gray-500">
                                              {new Date(attempt.attemptedAt).toLocaleDateString()}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card View */}
              <div className="lg:hidden space-y-4">
                {filteredStudents.map((student) => (
                  <Card key={student.id} className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-medium">{student.studentName}</h3>
                        <p className="text-sm text-gray-500">{student.studentEmail}</p>
                      </div>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setSelectedStudent(student)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                          {/* Same dialog content as desktop */}
                        </DialogContent>
                      </Dialog>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Quiz Progress:</span>
                        <span>{student.attemptedQuizzes}/{student.totalQuizzes}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Average Score:</span>
                        <span>{student.averageScore.toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Pass Rate:</span>
                        <span>{student.overallPassRate.toFixed(1)}%</span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StudentQuizAnalytics;