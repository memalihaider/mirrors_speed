"use client";

import { Course } from "@prisma/client";
import { ColumnDef } from "@tanstack/react-table";
import { Pencil, ArrowUpDown, DollarSign, Eye, BookOpen } from "lucide-react";
import Link from "next/link";

import { Badge } from "../ui/badge";
import { Button } from "../ui/button";

export const teacherColumns: ColumnDef<Course>[] = [
  {
    accessorKey: "title",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="hover:bg-gradient-to-r hover:from-green-50 hover:to-emerald-50 hover:text-green-700 transition-all duration-300 font-semibold text-xs xs:text-sm sm:text-base p-1 xs:p-2 sm:p-3"
        >
          <BookOpen className="mr-1 xs:mr-2 h-3 w-3 xs:h-4 xs:w-4 text-green-600" />
          <span className="hidden xs:inline">Course </span>Title
          <ArrowUpDown className="ml-1 xs:ml-2 h-3 w-3 xs:h-4 xs:w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const title = row.getValue("title") as string;
      return (
        <div className="font-medium text-slate-800 hover:text-green-700 transition-colors duration-300 max-w-[120px] xs:max-w-[200px] sm:max-w-xs">
          <div className="truncate text-xs xs:text-sm sm:text-base" title={title}>
            {title}
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "price",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="hover:bg-gradient-to-r hover:from-green-50 hover:to-emerald-50 hover:text-green-700 transition-all duration-300 font-semibold text-xs xs:text-sm sm:text-base p-1 xs:p-2 sm:p-3"
        >
          <DollarSign className="mr-1 xs:mr-2 h-3 w-3 xs:h-4 xs:w-4 text-green-600" />
          Price
          <ArrowUpDown className="ml-1 xs:ml-2 h-3 w-3 xs:h-4 xs:w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const price = parseFloat(row.getValue("price"));
      const formatted = new Intl.NumberFormat("en-PK", {
        style: "currency",
        currency: "PKR",
      }).format(price);

      return (
        <div className="flex items-center gap-1 xs:gap-2">
          <div className="p-0.5 xs:p-1 bg-gradient-to-r from-green-100 to-emerald-100 rounded-lg">
            <span className="text-xs font-bold text-green-600">Rs</span>
          </div>
          <span className="font-semibold text-slate-800 text-xs xs:text-sm sm:text-base truncate max-w-[80px] xs:max-w-none">
            {formatted}
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: "isPublished",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="hover:bg-gradient-to-r hover:from-green-50 hover:to-emerald-50 hover:text-green-700 transition-all duration-300 font-semibold text-xs xs:text-sm sm:text-base p-1 xs:p-2 sm:p-3"
        >
          <Eye className="mr-1 xs:mr-2 h-3 w-3 xs:h-4 xs:w-4 text-green-600" />
          Status
          <ArrowUpDown className="ml-1 xs:ml-2 h-3 w-3 xs:h-4 xs:w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const isPublished = row.getValue("isPublished") || false;

      return (
        <Badge
          className={`font-semibold transition-all duration-300 text-xs px-2 py-1 ${isPublished
              ? "bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:from-green-700 hover:to-emerald-700 shadow-lg"
              : "bg-gradient-to-r from-slate-100 to-slate-200 text-slate-600 hover:from-slate-200 hover:to-slate-300"
            }`}
        >
          {isPublished ? "Published" : "Draft"}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    header: ({ column }) => (
      <div className="text-xs xs:text-sm sm:text-base font-semibold">Actions</div>
    ),
    cell: ({ row }) => (
      <Link
        href={`/teacher/courses/${row.original.id}/basic`}
        className="group flex gap-1 xs:gap-2 items-center px-2 xs:px-3 py-1 xs:py-2 rounded-lg hover:bg-gradient-to-r hover:from-green-50 hover:to-emerald-50 transition-all duration-300 text-green-600 hover:text-green-700 font-medium text-xs xs:text-sm"
      >
        <div className="p-0.5 xs:p-1 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors duration-300">
          <Pencil className="h-2.5 w-2.5 xs:h-3 xs:w-3" />
        </div>
        <span className="hidden xs:inline">Edit </span>
        <span className="xs:hidden">Edit</span>
        <span className="hidden sm:inline">Course</span>
        <div className="w-3 h-3 xs:w-4 xs:h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-1.5 h-1.5 xs:w-2 xs:h-2 border-r-2 border-b-2 border-green-600 transform rotate-[-45deg]" />
        </div>
      </Link>
    ),
  },
];