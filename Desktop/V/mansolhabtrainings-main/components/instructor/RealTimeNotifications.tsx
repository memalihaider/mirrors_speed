"use client";

import { useState, useEffect } from "react";
import { Bell, Brain, Play, CheckCircle, XCircle, Clock, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { logger } from '@/lib/utils';

interface Notification {
  id: string;
  type: 'quiz' | 'video';
  studentName: string;
  studentEmail: string;
  title: string;
  courseTitle: string;
  sectionTitle: string;
  data: {
    score?: number;
    isPassed?: boolean;
    watchPercentage?: number;
    isCompleted?: boolean;
    duration?: number;
  };
  timestamp: string;
  isRead: boolean;
}

const RealTimeNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  // Simulate real-time notifications (in production, use WebSocket or Server-Sent Events)
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        // Fetch quiz notifications
        const quizResponse = await fetch('/api/instructor/quiz-notifications');
        const videoResponse = await fetch('/api/instructor/video-notifications');
        
        const quizData = quizResponse.ok ? await quizResponse.json() : [];
        const videoData = videoResponse.ok ? await videoResponse.json() : [];
        
        // Combine and sort notifications
        const allNotifications = [
          ...quizData.map((n: any) => ({
            ...n,
            type: 'quiz' as const,
            title: n.quizTitle,
            data: {
              score: n.score,
              isPassed: n.isPassed,
            }
          })),
          ...videoData.map((n: any) => ({
            ...n,
            type: 'video' as const,
            title: n.videoTitle,
            data: {
              watchPercentage: n.watchPercentage,
              isCompleted: n.isCompleted,
              duration: n.watchTimeSeconds,
            }
          }))
        ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        
        setNotifications(allNotifications);
        setUnreadCount(allNotifications.filter(n => !n.isRead).length);
      } catch (error) {
        logger.error('Error fetching notifications:', error);
      }
    };

    fetchNotifications();
    
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const markAsRead = async (notificationId: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const getNotificationIcon = (notification: Notification) => {
    if (notification.type === 'quiz') {
      return notification.data.isPassed ? (
        <CheckCircle className="h-4 w-4 text-green-600" />
      ) : (
        <XCircle className="h-4 w-4 text-red-600" />
      );
    } else {
      return notification.data.isCompleted ? (
        <CheckCircle className="h-4 w-4 text-blue-600" />
      ) : (
        <Play className="h-4 w-4 text-orange-600" />
      );
    }
  };

  const getNotificationBg = (notification: Notification) => {
    if (notification.type === 'quiz') {
      return notification.data.isPassed ? 'bg-green-100' : 'bg-red-100';
    } else {
      return notification.data.isCompleted ? 'bg-blue-100' : 'bg-orange-100';
    }
  };

  const formatNotificationText = (notification: Notification) => {
    if (notification.type === 'quiz') {
      return `Completed quiz "${notification.title}" with ${notification.data.score?.toFixed(1)}%`;
    } else {
      return `Watched ${notification.data.watchPercentage?.toFixed(1)}% of "${notification.title}"`;
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" className="relative p-2">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" align="end">
        <div className="border-b border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Learning Activity
            </h3>
            {unreadCount > 0 && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={markAllAsRead}
                className="text-xs text-blue-600 hover:text-blue-700"
              >
                Mark all read
              </Button>
            )}
          </div>
          <p className="text-sm text-slate-600 mt-1">Real-time student progress updates</p>
        </div>
        
        <div className="max-h-96 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="p-8 text-center">
              <Users className="h-12 w-12 text-slate-400 mx-auto mb-4" />
              <p className="text-slate-600">No recent activity</p>
              <p className="text-slate-500 text-sm">Student progress will appear here</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.slice(0, 15).map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 hover:bg-slate-50 cursor-pointer transition-colors ${
                    !notification.isRead ? 'bg-blue-50/50' : ''
                  }`}
                  onClick={() => markAsRead(notification.id)}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg flex-shrink-0 ${getNotificationBg(notification)}`}>
                      {notification.type === 'quiz' ? (
                        <Brain className="h-4 w-4 text-purple-600" />
                      ) : (
                        <Play className="h-4 w-4 text-blue-600" />
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-slate-800 truncate">
                          {notification.studentName}
                        </p>
                        {!notification.isRead && (
                          <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                        )}
                      </div>
                      
                      <p className="text-sm text-slate-600 mb-1">
                        {formatNotificationText(notification)}
                      </p>
                      
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-slate-500 truncate">
                          {notification.courseTitle} → {notification.sectionTitle}
                        </p>
                        <div className="flex items-center gap-2">
                          {getNotificationIcon(notification)}
                          {notification.type === 'quiz' && (
                            <span className={`text-xs font-medium ${
                              notification.data.isPassed ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {notification.data.isPassed ? 'Passed' : 'Failed'}
                            </span>
                          )}
                          {notification.type === 'video' && (
                            <span className={`text-xs font-medium ${
                              notification.data.isCompleted ? 'text-blue-600' : 'text-orange-600'
                            }`}>
                              {notification.data.isCompleted ? 'Completed' : 'In Progress'}
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-1 mt-2">
                        <Clock className="h-3 w-3 text-slate-400" />
                        <span className="text-xs text-slate-500">
                          {new Date(notification.timestamp).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        {notifications.length > 15 && (
          <div className="border-t border-slate-200 p-4">
            <Button variant="ghost" className="w-full text-sm">
              View all activity
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};

export default RealTimeNotifications;