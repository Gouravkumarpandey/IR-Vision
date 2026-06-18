import { useRef, useState } from 'react';

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export default function ImageUpload({ onFileSelect, label = 'Upload Image', accept = 'image/*' }) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [preview, setPreview] = useState(null);
  const [fileInfo, setFileInfo] = useState(null);

  function handleFile(file) {
    if (!file) return;
    setFileInfo({ name: file.name, size: formatBytes(file.size) });
    const url = URL.createObjectURL(file);
    setPreview(url);
    onFileSelect(file);
  }

  function onInputChange(e) {
    handleFile(e.target.files[0]);
  }

  function onDrop(e) {
    e.preventDefault();
    setDrag(false);
    handleFile(e.dataTransfer.files[0]);
  }

  function onClear(e) {
    e.stopPropagation();
    setPreview(null);
    setFileInfo(null);
    if (inputRef.current) inputRef.current.value = '';
    onFileSelect(null);
  }

  return (
    <div
      className={`upload-zone ${drag ? 'drag-over' : ''} ${preview ? 'has-file' : ''}`}
      onClick={() => !preview && inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={onInputChange}
        style={{ display: 'none' }}
        id="file-upload-input"
      />

      {preview ? (
        <div className="upload-preview">
          <img src={preview} alt="preview" className="upload-preview-img" />
          <div className="upload-file-info">
            <div className="upload-file-name">{fileInfo?.name}</div>
            <div className="upload-file-size">{fileInfo?.size}</div>
            <button
              className="btn btn-ghost btn-sm mt-sm"
              onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
            >
              🔄 Change
            </button>
          </div>
          <button className="btn btn-ghost btn-sm btn-icon-only" onClick={onClear} title="Remove">✕</button>
        </div>
      ) : (
        <>
          <div className="upload-icon">🛰️</div>
          <div className="upload-title">{label}</div>
          <div className="upload-subtitle">
            Drag &amp; drop or <span className="text-cyan">click to browse</span>
            <br />PNG, JPG, TIFF supported
          </div>
        </>
      )}
    </div>
  );
}
