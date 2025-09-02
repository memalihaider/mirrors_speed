"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, X } from "lucide-react";

interface SearchFilters {
  searchTerm: string;
  status: string;
  courseId: string;
}

interface TeacherPaymentSearchBarProps {
  onSearch: (filters: SearchFilters) => void;
  courses: { id: string; title: string }[];
}

const TeacherPaymentSearchBar = ({ onSearch, courses }: TeacherPaymentSearchBarProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [status, setStatus] = useState("all");
  const [courseId, setCourseId] = useState("all");

  // Trigger search whenever filters change
  useEffect(() => {
    onSearch({ searchTerm, status, courseId });
  }, [searchTerm, status, courseId, onSearch]);

  const clearFilters = () => {
    setSearchTerm("");
    setStatus("all");
    setCourseId("all");
  };

  const hasActiveFilters = searchTerm || status !== "all" || courseId !== "all";

  return (
    <div className="bg-white p-4 sm:p-6 rounded-xl border border-green-200 shadow-sm">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Filter className="h-5 w-5 text-green-600" />
          <h3 className="font-semibold text-slate-800">Filter Payment Requests</h3>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search students, courses, phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 border-green-200 focus:border-green-500 focus:ring-green-500/20"
            />
          </div>

          {/* Status Filter */}
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="border-green-200 focus:border-green-500 focus:ring-green-500/20">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>

          {/* Course Filter */}
          <Select value={courseId} onValueChange={setCourseId}>
            <SelectTrigger className="border-green-200 focus:border-green-500 focus:ring-green-500/20">
              <SelectValue placeholder="Filter by course" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Courses</SelectItem>
              {courses.map((course) => (
                <SelectItem key={course.id} value={course.id}>
                  {course.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Clear Filters Button */}
          {hasActiveFilters && (
            <Button
              variant="outline"
              onClick={clearFilters}
              className="border-green-200 hover:bg-green-50 hover:border-green-300 text-green-700"
            >
              <X className="h-4 w-4 mr-2" />
              Clear Filters
            </Button>
          )}
        </div>

        {/* Active Filters Summary */}
        {hasActiveFilters && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-green-100">
            <span className="text-sm text-gray-600">Active filters:</span>
            {searchTerm && (
              <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs">
                Search: &quot;{searchTerm}&quot;
              </span>
            )}
            {status !== "all" && (
              <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs">
                Status: {status}
              </span>
            )}
            {courseId !== "all" && (
              <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs">
                Course: {courses.find(c => c.id === courseId)?.title}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherPaymentSearchBar;