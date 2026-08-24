import { useState, useRef } from 'react';
import api from '../services/api';

export default function MediaUploader({
  accept = 'video/mp4,video/webm,video/quicktime,image/*,application/pdf',
  maxSizeMB = 100,
  onUploadSuccess,
  onError
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const cancelControllerRef = useRef(null);

  const handleFileSelect = (file) => {
    if (!file) return;

    // Size limit check
    if (file.size > maxSizeMB * 1024 * 1024) {
      const msg = `File exceeds ${maxSizeMB}MB size limit.`;
      if (onError) onError(msg);
      return;
    }

    // Generate local preview URL
    const blobUrl = URL.createObjectURL(file);
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    setPreview({ url: blobUrl, name: file.name, isVideo, isImage, size: file.size });

    // Upload file
    uploadFile(file);
  };

  const uploadFile = async (file) => {
    setUploading(true);
    setProgress(0);

    const formData = new FormData();
    formData.append('file', file);

    const controller = new AbortController();
    cancelControllerRef.current = controller;

    try {
      const res = await api.post('/posts/media/upload', formData, {
        signal: controller.signal,
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setProgress(percent);
          }
        }
      });

      if (onUploadSuccess) {
        onUploadSuccess(res.data);
      }
    } catch (err) {
      if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
        const errorMsg = err.response?.data?.message || 'Media upload failed';
        if (onError) onError(errorMsg);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    if (cancelControllerRef.current) {
      cancelControllerRef.current.abort();
    }
    setUploading(false);
    setProgress(0);
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="media-uploader-box" style={{ marginTop: '0.8rem' }}>
      <input
        type="file"
        ref={fileInputRef}
        accept={accept}
        style={{ display: 'none' }}
        onChange={(e) => handleFileSelect(e.target.files?.[0])}
      />

      {!preview ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${isDragOver ? '#6366f1' : 'rgba(255,255,255,0.15)'}`,
            borderRadius: '12px',
            padding: '1.2rem',
            textAlign: 'center',
            cursor: 'pointer',
            background: isDragOver ? 'rgba(99, 102, 241, 0.1)' : 'rgba(255,255,255,0.02)',
            transition: 'all 0.2s ease'
          }}
        >
          <div style={{ fontSize: '1.6rem', marginBottom: '0.4rem' }}>📁</div>
          <p style={{ fontSize: '0.85rem', color: '#e2e8f0', fontWeight: 500 }}>
            Click or drag & drop video, image, or PDF here
          </p>
          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            MP4, WebM, MOV, PNG, JPG (up to {maxSizeMB}MB)
          </span>
        </div>
      ) : (
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.6)',
            borderRadius: '12px',
            padding: '0.8rem 1rem',
            border: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.8rem'
          }}
        >
          {preview.isImage && (
            <img
              src={preview.url}
              alt=""
              style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }}
            />
          )}
          {preview.isVideo && (
            <video
              src={preview.url}
              style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }}
              muted
            />
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {preview.name}
            </p>
            {uploading ? (
              <div style={{ marginTop: '0.3rem' }}>
                <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ width: `${progress}%`, height: '100%', background: '#6366f1', transition: 'width 0.2s ease' }} />
                </div>
                <span style={{ fontSize: '0.7rem', color: '#a5b4fc' }}>Uploading {progress}%...</span>
              </div>
            ) : (
              <span style={{ fontSize: '0.75rem', color: '#10b981' }}>✅ Media Ready</span>
            )}
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="btn btn-xs btn-outline"
            style={{ borderRadius: '999px', color: '#f87171', borderColor: 'rgba(248,113,113,0.3)' }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
