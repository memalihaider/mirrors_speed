"use client";

import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Course } from "@prisma/client";

import { Button } from "@/components/ui/button";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import RichEditor from "@/components/custom/RichEditor";
import { ComboBox } from "../custom/ComboBox";
import FileUpload from "../custom/FileUpload";
import Link from "next/link";
import axios from "axios";
import { usePathname, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
    Loader2,
    BookOpen,
    Tag,
    DollarSign,
    FileText,
    Layers,
    Save,
    X,
    ImageIcon
} from "lucide-react";
import TeacherDelete from "../custom/TeacherDelete";
import PublishButton from "../custom/PublishButton";

import { logger } from '@/lib/utils';

const formSchema = z.object({
    title: z.string().min(2, {
        message: "Title is required and must be at least 2 characters long",
    }),
    subtitle: z.string().optional(),
    description: z.string().optional(),
    categoryId: z.string().min(1, {
        message: "Category is required",
    }),
    subCategoryId: z.string().min(1, {
        message: "Subcategory is required",
    }),
    levelId: z.string().optional(),
    imageUrl: z.string().optional(),
    price: z.coerce.number().optional(),
});

interface TeacherEditCourseFormProps {
    course: Course;
    categories: {
        label: string; // name of category
        value: string; // categoryId
        subCategories: { label: string; value: string }[];
    }[];
    levels: { label: string; value: string }[];
    isCompleted: boolean;
}

