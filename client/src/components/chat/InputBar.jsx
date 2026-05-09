import { useState, useRef } from 'react';

const QUICK_ACTIONS = [
  { label: 'Notes',          color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', prompt: 'Generate concise notes from this PDF' },
  { label: 'Quiz',           color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', prompt: 'Create a 5-question quiz based on this PDF' },
  { label: 'Question Paper', color: '#0f766e', bg: '#f0fdfa', border: '#99f6e4', prompt: 'Generate an exam question paper from this PDF' },
  { label: 'Mind Map',       color: '#b45309', bg: '#fffbeb', border: '#fde68a', prompt: 'Create a mind map structure for the key concepts in this PDF' },
];

const InputBar = ({ onSend, disabled, onUpload }) => {
  const [value, setValue] = useState('');
  const [hoveredAction, setHoveredAction] = useState(null);
  const textareaRef = useRef();
  const canSend = value.trim() && !disabled;

  const handleSend = () => {
    if (!canSend) return;
    onSend(value.trim());
    setValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleInput = (e) => {
    setValue(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px';
  };

  return (
    <div style={{
      background: '#f0ede6',
      backgroundImage: `radial-gradient(circle, #d4cfc6 1px, transparent 1px)`,
      backgroundSize: '24px 24px',
      padding: '8px 24px 16px',
    }}>
      <div style={{
        background: '#ffffff',
        border: '1px solid #e0dbd2',
        borderRadius: '16px',
        padding: '10px 10px 10px 14px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
      }}>
        {/* Quick action chips */}
        <div style={{ display: 'flex', gap: '6px', marginBottom: '10px', flexWrap: 'wrap' }}>
          {QUICK_ACTIONS.map((action, i) => (
            <button
              key={action.label}
              onClick={() => !disabled && onSend(action.prompt)}
              onMouseEnter={() => setHoveredAction(i)}
              onMouseLeave={() => setHoveredAction(null)}
              disabled={disabled}
              style={{
                padding: '4px 12px',
                background: hoveredAction === i ? action.bg : '#f5f2ec',
                border: `1px solid ${hoveredAction === i ? action.border : '#e8e3da'}`,
                borderRadius: '100px',
                fontSize: '12px', fontWeight: '500',
                color: hoveredAction === i ? action.color : '#9e9b94',
                cursor: disabled ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--font-sans)',
                transition: 'all 0.12s ease',
                opacity: disabled ? 0.45 : 1,
              }}
            >{action.label}</button>
          ))}
        </div>

        {/* Input row */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>

          {/* Upload icon button */}
          <button
            onClick={onUpload}
            disabled={disabled}
            aria-label="Upload PDF"
            title="Upload PDF"
            style={{
              background: 'none', border: 'none',
              cursor: disabled ? 'not-allowed' : 'pointer',
              padding: '3px', flexShrink: 0, color: '#b8b4ac',
              opacity: disabled ? 0.4 : 1, transition: 'color 0.12s ease',
              display: 'flex', alignItems: 'center',
            }}
            onMouseEnter={e => { if (!disabled) e.currentTarget.style.color = '#5c5a54'; }}
            onMouseLeave={e => { e.currentTarget.style.color = '#b8b4ac'; }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="10" width="12" height="1.5" rx="0.75" fill="currentColor"/>
              <path d="M8 2v7M5 5l3-3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder={disabled ? 'StudyMate is thinking...' : 'Ask anything about your PDF...'}
            rows={1}
            disabled={disabled}
            style={{
              flex: 1, resize: 'none', border: 'none', outline: 'none',
              background: 'transparent', fontSize: '14px',
              fontFamily: 'var(--font-sans)', color: '#1a1814',
              lineHeight: '1.5', padding: '2px 0',
              maxHeight: '140px', overflowY: 'auto',
            }}
          />

          {/* Send button — aria-label fixes T-RAG-02 */}
          <button
            onClick={handleSend}
            disabled={!canSend}
            aria-label="Send"
            style={{
              width: '34px', height: '34px', borderRadius: '10px', flexShrink: 0,
              background: canSend ? '#1c1917' : '#ece8e2',
              border: 'none',
              color: canSend ? '#ffffff' : '#b8b4ac',
              cursor: canSend ? 'pointer' : 'not-allowed',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.15s ease',
              boxShadow: canSend ? '0 2px 8px rgba(28,25,23,0.3)' : 'none',
            }}
            onMouseEnter={e => { if (canSend) e.currentTarget.style.transform = 'translateY(-1px)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M6.5 11V2M2 6.5l4.5-4.5 4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>

      <p style={{ fontSize: '11px', color: '#c0bbb4', textAlign: 'center', marginTop: '8px' }}>
        Enter to send &nbsp;·&nbsp; Shift+Enter for new line
      </p>
    </div>
  );
};

export default InputBar;