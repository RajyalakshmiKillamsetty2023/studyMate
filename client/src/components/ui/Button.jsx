const Button = ({ children, loading, variant = 'primary', ...props }) => {
  const isPrimary = variant === 'primary';
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      style={{
        width: '100%',
        padding: '12px 20px',
        background: isPrimary ? 'var(--accent)' : 'var(--surface)',
        color: isPrimary ? 'white' : 'var(--text-primary)',
        border: isPrimary ? '1.5px solid var(--accent)' : '1.5px solid var(--border)',
        borderRadius: 'var(--radius-sm)',
        fontSize: '14px',
        fontWeight: '500',
        fontFamily: 'var(--font-sans)',
        cursor: loading ? 'not-allowed' : 'pointer',
        opacity: loading ? 0.7 : 1,
        transition: 'all 0.15s ease',
        letterSpacing: '0.01em',
        ...props.style,
      }}
      onMouseEnter={(e) => {
        if (!loading) {
          e.target.style.background = isPrimary ? 'var(--accent-hover)' : 'var(--surface-2)';
        }
      }}
      onMouseLeave={(e) => {
        e.target.style.background = isPrimary ? 'var(--accent)' : 'var(--surface)';
      }}
    >
      {loading ? 'Please wait...' : children}
    </button>
  );
};

export default Button;