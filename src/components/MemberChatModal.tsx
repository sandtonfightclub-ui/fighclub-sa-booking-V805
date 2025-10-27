import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
// Member auth context not needed here as memberData is passed as prop

interface MemberChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  memberData?: any;
  guestMode?: boolean;
}

const MemberChatModal: React.FC<MemberChatModalProps> = ({ isOpen, onClose, memberData, guestMode = false }) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [showGuestForm, setShowGuestForm] = useState(guestMode && !memberData);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  // Audio notification
  const playNotificationSound = () => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const audioContext = audioContextRef.current;
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
      console.log('Audio notification not available:', error);
    }
  };

  // Load or create conversation
  const initializeConversation = async () => {
    if (memberData) {
      // Member mode
      let { data: existingSession } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('member_id', memberData.id)
        .eq('status', 'active')
        .maybeSingle();

      if (!existingSession) {
        const { data: newSession, error } = await supabase
          .from('chat_sessions')
          .insert([{
            member_id: memberData.id,
            member_name: `${memberData.first_name} ${memberData.last_name}`,
            member_email: memberData.email,
            status: 'active',
            started_at: new Date().toISOString()
          }])
          .select()
          .single();

        if (newSession) {
          setConversationId(newSession.id);
        }
      } else {
        setConversationId(existingSession.id);
      }
    }
  };

  // Load messages
  const loadMessages = async () => {
    if (!conversationId) return;

    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (data) {
      setMessages(data);
      scrollToBottom();
    }
  };

  // Send message
  const sendMessage = async () => {
    if (!messageInput.trim() || !conversationId) return;

    const newMessage = {
      conversation_id: conversationId,
      sender_type: 'member',
      sender_name: memberData ? `${memberData.first_name} ${memberData.last_name}` : guestName,
      message: messageInput,
      created_at: new Date().toISOString(),
      read_by_member: true,
      read_by_staff: false
    };

    // Optimistically add message to local state immediately
    setMessages((prev) => [...prev, newMessage as any]);
    setMessageInput('');
    scrollToBottom();

    const { error } = await supabase.from('chat_messages').insert([newMessage]);

    if (!error) {
      await supabase
        .from('chat_sessions')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', conversationId);
    } else {
      // If insert failed, remove the optimistic message
      setMessages((prev) => prev.filter(msg => msg.created_at !== newMessage.created_at));
      setMessageInput(messageInput);
    }
  };

  // Handle guest form submission
  const handleGuestSubmit = async () => {
    if (!guestName.trim() || !guestEmail.trim()) return;

    const { data: newSession, error } = await supabase
      .from('chat_sessions')
      .insert([{
        member_name: guestName,
        member_email: guestEmail,
        status: 'active',
        started_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (newSession) {
      setConversationId(newSession.id);
      setShowGuestForm(false);
    }
  };

  const handleOpen = () => {
    if (!conversationId) {
      if (memberData && !guestMode) {
        initializeConversation();
      }
    }
  };

  // Update guest form visibility when auth state changes
  useEffect(() => {
    setShowGuestForm(guestMode && !memberData);
  }, [guestMode, memberData]);

  // Real-time subscription
  useEffect(() => {
    if (!conversationId) return;

    const channel = supabase
      .channel(`chat_messages_widget:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          const newMsg = payload.new as any;
          
          // Check if this message is a duplicate of an optimistic update
          setMessages((prev) => {
            // If the new message has an id, check if we have an optimistic message (no id) with the same content
            const hasOptimistic = prev.some(msg => 
              !msg.id && // No database id (optimistic)
              msg.message === newMsg.message &&
              msg.sender_type === newMsg.sender_type &&
              Math.abs(new Date(msg.created_at).getTime() - new Date(newMsg.created_at).getTime()) < 3000 // Within 3 seconds
            );
            
            if (hasOptimistic && newMsg.id) {
              // Replace the optimistic message with the real one
              return prev.map(msg => 
                !msg.id && 
                msg.message === newMsg.message && 
                msg.sender_type === newMsg.sender_type &&
                Math.abs(new Date(msg.created_at).getTime() - new Date(newMsg.created_at).getTime()) < 3000
                  ? newMsg
                  : msg
              );
            }
            
            // Check if exact message already exists (with id)
            const exists = prev.some(msg => 
              msg.id && newMsg.id && msg.id === newMsg.id
            );
            
            if (exists) return prev;
            return [...prev, newMsg];
          });
          
          if (newMsg.sender_type === 'staff') {
            playNotificationSound();
            if (!isOpen) {
              setUnreadCount((prev) => prev + 1);
              setNotificationMessage(`New message from ${newMsg.sender_name}`);
              setShowNotification(true);
              setTimeout(() => setShowNotification(false), 5000);
            }
          }
          scrollToBottom();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, isOpen]);

  // Mark as read when opened
  useEffect(() => {
    if (isOpen && conversationId) {
      setUnreadCount(0);
      supabase
        .from('chat_messages')
        .update({ read_by_member: true })
        .eq('conversation_id', conversationId)
        .eq('sender_type', 'staff')
        .eq('read_by_member', false);
    }
  }, [isOpen, conversationId]);

  useEffect(() => {
    if (conversationId) {
      loadMessages();
    }
  }, [conversationId]);

  useEffect(() => {
    if (isOpen) {
      handleOpen();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      {/* Visual Notification Popup */}
      {showNotification && (
        <div className="fixed top-6 right-6 z-50 animate-slide-in-right">
          <div className="bg-green-500 text-white px-6 py-4 rounded-lg shadow-2xl flex items-center gap-3 min-w-[300px]">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <div>
              <p className="font-semibold">New Message</p>
              <p className="text-sm text-green-50">{notificationMessage}</p>
            </div>
            <button onClick={() => setShowNotification(false)} className="ml-2 text-white/80 hover:text-white">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Chat Modal */}
      <div className="fixed bottom-6 right-6 w-96 h-[600px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden border border-gray-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-red-600 to-red-700 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold">Chat Support</h3>
              <p className="text-xs text-red-100">We're here to help</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Guest Form */}
        {showGuestForm ? (
          <div className="flex-1 p-6 flex flex-col justify-center bg-gray-50">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h4 className="text-lg font-bold text-gray-900 mb-4">Start a Conversation</h4>
              <p className="text-sm text-gray-600 mb-6">Please provide your details to get started</p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Your Name</label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Your Email</label>
                  <input
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="john@example.com"
                  />
                </div>
                <button
                  onClick={handleGuestSubmit}
                  disabled={!guestName.trim() || !guestEmail.trim()}
                  className="w-full bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold py-3 rounded-lg hover:from-red-700 hover:to-red-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  Start Chat
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Messages */}
            <div className="flex-1 p-4 overflow-y-auto bg-gray-50 space-y-3">
              {messages.length === 0 && (
                <div className="text-center text-gray-500 py-8">
                  <p className="text-sm">No messages yet. Start the conversation!</p>
                </div>
              )}
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${
                    msg.sender_type === 'member' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[75%] px-4 py-2 rounded-2xl ${
                      msg.sender_type === 'member'
                        ? 'bg-red-600 text-white'
                        : 'bg-white text-gray-900 border border-gray-200'
                    }`}
                  >
                    {msg.sender_type === 'staff' && (
                      <p className="text-xs font-semibold text-red-600 mb-1">{msg.sender_name}</p>
                    )}
                    <p className="text-sm">{msg.message}</p>
                    <p className={`text-xs mt-1 ${
                      msg.sender_type === 'member' ? 'text-red-100' : 'text-gray-400'
                    }`}>
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 bg-white border-t border-gray-200">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Type your message..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <button
                  onClick={sendMessage}
                  disabled={!messageInput.trim()}
                  className="bg-gradient-to-r from-red-600 to-red-700 text-white px-6 py-2 rounded-lg hover:from-red-700 hover:to-red-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold"
                >
                  Send
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default MemberChatModal;
