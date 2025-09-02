"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Eye, User, Monitor, Play, Clock, TrendingUp, BookOpen } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import axios from "axios";
import toast from "react-hot-toast";
import { logger } from "@/lib/utils";

interface StudentVideoData {
    id: string;
    studentName: string;
    studentEmail: string;
    userId: string;
    totalVideos: number;
    watchedVideos: number;
    completedVideos: number;
    totalWatchTime: number;
    averageWatchPercentage: number;
    lastActivity: string | null;
    videoProgress: {
        sectionId: string;
        sectionTitle: string;
        courseTitle: string;
        watchTimeSeconds: number;
        videoDurationSeconds: number;
        watchPercentage: number;
        isCompleted: boolean;
        lastWatchedAt: string | null;
        completedAt: string | null;
    }[];
}

interface StudentVideoAnalyticsProps {
    courseId?: string;
}

const StudentVideoAnalytics = ({ courseId }: StudentVideoAnalyticsProps) => {
    const [students, setStudents] = useState<StudentVideoData[]>([]);
    const [filteredStudents, setFilteredStudents] = useState<StudentVideoData[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedStudent, setSelectedStudent] = useState<StudentVideoData | null>(null);
    const [searchTerm, setSearchTerm] = useState("");

    const fetchStudentVideoData = useCallback(async () => {
        try {
            setIsLoading(true);
            const params = new URLSearchParams();
            if (courseId) params.append("courseId", courseId);

            const response = await axios.get(`/api/instructor/student-video-analytics?${params}`);
            setStudents(response.data);
            setFilteredStudents(response.data);
        } catch (error) {
            logger.error("Failed to fetch student video data:", error);
            toast.error("Failed to load student video analytics");
        } finally {
            setIsLoading(false);
        }
    }, [courseId]);

    useEffect(() => {
        fetchStudentVideoData();
    }, [fetchStudentVideoData]);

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

    const formatDuration = (seconds: number) => {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;

        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        } else if (minutes > 0) {
            return `${minutes}m ${secs}s`;
        } else {
            return `${secs}s`;
        }
    };

    const getWatchProgressBadge = (percentage: number) => {
        if (percentage === 0) return <Badge variant="outline" className="text-gray-600 border-gray-600">Not Started</Badge>;
        if (percentage < 25) return <Badge variant="outline" className="text-red-600 border-red-600">Just Started</Badge>;
        if (percentage < 50) return <Badge variant="outline" className="text-orange-600 border-orange-600">In Progress</Badge>;
        if (percentage < 75) return <Badge variant="outline" className="text-blue-600 border-blue-600">Good Progress</Badge>;
        if (percentage < 100) return <Badge variant="outline" className="text-purple-600 border-purple-600">Almost Done</Badge>;
        return <Badge variant="outline" className="text-green-600 border-green-600">Completed</Badge>;
    };

    const getCompletionBadge = (completed: number, total: number) => {
        const percentage = total > 0 ? (completed / total) * 100 : 0;
        if (percentage === 0) return <Badge variant="outline" className="text-gray-600 border-gray-600">Not Started</Badge>;
        if (percentage < 25) return <Badge variant="outline" className="text-red-600 border-red-600">Just Started</Badge>;
        if (percentage < 50) return <Badge variant="outline" className="text-orange-600 border-orange-600">In Progress</Badge>;
        if (percentage < 75) return <Badge variant="outline" className="text-blue-600 border-blue-600">Good Progress</Badge>;
        if (percentage < 100) return <Badge variant="outline" className="text-purple-600 border-purple-600">Almost Done</Badge>;
        return <Badge variant="outline" className="text-green-600 border-green-600">All Completed</Badge>;
    };

    if (isLoading) {
        return <div className="flex justify-center p-8">Loading student video analytics...</div>;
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
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Monitor className="h-5 w-5" />
                        Student Video Analytics
                    </CardTitle>
                    <CardDescription>
                        Monitor student video engagement and watch time across all courses
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {filteredStudents.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            {students.length === 0 ? "No student video data found" : "No students found matching your search"}
                        </div>
                    ) : (
                        <>
                            {/* Desktop Table View */}
                            <div className="hidden lg:block">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Student</TableHead>
                                            <TableHead>Videos Progress</TableHead>
                                            <TableHead>Watch Time</TableHead>
                                            <TableHead>Completion Rate</TableHead>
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
                                                            <Progress value={student.totalVideos > 0 ? (student.watchedVideos / student.totalVideos) * 100 : 0} className="w-16 h-2" />
                                                            <span className="text-xs">{student.watchedVideos}/{student.totalVideos}</span>
                                                        </div>
                                                        {getCompletionBadge(student.completedVideos, student.totalVideos)}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col">
                                                        <span className="font-medium">{formatDuration(student.totalWatchTime)}</span>
                                                        <span className="text-sm text-gray-500">{student.averageWatchPercentage.toFixed(1)}% avg</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex items-center gap-2">
                                                            <Progress value={student.averageWatchPercentage} className="w-16 h-2" />
                                                            <span className="text-xs">{student.averageWatchPercentage.toFixed(1)}%</span>
                                                        </div>
                                                        {getWatchProgressBadge(student.averageWatchPercentage)}
                                                    </div>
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
                                                                    <Monitor className="h-5 w-5" />
                                                                    Video Analytics - {student.studentName}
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

                                  {/* Video Statistics */}
                                                            <div className="bg-blue-50 p-3 sm:p-4 rounded-lg">
                                                                <h3 className="font-semibold text-base sm:text-lg mb-3 flex items-center gap-2">
                                                                    <TrendingUp className="h-4 w-4" />
                                                                    Video Engagement Statistics
                                                                </h3>
                                                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
                                                                    <div>
                                                                        <Label className="font-medium">Total Videos</Label>
                                                                        <p className="text-sm font-semibold">{selectedStudent.totalVideos}</p>
                                                                    </div>
                                                                    <div>
                                                                        <Label className="font-medium">Videos Watched</Label>
                                                                        <p className="text-sm font-semibold">{selectedStudent.watchedVideos}</p>
                                                                    </div>
                                                                    <div>
                                                                        <Label className="font-medium">Videos Completed</Label>
                                                                        <p className="text-sm font-semibold">{selectedStudent.completedVideos}</p>
                                                                    </div>
                                                                    <div>
                                                                        <Label className="font-medium">Total Watch Time</Label>
                                                                        <p className="text-sm font-semibold">{formatDuration(selectedStudent.totalWatchTime)}</p>
                                                                    </div>
                                                                </div>
                                                                <div className="mt-4">
                                                                    <Label className="font-medium">Average Watch Percentage</Label>
                                                                    <div className="flex items-center gap-2 mt-1">
                                                                        <Progress value={selectedStudent.averageWatchPercentage} className="flex-1" />
                                                                        <span className="text-sm font-medium">{selectedStudent.averageWatchPercentage.toFixed(1)}%</span>
                                                                    </div>
                                                                    <div className="mt-1 scale-90 origin-left">{getWatchProgressBadge(selectedStudent.averageWatchPercentage)}</div>
                                                                </div>
                                                            </div>

                                                            {/* Video Progress Details */}
                                                            {selectedStudent.videoProgress && selectedStudent.videoProgress.length > 0 && (
                                                                <div className="bg-purple-50 p-3 sm:p-4 rounded-lg">
                                                                    <h3 className="font-semibold text-base sm:text-lg mb-3 flex items-center gap-2">
                                                                        <Play className="h-4 w-4" />
                                                                        Video-wise Progress
                                                                    </h3>
                                                                    <div className="space-y-2 max-h-60 overflow-y-auto">
                                                                        {selectedStudent.videoProgress.map((video, index) => (
                                                                            <div key={`${video.sectionId}-${index}`} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 bg-white rounded border gap-2">
                                                                                <div className="flex-1">
                                                                                    <p className="text-sm font-medium">{video.sectionTitle}</p>
                                                                                    <p className="text-xs text-gray-500">{video.courseTitle}</p>
                                                                                </div>
                                                                                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                                                                                    <div className="flex items-center gap-2">
                                                                                        <Progress value={video.watchPercentage} className="w-16 h-2" />
                                                                                        <span className="text-xs">{video.watchPercentage.toFixed(1)}%</span>
                                                                                    </div>
                                                                                    <div className="text-xs text-gray-600">
                                                                                        {formatDuration(video.watchTimeSeconds)} / {formatDuration(video.videoDurationSeconds)}
                                                                                    </div>
                                                                                    <Badge variant={video.isCompleted ? "default" : "outline"} className="text-xs">
                                                                                        {video.isCompleted ? "Completed" : "In Progress"}
                                                                                    </Badge>
                                                                                </div>
                                                                                <div className="text-xs text-gray-500">
                                                                                    {video.lastWatchedAt
                                                                                        ? `Last: ${new Date(video.lastWatchedAt).toLocaleDateString()}`
                                                                                        : 'Not started'
                                                                                    }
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
                                        <span>Videos Progress:</span>
                                        <span>{student.watchedVideos}/{student.totalVideos}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span>Watch Time:</span>
                                        <span>{formatDuration(student.totalWatchTime)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span>Avg Completion:</span>
                                        <span>{student.averageWatchPercentage.toFixed(1)}%</span>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                </>
          )}
            </CardContent>
        </Card>
    </div >
  );
};

export default StudentVideoAnalytics;