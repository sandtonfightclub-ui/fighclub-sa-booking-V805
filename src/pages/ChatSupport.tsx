import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface ChatSession {
  id: string;
  member_id: string | null;
  member_name: string | null;
  member_email: string | null;
  sender_name: string | null;
  sender_email: string | null;
  status: 'active' | 'closed';
  last_message_at: string;
  created_at: string;
}

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_type: 'staff' | 'member';
  sender_id: string | null;
  sender_name: string;
  message: string;
  read_by_member: boolean;
  read_by_staff: boolean;
  created_at: string;
}

const ChatSupport = () => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<'active' | 'all'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [staffName, setStaffName] = useState('Support Team');
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Load staff name
  useEffect(() => {
    const loadStaffInfo = async () => {
      if (!user?.id) return;
      
      const { data } = await supabase
        .from('staff_users')
        .select('first_name, last_name')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (data) {
        setStaffName(`${data.first_name} ${data.last_name}`);
      } else {
        setStaffName('Support Team');
        console.error('Staff user data not found');
      }
    };
    loadStaffInfo();
  }, [user]);

  // Load chat sessions
  const loadSessions = async () => {
    let query = supabase
      .from('chat_sessions')
      .select('*')
      .order('last_message_at', { ascending: false });

    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error loading sessions:', error);
      return;
    }
    setSessions(data || []);
  };

  // Load messages for active session
  const loadMessages = async (sessionId: string) => {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', sessionId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error loading messages:', error);
      return;
    }
    setMessages(data || []);

    // Mark messages as read by staff
    await supabase
      .from('chat_messages')
      .update({ read_by_staff: true })
      .eq('conversation_id', sessionId)
      .eq('sender_type', 'member')
      .eq('read_by_staff', false);

    scrollToBottom();
  };

  // Send message
  const sendMessage = async () => {
    if (!messageInput.trim() || !activeSession) return;

    const messageData = {
      conversation_id: activeSession.id,
      sender_type: 'staff' as const,
      sender_id: user?.id || null,
      sender_name: staffName,
      message: messageInput,
      read_by_member: false,
      read_by_staff: true,
    };

    const { error } = await supabase.from('chat_messages').insert([messageData]);
    if (error) {
      console.error('Error sending message:', error);
      return;
    }

    await supabase
      .from('chat_sessions')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', activeSession.id);

    setMessageInput('');
  };

  // Close chat and create ticket
  const closeAndCreateTicket = async () => {
    if (!activeSession) return;

    const { data: allMessages } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', activeSession.id)
      .order('created_at', { ascending: true });

    const transcript = (allMessages || []).map(
      (msg: ChatMessage) =>
        `[${new Date(msg.created_at).toLocaleString()}] ${msg.sender_name} (${msg.sender_type}): ${msg.message}`
    ).join('\n');

    const ticketData = {
      member_id: activeSession.member_id,
      subject: `Chat Support - ${activeSession.member_name || activeSession.sender_name || 'Guest'}`,
      description: `This ticket was created from a live chat conversation.\n\nMember: ${activeSession.member_name || activeSession.sender_name}\nEmail: ${activeSession.member_email || activeSession.sender_email}\n\n--- Chat Transcript ---\n${transcript}`,
      status: 'open',
      priority: 'medium',
    };

    await supabase.from('support_tickets').insert([ticketData]);
    await supabase.from('chat_sessions').update({ status: 'closed' }).eq('id', activeSession.id);

    setActiveSession(null);
    loadSessions();
  };

  // Auto-scroll to bottom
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
      
      oscillator.frequency.value = 600;
      oscillator.type = 'sine';
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.4);
    } catch (error) {
      console.log('Audio notification not available:', error);
    }
  };

  // Subscribe to session updates
  useEffect(() => {
    loadSessions();

    const channel = supabase
      .channel('chat_sessions_updates')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_sessions' },
        (payload) => {
          const newSession = payload.new as ChatSession;
          // Show notification for new chat session
          playNotificationSound();
          setNotificationMessage(`New chat from ${newSession.member_name || newSession.sender_name || 'Guest'}`);
          setShowNotification(true);
          setTimeout(() => setShowNotification(false), 5000);
          loadSessions();
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'chat_sessions' },
        () => {
          loadSessions();
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'chat_sessions' },
        () => {
          loadSessions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [statusFilter]);

  // Subscribe to message updates
  useEffect(() => {
    if (!activeSession) return;

    loadMessages(activeSession.id);

    const channel = supabase
      .channel(`chat_messages:${activeSession.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `conversation_id=eq.${activeSession.id}`,
        },
        (payload) => {
          const newMsg = payload.new as ChatMessage;
          setMessages((prev) => [...prev, newMsg]);
          
          // Play notification sound for member messages
          if (newMsg.sender_type === 'member') {
            playNotificationSound();
            setNotificationMessage(`New message from ${newMsg.sender_name}`);
            setShowNotification(true);
            setTimeout(() => setShowNotification(false), 5000);
          }
          
          scrollToBottom();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeSession]);

  // Filter sessions by search query
  const filteredSessions = sessions.filter((session) => {
    if (!searchQuery) return true;
    const name = session.member_name || session.sender_name || '';
    const email = session.member_email || session.sender_email || '';
    return (
      name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      email.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <>
      {/* Visual Notification Popup */}
      {showNotification && (
        <div className="fixed top-6 right-6 z-50 animate-slide-in-right">
          <div className="bg-blue-500 text-white px-6 py-4 rounded-lg shadow-2xl flex items-center gap-3 min-w-[300px]">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <div>
              <p className="font-semibold">New Message</p>
              <p className="text-sm text-blue-50">{notificationMessage}</p>
            </div>
            <button onClick={() => setShowNotification(false)} className="ml-2 text-white/80 hover:text-white">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <div className="flex h-[calc(100vh-200px)] bg-gray-50 rounded-lg shadow-lg overflow-hidden">
      {/* Sessions List */}
      <div className="w-1/3 bg-white border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 mb-3">Live Chat Support</h2>
          
          {/* Search */}
          <input
            type="text"
            placeholder="Search conversations..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-3"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          {/* Filters */}
          <div className="flex gap-2">
            <button
              onClick={() => setStatusFilter('active')}
              className={`flex-1 px-3 py-1.5 rounded-lg font-medium text-sm ${
                statusFilter === 'active'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setStatusFilter('all')}
              className={`flex-1 px-3 py-1.5 rounded-lg font-medium text-sm ${
                statusFilter === 'all'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All
            </button>
          </div>
        </div>

        {/* Sessions */}
        <div className="flex-1 overflow-y-auto">
          {filteredSessions.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              No conversations found
            </div>
          ) : (
            filteredSessions.map((session) => (
              <div
                key={session.id}
                onClick={() => setActiveSession(session)}
                className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 ${
                  activeSession?.id === session.id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-semibold text-gray-800">
                    {session.member_name || session.sender_name || 'Guest'}
                  </h3>
                  <span className="text-xs text-gray-500">
                    {new Date(session.last_message_at).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-sm text-gray-600 truncate">
                  {session.member_email || session.sender_email}
                </p>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 text-xs rounded-full ${
                    session.status === 'active'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {session.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 flex flex-col bg-white">
        {activeSession ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <div>
                <h3 className="font-bold text-gray-800">
                  {activeSession.member_name || activeSession.sender_name || 'Guest'}
                </h3>
                <p className="text-sm text-gray-600">
                  {activeSession.member_email || activeSession.sender_email}
                </p>
              </div>
              <button
                onClick={closeAndCreateTicket}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 font-medium"
              >
                Close & Create Ticket
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.sender_type === 'staff' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[70%] px-4 py-2 rounded-lg ${
                      msg.sender_type === 'staff'
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    <p className="text-xs font-semibold mb-1">{msg.sender_name}</p>
                    <p className="text-sm">{msg.message}</p>
                    <p className="text-xs opacity-70 mt-1">
                      {new Date(msg.created_at).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-gray-200 bg-gray-50">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Type your message..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                />
                <button
                  onClick={sendMessage}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium"
                >
                  Send
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <svg
                className="w-16 h-16 mx-auto mb-4 text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
              <h3 className="text-lg font-medium">Select a conversation</h3>
              <p className="text-sm">Choose a chat from the list to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
};

export default ChatSupport;
