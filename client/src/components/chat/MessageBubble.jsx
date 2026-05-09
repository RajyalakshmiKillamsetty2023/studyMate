import { useState } from 'react';
import ReactMarkdown from 'react-markdown';

// ─── Inject markdown + action bar styles once ─────────────────────────────────
const MD_STYLES = `
.sm-md { font-size: 14px; line-height: 1.8; color: #1a1814; }
.sm-md h1 { font-family: var(--font-serif); font-size: 20px; color: #1a1814; margin: 20px 0 10px; letter-spacing: -0.02em; border-bottom: 2px solid #f0ede6; padding-bottom: 6px; }
.sm-md h2 { font-family: var(--font-serif); font-size: 17px; color: #1a1814; margin: 18px 0 8px; letter-spacing: -0.01em; }
.sm-md h3 { font-size: 14px; font-weight: 700; color: #1a1814; margin: 14px 0 6px; }
.sm-md p  { margin: 0 0 12px; line-height: 1.8; }
.sm-md p:last-child { margin-bottom: 0; }
.sm-md ul { margin: 6px 0 12px; padding-left: 0; list-style: none; }
.sm-md ul li { padding-left: 18px; margin-bottom: 6px; line-height: 1.7; position: relative; }
.sm-md ul li::before { content: "›"; position: absolute; left: 0; color: #d97706; font-weight: 700; font-size: 16px; line-height: 1.5; }
.sm-md ol { margin: 6px 0 12px; padding-left: 20px; }
.sm-md ol li { margin-bottom: 6px; line-height: 1.7; padding-left: 4px; }
.sm-md ol li::marker { color: #d97706; font-weight: 600; }
.sm-md strong { font-weight: 700; color: #1a1814; }
.sm-md em { font-style: italic; color: #5c5a54; }
.sm-md code { font-family: 'DM Mono', monospace; font-size: 12.5px; background: #f5f2eb; border: 1px solid #e0dbd2; border-radius: 5px; padding: 2px 7px; color: #b45309; }
.sm-md pre { background: #1c1917; border-radius: 12px; padding: 16px 18px; overflow-x: auto; margin: 12px 0; box-shadow: 0 3px 10px rgba(0,0,0,0.15); }
.sm-md pre code { background: none; border: none; padding: 0; color: #f5f3ef; font-size: 13px; }
.sm-md blockquote { border-left: 3px solid #d97706; margin: 12px 0; padding: 8px 16px; background: #fffbf5; border-radius: 0 10px 10px 0; color: #5c5a54; font-style: italic; }
.sm-md hr { border: none; border-top: 1px solid #e8e3da; margin: 16px 0; }
.sm-md table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
.sm-md th { background: #f5f2eb; border: 1px solid #e0dbd2; padding: 9px 14px; text-align: left; font-weight: 600; color: #1a1814; font-size: 12px; letter-spacing: 0.02em; }
.sm-md td { border: 1px solid #eae7e0; padding: 8px 14px; color: #3c3a34; }
.sm-md tr:nth-child(even) td { background: #faf9f6; }
.sm-md a { color: #2563eb; text-decoration: underline; text-decoration-color: #bfdbfe; }

.msg-actions { opacity: 0; transition: opacity 0.15s ease; display: flex; align-items: center; gap: 4px; }
.msg-wrapper:hover .msg-actions { opacity: 1; }

.action-btn {
  background: #ffffff; border: 1px solid #e0dbd2; border-radius: 7px;
  padding: 5px 8px; cursor: pointer; display: flex; align-items: center; gap: 4px;
  font-size: 11px; color: #9e9b94; font-family: var(--font-sans);
  transition: all 0.12s ease; white-space: nowrap;
}
.action-btn:hover { background: #f5f2eb; color: #1a1814; border-color: #c8c5bc; }
.action-btn.copied { background: #f0faf4; color: #16a34a; border-color: #bbf7d0; }

.source-chip {
  font-size: 11px; padding: 2px 9px;
  background: #f5f2eb;
  border: 1px solid #e0dbd2;
  border-radius: 100px;
  color: #6b6860;
  font-family: 'DM Mono', monospace;
  cursor: pointer;
  transition: all 0.12s ease;
  display: inline-flex; align-items: center; gap: 4px;
}
.source-chip:hover {
  background: #1c1917;
  color: #ffffff;
  border-color: #1c1917;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(0,0,0,0.15);
}
`;

