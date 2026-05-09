import { useState } from 'react';

const TopicChips = ({ topics, onTopicClick, disabled = false }) => {
  const [hovered, setHovered] = useState(null);

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
      {topics.map((topic, i) => {
        const isHovered = hovered === i && !disabled;
        return (
          <button
            key={i}
            onClick={() => !disabled && onTopicClick?.(topic)}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
            title={disabled ? 'Open a chat to ask about this topic' : `Ask about "${topic}"`}
            style={{
              padding: '3px 10px',
              background: isHovered ? '#1c1917' : '#e8e5de',
              border: '1px solid transparent',
              borderRadius: '100px',
              fontSize: '11px', fontWeight: '400',
              color: isHovered ? '#ffffff' : '#6b6860',
              cursor: disabled ? 'not-allowed' : 'pointer',
              fontFamily: 'var(--font-sans)',
              transition: 'all 0.12s ease',
              opacity: disabled ? 0.5 : 1,
              // Capitalize first letter of each word for cleaner display
              textTransform: 'capitalize',
            }}
          >
            {topic}
          </button>
        );
      })}
    </div>
  );
};

export default TopicChips;