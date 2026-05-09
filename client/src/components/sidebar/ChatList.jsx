import { useState } from 'react';

const STATUS = {
  ready:      { color: '#16a34a', pulse: false },
  parsing:    { color: '#d97706', pulse: true  },
  chunking:   { color: '#d97706', pulse: true  },
  extracting: { color: '#d97706', pulse: true  },
  uploading:  { color: '#2563eb', pulse: true  },
  error:      { color: '#dc2626', pulse: false },
  idle:       { color: '#c8c5bc', pulse: false },
};

// ── Inline confirm card — appears over the chat item on first delete click ────
const DeleteConfirmCard = ({ chatName, onConfirm, onCancel }) => (
  <div
    onClick={e => e.stopPropagation()}
    style={{
      position: 'absolute', inset: 0, zIndex: 10,
      background: '#fff8f8',
      border: '1px solid #fca5a5',
      borderRadius: '9px',
      padding: '10px 12px',
      display: 'flex', flexDirection: 'column', gap: '8px',
      boxShadow: '0 4px 16px rgba(220,38,38,0.12)',
      animation: 'fadeUp 0.15s ease',
    }}
  >
    <p style={{ fontSize: '12px', fontWeight: '600', color: '#dc2626', margin: 0 }}>
      Delete this chat?
    </p>
    <p style={{
      fontSize: '11px', color: '#6b6860', margin: 0,
      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
    }}>
      "{chatName}"
    </p>
    <div style={{ display: 'flex', gap: '6px' }}>
      <button
        onClick={onConfirm}
        style={{
          flex: 1, padding: '5px 0',
          background: '#dc2626', color: '#fff',
          border: 'none', borderRadius: '6px',
          fontSize: '11px', fontWeight: '600',
          cursor: 'pointer', fontFamily: 'var(--font-sans)',
          transition: 'background 0.12s ease',
        }}
        onMouseEnter={e => e.currentTarget.style.background = '#b91c1c'}
        onMouseLeave={e => e.currentTarget.style.background = '#dc2626'}
      >
        Delete
      </button>
      <button
        onClick={onCancel}
        style={{
          flex: 1, padding: '5px 0',
          background: 'none', color: '#6b6860',
          border: '1px solid #e0ddd6', borderRadius: '6px',
          fontSize: '11px', fontWeight: '500',
          cursor: 'pointer', fontFamily: 'var(--font-sans)',
          transition: 'all 0.12s ease',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#f5f2eb'; e.currentTarget.style.color = '#1a1814'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#6b6860'; }}
      >
        Cancel
      </button>
    </div>
  </div>
);

const ChatList = ({ chats, activeChatId, onSelect, onDelete, confirmDelete }) => {
  const [hovered, setHovered] = useState(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', padding: '0 8px' }}>
      {chats.map((chat, idx) => {
        const isActive = activeChatId === chat._id;
        const isConfirming = confirmDelete === chat._id;
        const s = STATUS[chat.status] || STATUS.idle;
        const isProcessing = ['parsing', 'chunking', 'extracting', 'uploading'].includes(chat.status);

        return (
          <div
            key={chat._id}
            data-testid="chat-item"
            onClick={() => !isConfirming && onSelect(chat._id)}
            onMouseEnter={() => setHovered(chat._id)}
            onMouseLeave={() => setHovered(null)}
            style={{
              padding: '9px 10px', borderRadius: '9px',
              background: isActive ? '#ffffff' : 'transparent',
              border: isActive ? '1px solid #e0ddd6' : '1px solid transparent',
              cursor: isConfirming ? 'default' : 'pointer',
              transition: 'all 0.12s ease',
              display: 'flex', alignItems: 'flex-start', gap: '9px',
              boxShadow: isActive ? '0 1px 4px rgba(0,0,0,0.06)' : 'none',
              animation: `fadeIn 0.2s ease ${idx * 0.03}s both`,
              position: 'relative',
              // Hover bg when not active and not confirming
              ...(!isActive && !isConfirming && hovered === chat._id
                ? { background: '#ece9e3' }
                : {}),
            }}
          >
            {/* Inline delete confirm flashcard */}
            {isConfirming && (
              <DeleteConfirmCard
                chatName={chat.name || 'Untitled'}
                onConfirm={() => onDelete(chat._id)}
                onCancel={() => onDelete('__cancel__')}
              />
            )}

            {/* Status dot */}
            <div style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: s.color, flexShrink: 0, marginTop: '5px',
              animation: s.pulse ? 'pulse 1.2s ease infinite' : 'none',
            }} />

            {/* Text */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{
                fontSize: '13px', fontWeight: isActive ? '500' : '400',
                color: isActive ? '#1a1814' : '#5c5a54',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                lineHeight: 1.35, marginBottom: '3px',
              }}>
                {chat.name || 'Untitled'}
              </p>
              <p style={{ fontSize: '11px', color: '#b8b4ac', lineHeight: 1 }}>
                {isProcessing
                  ? <span style={{ color: s.color }}>{chat.status}…</span>
                  : `${chat.messageCount || 0} messages`
                }
              </p>
            </div>

            {/* Delete button — shown on hover */}
            {!isConfirming && (
              <button
                aria-label="Delete chat"
                onClick={e => { e.stopPropagation(); onDelete(chat._id); }}
                style={{
                  opacity: hovered === chat._id ? 1 : 0,
                  background: 'none', border: 'none',
                  cursor: 'pointer', padding: '1px 4px', flexShrink: 0,
                  borderRadius: '4px', color: '#b8b4ac',
                  fontSize: '16px', lineHeight: 1,
                  transition: 'opacity 0.12s ease, color 0.12s ease',
                }}
                onMouseEnter={e => e.currentTarget.style.color = '#dc2626'}
                onMouseLeave={e => e.currentTarget.style.color = '#b8b4ac'}
              >×</button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ChatList;