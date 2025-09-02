import { db } from "@/lib/db";
import { clerkClient } from "@clerk/nextjs/server";
import { Course } from "@prisma/client";
import { BookOpen, Clock, Users, Star, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const CourseCard = async ({ course }: { course: Course }) => {
  const clerk = await clerkClient();
  const instructor = await clerk.users.getUser(course.instructorId);

  let level;

  if (course.levelId) {
    level = await db.level.findUnique({
      where: {
        id: course.levelId,
      },
    });
  }

  return (
    <Link
      href={`/courses/${course.id}/overview`}
      className="group block bg-white rounded-2xl xs:rounded-3xl shadow-sm hover:shadow-xl transition-all duration-700 border border-gray-100 hover:border-gray-200 overflow-hidden transform hover:-translate-y-1 hover:scale-[1.02]"
    >
      {/* Image Container */}
      <div className="relative h-40 xs:h-48 sm:h-56 overflow-hidden bg-gradient-to-br from-slate-50 to-gray-100">
        <Image
          src={course.imageUrl || "/image_placeholder.webp"}
          alt={course.title}
          width={400}
          height={240}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />

        {/* Overlay Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60" />

        {/* Level Badge */}
        {level && (
          <div className="absolute top-2 xs:top-3 sm:top-4 left-2 xs:left-3 sm:left-4">
            <span className="inline-flex items-center px-2 xs:px-2.5 sm:px-3 py-1 xs:py-1.5 rounded-full text-xs font-semibold bg-white/90 backdrop-blur-sm text-slate-700 shadow-lg border border-white/20">
              <BookOpen className="w-2.5 h-2.5 xs:w-3 xs:h-3 mr-1 xs:mr-1.5" />
              <span className="hidden xs:inline">{level.name}</span>
              <span className="xs:hidden">{level.name.slice(0, 3)}</span>
            </span>
          </div>
        )}

        {/* Rating */}
        <div className="absolute top-2 xs:top-3 sm:top-4 right-2 xs:right-3 sm:right-4">
          <div className="flex items-center gap-0.5 xs:gap-1 bg-white/90 backdrop-blur-sm rounded-full px-2 xs:px-2.5 py-1 xs:py-1.5 shadow-lg border border-white/20">
            <Star className="w-3 h-3 xs:w-3.5 xs:h-3.5 text-amber-400 fill-current" />
            <span className="text-xs font-semibold text-slate-700">4.8</span>
          </div>
        </div>

        {/* Price Badge */}
        <div className="absolute bottom-2 xs:bottom-3 sm:bottom-4 right-2 xs:right-3 sm:right-4">
          <div className="bg-slate-900/90 backdrop-blur-sm text-white px-2.5 xs:px-3 sm:px-4 py-1.5 xs:py-2 rounded-xl xs:rounded-2xl shadow-lg border border-white/10">
            <span className="text-sm xs:text-base sm:text-lg font-bold">
              <span className="hidden xs:inline">PKR </span>
              <span className="xs:hidden">₨</span>
              {course.price}
            </span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-3 xs:p-4 sm:p-6">
        {/* Course Title */}
        <h3 className="text-base xs:text-lg sm:text-xl font-bold text-slate-900 mb-2 xs:mb-3 line-clamp-2 leading-tight group-hover:text-slate-700 transition-colors duration-300">
          {course.title}
        </h3>

        {/* Course Meta */}
        <div className="flex items-center gap-2 xs:gap-3 sm:gap-4 mb-3 xs:mb-4 text-xs xs:text-sm text-slate-500">
          <div className="flex items-center gap-1 xs:gap-1.5">
            <Clock className="w-3 h-3 xs:w-4 xs:h-4" />
            <span className="hidden xs:inline">Self-paced</span>
            <span className="xs:hidden">Self</span>
          </div>
          <div className="flex items-center gap-1 xs:gap-1.5">
            <Users className="w-3 h-3 xs:w-4 xs:h-4" />
            <span className="hidden xs:inline">1.2k students</span>
            <span className="xs:hidden">1.2k</span>
          </div>
        </div>

        {/* Instructor */}
        {instructor && (
          <div className="flex items-center gap-2 xs:gap-3 mb-4 xs:mb-5 sm:mb-6">
            <div className="relative">
              <Image
                src={instructor.imageUrl || "/avatar_placeholder.jpg"}
                alt={instructor.fullName || "Instructor"}
                width={32}
                height={32}
                className="w-8 h-8 xs:w-10 xs:h-10 rounded-full border-2 border-gray-100 shadow-sm"
              />
              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 xs:w-3.5 xs:h-3.5 bg-emerald-400 rounded-full border-2 border-white shadow-sm" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-800 text-xs xs:text-sm truncate">
                {instructor.fullName || "Instructor"}
              </p>
              <p className="text-xs text-slate-500 hidden xs:block">Course Instructor</p>
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 xs:gap-2">
            <div className="w-1.5 h-1.5 xs:w-2 xs:h-2 bg-emerald-400 rounded-full" />
            <span className="text-xs xs:text-sm font-medium text-slate-600">
              <span className="hidden xs:inline">Available Now</span>
              <span className="xs:hidden">Available</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 xs:gap-2 text-slate-700 group-hover:text-slate-900 transition-colors duration-300">
            <span className="font-semibold text-xs xs:text-sm">
              <span className="hidden xs:inline">View Course</span>
              <span className="xs:hidden">View</span>
            </span>
            <div className="w-6 h-6 xs:w-7 xs:h-7 sm:w-8 sm:h-8 rounded-full bg-slate-100 group-hover:bg-slate-200 flex items-center justify-center transition-all duration-300 group-hover:scale-110">
              <ArrowRight className="w-3 h-3 xs:w-3.5 xs:h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Border Accent */}
      <div className="h-0.5 xs:h-1 bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 group-hover:from-blue-400 group-hover:via-indigo-500 group-hover:to-purple-400 transition-all duration-700" />
    </Link>
  );
};

export default CourseCard;
