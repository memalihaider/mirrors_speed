"use client";

import { useState, useRef, useEffect } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize, RotateCcw } from "lucide-react";

interface VideoPlayerProps {
  videoUrl: string;
  title?: string;
  onProgress?: (currentTime: number, duration: number) => void;
  onComplete?: () => void;
  initialTime?: number;
}

const VideoPlayer = ({
  videoUrl,
  title,
  onProgress,
  onComplete,
  initialTime = 0
}: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Anti-skip functionality
  const [maxWatchedTime, setMaxWatchedTime] = useState(initialTime);
  const [showSkipWarning, setShowSkipWarning] = useState(false);
  const [canShowAlert, setCanShowAlert] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
      if (initialTime > 0) {
        video.currentTime = initialTime;
      }
    };

    const handleTimeUpdate = () => {
      const currentVideoTime = video.currentTime;
      setCurrentTime(currentVideoTime);

      // Update maximum watched time only if user progresses forward naturally
      if (currentVideoTime > maxWatchedTime) {
        setMaxWatchedTime(currentVideoTime);
      }

      if (onProgress) {
        onProgress(currentVideoTime, video.duration);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setMaxWatchedTime(video.duration); // Mark entire video as watched
      if (onComplete) {
        onComplete();
      }
    };

    const handleSeeking = () => {
      const seekTime = video.currentTime;

      // Prevent forward seeking beyond watched content
      if (seekTime > maxWatchedTime) {
        if (canShowAlert) {
          setShowSkipWarning(true);
          setCanShowAlert(false);

          setTimeout(() => {
            setShowSkipWarning(false);
          }, 3000);

          setTimeout(() => {
            setCanShowAlert(true);
          }, 5000);
        }

        // Reset to maximum watched time
        video.currentTime = maxWatchedTime;
      }
    };

    const handleSeeked = () => {
      const seekTime = video.currentTime;

      // Double-check after seeking is complete
      if (seekTime > maxWatchedTime) {
        video.currentTime = maxWatchedTime;
      }
    };

    // Prevent common video extraction methods
    const preventExtraction = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      return false;
    };

    const preventKeyboardShortcuts = (e: KeyboardEvent) => {
      // Prevent common video shortcuts
      if (e.ctrlKey || e.metaKey) {
        // Prevent Ctrl+S (save), Ctrl+U (view source), etc.
        if (['s', 'u', 'i', 'j', 'k'].includes(e.key.toLowerCase())) {
          e.preventDefault();
          return false;
        }
      }
      // Prevent F12 (dev tools)
      if (e.key === 'F12') {
        e.preventDefault();
        return false;
      }
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('seeking', handleSeeking);
    video.addEventListener('seeked', handleSeeked);

    // Additional protection events
    video.addEventListener('contextmenu', preventExtraction);
    video.addEventListener('dragstart', preventExtraction);
    video.addEventListener('selectstart', preventExtraction);
    document.addEventListener('keydown', preventKeyboardShortcuts);

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('seeking', handleSeeking);
      video.removeEventListener('seeked', handleSeeked);
      video.removeEventListener('contextmenu', preventExtraction);
      video.removeEventListener('dragstart', preventExtraction);
      video.removeEventListener('selectstart', preventExtraction);
      document.removeEventListener('keydown', preventKeyboardShortcuts);
    };
  }, [videoUrl, onProgress, onComplete, initialTime, canShowAlert, maxWatchedTime]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;

    const newTime = parseFloat(e.target.value);

    // Prevent forward seeking beyond watched content
    if (newTime > maxWatchedTime) {
      // Show warning notification
      if (canShowAlert) {
        setShowSkipWarning(true);
        setCanShowAlert(false);

        // Hide warning after 3 seconds
        setTimeout(() => {
          setShowSkipWarning(false);
        }, 3000);

        // Reset alert availability after 5 seconds
        setTimeout(() => {
          setCanShowAlert(true);
        }, 5000);
      }

      // Reset to maximum watched time
      video.currentTime = maxWatchedTime;
      setCurrentTime(maxWatchedTime);
      return;
    }

    // Allow backward seeking or seeking within watched content
    video.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;

    const newVolume = parseFloat(e.target.value);
    video.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isMuted) {
      video.volume = volume;
      setIsMuted(false);
    } else {
      video.volume = 0;
      setIsMuted(true);
    }
  };

  const toggleFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;

    if (!isFullscreen) {
      if (video.requestFullscreen) {
        video.requestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
    setIsFullscreen(!isFullscreen);
  };

  const restart = () => {
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = 0;
    setCurrentTime(0);
    if (!isPlaying) {
      video.play();
      setIsPlaying(true);
    }
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className="relative w-full bg-black rounded-lg overflow-hidden group select-none"
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(false)}
      onContextMenu={(e) => e.preventDefault()} // Disable right-click on container
      style={{
        // Additional protection against video extraction
        WebkitUserSelect: 'none',
        MozUserSelect: 'none',
        msUserSelect: 'none',
        userSelect: 'none'
      }}
    >
      <video
        ref={videoRef}
        src={videoUrl}
        className="w-full h-auto"
        onClick={togglePlay}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onKeyDown={(e) => {
          // Prevent arrow key seeking
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            if (canShowAlert) {
              setShowSkipWarning(true);
              setCanShowAlert(false);

              setTimeout(() => {
                setShowSkipWarning(false);
              }, 3000);

              setTimeout(() => {
                setCanShowAlert(true);
              }, 5000);
            }
          }
        }}
        onContextMenu={(e) => e.preventDefault()} // Disable right-click context menu
        controlsList="nodownload nofullscreen noremoteplayback noplaybackrate" // Disable download, fullscreen, remote playback, and playback speed
        disablePictureInPicture={true} // Disable picture-in-picture
        disableRemotePlayback={true} // Disable casting
        playsInline={true} // Force inline playback on mobile
      />

      {/* Skip Warning Notification */}
      {showSkipWarning && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-red-600 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-pulse">
          <div className="flex items-center space-x-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="font-medium">You can&apos;t skip ahead! Watch the video to progress.</span>
          </div>
        </div>
      )}

      {/* Controls Overlay */}
      <div className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
        {/* Progress Bar */}
        <div className="mb-3 relative">
          <input
            type="range"
            min="0"
            max={duration || 0}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer slider"
          />
          {/* Visual indicator of maximum watched position */}
          <div
            className="absolute top-0 h-1 bg-blue-400 rounded-lg pointer-events-none"
            style={{
              width: `${duration > 0 ? (maxWatchedTime / duration) * 100 : 0}%`
            }}
          />
        </div>

        {/* Control Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={togglePlay}
              className="text-white hover:text-gray-300 transition-colors"
            >
              {isPlaying ? <Pause size={24} /> : <Play size={24} />}
            </button>

            <button
              onClick={restart}
              className="text-white hover:text-gray-300 transition-colors"
            >
              <RotateCcw size={20} />
            </button>

            <div className="flex items-center space-x-2">
              <button
                onClick={toggleMute}
                className="text-white hover:text-gray-300 transition-colors"
              >
                {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-20 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <span className="text-white text-sm">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <button
            onClick={toggleFullscreen}
            className="text-white hover:text-gray-300 transition-colors"
          >
            <Maximize size={20} />
          </button>
        </div>
      </div>

      {/* Title Overlay */}
      {title && (
        <div className={`absolute top-0 left-0 right-0 bg-gradient-to-b from-black/60 to-transparent p-4 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
          <h3 className="text-white text-lg font-semibold">{title}</h3>
        </div>
      )}
    </div>
  );
};

export default VideoPlayer;