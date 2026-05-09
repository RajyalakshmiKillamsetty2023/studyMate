import { useState, useRef } from 'react';
import { uploadPDFAPI } from '../../api/chat';
import { useChat } from '../../context/ChatContext';

const UploadModal = ({ chatId, onClose, onDone }) => {
  const { addMessage, startPollingStatus } = useChat();
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleFiles = async (files) => {
    const pdfs = Array.from(files).filter(f => f.type === 'application/pdf');
    if (pdfs.length === 0) {
      setError('Please select PDF files only.');
      return;
    }
    if (pdfs.some(f => f.size > 20 * 1024 * 1024)) {
      setError('Each file must be under 20MB.');
      return;
    }

    setError('');
    setUploading(true);

    try {
      // Upload one at a time (server processes sequentially anyway)
      for (const file of pdfs) {
        await uploadPDFAPI(chatId, file);
      }

      // ── POLLING FIX ────────────────────────────────────────────────
      // Server returns 202 immediately and processes async.
      // Start polling so ChatContext knows when processing is done
      // and can refresh messages + topics automatically.
      startPollingStatus(chatId);
      // ──────────────────────────────────────────────────────────────

      onDone();
    } catch (e) {
      setError(e.response?.data?.message || 'Upload failed. Please try again.');
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(0,0,0,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000,
    }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        padding: '32px',
        width: '420px',
        boxShadow: 'var(--shadow-lg)',
        animation: 'fadeUp 0.2s ease',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>
            Upload PDF
          </h3>
          <button onClick={onClose} style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)', fontSize: '18px', lineHeight: 1,
          }}>✕</button>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !uploading && fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${dragOver ? 'var(--accent)' : 'var(--border-strong)'}`,
            borderRadius: 'var(--radius-md)',
            padding: '40px 20px',
            textAlign: 'center',
            cursor: uploading ? 'not-allowed' : 'pointer',
            background: dragOver ? 'var(--accent-subtle)' : 'var(--bg)',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>📄</div>
          {uploading ? (
            <>
              <p style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>
                Uploading...
              </p>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                Processing may take 1–2 minutes on free tier
              </p>
            </>
          ) : (
            <>
              <p style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>
                Drop PDFs here or click to browse
              </p>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                Up to 5 files · 20MB each
              </p>
            </>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => handleFiles(e.target.files)}
        />

        {error && (
          <p style={{
            marginTop: '12px', fontSize: '13px',
            color: 'var(--error)', textAlign: 'center',
          }}>
            {error}
          </p>
        )}

        <p style={{
          marginTop: '16px', fontSize: '12px',
          color: 'var(--text-muted)', textAlign: 'center',
        }}>
          After upload, the chat will update automatically when processing is complete.
        </p>
      </div>
    </div>
  );
};

export default UploadModal;