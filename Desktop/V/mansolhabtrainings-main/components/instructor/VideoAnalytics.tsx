"use client";

import { useState, useEffect } from "react";
import {
    Play,
    TrendingUp,
    Users,
    CheckCircle,
    Clock,
    BookOpen,
    Eye,
    Pause,
    BarChart3,
    Monitor,
    Calendar,
    Timer,
    Search,
    Filter,
    X,
    User,
    GraduationCap
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { logger } from "@/lib/utils";

interface VideoAnalyticsProps {
    courseId?: string;
    studentId?: string;
}

interface ViewingData {
    id: string;
    studentId: string;
    student: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        class: string | null;
        section: string | null;
    };
    watchTimeSeconds: number;
    videoDurationSeconds: number;
    watchPercentage: number;
    lastWatchedPosition: number;
    isCompleted: boolean;
    completedAt: string | null;
    lastWatchedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

interface VideoAnalytic {
    section: {
        id: string;
        title: string;
        description?: string;
        videoUrl: string;
        position: number;
        isPublished: boolean;
        isFree: boolean;
        videoDuration: number;
    };
    course: {
        id: string;
        title: string;
    };
    stats: {
        totalViews: number;
        completedViews: number;
        incompletedViews: number;
        completionRate: number;
        averageWatchTime: number;
        averageWatchPercentage: number;
        totalWatchTime: number;
    };
    viewingData: ViewingData[];
}

const VideoAnalytics = ({ courseId, studentId }: VideoAnalyticsProps) => {
    const [analytics, setAnalytics] = useState<VideoAnalytic[]>([]);
    const [filteredAnalytics, setFilteredAnalytics] = useState<VideoAnalytic[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedVideo, setSelectedVideo] = useState<VideoAnalytic | null>(null);

    // Filter states
    const [searchTerm, setSearchTerm] = useState("");
    const [courseFilter, setCourseFilter] = useState("all");
    const [completionFilter, setCompletionFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [showFilters, setShowFilters] = useState(false);
    const [viewMode, setViewMode] = useState<"videos" | "students">("videos");

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const params = new URLSearchParams();
                if (courseId) params.append("courseId", courseId);
                if (studentId) params.append("studentId", studentId);

                const response = await fetch(`/api/instructor/video-analytics?${params}`);
                if (response.ok) {
                    const data = await response.json();
                    setAnalytics(data);
                    setFilteredAnalytics(data);
                }
            } catch (error) {
                logger.error("Error fetching video analytics:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchAnalytics();
    }, [courseId, studentId]);

    // Filter analytics based on search and filters
    useEffect(() => {
        let filtered = analytics;

        // Search filter
        if (searchTerm) {
            filtered = filtered.filter(video =>
                video.section.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                video.course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                video.viewingData.some(viewing =>
                    `${viewing.student.firstName} ${viewing.student.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    viewing.student.email.toLowerCase().includes(searchTerm.toLowerCase())
                )
            );
        }

        // Course filter
        if (courseFilter !== "all") {
            filtered = filtered.filter(video => video.course.id === courseFilter);
        }

        // Completion filter
        if (completionFilter !== "all") {
            if (completionFilter === "high") {
                filtered = filtered.filter(video => video.stats.completionRate >= 80);
            } else if (completionFilter === "medium") {
                filtered = filtered.filter(video => video.stats.completionRate >= 50 && video.stats.completionRate < 80);
            } else if (completionFilter === "low") {
                filtered = filtered.filter(video => video.stats.completionRate < 50);
            }
        }

        // Status filter
        if (statusFilter !== "all") {
            if (statusFilter === "published") {
                filtered = filtered.filter(video => video.section.isPublished);
            } else if (statusFilter === "draft") {
                filtered = filtered.filter(video => !video.section.isPublished);
            } else if (statusFilter === "free") {
                filtered = filtered.filter(video => video.section.isFree);
            } else if (statusFilter === "premium") {
                filtered = filtered.filter(video => !video.section.isFree);
            }
        }

        setFilteredAnalytics(filtered);
    }, [analytics, searchTerm, courseFilter, completionFilter, statusFilter]);

    // Get unique courses for filter dropdown
    const uniqueCourses = Array.from(new Set(analytics.map(video => video.course.id)))
        .map(courseId => analytics.find(video => video.course.id === courseId)?.course)
        .filter(Boolean);

    // Get all students with their video progress
    const getAllStudentsWithProgress = () => {
        const studentsMap = new Map();

        analytics.forEach(video => {
            video.viewingData.forEach(viewing => {
                const studentKey = viewing.student.id;
                if (!studentsMap.has(studentKey)) {
                    studentsMap.set(studentKey, {
                        student: viewing.student,
                        videos: [],
                        totalVideos: 0,
                        completedVideos: 0,
                        totalWatchTime: 0,
                        averageCompletion: 0,
                    });
                }

                const studentData = studentsMap.get(studentKey);
                studentData.videos.push({
                    ...viewing,
                    videoTitle: video.section.title,
                    courseTitle: video.course.title,
                    videoDuration: video.section.videoDuration,
                });
                studentData.totalVideos++;
                if (viewing.isCompleted) studentData.completedVideos++;
                studentData.totalWatchTime += viewing.watchTimeSeconds;
            });
        });

        // Calculate average completion for each student
        studentsMap.forEach((studentData, key) => {
            const totalPercentage = studentData.videos.reduce((sum: number, video: any) => sum + video.watchPercentage, 0);
            studentData.averageCompletion = studentData.totalVideos > 0 ? totalPercentage / studentData.totalVideos : 0;
        });

        return Array.from(studentsMap.values());
    };

    const clearAllFilters = () => {
        setSearchTerm("");
        setCourseFilter("all");
        setCompletionFilter("all");
        setStatusFilter("all");
    };

    const activeFiltersCount = [
        searchTerm,
        courseFilter !== "all" ? courseFilter : null,
        completionFilter !== "all" ? completionFilter : null,
        statusFilter !== "all" ? statusFilter : null
    ].filter(Boolean).length;

    const formatDuration = (seconds: number) => {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;

        if (hours > 0) {
            return `${hours}h ${minutes}m ${secs}s`;
        } else if (minutes > 0) {
            return `${minutes}m ${secs}s`;
        } else {
            return `${secs}s`;
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (analytics.length === 0) {
        return (
            <div className="text-center py-8">
                <Play className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-slate-800 mb-2">No Video Data</h3>
                <p className="text-slate-600">No video viewing data found for the selected criteria.</p>
            </div>
        );
    }

    // Calculate overall stats
    const totalVideos = analytics.length;
    const totalViews = analytics.reduce((sum, video) => sum + video.stats.totalViews, 0);
    const totalCompleted = analytics.reduce((sum, video) => sum + video.stats.completedViews, 0);
    const overallCompletionRate = totalViews > 0 ? (totalCompleted / totalViews) * 100 : 0;
    const totalWatchTime = analytics.reduce((sum, video) => sum + video.stats.totalWatchTime, 0);

    return (
        <div className="space-y-6">
            {/* Overall Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                                <Play className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                                <div className="text-2xl font-bold text-blue-600">{totalVideos}</div>
                                <div className="text-sm text-slate-600">Total Videos</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-green-100 rounded-lg">
                                <Users className="h-5 w-5 text-green-600" />
                            </div>
                            <div>
                                <div className="text-2xl font-bold text-green-600">{totalViews}</div>
                                <div className="text-sm text-slate-600">Total Views</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-100 rounded-lg">
                                <TrendingUp className="h-5 w-5 text-purple-600" />
                            </div>
                            <div>
                                <div className="text-2xl font-bold text-purple-600">{overallCompletionRate.toFixed(1)}%</div>
                                <div className="text-sm text-slate-600">Completion Rate</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-orange-100 rounded-lg">
                                <Clock className="h-5 w-5 text-orange-600" />
                            </div>
                            <div>
                                <div className="text-2xl font-bold text-orange-600">{formatDuration(totalWatchTime)}</div>
                                <div className="text-sm text-slate-600">Total Watch Time</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Video List */}
            <div className="space-y-4">
                {analytics.map((videoData) => (
                    <Card key={videoData.section.id} className="hover:shadow-lg transition-shadow">
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                        <Play className="h-5 w-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-lg">{videoData.section.title}</CardTitle>
                                        <div className="flex items-center gap-2 text-sm text-slate-600">
                                            <BookOpen className="h-4 w-4" />
                                            <span>{videoData.course.title}</span>
                                            <Badge variant="outline" className="ml-2">
                                                Section {videoData.section.position}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge variant={videoData.section.isPublished ? "default" : "secondary"}>
                                        {videoData.section.isPublished ? "Published" : "Draft"}
                                    </Badge>
                                    <Badge variant={videoData.section.isFree ? "outline" : "default"}>
                                        {videoData.section.isFree ? "Free" : "Premium"}
                                    </Badge>
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setSelectedVideo(videoData)}
                                            >
                                                <Eye className="h-4 w-4 mr-2" />
                                                View Details
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="max-w-6xl max-h-[80vh] overflow-y-auto">
                                            <DialogHeader>
                                                <DialogTitle className="flex items-center gap-2">
                                                    <Play className="h-5 w-5 text-blue-600" />
                                                    {videoData.section.title} - Detailed Analytics
                                                </DialogTitle>
                                                <DialogDescription>
                                                    Comprehensive video viewing analytics and student engagement data
                                                </DialogDescription>
                                            </DialogHeader>

                                            {selectedVideo && (
                                                <div className="space-y-6">
                                                    {/* Video Info */}
                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                                        <div className="text-center p-3 bg-slate-50 rounded-lg">
                                                            <div className="text-lg font-bold text-slate-800">
                                                                {formatDuration(selectedVideo.section.videoDuration)}
                                                            </div>
                                                            <div className="text-sm text-slate-600">Video Duration</div>
                                                        </div>
                                                        <div className="text-center p-3 bg-blue-50 rounded-lg">
                                                            <div className="text-lg font-bold text-blue-600">{selectedVideo.stats.totalViews}</div>
                                                            <div className="text-sm text-blue-700">Total Views</div>
                                                        </div>
                                                        <div className="text-center p-3 bg-green-50 rounded-lg">
                                                            <div className="text-lg font-bold text-green-600">{selectedVideo.stats.completedViews}</div>
                                                            <div className="text-sm text-green-700">Completed</div>
                                                        </div>
                                                        <div className="text-center p-3 bg-orange-50 rounded-lg">
                                                            <div className="text-lg font-bold text-orange-600">
                                                                {formatDuration(selectedVideo.stats.averageWatchTime)}
                                                            </div>
                                                            <div className="text-sm text-orange-700">Avg Watch Time</div>
                                                        </div>
                                                    </div>

                                                    {/* Student Viewing Data */}
                                                    <div>
                                                        <h4 className="text-lg font-semibold mb-4">Student Viewing Details</h4>
                                                        <div className="space-y-3">
                                                            {selectedVideo.viewingData.map((viewing) => (
                                                                <div key={viewing.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className={`w-3 h-3 rounded-full ${viewing.isCompleted ? 'bg-green-500' : 'bg-orange-500'
                                                                            }`}></div>
                                                                        <div>
                                                                            <div className="font-medium">
                                                                                {viewing.student.firstName} {viewing.student.lastName}
                                                                            </div>
                                                                            <div className="text-sm text-slate-600">
                                                                                {viewing.student.email}
                                                                                {viewing.student.class && viewing.student.section && (
                                                                                    <span> • {viewing.student.class} - {viewing.student.section}</span>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    <div className="text-right">
                                                                        <div className="flex items-center gap-4">
                                                                            <div className="text-center">
                                                                                <div className="text-sm font-medium text-slate-800">
                                                                                    {viewing.watchPercentage.toFixed(1)}%
                                                                                </div>
                                                                                <div className="text-xs text-slate-600">Watched</div>
                                                                            </div>
                                                                            <div className="text-center">
                                                                                <div className="text-sm font-medium text-slate-800">
                                                                                    {formatDuration(viewing.watchTimeSeconds)}
                                                                                </div>
                                                                                <div className="text-xs text-slate-600">Duration</div>
                                                                            </div>
                                                                            <div className="text-center">
                                                                                <div className={`text-sm font-medium ${viewing.isCompleted ? 'text-green-600' : 'text-orange-600'
                                                                                    }`}>
                                                                                    {viewing.isCompleted ? 'Completed' : 'In Progress'}
                                                                                </div>
                                                                                <div className="text-xs text-slate-600">
                                                                                    {viewing.lastWatchedAt
                                                                                        ? new Date(viewing.lastWatchedAt).toLocaleDateString()
                                                                                        : 'Never watched'
                                                                                    }
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </DialogContent>
                                    </Dialog>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-blue-600">{videoData.stats.totalViews}</div>
                                    <div className="text-sm text-slate-600">Total Views</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-green-600">{videoData.stats.completedViews}</div>
                                    <div className="text-sm text-slate-600">Completed</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-orange-600">{videoData.stats.incompletedViews}</div>
                                    <div className="text-sm text-slate-600">In Progress</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-purple-600">{videoData.stats.averageWatchPercentage.toFixed(1)}%</div>
                                    <div className="text-sm text-slate-600">Avg Watched</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-indigo-600">{formatDuration(videoData.stats.averageWatchTime)}</div>
                                    <div className="text-sm text-slate-600">Avg Duration</div>
                                </div>
                            </div>

                            {/* Completion Rate Progress */}
                            <div className="space-y-2 mb-4">
                                <div className="flex justify-between text-sm">
                                    <span>Completion Rate</span>
                                    <span className="font-medium">{videoData.stats.completionRate.toFixed(1)}%</span>
                                </div>
                                <Progress value={videoData.stats.completionRate} className="h-2" />
                            </div>

                            {/* Recent Viewing Activity */}
                            {videoData.viewingData.length > 0 && (
                                <div className="mt-4">
                                    <h4 className="text-sm font-medium text-slate-700 mb-2">Recent Viewing Activity</h4>
                                    <div className="space-y-2">
                                        {videoData.viewingData.slice(0, 3).map((viewing) => (
                                            <div key={viewing.id} className="flex items-center justify-between text-sm">
                                                <div className="flex items-center gap-2">
                                                    {viewing.isCompleted ? (
                                                        <CheckCircle className="h-4 w-4 text-green-600" />
                                                    ) : (
                                                        <Pause className="h-4 w-4 text-orange-600" />
                                                    )}
                                                    <span>{viewing.student.firstName} {viewing.student.lastName}</span>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className={`font-medium ${viewing.isCompleted ? 'text-green-600' : 'text-orange-600'
                                                        }`}>
                                                        {viewing.watchPercentage.toFixed(1)}%
                                                    </span>
                                                    <div className="flex items-center gap-1">
                                                        <Timer className="h-3 w-3 text-slate-400" />
                                                        <span className="text-slate-500">
                                                            {formatDuration(viewing.watchTimeSeconds)}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <Calendar className="h-3 w-3 text-slate-400" />
                                                        <span className="text-slate-500">
                                                            {viewing.lastWatchedAt
                                                                ? new Date(viewing.lastWatchedAt).toLocaleDateString()
                                                                : 'Not started'
                                                            }
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
};

export default VideoAnalytics;