if (typeof document !== 'undefined' && !document.getElementById('sm-md-styles')) {
  const s = document.createElement('style');
  s.id = 'sm-md-styles';
  s.textContent = MD_STYLES;
  document.head.appendChild(s);
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const CopyIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <rect x="4" y="1" width="7" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
    <path d="M1 4h2M1 4v6a1 1 0 001 1h5v-2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
  </svg>
);

const ShareIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <circle cx="9.5" cy="2.5" r="1.5" stroke="currentColor" strokeWidth="1.2"/>
    <circle cx="9.5" cy="9.5" r="1.5" stroke="currentColor" strokeWidth="1.2"/>
    <circle cx="2.5" cy="6" r="1.5" stroke="currentColor" strokeWidth="1.2"/>
    <path d="M4 5.2l4-2M4 6.8l4 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
  </svg>
);

const BookIcon = () => (
  <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
    <path d="M1.5 2a1 1 0 011-1H9a.5.5 0 01.5.5v7a.5.5 0 01-.5.5H2.5a1 1 0 01-1-1V2z" stroke="currentColor" strokeWidth="1.1"/>
    <path d="M3.5 3.5h4M3.5 5.5h4M3.5 7.5h2" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/>
  </svg>
);

const AIAvatar = () => (
  <div style={{
    width: '28px', height: '28px', borderRadius: '8px', flexShrink: 0,
    background: '#1c1917', alignSelf: 'flex-end',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
  }}>
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M7 1.5C4 1.5 2 3.5 2 6c0 1.2.5 2.2 1.3 3L3 11l2.2-.7C5.7 10.4 6.3 10.5 7 10.5c3 0 5-2 5-4.5S10 1.5 7 1.5z"
        fill="white" fillOpacity="0.92"/>
      <circle cx="5" cy="6" r="0.75" fill="#1c1917"/>
      <circle cx="7" cy="6" r="0.75" fill="#1c1917"/>
      <circle cx="9" cy="6" r="0.75" fill="#1c1917"/>
    </svg>
  </div>
);

export const TypingIndicator = () => (
  <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', margin: '8px 0' }}>
    <AIAvatar />
    <div style={{
      padding: '13px 18px', background: '#ffffff',
      border: '1px solid #e8e3da', borderRadius: '4px 18px 18px 18px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
      display: 'flex', alignItems: 'center', gap: '5px',
    }}>
      {[0,1,2].map(i => (
        <div key={i} style={{
          width: '6px', height: '6px', borderRadius: '50%', background: '#c8c5bc',
          animation: 'typingDot 1.2s ease infinite', animationDelay: `${i * 0.18}s`,
        }} />
      ))}
    </div>
  </div>
);

