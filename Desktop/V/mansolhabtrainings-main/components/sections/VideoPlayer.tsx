"use client";

import CustomVideoPlayer from "@/components/custom/VideoPlayer";
import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "@clerk/nextjs";
import { logger } from '@/lib/utils';

interface VideoPlayerComponentProps {
  videoUrl: string;
  className?: string;
  courseId: string;
  sectionId: string;
  onProgressUpdate?: (progress: any) => void;
  title?: string;
}

const VideoPlayerComponent = ({ 
  videoUrl, 
  className, 
  courseId, 
  sectionId, 
  onProgressUpdate,
  title 
}: VideoPlayerComponentProps) => {
  const { userId } = useAuth();
  const [lastUpdateTime, setLastUpdateTime] = useState(0);
  const [initialTime, setInitialTime] = useState(0);

  // Update progress
  const updateProgress = async (currentTime: number, videoDuration: number, isCompleted: boolean = false) => {
    if (!userId || !currentTime || !videoDuration) return;

    const watchPercentage = Math.min((currentTime / videoDuration) * 100, 100);
    
    try {
      const response = await axios.post(`/api/courses/${courseId}/sections/${sectionId}/progress`, {
        watchTimeSeconds: Math.floor(currentTime),
        videoDurationSeconds: Math.floor(videoDuration),
        watchPercentage: Math.round(watchPercentage * 100) / 100,
        lastWatchedPosition: Math.floor(currentTime),
        isCompleted: isCompleted || watchPercentage >= 90,
        lastWatchedAt: new Date().toISOString()
      });
      
      if (onProgressUpdate) {
        onProgressUpdate(response.data);
      }
    } catch (error) {
      logger.error('Failed to update progress:', error);
    }
  };

  const handleProgress = (currentTime: number, duration: number) => {
    // Update progress every 10 seconds
    if (currentTime - lastUpdateTime >= 10) {
      updateProgress(currentTime, duration);
      setLastUpdateTime(currentTime);
    }
  };

  const handleComplete = () => {
    // Mark as completed when video ends
    updateProgress(0, 0, true);
  };

  // Load user's previous progress on component mount
  useEffect(() => {
    const loadProgress = async () => {
      if (!userId) return;
      
      try {
        const response = await axios.get(`/api/courses/${courseId}/sections/${sectionId}/progress`);
        if (response.data && response.data.lastWatchedPosition) {
          setInitialTime(response.data.lastWatchedPosition);
        }
      } catch (error) {
        logger.error('Failed to load progress:', error);
      }
    };

    loadProgress();
  }, [userId, courseId, sectionId]);

  return (
    <div className={className}>
      <CustomVideoPlayer
        videoUrl={videoUrl}
        title={title}
        onProgress={handleProgress}
        onComplete={handleComplete}
        initialTime={initialTime}
      />
    </div>
  );
};

export default VideoPlayerComponent;