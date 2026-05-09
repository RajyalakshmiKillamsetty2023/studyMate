import { useState } from 'react';
import { ChatProvider, useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/sidebar/Sidebar';
import ChatWindow from '../components/chat/ChatWindow';
import UploadModal from '../components/modals/UploadModal';

const ChatLayout = () => {
  const { createChat, openChat, activeChatId, chats } = useChat();
  const { user } = useAuth();
  const [uploadChatId, setUploadChatId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const activeChat = chats.find(c => c._id === activeChatId);

  const handleNewChat = async () => {
    const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    const chat = await createChat(`New Chat — ${today}`);
    await openChat(chat._id);
    setUploadChatId(chat._id);
  };

  return (
    <div style={{
      display: 'flex', height: '100vh', width: '100vw',
      overflow: 'hidden', background: '#f0ede6',
      fontFamily: 'var(--font-sans)',
    }}>
      {/* Sidebar — visibility-hidden when closed so Playwright sees it as not visible */}
      <div
        data-testid="sidebar"
        style={{
          width: sidebarOpen ? '264px' : '0px',
          minWidth: sidebarOpen ? '264px' : '0px',
          transition: 'width 0.2s ease, min-width 0.2s ease',
          overflow: 'hidden', height: '100vh', flexShrink: 0,
          // visibility hidden when collapsed so children are truly not visible to a11y tree
          visibility: sidebarOpen ? 'visible' : 'hidden',
        }}
      >
        <Sidebar onNewChat={handleNewChat} />
      </div>

      {/* Main */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        height: '100vh', overflow: 'hidden', minWidth: 0,
      }}>

        {/* Topbar */}
        <div style={{
          height: '56px', flexShrink: 0,
          borderBottom: '1px solid #e0dbd2',
          background: '#f5f2eb',
          display: 'flex', alignItems: 'center',
          padding: '0 20px', gap: '14px',
        }}>

          {/* Sidebar toggle */}
          <button
            aria-label="Toggle sidebar"
            onClick={() => setSidebarOpen(o => !o)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#9e9b94', padding: '6px',
              borderRadius: '7px', lineHeight: 1,
              transition: 'background 0.15s ease, color 0.15s ease',
              display: 'flex', alignItems: 'center',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#e8e3da'; e.currentTarget.style.color = '#1a1814'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#9e9b94'; }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="4" width="12" height="1.5" rx="0.75" fill="currentColor"/>
              <rect x="2" y="7.25" width="12" height="1.5" rx="0.75" fill="currentColor"/>
              <rect x="2" y="10.5" width="12" height="1.5" rx="0.75" fill="currentColor"/>
            </svg>
          </button>

          {activeChat ? (
            <>
              <span style={{
                fontSize: '14px', fontWeight: '500', color: '#1a1814',
                whiteSpace: 'nowrap', overflow: 'hidden',
                textOverflow: 'ellipsis', maxWidth: '400px',
                fontFamily: 'var(--font-serif)',
              }}>{activeChat.name}</span>

              {activeChat.status === 'ready' && (
                <span style={{
                  fontSize: '11px', padding: '2px 10px',
                  background: '#dcfce7', color: '#16a34a',
                  border: '1px solid #bbf7d0',
                  borderRadius: '100px', fontWeight: '500',
                }}>Ready</span>
              )}
              {['parsing','chunking','extracting','uploading'].includes(activeChat.status) && (
                <span style={{
                  fontSize: '11px', padding: '2px 10px',
                  background: '#fef3c7', color: '#d97706',
                  border: '1px solid #fde68a',
                  borderRadius: '100px', fontWeight: '500',
                  animation: 'pulse 1.5s ease infinite',
                }}>Processing...</span>
              )}
            </>
          ) : (
            <span style={{ fontSize: '14px', color: '#9e9b94', fontFamily: 'var(--font-serif)' }}>
              StudyMate
            </span>
          )}

          {/* Right side */}
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Role badge — T-UI-19 */}
            {user?.role && (
              <span style={{
                fontSize: '11px', padding: '2px 10px',
                background: '#f5f2eb', color: '#6b6860',
                border: '1px solid #e0dbd2',
                borderRadius: '100px', fontWeight: '500',
              }}>◎ {user.role.charAt(0).toUpperCase() + user.role.slice(1)}</span>
            )}

            {/* Upload button — data-testid for unambiguous test targeting */}
            {activeChatId && (
              <button
                data-testid="topbar-upload-btn"
                onClick={() => setUploadChatId(activeChatId)}
                style={{
                  padding: '6px 14px',
                  background: '#ffffff',
                  border: '1px solid #e0dbd2',
                  borderRadius: '8px', fontSize: '12px', fontWeight: '500',
                  color: '#5c5a54', cursor: 'pointer',
                  fontFamily: 'var(--font-sans)',
                  display: 'flex', alignItems: 'center', gap: '6px',
                  transition: 'all 0.15s ease',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.07)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = '#1c1917';
                  e.currentTarget.style.color = 'white';
                  e.currentTarget.style.borderColor = '#1c1917';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = '#ffffff';
                  e.currentTarget.style.color = '#5c5a54';
                  e.currentTarget.style.borderColor = '#e0dbd2';
                }}
              >
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <rect x="1.5" y="9" width="10" height="1.5" rx="0.75" fill="currentColor"/>
                  <path d="M6.5 1.5v6M4 4l2.5-2.5L9 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Upload PDF
              </button>
            )}
          </div>
        </div>

        <ChatWindow onUpload={() => activeChatId && setUploadChatId(activeChatId)} />
      </div>

      {uploadChatId && (
        <UploadModal
          chatId={uploadChatId}
          onClose={() => setUploadChatId(null)}
          onDone={() => setUploadChatId(null)}
        />
      )}
    </div>
  );
};

const ChatPage = () => (
  <ChatProvider>
    <ChatLayout />
  </ChatProvider>
);

export default ChatPage;