const ActionBar = ({ content, isUser }) => {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { }
  };

  const handleShare = async () => {
    const text = content.slice(0, 300) + (content.length > 300 ? '...' : '');
    if (navigator.share) {
      try { await navigator.share({ title: 'StudyMate', text }); } catch { }
    } else {
      await navigator.clipboard.writeText(text);
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    }
  };

  return (
    <div className="msg-actions" style={{ marginTop: '6px', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
      <button className={`action-btn${copied ? ' copied' : ''}`} onClick={handleCopy}>
        <CopyIcon /> {copied ? 'Copied!' : 'Copy'}
      </button>
      <button className={`action-btn${shared ? ' copied' : ''}`} onClick={handleShare}>
        <ShareIcon /> {shared ? 'Copied!' : 'Share'}
      </button>
    </div>
  );
};

// ─── Source chips — NEXT-3: now clickable, calls onPageClick(pageNumber) ──────
const SourceChips = ({ pages, isUser, onPageClick }) => {
  if (!pages?.length) return null;
  return (
    <div style={{
      marginTop: '10px', paddingTop: '10px',
      borderTop: `1px solid ${isUser ? 'rgba(255,255,255,0.1)' : '#f0ede6'}`,
      display: 'flex', gap: '5px', flexWrap: 'wrap', alignItems: 'center',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: '4px',
        color: isUser ? 'rgba(255,255,255,0.4)' : '#b8b4ac',
        marginRight: '2px',
      }}>
        <BookIcon />
        <span style={{ fontSize: '10px', fontWeight: '600', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          Sources
        </span>
      </div>
      {pages.map((page, i) => (
        isUser ? (
          // User bubbles — non-clickable style (no onPageClick on user messages)
          <span key={i} style={{
            fontSize: '11px', padding: '2px 9px',
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: '100px',
            color: 'rgba(255,255,255,0.8)',
            fontFamily: 'DM Mono, monospace',
          }}>pg {page}</span>
        ) : (
          // AI bubbles — clickable, opens SourcePageModal
          <button
            key={i}
            className="source-chip"
            onClick={() => onPageClick?.(page)}
            title={`View page ${page} content`}
          >
            <BookIcon />
            pg {page}
          </button>
        )
      ))}
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────
const MessageBubble = ({ message, onQuestionClick, onPageClick }) => {
  const [hoveredQ, setHoveredQ] = useState(null);
  const isUser = message.role === 'user';

  // System pill
  if (message.role === 'system') {
    return (
      <div style={{ textAlign: 'center', margin: '20px 0 10px' }}>
        <span style={{
          fontSize: '11px', color: '#9e9b94',
          background: 'rgba(255,255,255,0.7)', padding: '3px 14px',
          borderRadius: '100px', border: '1px solid #e0dbd2',
        }}>{message.content}</span>
      </div>
    );
  }

  // Status line
  if (message.type === 'status') {
    const isReady  = message.metadata?.step === 'ready';
    const isError  = message.metadata?.step === 'error';
    const isActive = !isReady && !isError;
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', margin: '3px 0 3px 38px' }}>
        <div style={{
          width: '5px', height: '5px', borderRadius: '50%', flexShrink: 0,
          background: isReady ? '#16a34a' : isError ? '#dc2626' : '#d97706',
          animation: isActive ? 'pulse 1.2s ease infinite' : 'none',
        }} />
        <span style={{
          fontSize: '12px', fontStyle: 'italic',
          color: isReady ? '#16a34a' : isError ? '#dc2626' : '#9e9b94',
        }}>{message.content}</span>
      </div>
    );
  }

  // Summary card
  if (message.type === 'summary') {
    return (
      <div className="msg-wrapper" style={{
        display: 'flex', gap: '10px', alignItems: 'flex-start',
        margin: '16px 0 4px', animation: 'fadeUp 0.3s ease',
      }}>
        <AIAvatar />
        <div style={{ maxWidth: '660px' }}>
          <div style={{
            background: '#fffbf5', border: '1px solid #e8e0d0',
            borderLeft: '3px solid #d97706',
            borderRadius: '4px 18px 18px 18px',
            padding: '16px 20px',
            boxShadow: '0 3px 14px rgba(0,0,0,0.09)',
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: '7px',
              marginBottom: '12px', paddingBottom: '10px',
              borderBottom: '1px solid #f0e8d8',
            }}>
              <div style={{
                width: '22px', height: '22px', borderRadius: '6px',
                background: '#fef3c7', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: '12px',
              }}>📄</div>
              <span style={{
                fontSize: '10px', fontWeight: '700', color: '#d97706',
                letterSpacing: '0.1em', textTransform: 'uppercase',
              }}>Document Summary</span>
            </div>
            <div className="sm-md">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          </div>
          <ActionBar content={message.content} isUser={false} />
        </div>
      </div>
    );
  }

  // Suggested questions (upload-time + NEXT-1 follow-ups after each answer)
  if (message.type === 'suggested_questions') {
    let questions = [];
    try {
      questions = typeof message.content === 'string'
        ? JSON.parse(message.content)
        : message.content;
    } catch { return null; }
    if (!questions?.length) return null;

    // Detect if this is a follow-up block (not the initial upload questions)
    const isFollowUp = message._id?.includes('_fu');

    return (
      <div style={{
        margin: isFollowUp ? '4px 0 14px 38px' : '6px 0 14px 38px',
        animation: 'fadeUp 0.3s ease 0.1s both',
      }}>
        <p style={{
          fontSize: '11px', fontWeight: '600', color: '#b8b4ac',
          letterSpacing: '0.06em', marginBottom: '8px', textTransform: 'uppercase',
          display: 'flex', alignItems: 'center', gap: '5px',
        }}>
          {isFollowUp ? (
            <>
              <span style={{ fontSize: '13px' }}>💡</span> Follow-up questions
            </>
          ) : 'Try asking'}
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxWidth: '540px' }}>
          {questions.map((q, i) => (
            <button key={i} onClick={() => onQuestionClick?.(q)}
              onMouseEnter={() => setHoveredQ(i)} onMouseLeave={() => setHoveredQ(null)}
              style={{
                textAlign: 'left', padding: '10px 14px',
                background: hoveredQ === i ? '#ffffff' : 'rgba(255,255,255,0.6)',
                border: `1px solid ${hoveredQ === i ? '#c8c5bc' : '#e0dbd2'}`,
                borderRadius: '10px', fontSize: '13px',
                color: hoveredQ === i ? '#1a1814' : '#6b6860',
                cursor: 'pointer', fontFamily: 'var(--font-sans)',
                transition: 'all 0.12s ease',
                display: 'flex', alignItems: 'center', gap: '10px',
                transform: hoveredQ === i ? 'translateX(3px)' : 'translateX(0)',
                boxShadow: hoveredQ === i ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              <span style={{
                width: '20px', height: '20px', borderRadius: '5px', flexShrink: 0,
                background: hoveredQ === i ? '#f5f2eb' : '#f0ede6',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '10px', fontWeight: '700', color: '#9e9b94',
              }}>{i + 1}</span>
              {q}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (message.type === 'quick_actions') return null;

  // ── Regular text message ──────────────────────────────────────────────────
  return (
    <div className="msg-wrapper" style={{
      display: 'flex',
      flexDirection: isUser ? 'row-reverse' : 'row',
      alignItems: 'flex-end', gap: '10px',
      margin: '6px 0', animation: 'fadeUp 0.2s ease',
    }}>
      {!isUser && <AIAvatar />}

      <div style={{ maxWidth: isUser ? '62%' : '74%', display: 'flex', flexDirection: 'column' }}>
        <div style={{
          padding: '13px 18px',
          background: isUser ? '#1c1917' : '#ffffff',
          color: isUser ? '#f5f3ef' : '#1a1814',
          borderRadius: isUser ? '18px 4px 18px 18px' : '4px 18px 18px 18px',
          border: isUser ? 'none' : '1px solid #e8e3da',
          fontSize: '14px', lineHeight: '1.75',
          boxShadow: isUser
            ? '0 3px 14px rgba(28,25,23,0.25)'
            : '0 3px 14px rgba(0,0,0,0.09)',
          wordBreak: 'break-word',
        }}>
          {isUser ? (
            <span style={{ whiteSpace: 'pre-wrap' }}>{message.content}</span>
          ) : (
            <div className="sm-md">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}

          {/* NEXT-3: Source chips — clickable on AI messages */}
          <SourceChips
            pages={message.metadata?.sourcePages}
            isUser={isUser}
            onPageClick={onPageClick}
          />
        </div>

        <ActionBar content={message.content} isUser={isUser} />
      </div>
    </div>
  );
};

export default MessageBubble;