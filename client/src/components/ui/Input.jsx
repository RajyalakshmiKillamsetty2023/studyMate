// Input.jsx — FIXED
// Added: id prop derived from label, htmlFor on <label>
// Without this, Playwright's getByLabel() cannot find inputs
// because the label element is not programmatically associated with the input.

const Input = ({ label, error, hint, id: idProp, ...props }) => {
  // Generate a stable id from the label text if not provided
  const inputId = idProp || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
      {label && (
        <label
          htmlFor={inputId}
          style={{
            fontSize: '13px',
            fontWeight: '500',
            color: 'var(--text-secondary)',
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
          }}
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        {...props}
        style={{
          padding: '11px 14px',
          border: `1.5px solid ${error ? 'var(--error)' : 'var(--border)'}`,
          borderRadius: 'var(--radius-sm)',
          fontSize: '15px',
          fontFamily: 'var(--font-sans)',
          color: 'var(--text-primary)',
          background: 'var(--surface)',
          outline: 'none',
          width: '100%',
          transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
        }}
        onFocus={(e) => {
          e.target.style.borderColor = error ? 'var(--error)' : 'var(--accent)';
          e.target.style.boxShadow = error
            ? '0 0 0 3px rgba(192,57,43,0.08)'
            : '0 0 0 3px rgba(26,26,26,0.07)';
        }}
        onBlur={(e) => {
          e.target.style.borderColor = error ? 'var(--error)' : 'var(--border)';
          e.target.style.boxShadow = 'none';
        }}
      />
      {error && (
        <span style={{ fontSize: '13px', color: 'var(--error)', display: 'flex', alignItems: 'center', gap: '4px' }}>
          {error}
        </span>
      )}
      {hint && !error && (
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{hint}</span>
      )}
    </div>
  );
};

export default Input;