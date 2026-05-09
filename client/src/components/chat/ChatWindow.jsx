import { useEffect, useRef, useState, useCallback } from 'react';
import { useChat } from '../../context/ChatContext';
import { sendMessageAPI } from '../../api/chat';
import MessageBubble, { TypingIndicator } from './MessageBubble';
import InputBar from './InputBar';

const WelcomeScreen = () => (
  <div style={{
    flex: 1, display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    padding: '40px',
    background: '#f0ede6',
    backgroundImage: `radial-gradient(circle, #d4cfc6 1px, transparent 1px)`,
    backgroundSize: '24px 24px',
    gap: '32px',
  }}>
    <div style={{ textAlign: 'center' }}>
      <div style={{
        width: '56px', height: '56px', borderRadius: '16px',
        background: '#1c1917',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        margin: '0 auto 20px',
        boxShadow: '0 6px 24px rgba(0,0,0,0.18)',
      }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path d="M12 3C7.5 3 4 6.5 4 10.5c0 2 .9 3.8 2.3 5.1L6 19l3.8-1.2c.7.2 1.4.4 2.2.4 4.5 0 8-3.5 8-7.7S16.5 3 12 3z"
            fill="white" fillOpacity="0.92"/>
          <circle cx="9" cy="10.5" r="1.2" fill="#1c1917"/>
          <circle cx="12" cy="10.5" r="1.2" fill="#1c1917"/>
          <circle cx="15" cy="10.5" r="1.2" fill="#1c1917"/>
        </svg>
      </div>
      <h2 style={{
        fontFamily: 'var(--font-serif)', fontSize: '26px',
        color: '#1a1814', marginBottom: '10px', letterSpacing: '-0.02em',
      }}>Welcome to StudyMate</h2>
      <p style={{ fontSize: '14px', color: '#7a7670', maxWidth: '320px', lineHeight: '1.7', margin: '0 auto' }}>
        Upload a PDF and have a real conversation with your study material.
      </p>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', maxWidth: '440px', width: '100%' }}>
      {[
        { icon: '💬', title: 'Ask questions',  desc: 'Answers grounded in your PDF', accent: '#dbeafe' },
        { icon: '📝', title: 'Generate notes', desc: 'Concise structured summaries',  accent: '#dcfce7' },
        { icon: '❓', title: 'Create quizzes', desc: 'Test your understanding',        accent: '#ede9fe' },
        { icon: '🗺', title: 'Mind maps',      desc: 'Visualize key concepts',         accent: '#fef3c7' },
      ].map((f, i) => (
        <div key={i} style={{
          background: '#ffffff', border: '1px solid #e8e3da',
          borderRadius: '14px', padding: '16px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
          cursor: 'default', transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.12)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.08)'; }}
        >
          <div style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: f.accent, display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '16px', marginBottom: '10px',
          }}>{f.icon}</div>
          <p style={{ fontSize: '13px', fontWeight: '600', color: '#1a1814', marginBottom: '4px' }}>{f.title}</p>
          <p style={{ fontSize: '12px', color: '#9e9b94', lineHeight: '1.5' }}>{f.desc}</p>
        </div>
      ))}
    </div>

    <div style={{
      background: '#ffffff', border: '1px solid #e8e3da', borderRadius: '100px',
      padding: '8px 20px', fontSize: '13px', color: '#7a7670',
      boxShadow: '0 2px 8px rgba(0,0,0,0.07)',
    }}>
      Click <strong style={{ color: '#1a1814' }}>+ New Chat</strong> in the sidebar to begin
    </div>
  </div>
);

const LoadingSkeleton = () => (
  <div style={{ padding: '28px 40px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
    {[200, 140, 220].map((w, i) => (
      <div key={i} style={{
        display: 'flex', alignItems: 'flex-end', gap: '10px',
        flexDirection: i % 2 === 1 ? 'row-reverse' : 'row',
      }}>
        {i % 2 !== 1 && <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: '#ddd9d2', flexShrink: 0, animation: 'pulse 1.4s ease infinite' }} />}
        <div style={{ height: '46px', width: `${w}px`, borderRadius: '14px', background: '#ddd9d2', animation: 'pulse 1.4s ease infinite', animationDelay: `${i * 0.2}s` }} />
      </div>
    ))}
  </div>
);

