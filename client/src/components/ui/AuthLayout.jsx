const AuthLayout = ({ children, title, subtitle, badge }) => {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      background: 'var(--bg)',
    }}>
      {/* Left panel — branding */}
      <div style={{
        background: 'var(--accent)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '48px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Subtle grid pattern */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          pointerEvents: 'none',
        }} />

        {/* Logo */}
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '32px', height: '32px',
              background: 'white',
              borderRadius: '8px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '16px', fontWeight: '700', color: 'var(--accent)',
              fontFamily: 'var(--font-serif)',
            }}>S</div>
            <span style={{ color: 'white', fontWeight: '500', fontSize: '16px', letterSpacing: '-0.01em' }}>
              StudyMate
            </span>
          </div>
        </div>

        {/* Center quote */}
        <div style={{ position: 'relative', zIndex: 1, animation: 'fadeUp 0.6s ease both' }}>
          <p style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '28px',
            color: 'white',
            lineHeight: '1.35',
            marginBottom: '20px',
            opacity: 0.95,
          }}>
            "The mind is not a vessel to be filled, but a fire to be kindled."
          </p>
          <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '13px', letterSpacing: '0.04em' }}>
            — PLUTARCH
          </p>
        </div>

        {/* Bottom stats */}
        <div style={{
          display: 'flex', gap: '32px', position: 'relative', zIndex: 1,
          borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '28px',
        }}>
          {[['10k+', 'Students'], ['50k+', 'PDFs Processed'], ['99%', 'Accuracy']].map(([num, label]) => (
            <div key={label}>
              <div style={{ color: 'white', fontWeight: '600', fontSize: '18px' }}>{num}</div>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', marginTop: '2px' }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — form */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px',
        animation: 'fadeIn 0.4s ease both',
      }}>
        <div style={{ width: '100%', maxWidth: '400px' }}>
          {badge && (
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              background: 'var(--surface-2)', border: '1px solid var(--border)',
              borderRadius: '100px', padding: '4px 12px',
              fontSize: '12px', color: 'var(--text-secondary)',
              marginBottom: '24px', fontWeight: '500',
            }}>
              {badge}
            </div>
          )}
          <h1 style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '32px',
            color: 'var(--text-primary)',
            marginBottom: '8px',
            letterSpacing: '-0.02em',
            lineHeight: '1.2',
          }}>
            {title}
          </h1>
          <p style={{
            fontSize: '15px',
            color: 'var(--text-secondary)',
            marginBottom: '36px',
            lineHeight: '1.5',
          }}>
            {subtitle}
          </p>
          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;