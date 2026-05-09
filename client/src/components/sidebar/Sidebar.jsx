import { useEffect, useState } from 'react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import ChatList from './ChatList';
import TopicChips from './TopicChips';

const Sidebar = ({ onNewChat }) => {
  const {
    chats, activeChatId, topics, loadingChats,
    fetchChats, openChat, deleteChat,
    sendTopicMessage,
  } = useChat();
  const { user, logout } = useAuth();
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => { fetchChats(); }, []);

  const handleDelete = async (chatId) => {
    // '__cancel__' is sent by the DeleteConfirmCard cancel button
    if (chatId === '__cancel__') {
      setConfirmDelete(null);
      return;
    }

    if (confirmDelete === chatId) {
      // Second click = confirmed
      await deleteChat(chatId);
      setConfirmDelete(null);
    } else {
      // First click = show confirm card
      setConfirmDelete(chatId);
    }
  };

  const handleTopicClick = (topic) => {
    if (!activeChatId) return;
    sendTopicMessage(topic);
  };

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  return (
    <div style={{
      width: '264px', height: '100vh',
      background: '#f2f0ec',
      borderRight: '1px solid #e0ddd6',
      display: 'flex', flexDirection: 'column',
      fontFamily: 'var(--font-sans)', flexShrink: 0,
    }}>

      {/* Logo */}
      <div style={{
        padding: '0 16px', height: '56px',
        display: 'flex', alignItems: 'center', gap: '10px',
        borderBottom: '1px solid #e0ddd6', flexShrink: 0,
      }}>
        <div style={{
          width: '28px', height: '28px', borderRadius: '8px',
          background: '#1c1917',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 1.5C4 1.5 2 3.5 2 6c0 1.2.5 2.2 1.3 3L3 11l2.2-.7C5.7 10.4 6.3 10.5 7 10.5c3 0 5-2 5-4.5S10 1.5 7 1.5z"
              fill="white" fillOpacity="0.9"/>
            <circle cx="5" cy="6" r="0.75" fill="#1c1917"/>
            <circle cx="7" cy="6" r="0.75" fill="#1c1917"/>
            <circle cx="9" cy="6" r="0.75" fill="#1c1917"/>
          </svg>
        </div>
        <span style={{
          fontFamily: 'var(--font-serif)', fontWeight: '400',
          fontSize: '15px', color: '#1a1814', letterSpacing: '-0.01em',
        }}>StudyMate</span>
      </div>

      {/* New chat */}
      <div style={{ padding: '12px 12px 8px' }}>
        <button
          onClick={onNewChat}
          style={{
            width: '100%', padding: '9px 14px',
            background: '#1c1917', color: '#ffffff',
            border: 'none', borderRadius: '9px',
            fontSize: '13px', fontWeight: '500',
            cursor: 'pointer', fontFamily: 'var(--font-sans)',
            display: 'flex', alignItems: 'center', gap: '7px',
            justifyContent: 'center', transition: 'all 0.15s ease',
            boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#2d2a24'; }}
          onMouseLeave={e => { e.currentTarget.style.background = '#1c1917'; }}
        >
          <span style={{
            width: '16px', height: '16px', borderRadius: '4px',
            background: 'rgba(255,255,255,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '13px', lineHeight: 1, flexShrink: 0,
          }}>+</span>
          New Chat
        </button>
      </div>

      {/* Topics */}
      {topics.length > 0 && (
        <div style={{
          padding: '8px 12px 12px',
          borderBottom: '1px solid #e0ddd6',
        }}>
          <p style={{
            fontSize: '9px', fontWeight: '600', color: '#b8b4ac',
            letterSpacing: '0.1em', textTransform: 'uppercase',
            marginBottom: '8px', padding: '0 2px',
          }}>Topics</p>
          <TopicChips
            topics={topics}
            onTopicClick={handleTopicClick}
            disabled={!activeChatId}
          />
        </div>
      )}

      {/* Chat list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0 4px' }}>
        <p style={{
          fontSize: '9px', fontWeight: '600', color: '#b8b4ac',
          letterSpacing: '0.1em', textTransform: 'uppercase',
          padding: '4px 16px 8px',
        }}>Recent</p>

        {loadingChats ? (
          <div style={{ padding: '0 12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{
                height: '48px', borderRadius: '8px',
                background: '#e8e5de',
                animation: 'pulse 1.5s ease infinite',
                animationDelay: `${i * 0.15}s`,
              }} />
            ))}
          </div>
        ) : chats.length === 0 ? (
          <div style={{ padding: '8px 16px' }}>
            <p style={{ fontSize: '13px', color: '#b8b4ac', lineHeight: '1.7' }}>
              No chats yet.<br />
              <span style={{ color: '#6b6860' }}>+ New Chat</span> to begin.
            </p>
          </div>
        ) : (
          <ChatList
            chats={chats}
            activeChatId={activeChatId}
            onSelect={openChat}
            onDelete={handleDelete}
            confirmDelete={confirmDelete}
          />
        )}
      </div>

      {/* User footer */}
      <div style={{
        padding: '10px 12px',
        borderTop: '1px solid #e0ddd6',
        display: 'flex', alignItems: 'center', gap: '10px',
        flexShrink: 0,
      }}>
        <div style={{
          width: '30px', height: '30px', borderRadius: '8px',
          background: '#1c1917',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '11px', fontWeight: '600', color: 'white',
          fontFamily: 'var(--font-serif)', flexShrink: 0,
          letterSpacing: '0.02em',
        }}>{initials}</div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            fontSize: '12px', fontWeight: '500', color: '#1a1814',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>{user?.name}</p>
          <p style={{
            fontSize: '10px', color: '#9e9b94',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>{user?.email}</p>
        </div>

        {/* FIX T-AUTH-29: aria-label="Log out" so test can find it */}
        <button
          onClick={logout}
          aria-label="Log out"
          title="Log out"
          style={{
            background: 'none', border: '1px solid #e0ddd6',
            borderRadius: '7px', cursor: 'pointer',
            padding: '5px 9px', flexShrink: 0,
            color: '#9e9b94', fontSize: '12px',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = '#f5c2c2';
            e.currentTarget.style.color = '#dc2626';
            e.currentTarget.style.background = '#fef2f2';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = '#e0ddd6';
            e.currentTarget.style.color = '#9e9b94';
            e.currentTarget.style.background = 'none';
          }}
        >↪</button>
      </div>
    </div>
  );
};

export default Sidebar;