const TeacherEditCourseForm = ({
    course,
    categories,
    levels,
    isCompleted,
}: TeacherEditCourseFormProps) => {
    const router = useRouter();
    const pathname = usePathname();

    // 1. Define your form.
    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            title: course.title,
            subtitle: course.subtitle || "",
            description: course.description || "",
            categoryId: course.categoryId,
            subCategoryId: course.subCategoryId,
            levelId: course.levelId || "",
            imageUrl: course.imageUrl || "",
            price: course.price || undefined,
        },
    });

    const { isValid, isSubmitting } = form.formState;

    // 2. Define a submit handler.
    const onSubmit = async (values: z.infer<typeof formSchema>) => {
        try {
            await axios.patch(`/api/courses/${course.id}`, values);
            toast.success("Course Updated");
            router.refresh();
        } catch (err) {
            logger.error("Failed to update the course", err);
            toast.error("Something went wrong!");
        }
    };

    const routes = [
        {
            label: "Basic Information",
            path: `/teacher/courses/${course.id}/basic`,
            icon: BookOpen,
        },
        {
            label: "Curriculum",
            path: `/teacher/courses/${course.id}/sections`,
            icon: Layers,
        },
    ];

    return (
        <div className="space-y-4 xs:space-y-6 sm:space-y-8">
            {/* Navigation Tabs */}
            <div className="bg-white rounded-lg xs:rounded-xl shadow-lg border border-slate-200 overflow-hidden">
                <div className="bg-gradient-to-r from-slate-50 to-green-50 px-3 xs:px-4 sm:px-6 py-3 xs:py-4 border-b border-slate-200">
                    <h3 className="text-base xs:text-lg font-semibold text-slate-800 mb-3 xs:mb-4">Course Management</h3>
                    <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
                        <div className="flex flex-col xs:flex-row gap-2">
                            {routes.map((route) => {
                                const Icon = route.icon;
                                const isActive = pathname === route.path;
                                return (
                                    <Link key={route.path} href={route.path}>
                                        <Button
                                            variant={isActive ? "default" : "outline"}
                                            className={`
                        w-full xs:w-auto flex items-center gap-2 transition-all duration-200 text-sm xs:text-base
                        ${isActive
                                                    ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg'
                                                    : 'hover:bg-green-50 hover:border-green-300 hover:text-green-700'
                                                }
                      `}
                                        >
                                            <Icon className="h-3 w-3 xs:h-4 xs:w-4" />
                                            <span className="hidden xs:inline">{route.label}</span>
                                            <span className="xs:hidden">{route.label.split(' ')[0]}</span>
                                        </Button>
                                    </Link>
                                );
                            })}
                        </div>

                        <div className="flex gap-2 xs:gap-3 items-start">
                            <PublishButton
                                disabled={!isCompleted}
                                courseId={course.id}
                                isPublished={course.isPublished}
                                page="Course"
                            />
                            <TeacherDelete item="course" courseId={course.id} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Form */}
            <div className="bg-white rounded-lg xs:rounded-xl shadow-lg border border-slate-200 overflow-hidden">
                <div className="p-4 xs:p-6 sm:p-8">
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 xs:space-y-8">
                            {/* Basic Information Section */}
                            <div className="space-y-4 xs:space-y-6">
                                <div className="flex items-center gap-2 xs:gap-3 pb-3 xs:pb-4 border-b border-slate-200">
                                    <div className="flex items-center justify-center w-8 h-8 xs:w-10 xs:h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg">
                                        <BookOpen className="h-4 w-4 xs:h-5 xs:w-5 text-white" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <h3 className="text-lg xs:text-xl font-semibold text-slate-800 leading-tight">Basic Information</h3>
                                        <p className="text-slate-600 text-xs xs:text-sm">Essential details about your course</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-4 xs:gap-6">
                                    <FormField
                                        control={form.control}
                                        name="title"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-slate-700 font-medium flex items-center gap-2 text-sm xs:text-base">
                                                    <FileText className="h-3 w-3 xs:h-4 xs:w-4 text-green-600" />
                                                    Course Title <span className="text-red-500">*</span>
                                                </FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder="Ex: Web Development for Beginners"
                                                        className="h-10 xs:h-12 text-sm xs:text-base border-slate-300 focus:border-green-500 focus:ring-green-500/20 transition-all duration-200"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="subtitle"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-slate-700 font-medium flex items-center gap-2 text-sm xs:text-base">
                                                    <FileText className="h-3 w-3 xs:h-4 xs:w-4 text-green-600" />
                                                    Subtitle
                                                </FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder="Ex: Become a Full-stack Developer with just ONE course..."
                                                        className="h-10 xs:h-12 text-sm xs:text-base border-slate-300 focus:border-green-500 focus:ring-green-500/20 transition-all duration-200"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <FormField
                                    control={form.control}
                                    name="description"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-slate-700 font-medium flex items-center gap-2">
                                                <FileText className="h-4 w-4 text-green-600" />
                                                Description <span className="text-red-500">*</span>
                                            </FormLabel>
                                            <FormControl>
                                                <div className="border border-slate-300 rounded-lg overflow-hidden focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-500/20 transition-all duration-200">
                                                    <RichEditor
                                                        placeholder="What is this course about?"
                                                        {...field}
                                                    />
                                                </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            {/* Categories and Level Section */}
                            <div className="space-y-6">
                                <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
                                    <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-lg">
                                        <Tag className="h-5 w-5 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-semibold text-slate-800">Categories & Level</h3>
                                        <p className="text-slate-600 text-sm">Classify your course for better discoverability</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <FormField
                                        control={form.control}
                                        name="categoryId"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-col">
                                                <FormLabel className="text-slate-700 font-medium">
                                                    Category <span className="text-red-500">*</span>
                                                </FormLabel>
                                                <FormControl>
                                                    <ComboBox
                                                        options={categories}
                                                        className="h-12 border-slate-300 focus:border-green-500"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="subCategoryId"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-col">
                                                <FormLabel className="text-slate-700 font-medium">
                                                    Subcategory <span className="text-red-500">*</span>
                                                </FormLabel>
                                                <FormControl>
                                                    <ComboBox
                                                        options={
                                                            categories.find(
                                                                (category) =>
                                                                    category.value === form.watch("categoryId")
                                                            )?.subCategories || []
                                                        }
                                                        className="h-12 border-slate-300 focus:border-green-500"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="levelId"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-col">
                                                <FormLabel className="text-slate-700 font-medium">
                                                    Level <span className="text-red-500">*</span>
                                                </FormLabel>
                                                <FormControl>
                                                    <ComboBox
                                                        options={levels}
                                                        className="h-12 border-slate-300 focus:border-green-500"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            {/* Media and Pricing Section */}
                            <div className="space-y-6">
                                <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
                                    <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-600 rounded-lg">
                                        <ImageIcon className="h-5 w-5 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-semibold text-slate-800">Media & Pricing</h3>
                                        <p className="text-slate-600 text-sm">Upload course banner and set pricing</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                    <FormField
                                        control={form.control}
                                        name="imageUrl"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-col">
                                                <FormLabel className="text-slate-700 font-medium flex items-center gap-2">
                                                    <ImageIcon className="h-4 w-4 text-green-600" />
                                                    Course Banner <span className="text-red-500">*</span>
                                                </FormLabel>
                                                <FormControl>
                                                    <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 hover:border-green-400 transition-colors duration-200">
                                                        <FileUpload
                                                            value={field.value || ""}
                                                            onChange={(url) => field.onChange(url)}
                                                            endpoint="courseBanner"
                                                            page="Edit Course"
                                                        />
                                                    </div>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="price"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-slate-700 font-medium flex items-center gap-2">
                                                    <DollarSign className="h-4 w-4 text-green-600" />
                                                    Price <span className="text-red-500">*</span> (USD)
                                                </FormLabel>
                                                <FormControl>
                                                    <div className="relative">
                                                        <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                                                        <Input
                                                            type="number"
                                                            step="0.01"
                                                            placeholder="29.99"
                                                            className="h-12 pl-10 border-slate-300 focus:border-green-500 focus:ring-green-500/20 transition-all duration-200"
                                                            {...field}
                                                        />
                                                    </div>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-4 pt-6 border-t border-slate-200">
                                <Link href="/teacher/courses">
                                    <Button
                                        variant="outline"
                                        type="button"
                                        className="h-12 px-6 border-slate-300 hover:bg-slate-50 hover:border-slate-400 transition-all duration-200 flex items-center gap-2"
                                    >
                                        <X className="h-4 w-4" />
                                        Cancel
                                    </Button>
                                </Link>
                                <Button
                                    type="submit"
                                    disabled={!isValid || isSubmitting}
                                    className="h-12 px-8 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="h-4 w-4" />
                                            Save Changes
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </Form>
                </div>
            </div>
        </div>
    );
};

export default TeacherEditCourseForm;