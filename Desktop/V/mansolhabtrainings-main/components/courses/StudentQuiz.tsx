"use client";

import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Brain,
  Clock,
  CheckCircle,
  XCircle,
  Award,
  RotateCcw,
  Loader2,
  AlertTriangle,
  BookOpen
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

import { logger } from "@/lib/utils";

interface Question {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string | null;
  position: number;
}

interface Quiz {
  id: string;
  title: string;
  description?: string | null;
  passingScore: number;
  questions: Question[];
}

interface QuizResult {
  question: string;
  options: string[];
  correctAnswer: number;
  studentAnswer: number;
  isCorrect: boolean;
  explanation?: string;
}

interface StudentQuizProps {
  quiz: Quiz;
  sectionId: string;
  onComplete?: () => void;
}

const StudentQuiz = ({ quiz, sectionId, onComplete }: StudentQuizProps) => {
  const router = useRouter();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<number[]>(new Array(quiz.questions.length).fill(-1));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState(30 * 60); // 30 minutes in seconds
  const [quizStarted, setQuizStarted] = useState(false);
  const [questionAnswered, setQuestionAnswered] = useState(false);
  const [showQuestionResult, setShowQuestionResult] = useState(false);

  const handleSubmitQuiz = useCallback(async () => {
    try {
      setIsSubmitting(true);

      const response = await axios.post(`/api/quiz/${quiz.id}/attempt`, {
        answers,
      });

      setResults(response.data);
      setShowResults(true);
      onComplete?.();
      toast.success("Quiz submitted successfully!");
    } catch (error: any) {
      logger.error("Quiz submission error:", error);
      toast({ title: "Error", description: "Failed to submit quiz", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  }, [quiz.id, answers, onComplete]);

  // Timer effect
  useEffect(() => {
    if (!quizStarted || showResults) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleSubmitQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [quizStarted, showResults, handleSubmitQuiz]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerSelect = (answerIndex: number) => {
    if (questionAnswered) return; // Prevent changing answer once selected

    const newAnswers = [...answers];
    newAnswers[currentQuestion] = answerIndex;
    setAnswers(newAnswers);
    setQuestionAnswered(true);
    setShowQuestionResult(true);
  };

  const handleNext = () => {
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setQuestionAnswered(false);
      setShowQuestionResult(false);
    } else {
      // Auto-submit when reaching the last question
      handleSubmitQuiz();
    }
  };

  // Remove previous button functionality - no going back allowed
  const handlePrevious = () => {
    // Disabled - no going back allowed
    return;
  };

  const startQuiz = () => {
    setQuizStarted(true);
  };

  const getAnsweredCount = () => {
    return answers.filter(answer => answer !== -1).length;
  };

  if (!quizStarted) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <Card className="border-2 border-purple-200">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mx-auto mb-4">
              <Brain className="h-8 w-8 text-purple-600" />
            </div>
            <CardTitle className="text-2xl text-slate-800">{quiz.title}</CardTitle>
            {quiz.description && (
              <p className="text-slate-600 mt-2">{quiz.description}</p>
            )}
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{quiz.questions.length}</div>
                <div className="text-sm text-blue-700">Questions</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{quiz.passingScore}%</div>
                <div className="text-sm text-green-700">Passing Score</div>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-orange-600">30</div>
                <div className="text-sm text-orange-700">Minutes</div>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-yellow-800 mb-1">Important Instructions</h3>
                  <ul className="text-yellow-700 text-sm space-y-1">
                    <li>• You have 30 minutes to complete this quiz</li>
                    <li>• You can only attempt this quiz once</li>
                    <li>• You need {quiz.passingScore}% to pass</li>
                    <li>• Make sure you have a stable internet connection</li>
                  </ul>
                </div>
              </div>
            </div>

            <Button
              onClick={startQuiz}
              className="w-full h-12 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-lg font-semibold"
            >
              Start Quiz
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showResults && results) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        {/* Results Header */}
        <Card className="mb-6">
          <CardHeader className="text-center">
            <div className={`flex items-center justify-center w-16 h-16 rounded-full mx-auto mb-4 ${results.isPassed ? 'bg-green-100' : 'bg-red-100'
              }`}>
              {results.isPassed ? (
                <Award className="h-8 w-8 text-green-600" />
              ) : (
                <XCircle className="h-8 w-8 text-red-600" />
              )}
            </div>
            <CardTitle className="text-2xl">
              {results.isPassed ? 'Congratulations!' : 'Quiz Complete'}
            </CardTitle>
            <p className="text-slate-600">
              {results.isPassed
                ? 'You have successfully passed the quiz!'
                : 'You did not meet the passing score this time.'}
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{results.score.toFixed(1)}%</div>
                <div className="text-sm text-blue-700">Your Score</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{results.correctAnswers}</div>
                <div className="text-sm text-green-700">Correct</div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-red-600">{results.totalQuestions - results.correctAnswers}</div>
                <div className="text-sm text-red-700">Incorrect</div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{results.passingScore}%</div>
                <div className="text-sm text-purple-700">Required</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Detailed Results */}
        <div className="space-y-4">
          <h3 className="text-xl font-semibold text-slate-800 mb-4">Review Your Answers</h3>
          {results.results.map((result: QuizResult, index: number) => (
            <Card key={index} className={`border-l-4 ${result.isCorrect ? 'border-l-green-500' : 'border-l-red-500'
              }`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg">Question {index + 1}</CardTitle>
                  <Badge variant={result.isCorrect ? "default" : "destructive"}>
                    {result.isCorrect ? (
                      <CheckCircle className="h-3 w-3 mr-1" />
                    ) : (
                      <XCircle className="h-3 w-3 mr-1" />
                    )}
                    {result.isCorrect ? 'Correct' : 'Incorrect'}
                  </Badge>
                </div>
                <p className="text-slate-700">{result.question}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-2">
                  {result.options.map((option, optionIndex) => (
                    <div
                      key={optionIndex}
                      className={`p-3 rounded-lg border ${optionIndex === result.correctAnswer
                          ? 'bg-green-50 border-green-200 text-green-800'
                          : optionIndex === result.studentAnswer && !result.isCorrect
                            ? 'bg-red-50 border-red-200 text-red-800'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {String.fromCharCode(65 + optionIndex)}.
                        </span>
                        <span>{option}</span>
                        {optionIndex === result.correctAnswer && (
                          <CheckCircle className="h-4 w-4 text-green-600 ml-auto" />
                        )}
                        {optionIndex === result.studentAnswer && !result.isCorrect && (
                          <XCircle className="h-4 w-4 text-red-600 ml-auto" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {result.explanation && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="flex items-start gap-2">
                      <BookOpen className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="font-medium text-blue-800 mb-1">Explanation</h4>
                        <p className="text-blue-700 text-sm">{result.explanation}</p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const currentQ = quiz.questions[currentQuestion];
  const progress = ((currentQuestion + 1) / quiz.questions.length) * 100;

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Quiz Header */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl">{quiz.title}</CardTitle>
              <p className="text-slate-600">
                Question {currentQuestion + 1} of {quiz.questions.length}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-orange-600">
                <Clock className="h-4 w-4" />
                <span className="font-mono font-semibold">{formatTime(timeLeft)}</span>
              </div>
              <Badge variant="outline">
                {getAnsweredCount()}/{quiz.questions.length} Answered
              </Badge>
            </div>
          </div>
          <Progress value={progress} className="mt-4" />
        </CardHeader>
      </Card>

      {/* Current Question */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg mb-4">
            Question {currentQuestion + 1}
          </CardTitle>
          <div className="text-base text-gray-700 leading-relaxed mb-4">
            {currentQ.question && currentQ.question !== `Question ${currentQuestion + 1}`
              ? currentQ.question
              : 'Please add the actual question text when creating the quiz'}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {currentQ.options.map((option, index) => {
            const isSelected = answers[currentQuestion] === index;
            const isCorrect = index === currentQ.correctAnswer;
            const isWrong = isSelected && !isCorrect;

            return (
              <button
                key={index}
                onClick={() => handleAnswerSelect(index)}
                disabled={questionAnswered}
                className={`w-full p-4 text-left rounded-lg border-2 transition-all ${showQuestionResult
                    ? isCorrect
                      ? 'border-green-500 bg-green-50 text-green-800'
                      : isWrong
                        ? 'border-red-500 bg-red-50 text-red-800'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    : isSelected
                      ? 'border-purple-500 bg-purple-50 text-purple-800'
                      : questionAnswered
                        ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${showQuestionResult
                      ? isCorrect
                        ? 'border-green-500 bg-green-500'
                        : isWrong
                          ? 'border-red-500 bg-red-500'
                          : 'border-slate-300'
                      : isSelected
                        ? 'border-purple-500 bg-purple-500'
                        : 'border-slate-300'
                    }`}>
                    {showQuestionResult ? (
                      isCorrect ? (
                        <CheckCircle className="h-3 w-3 text-white" />
                      ) : isWrong ? (
                        <XCircle className="h-3 w-3 text-white" />
                      ) : null
                    ) : (
                      isSelected && <div className="w-2 h-2 bg-white rounded-full" />
                    )}
                  </div>
                  <span className="font-medium">
                    {String.fromCharCode(65 + index)}.
                  </span>
                  <span>{option}</span>
                  {showQuestionResult && isCorrect && (
                    <CheckCircle className="h-4 w-4 text-green-600 ml-auto" />
                  )}
                  {showQuestionResult && isWrong && (
                    <XCircle className="h-4 w-4 text-red-600 ml-auto" />
                  )}
                </div>
              </button>
            );
          })}

          {/* Show explanation immediately after answering */}
          {showQuestionResult && currentQ.explanation && (
            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <BookOpen className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-blue-800 mb-2">Explanation</h4>
                  <p className="text-blue-700 text-sm leading-relaxed">{currentQ.explanation}</p>
                </div>
              </div>
            </div>
          )}

          {/* Show result message */}
          {showQuestionResult && (
            <div className={`mt-4 p-4 rounded-lg border ${answers[currentQuestion] === currentQ.correctAnswer
                ? 'bg-green-50 border-green-200'
                : 'bg-red-50 border-red-200'
              }`}>
              <div className="flex items-center gap-3">
                {answers[currentQuestion] === currentQ.correctAnswer ? (
                  <CheckCircle className="h-6 w-6 text-green-600" />
                ) : (
                  <XCircle className="h-6 w-6 text-red-600" />
                )}
                <div>
                  <h4 className={`font-semibold ${answers[currentQuestion] === currentQ.correctAnswer
                      ? 'text-green-800'
                      : 'text-red-800'
                    }`}>
                    {answers[currentQuestion] === currentQ.correctAnswer
                      ? '🎉 Correct!'
                      : '❌ Incorrect'}
                  </h4>
                  <p className={`text-sm ${answers[currentQuestion] === currentQ.correctAnswer
                      ? 'text-green-700'
                      : 'text-red-700'
                    }`}>
                    {answers[currentQuestion] === currentQ.correctAnswer
                      ? 'Well done! You got it right.'
                      : `The correct answer is ${String.fromCharCode(65 + currentQ.correctAnswer)}.`}
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation - Only show Next/Submit after answering */}
      {showQuestionResult && (
        <div className="flex justify-center mt-6">
          {currentQuestion === quiz.questions.length - 1 ? (
            <Button
              onClick={handleSubmitQuiz}
              disabled={isSubmitting}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 px-8 py-3 text-lg font-semibold"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting Quiz...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5" />
                  Submit Quiz
                </div>
              )}
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 px-8 py-3 text-lg font-semibold"
            >
              <div className="flex items-center gap-2">
                Next Question
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </Button>
          )}
        </div>
      )}

      {/* Progress Indicator */}
      <Card className="mt-6">
        <CardContent className="pt-6">
          <div className="flex justify-center">
            <div className="flex items-center gap-2">
              {quiz.questions.map((_, index) => (
                <div
                  key={index}
                  className={`w-3 h-3 rounded-full transition-all ${index < currentQuestion
                      ? 'bg-green-500'
                      : index === currentQuestion
                        ? questionAnswered
                          ? 'bg-purple-500'
                          : 'bg-purple-300'
                        : 'bg-slate-300'
                    }`}
                />
              ))}
            </div>
          </div>
          <p className="text-center text-sm text-slate-600 mt-2">
            Question {currentQuestion + 1} of {quiz.questions.length}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default StudentQuiz;