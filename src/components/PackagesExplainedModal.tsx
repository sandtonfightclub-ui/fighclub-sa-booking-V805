import React, { useRef, useEffect } from 'react';

interface PackagesExplainedModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PackagesExplainedModal: React.FC<PackagesExplainedModalProps> = ({ isOpen, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (isOpen && videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {
        // Auto-play failed, that's ok
      });
    } else if (!isOpen && videoRef.current) {
      videoRef.current.pause();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-75" 
        onClick={onClose}
      />
      
      {/* Modal Dialog */}
      <div className="relative bg-gray-900 rounded-2xl w-full max-w-4xl max-h-[92vh] mx-4 flex flex-col shadow-2xl">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-2 right-3 text-white text-4xl leading-none hover:text-red-500 transition-colors z-10 w-10 h-10 flex items-center justify-center"
          aria-label="Close"
        >
          ×
        </button>
        
        {/* Video Content */}
        <div className="p-3 overflow-auto">
          <video
            ref={videoRef}
            controls
            playsInline
            preload="metadata"
            className="w-full max-h-[calc(92vh-60px)] rounded-xl bg-black"
            poster="/media/hero.webp"
          >
            <source src="/media/welcome.mp4" type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </div>
      </div>
    </div>
  );
};

export default PackagesExplainedModal;