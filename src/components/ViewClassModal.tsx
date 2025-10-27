import React, { useEffect, useState } from 'react';

interface ViewClassModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ViewClassModal: React.FC<ViewClassModalProps> = ({ isOpen, onClose }) => {
  const [iframeSrc, setIframeSrc] = useState('');
  
  // YouTube video config
  const CLASS_ID = 'hLgmkbzGF04';
  const START_AT_SECONDS = 3;

  useEffect(() => {
    if (isOpen) {
      setIframeSrc(`https://www.youtube.com/embed/${CLASS_ID}?start=${START_AT_SECONDS}&autoplay=1&rel=0&modestbranding=1`);
    } else {
      setIframeSrc('');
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
        
        {/* YouTube Embed */}
        <div className="p-3 overflow-auto">
          <div className="relative w-full pt-[56.25%] rounded-xl overflow-hidden">
            {iframeSrc && (
              <iframe
                src={iframeSrc}
                className="absolute inset-0 w-full h-full"
                frameBorder="0"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                title="BOXFIT Class"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewClassModal;