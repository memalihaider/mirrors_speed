import { db } from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import QuizForm from "@/components/instructor/QuizForm";

interface QuizPageProps {
    params: {
        courseId: string;
        sectionId: string;
    };
}

const QuizPage = async ({ params }: QuizPageProps) => {
    const { userId } = await auth();

    if (!userId) {
        return redirect("/sign-in");
    }

    // Verify the instructor owns this course
    const course = await db.course.findUnique({
        where: {
            id: params.courseId,
            instructorId: userId,
        },
    });

    if (!course) {
        return redirect("/instructor/courses");
    }

    // Get the section
    const section = await db.section.findUnique({
        where: {
            id: params.sectionId,
            courseId: params.courseId,
        },
        include: {
            quizzes: {
                include: {
                    questions: {
                        orderBy: {
                            position: "asc",
                        },
                    },
                },
            },
        },
    });

    if (!section) {
        return redirect(`/instructor/courses/${params.courseId}/sections`);
    }

    const existingQuiz = section.quizzes[0]; // Assuming one quiz per section for now

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-blue-50">
            <div className="max-w-6xl mx-auto p-6">
                {/* Breadcrumb */}
                <div className="mb-6">
                    <nav className="flex items-center space-x-2 text-sm text-slate-600">
                        <span>Course</span>
                        <span>/</span>
                        <span className="truncate max-w-32">{course.title}</span>
                        <span>/</span>
                        <span className="truncate max-w-32">{section.title}</span>
                        <span>/</span>
                        <span className="text-purple-600 font-medium">Quiz</span>
                    </nav>
                </div>

                <QuizForm
                    sectionId={params.sectionId}
                    courseId={params.courseId}
                    userRole="instructor"
                    initialData={existingQuiz ? {
                        id: existingQuiz.id,
                        title: existingQuiz.title,
                        description: existingQuiz.description,
                        passingScore: existingQuiz.passingScore,
                        questions: existingQuiz.questions.map((q) => ({
                            question: q.question,
                            options: q.options as string[],
                            correctAnswer: q.correctAnswer,
                            explanation: q.explanation,
                        })),
                    } : undefined}
                />
            </div>
        </div>
    );
};

export default QuizPage;