import React, { useState } from 'react';
import { Download, X } from 'lucide-react';

interface ExportModalProps {
  fileName: string;
  width: number;
  height: number;
  onClose: () => void;
  onExport: (opts: {
    format: 'image/jpeg' | 'image/png' | 'image/webp';
    quality: number;
    fileName: string;
  }) => Promise<void>;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  fileName,
  width,
  height,
  onClose,
  onExport,
}) => {
  const baseName = fileName.replace(/\.[^.]+$/, '');
  const [name, setName] = useState(`${baseName}_edited`);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [quality, setQuality] = useState(92);
  const [exporting, setExporting] = useState(false);

  const ext = format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setExporting(true);
    try {
      await onExport({
        format,
        quality: quality / 100,
        fileName: `${name || 'export'}.${ext}`,
      });
      onClose();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Export Photo</h3>
          <button type="button" className="modal-close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="form-field">
            <label>File Name</label>
            <div className="filename-row">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="text-input"
              />
              <span className="ext-badge">.{ext}</span>
            </div>
          </div>

          <div className="form-field">
            <label>Format</label>
            <div className="format-grid">
              {[
                { mime: 'image/jpeg' as const, label: 'JPEG' },
                { mime: 'image/png' as const, label: 'PNG (Lossless)' },
                { mime: 'image/webp' as const, label: 'WebP' },
              ].map((f) => (
                <button
                  key={f.mime}
                  type="button"
                  className={`format-btn ${format === f.mime ? 'is-active' : ''}`}
                  onClick={() => setFormat(f.mime)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {format !== 'image/png' && (
            <div className="form-field">
              <div className="field-label-row">
                <label>Quality</label>
                <span>{quality}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="modal-range"
              />
            </div>
          )}

          <div className="export-meta">
            Output Resolution: <strong>{width} × {height} px</strong>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={exporting}>
              <Download size={15} />
              {exporting ? 'Exporting...' : 'Export Image'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
