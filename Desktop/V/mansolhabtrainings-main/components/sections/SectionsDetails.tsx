"use client";

import {
  Course,
  Progress,
  Purchase,
  Resource,
  Section,
} from "@prisma/client";
import toast from "react-hot-toast";
import { useState, useEffect } from "react";
import axios from "axios";
import { File, Lock, Play, Download, BookOpen, Clock, Users, Brain, CheckCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import StudentQuiz from "@/components/courses/StudentQuiz";

import { Button } from "@/components/ui/button";
import ReadText from "@/components/custom/ReadText";
import VideoPlayerComponent from "@/components/sections/VideoPlayer";
import Link from "next/link";
import ProgressButton from "./ProgressButton";
import SectionMenu from "../layout/SectionMenu";


import ManualPaymentForm from "./ManualPaymentForm";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { logger } from "@/lib/utils";

interface SectionsDetailsProps {
  course: Course & { sections: Section[] };
  section: Section & {
    quizzes?: Array<{
      id: string;
      title: string;
      description?: string | null;
      passingScore: number;
      isPublished: boolean;
      questions: Array<{
        id: string;
        question: string;
        options: any;
        correctAnswer: number;
        explanation?: string | null;
        position: number;
      }>;
    }>;
  };
  purchase: Purchase | null;
  resources: Resource[] | [];
  progress: Progress | null;
}

const SectionsDetails = ({
  course,
  section,
  purchase,
  resources,
  progress,
}: SectionsDetailsProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [showManualPayment, setShowManualPayment] = useState(false);
  const [currentPurchase, setCurrentPurchase] = useState(purchase);
  const [quizAttempt, setQuizAttempt] = useState<any>(null);
  const [showQuiz, setShowQuiz] = useState(false);
  const router = useRouter();
  const isLocked = !currentPurchase && !section.isFree;

  // Get quiz from section data
  const quiz = section.quizzes && section.quizzes.length > 0 ? section.quizzes[0] : null;

  // Fetch quiz attempt data when component loads
  useEffect(() => {
    const fetchQuizAttempt = async () => {
      if (!isLocked && quiz) {
        try {
          const attemptResponse = await axios.get(`/api/quiz/${quiz.id}/attempt`);
          setQuizAttempt(attemptResponse.data);
        } catch (error) {
          // No attempt found, which is fine
        }
      }
    };

    fetchQuizAttempt();
  }, [quiz?.id, quiz, isLocked]);

  // Check for purchase updates every 30 seconds if course is locked
  useEffect(() => {
    if (isLocked) {
      const checkPurchaseStatus = async () => {
        try {
          const response = await axios.get(`/api/courses/${course.id}/purchase-status`);
          if (response.data.hasPurchase && !currentPurchase) {
            setCurrentPurchase(response.data.purchase);
            toast.success("🎉 Course unlocked! You now have access to all content.");
            router.refresh(); // Refresh to get updated data
          }
        } catch (error) {
          // Silently handle errors
        }
      };

      const interval = setInterval(checkPurchaseStatus, 30000); // Check every 30 seconds
      return () => clearInterval(interval);
    }
  }, [isLocked, course.id, currentPurchase, router]);



  const handlePaymentOption = () => {
    setShowManualPayment(true);
  };

  const handlePaymentSubmitted = () => {
    setShowManualPayment(false);
    toast.success("Payment request submitted! You'll be notified once approved.");

    // Start checking for approval every 10 seconds
    const checkApproval = setInterval(async () => {
      try {
        const response = await axios.get(`/api/courses/${course.id}/purchase-status`);
        if (response.data.hasPurchase) {
          setCurrentPurchase(response.data.purchase);
          toast.success("🎉 Payment approved! Course unlocked!");
          router.refresh();
          clearInterval(checkApproval);
        }
      } catch (error) {
        // Continue checking
      }
    }, 10000);

    // Stop checking after 10 minutes
    setTimeout(() => clearInterval(checkApproval), 600000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="px-6 py-8">
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-6">
            {/* Section Title */}
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <BookOpen className="h-6 w-6" />
                </div>
                <span className="text-blue-200 text-sm font-medium">
                  {course.title}
                </span>
              </div>
              <h1 className="text-3xl lg:text-4xl font-bold mb-2">
                {section.title}
              </h1>
              <div className="flex items-center gap-4 text-blue-200">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm">Section {course.sections.findIndex(s => s.id === section.id) + 1}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  <span className="text-sm">{section.isFree ? 'Free Preview' : 'Premium Content'}</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <SectionMenu course={course} />
              {!currentPurchase ? (
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    onClick={handlePaymentOption}
                    disabled={isLoading}
                    className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 px-6 py-3"
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Add Inquiry
                  </Button>
                </div>
              ) : (
                <ProgressButton
                  courseId={course.id}
                  sectionId={section.id}
                  isCompleted={!!progress?.isCompleted}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="px-6 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* Description Card */}
              <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg">
                    <BookOpen className="h-5 w-5 text-white" />
                  </div>
                  <h2 className="text-xl font-semibold text-gray-800">Section Overview</h2>
                </div>
                <div className="prose prose-blue max-w-none">
                  <ReadText value={section.description!} />
                </div>
              </div>

              {/* Video Player */}
              <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 overflow-hidden">
                {isLocked ? (
                  <div className="p-12 flex flex-col gap-6 items-center text-center">
                    <div className="p-6 bg-gradient-to-r from-amber-100 to-orange-100 rounded-full">
                      <Lock className="h-12 w-12 text-amber-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-gray-800 mb-2">
                        Premium Content Locked
                      </h3>
                      <p className="text-gray-600 max-w-md">
                        This video content is part of our premium course. Purchase the course to unlock all sections and start learning!
                      </p>
                    </div>
                    <Button
                      onClick={handlePaymentOption}
                      disabled={isLoading}
                      className="bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white px-8 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
                    >
                      <Play className="h-4 w-4 mr-2" />
                      Unlock Course
                    </Button>
                  </div>
                ) : (
                  <div className="p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg">
                        <Play className="h-5 w-5 text-white" />
                      </div>
                      <h2 className="text-xl font-semibold text-gray-800">Video Lesson</h2>
                    </div>
                    <div className="rounded-xl overflow-hidden shadow-lg">

                      <VideoPlayerComponent
                        videoUrl={section.videoUrl || ""}
                        className="w-full max-w-4xl"
                        courseId={course.id}
                        sectionId={section.id}
                        title={section.title}
                        onProgressUpdate={(progressData) => {
                          // Optionally handle real-time progress updates in the UI
                          logger.debug('Progress updated:', progressData);
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>



              {/* Quiz Section */}
              {!isLocked && quiz && quiz.isPublished && (
                <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 overflow-hidden">
                  {showQuiz ? (
                    <StudentQuiz
                      quiz={{
                        ...quiz,
                        questions: quiz.questions.map(q => ({
                          ...q,
                          options: Array.isArray(q.options) ? q.options : JSON.parse(q.options || '[]')
                        }))
                      }}
                      sectionId={section.id}
                      onComplete={() => {
                        setShowQuiz(false);
                        // Refresh quiz attempt data
                        axios.get(`/api/quiz/${quiz.id}/attempt`)
                          .then(response => setQuizAttempt(response.data))
                          .catch(() => { });
                      }}
                    />
                  ) : (
                    <div className="p-6">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="p-3 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl shadow-lg">
                          <Brain className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <h2 className="text-2xl font-bold text-gray-800">Section Quiz</h2>
                          <p className="text-gray-600 text-sm">Test your understanding of this section</p>
                        </div>
                      </div>

                      {quizAttempt ? (
                        <div className="space-y-6">
                          <div className={`bg-gradient-to-r ${quizAttempt.isPassed
                            ? 'from-green-50 to-emerald-50 border-green-200'
                            : 'from-orange-50 to-red-50 border-orange-200'
                            } border rounded-xl p-6`}>
                            <div className="flex items-center gap-4 mb-4">
                              <div className={`p-3 rounded-full ${quizAttempt.isPassed ? 'bg-green-100' : 'bg-orange-100'
                                }`}>
                                <CheckCircle className={`h-8 w-8 ${quizAttempt.isPassed ? 'text-green-600' : 'text-orange-600'
                                  }`} />
                              </div>
                              <div>
                                <h3 className={`text-xl font-bold ${quizAttempt.isPassed ? 'text-green-800' : 'text-orange-800'
                                  }`}>
                                  {quizAttempt.isPassed ? '🎉 Quiz Passed!' : '📚 Quiz Completed'}
                                </h3>
                                <p className={`${quizAttempt.isPassed ? 'text-green-700' : 'text-orange-700'
                                  } text-sm`}>
                                  You scored {quizAttempt.score.toFixed(1)}%
                                  {quizAttempt.isPassed
                                    ? ' - Congratulations!'
                                    : ` - You need ${quiz.passingScore}% to pass`
                                  }
                                </p>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                              <div className="bg-white/60 rounded-lg p-4 text-center">
                                <div className="text-gray-600 text-sm font-medium">Your Score</div>
                                <div className={`text-2xl font-bold ${quizAttempt.isPassed ? 'text-green-700' : 'text-orange-700'
                                  }`}>
                                  {quizAttempt.score.toFixed(1)}%
                                </div>
                              </div>
                              <div className="bg-white/60 rounded-lg p-4 text-center">
                                <div className="text-gray-600 text-sm font-medium">Correct Answers</div>
                                <div className="text-2xl font-bold text-blue-700">
                                  {quizAttempt.correctAnswers}/{quizAttempt.totalQuestions}
                                </div>
                              </div>
                              <div className="bg-white/60 rounded-lg p-4 text-center">
                                <div className="text-gray-600 text-sm font-medium">Passing Score</div>
                                <div className="text-2xl font-bold text-gray-700">{quiz.passingScore}%</div>
                              </div>
                            </div>
                          </div>

                          <Button
                            onClick={() => setShowQuiz(true)}
                            variant="outline"
                            className="w-full h-12 text-base font-semibold border-2 border-purple-200 hover:border-purple-300 hover:bg-purple-50"
                          >
                            <Brain className="h-5 w-5 mr-2" />
                            Review Answers & Explanations
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-xl p-6">
                            <div className="text-center mb-4">
                              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full mb-3">
                                <Brain className="h-8 w-8 text-white" />
                              </div>
                              <h3 className="text-xl font-bold text-purple-800 mb-2">Ready to Test Your Knowledge?</h3>
                              <p className="text-purple-700 text-sm">
                                Complete this quiz to test your understanding of the material covered in this section.
                              </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                              <div className="bg-white/60 rounded-lg p-4 text-center">
                                <div className="text-gray-600 text-sm font-medium">Questions</div>
                                <div className="text-2xl font-bold text-purple-700">{quiz.questions?.length || 0}</div>
                              </div>
                              <div className="bg-white/60 rounded-lg p-4 text-center">
                                <div className="text-gray-600 text-sm font-medium">Time Limit</div>
                                <div className="text-2xl font-bold text-purple-700">30 min</div>
                              </div>
                              <div className="bg-white/60 rounded-lg p-4 text-center">
                                <div className="text-gray-600 text-sm font-medium">Passing Score</div>
                                <div className="text-2xl font-bold text-purple-700">{quiz.passingScore}%</div>
                              </div>
                            </div>
                          </div>

                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-start gap-3">
                              <div className="p-1 bg-blue-100 rounded-full mt-0.5">
                                <svg className="h-4 w-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                </svg>
                              </div>
                              <div>
                                <h4 className="font-semibold text-blue-800 text-sm">Quiz Instructions</h4>
                                <ul className="text-blue-700 text-xs mt-1 space-y-1">
                                  <li>• You have 30 minutes to complete the quiz</li>
                                  <li>• You can only attempt this quiz once</li>
                                  <li>• You can navigate between questions before submitting</li>
                                  <li>• Make sure you have a stable internet connection</li>
                                </ul>
                              </div>
                            </div>
                          </div>

                          <Button
                            onClick={() => setShowQuiz(true)}
                            className="w-full h-14 text-lg font-bold bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-[1.02]"
                          >
                            <Brain className="h-5 w-5 mr-3" />
                            Start Quiz Now
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Resources Card */}
              <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg">
                    <Download className="h-5 w-5 text-white" />
                  </div>
                  <h2 className="text-xl font-semibold text-gray-800">Resources</h2>
                </div>

                {resources.length > 0 ? (
                  <div className="space-y-3">
                    {resources.map((resource) => (
                      <Link
                        key={resource.id}
                        href={resource.fileUrl}
                        target="_blank"
                        className="group flex items-center p-4 bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 rounded-xl border border-blue-200/50 transition-all duration-300 hover:shadow-md hover:scale-[1.02]"
                      >
                        <div className="p-2 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg mr-4 group-hover:scale-110 transition-transform duration-300">
                          <File className="h-4 w-4 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-800 group-hover:text-blue-700 transition-colors">
                            {resource.name}
                          </p>
                          <p className="text-sm text-gray-500">Click to download</p>
                        </div>
                        <Download className="h-4 w-4 text-gray-400 group-hover:text-blue-600 transition-colors" />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="p-4 bg-gray-100 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                      <File className="h-8 w-8 text-gray-400" />
                    </div>
                    <p className="text-gray-500">No resources available for this section</p>
                  </div>
                )}
              </div>

              {/* Course Progress Card */}
              <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg">
                    <BookOpen className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-800">Course Progress</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Total Sections</span>
                    <span className="font-medium text-gray-800">{course.sections.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Current Section</span>
                    <span className="font-medium text-gray-800">
                      {course.sections.findIndex(s => s.id === section.id) + 1}
                    </span>
                  </div>
                  <div className="pt-2">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full transition-all duration-500"
                        style={{
                          width: `${((course.sections.findIndex(s => s.id === section.id) + 1) / course.sections.length) * 100}%`
                        }}
                      ></div>
                    </div>
                    <p className="text-xs text-gray-500 mt-2 text-center">
                      {Math.round(((course.sections.findIndex(s => s.id === section.id) + 1) / course.sections.length) * 100)}% Complete
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Dialog */}
      <Dialog open={showManualPayment} onOpenChange={setShowManualPayment}>
        <DialogContent className="p-0 border-0 bg-transparent max-w-2xl">
          <VisuallyHidden>
            <DialogTitle>Course Purchase Payment</DialogTitle>
            <DialogDescription>
              Complete your course purchase by submitting payment details and transaction proof
            </DialogDescription>
          </VisuallyHidden>
          <ManualPaymentForm
            course={course}
            onClose={() => setShowManualPayment(false)}
            onSubmitted={handlePaymentSubmitted}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SectionsDetails;
