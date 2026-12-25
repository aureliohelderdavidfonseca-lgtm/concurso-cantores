"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl: string;
}

export default function VideoModal({ isOpen, onClose, videoUrl }: VideoModalProps) {
  const videoRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (isOpen && videoRef.current) {
      const youtubeId = extractYouTubeId(videoUrl);
      if (youtubeId) {
        videoRef.current.src = `https://www.youtube.com/embed/${youtubeId}?autoplay=1`;
      }
    }
  }, [isOpen, videoUrl]);

  const extractYouTubeId = (url: string): string | null => {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  if (!isOpen) return null;

  const youtubeId = extractYouTubeId(videoUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
      <div className="relative w-full max-w-4xl">
        <button
          onClick={onClose}
          className="absolute -top-12 right-0 rounded-full p-2 text-white hover:bg-white/10"
        >
          <X className="h-6 w-6" />
        </button>
        {youtubeId ? (
          <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
            <iframe
              ref={videoRef}
              className="h-full w-full"
              title="Vídeo do cantor"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-2xl bg-slate-800">
            <p className="text-slate-400">Vídeo não disponível</p>
          </div>
        )}
      </div>
    </div>
  );
}
