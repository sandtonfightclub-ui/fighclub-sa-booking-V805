import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import MemberChatModal from './MemberChatModal';
import { useAuth } from '../contexts/AuthContext';

interface FloatingChatWidgetProps {
  guestMode?: boolean;
}

const FloatingChatWidget: React.FC<FloatingChatWidgetProps> = ({ guestMode = false }) => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const location = useLocation();
  const { member } = useAuth();
  
  // If no member is logged in, enable guest mode
  const isGuestMode = !member;

  // Don't show on staff portal pages or chat support page
  // Staff portal includes all pages except public routes and member portal routes
  const isPublicRoute = location.pathname === '/' || 
                       location.pathname.startsWith('/join') || 
                       location.pathname.startsWith('/merch-store') || 
                       location.pathname.startsWith('/welcome') || 
                       location.pathname.startsWith('/payfast-redirect') ||
                       location.pathname.includes('/login');
  
  const isMemberPortalRoute = location.pathname.startsWith('/member-dashboard') ||
                             location.pathname.startsWith('/client-portal') ||
                             location.pathname.startsWith('/member-portal');
  
  // If it's not a public route or member portal route, it's a staff portal route
  const isStaffPortalRoute = !isPublicRoute && !isMemberPortalRoute;
  
  // Hide widget on staff portal pages and chat support
  if (isStaffPortalRoute || location.pathname.startsWith('/chat-support')) {
    return null;
  }

  return (
    <>
      <MemberChatModal 
        isOpen={isChatOpen} 
        onClose={() => setIsChatOpen(false)} 
        memberData={member}
        guestMode={isGuestMode}
      />

      {/* Floating Chat Button - Only show when modal is closed */}
      {!isChatOpen && (
        <button
          onClick={() => setIsChatOpen(true)}
          className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-full shadow-2xl flex items-center justify-center z-50 transition-all duration-200 hover:scale-110 group"
          aria-label="Open chat"
        >
          {/* Chat Icon */}
          <svg className="w-8 h-8 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>

          {/* Pulse animation */}
          <span className="absolute inset-0 rounded-full bg-red-600 animate-ping opacity-75" style={{ animationDuration: '2s' }}></span>
        </button>
      )}
    </>
  );
};

export default FloatingChatWidget;
