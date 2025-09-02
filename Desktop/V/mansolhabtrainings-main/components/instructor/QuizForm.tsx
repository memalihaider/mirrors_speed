"use client";

import { useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray } from "react-hook-form";
import axios from "axios";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { 
  Brain, 
  Plus, 
  Trash2, 
  Save, 
  HelpCircle, 
  CheckCircle,
  AlertCircle,
  Loader2
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { logger } from "@/lib/utils";

const questionSchema = z.object({
  question: z.string().min(10, "Question must be at least 10 characters"),
  options: z.array(z.string().min(1, "Option cannot be empty")).length(4, "Must have exactly 4 options"),
  correctAnswer: z.number().min(0).max(3),
  explanation: z.string().optional(),
});

const quizSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().optional(),
  passingScore: z.number().min(1).max(100),
  questions: z.array(questionSchema).min(1, "Must have at least 1 question"),
});

type QuizFormData = z.infer<typeof quizSchema>;

interface QuizFormProps {
  sectionId: string;
  initialData?: any;
  onSuccess?: () => void;
  userRole?: "instructor" | "teacher";
  courseId?: string;
}

const QuizForm = ({ sectionId, initialData, onSuccess, userRole = "instructor", courseId }: QuizFormProps) => {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<QuizFormData>({
    resolver: zodResolver(quizSchema),
    defaultValues: {
      title: initialData?.title || "",
      description: initialData?.description || "",
      passingScore: initialData?.passingScore || 70,
      questions: initialData?.questions || [
        {
          question: "",
          options: ["", "", "", ""],
          correctAnswer: 0,
          explanation: "",
        }
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "questions",
  });

  const addQuestion = () => {
    append({
      question: "",
      options: ["", "", "", ""],
      correctAnswer: 0,
      explanation: "",
    });
  };

  const onSubmit = async (values: QuizFormData) => {
    try {
      setIsSubmitting(true);
      
      if (initialData) {
        await axios.patch(`/api/sections/${sectionId}/quiz/${initialData.id}`, values);
        toast.success("Quiz updated successfully!");
      } else {
        await axios.post(`/api/sections/${sectionId}/quiz`, values);
        toast.success("Quiz created successfully!");
      }
      
      onSuccess?.();
      
      // Redirect back to the specific section detail page
      if (userRole === "teacher" && courseId) {
        router.push(`/teacher/courses/${courseId}/sections/${sectionId}`);
      } else if (userRole === "instructor" && courseId) {
        router.push(`/instructor/courses/${courseId}/sections/${sectionId}`);
      } else {
        router.refresh();
      }
    } catch (error) {
      logger.error("Quiz submission error:", error);
      toast.error("Something went wrong!");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-xl">
            <Brain className="h-6 w-6 text-purple-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              {initialData ? "Edit Quiz" : "Create Quiz"}
            </h1>
            <p className="text-slate-600">
              Test your students&apos; understanding with interactive quizzes
            </p>
          </div>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {/* Quiz Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-blue-600" />
                Quiz Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quiz Title</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Chapter 1 Assessment"
                        {...field}
                        className="h-12"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Brief description of what this quiz covers..."
                        {...field}
                        rows={3}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="passingScore"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Passing Score (%)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        max="100"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value))}
                        className="h-12 w-32"
                      />
                    </FormControl>
                    <FormDescription>
                      Students need this percentage to pass the quiz
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Questions */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-800">Questions</h2>
              <Button
                type="button"
                onClick={addQuestion}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Question
              </Button>
            </div>

            {fields.map((field, index) => (
              <Card key={field.id} className="relative">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">
                      Question {index + 1}
                    </CardTitle>
                    {fields.length > 1 && (
                      <Button
                        type="button"
                        onClick={() => remove(index)}
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name={`questions.${index}.question`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Question Text</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter your question here..."
                            {...field}
                            rows={3}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[0, 1, 2, 3].map((optionIndex) => (
                      <FormField
                        key={optionIndex}
                        control={form.control}
                        name={`questions.${index}.options.${optionIndex}`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              Option {String.fromCharCode(65 + optionIndex)}
                              {form.watch(`questions.${index}.correctAnswer`) === optionIndex && (
                                <Badge variant="secondary" className="bg-green-100 text-green-700">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Correct
                                </Badge>
                              )}
                            </FormLabel>
                            <FormControl>
                              <div className="flex gap-2">
                                <Input
                                  placeholder={`Option ${String.fromCharCode(65 + optionIndex)}`}
                                  {...field}
                                />
                                <Button
                                  type="button"
                                  variant={
                                    form.watch(`questions.${index}.correctAnswer`) === optionIndex
                                      ? "default"
                                      : "outline"
                                  }
                                  size="sm"
                                  onClick={() => 
                                    form.setValue(`questions.${index}.correctAnswer`, optionIndex)
                                  }
                                  className="px-3"
                                >
                                  {form.watch(`questions.${index}.correctAnswer`) === optionIndex ? (
                                    <CheckCircle className="h-4 w-4" />
                                  ) : (
                                    <div className="w-4 h-4 border-2 border-slate-300 rounded-full" />
                                  )}
                                </Button>
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ))}
                  </div>

                  <FormField
                    control={form.control}
                    name={`questions.${index}.explanation`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Explanation (Optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Explain why this is the correct answer..."
                            {...field}
                            rows={2}
                          />
                        </FormControl>
                        <FormDescription>
                          This will be shown to students after they answer
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Submit Button */}
          <div className="flex justify-end pt-6">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-12 px-8 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Save className="h-4 w-4" />
                  {initialData ? "Update Quiz" : "Create Quiz"}
                </div>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default QuizForm;