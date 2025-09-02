'use client';

import { useDeviceAccess } from "@/hooks/useDeviceAccess";
import DeviceAccessGuard from "@/components/custom/DeviceAccessGuard";
import SectionsDetails from "@/components/sections/SectionsDetails";
import { db } from "@/lib/db";
import { useEffect, useState } from "react";
import { logger } from '@/lib/utils';

interface DeviceAccessWrapperProps {
  courseId: string;
  courseName: string;
  purchase: any;
  course: any;
  section: any;
  userId: string;
  sectionId: string;
}

const DeviceAccessWrapper = ({
  courseId,
  courseName,
  purchase,
  course,
  section,
  userId,
  sectionId
}: DeviceAccessWrapperProps) => {


  const { hasAccess, isLoading, error, registeredDevice } = useDeviceAccess(courseId);
  const [videoData, setVideoData] = useState(null);
  const [resources, setResources] = useState([]);
  const [progress, setProgress] = useState(null);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (purchase) {
        try {
          const [videoResponse, resourcesResponse, progressResponse] = await Promise.all([
            fetch(`/api/sections/${sectionId}/mux`), // Still using this endpoint but it now returns video data
            fetch(`/api/sections/${sectionId}/resources`),
            fetch(`/api/progress/${userId}/${sectionId}`)
          ]);

          const videoResult = videoResponse.ok ? await videoResponse.json() : null;
          const resourcesResult = resourcesResponse.ok ? await resourcesResponse.json() : [];
          const progressResult = progressResponse.ok ? await progressResponse.json() : null;

          setVideoData(videoResult); // This now contains videoUrl instead of playbackId
          setResources(resourcesResult);
          setProgress(progressResult);
        } catch (error) {
          logger.error('Error fetching section data:', error);
        }
      }
      setDataLoading(false);
    };

    fetchData();
  }, [purchase, sectionId, userId]);

  if (dataLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading section data...</p>
        </div>
      </div>
    );
  }

  return (
    <DeviceAccessGuard
      hasAccess={hasAccess && !!purchase}
      isLoading={isLoading}
      error={!purchase ? 'Course not purchased' : error}
      registeredDevice={registeredDevice}
      courseTitle={courseName}
    >
      <SectionsDetails
        course={course}
        section={section}
        purchase={purchase}
        resources={resources}
        progress={progress}
      />
    </DeviceAccessGuard>
  );
};

export default DeviceAccessWrapper;