const ReuploadBanner = ({ onUpload, onDismiss }) => (
  <div style={{
    margin: '12px 48px', padding: '12px 16px',
    background: '#fffbf5', border: '1px solid #fde68a',
    borderLeft: '3px solid #d97706',
    borderRadius: '10px',
    display: 'flex', alignItems: 'center', gap: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    animation: 'fadeUp 0.3s ease',
  }}>
    <span style={{ fontSize: '18px', flexShrink: 0 }}>⚠️</span>
    <div style={{ flex: 1 }}>
      <p style={{ fontSize: '13px', fontWeight: '600', color: '#92400e', marginBottom: '2px' }}>
        PDF index lost — AI service restarted
      </p>
      <p style={{ fontSize: '12px', color: '#b45309', lineHeight: '1.5' }}>
        The free tier clears files on sleep. Re-upload your PDF to continue.
      </p>
    </div>
    <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
      <button onClick={onUpload} style={{
        padding: '6px 14px', background: '#1c1917', color: '#ffffff',
        border: 'none', borderRadius: '7px', fontSize: '12px', fontWeight: '500',
        cursor: 'pointer', fontFamily: 'var(--font-sans)',
        transition: 'background 0.12s ease',
      }}
        onMouseEnter={e => e.currentTarget.style.background = '#2d2a24'}
        onMouseLeave={e => e.currentTarget.style.background = '#1c1917'}
      >Re-upload PDF</button>
      <button onClick={onDismiss} style={{
        padding: '6px 10px', background: 'none', color: '#b45309',
        border: '1px solid #fde68a', borderRadius: '7px', fontSize: '12px',
        cursor: 'pointer', fontFamily: 'var(--font-sans)',
      }}>Dismiss</button>
    </div>
  </div>
);

// ─── Source page modal — NEXT-3 ───────────────────────────────────────────────
const SourcePageModal = ({ page, chatId, onClose }) => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!page || !chatId) return;
    setLoading(true);
    // Fetch raw page text from backend
    fetch(`/api/chats/${chatId}/page/${page}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    })
      .then(r => r.json())
      .then(d => { setText(d.text || 'No text found for this page.'); setLoading(false); })
      .catch(() => { setText('Could not load page content.'); setLoading(false); });
  }, [page, chatId]);

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(28,25,23,0.55)', backdropFilter: 'blur(3px)',
        zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center',
        animation: 'fadeIn 0.15s ease',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#faf9f6', borderRadius: '16px',
          width: '580px', maxWidth: '90vw', maxHeight: '70vh',
          display: 'flex', flexDirection: 'column',
          boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
          border: '1px solid #e0dbd2',
          animation: 'fadeUp 0.2s ease',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid #e8e3da',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '28px', height: '28px', borderRadius: '7px',
              background: '#f5f2eb', border: '1px solid #e0dbd2',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '13px',
            }}>📄</div>
            <div>
              <p style={{ fontSize: '13px', fontWeight: '600', color: '#1a1814' }}>Page {page}</p>
              <p style={{ fontSize: '11px', color: '#9e9b94' }}>Source content from your PDF</p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: '1px solid #e0dbd2',
              borderRadius: '7px', padding: '5px 10px',
              fontSize: '12px', color: '#9e9b94', cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
            }}
          >✕ Close</button>
        </div>

        {/* Content */}
        <div style={{
          flex: 1, overflowY: 'auto',
          padding: '20px 24px',
        }}>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[100, 85, 92, 78].map((w, i) => (
                <div key={i} style={{
                  height: '14px', width: `${w}%`, borderRadius: '4px',
                  background: '#e8e3da', animation: 'pulse 1.4s ease infinite',
                  animationDelay: `${i * 0.1}s`,
                }} />
              ))}
            </div>
          ) : (
            <p style={{
              fontSize: '13.5px', lineHeight: '1.9', color: '#3c3a34',
              fontFamily: 'var(--font-sans)', whiteSpace: 'pre-wrap',
            }}>{text}</p>
          )}
        </div>
      </div>
    </div>
  );
};

const ChatWindow = ({ onUpload }) => {
  const { activeChatId, messages, loadingMessages, addMessage, consumeTopicMessage } = useChat();
  const [sending, setSending] = useState(false);
  const [showReuploadBanner, setShowReuploadBanner] = useState(false);
  const [sourceModal, setSourceModal] = useState(null); // { page: number }
  const bottomRef = useRef();

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, sending]);
  useEffect(() => { setShowReuploadBanner(false); }, [activeChatId]);

  // BUG-2 FIX: Poll for pending topic messages from Sidebar click, fire handleSend
  useEffect(() => {
    if (!activeChatId) return;
    const interval = setInterval(() => {
      const msg = consumeTopicMessage();
      if (msg) handleSend(msg);
    }, 120);
    return () => clearInterval(interval);
  }, [activeChatId, consumeTopicMessage]);

  const handleSend = useCallback(async (content) => {
    if (!activeChatId || sending) return;

    addMessage({
      _id: Date.now().toString(),
      role: 'user', type: 'text', content,
      createdAt: new Date().toISOString(),
    });
    setSending(true);

    try {
      const res = await sendMessageAPI(activeChatId, content);
      const msg = res.data.message;
      addMessage(msg);

      // NEXT-1: backend now also returns follow_up_questions on the message
      if (msg.metadata?.followUpQuestions?.length > 0) {
        addMessage({
          _id: Date.now().toString() + '_fu',
          role: 'assistant',
          type: 'suggested_questions',
          content: JSON.stringify(msg.metadata.followUpQuestions),
          createdAt: new Date().toISOString(),
        });
      }

      // Detect index-lost response — show re-upload banner
      if (
        msg.role === 'assistant' &&
        msg.content?.toLowerCase().includes('search index') &&
        msg.content?.toLowerCase().includes('lost')
      ) {
        setShowReuploadBanner(true);
      }
    } catch {
      addMessage({
        _id: Date.now().toString() + '_err',
        role: 'assistant', type: 'text',
        content: 'Something went wrong. Please try again.',
        createdAt: new Date().toISOString(),
      });
    } finally {
      setSending(false);
    }
  }, [activeChatId, sending, addMessage]);

  if (!activeChatId) return <WelcomeScreen />;

  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden',
      background: '#f0ede6',
      backgroundImage: `radial-gradient(circle, #d4cfc6 1px, transparent 1px)`,
      backgroundSize: '24px 24px',
    }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '28px 48px 16px', display: 'flex', flexDirection: 'column' }}>
        {loadingMessages ? <LoadingSkeleton /> : messages.length === 0 ? (
          <div style={{ textAlign: 'center', marginTop: '80px' }}>
            <p style={{ fontSize: '14px', color: '#9e9b94' }}>Upload a PDF to get started.</p>
          </div>
        ) : messages.map(msg => (
          <MessageBubble
            key={msg._id}
            message={msg}
            onQuestionClick={handleSend}
            onPageClick={(page) => setSourceModal({ page })} // NEXT-3
          />
        ))}
        {sending && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {showReuploadBanner && (
        <ReuploadBanner
          onUpload={() => { setShowReuploadBanner(false); onUpload(); }}
          onDismiss={() => setShowReuploadBanner(false)}
        />
      )}

      <InputBar onSend={handleSend} disabled={sending} onUpload={onUpload} />

      {/* NEXT-3: Source page modal */}
      {sourceModal && (
        <SourcePageModal
          page={sourceModal.page}
          chatId={activeChatId}
          onClose={() => setSourceModal(null)}
        />
      )}
    </div>
  );
};

export default ChatWindow;