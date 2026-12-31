import React from 'react';
import { ClipboardCopy, ClipboardPaste, Plus, X } from 'lucide-react';
import type { PhotoItem } from '../types/editor';

interface FilmstripProps {
  photos: PhotoItem[];
  activeId: string;
  hasCopiedSettings: boolean;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onImportClick: () => void;
  onCopySettings: () => void;
  onPasteSettings: () => void;
}

export const Filmstrip: React.FC<FilmstripProps> = ({
  photos,
  activeId,
  hasCopiedSettings,
  onSelect,
  onRemove,
  onImportClick,
  onCopySettings,
  onPasteSettings,
}) => {
  return (
    <footer className="filmstrip">
      <div className="filmstrip-actions">
        <button
          type="button"
          className="filmstrip-tool-btn"
          onClick={onCopySettings}
          title="Copy Edit Settings (Ctrl+Shift+C)"
        >
          <ClipboardCopy size={14} /> Copy
        </button>
        <button
          type="button"
          className="filmstrip-tool-btn"
          onClick={onPasteSettings}
          disabled={!hasCopiedSettings}
          title="Paste Edit Settings (Ctrl+Shift+V)"
        >
          <ClipboardPaste size={14} /> Paste
        </button>
      </div>

      <div className="filmstrip-thumbs">
        {photos.map((p) => (
          <div
            key={p.id}
            className={`thumb-card ${p.id === activeId ? 'is-active' : ''}`}
            onClick={() => onSelect(p.id)}
            title={`${p.name} (${p.width}×${p.height})`}
          >
            <img src={p.thumbnailUrl} alt={p.name} draggable={false} />
            <span className="thumb-name">{p.name}</span>
            {photos.length > 1 && (
              <button
                type="button"
                className="thumb-remove"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(p.id);
                }}
                title="Remove from filmstrip"
              >
                <X size={11} />
              </button>
            )}
          </div>
        ))}

        <button
          type="button"
          className="thumb-add-btn"
          onClick={onImportClick}
          title="Import Photos"
        >
          <Plus size={18} />
          <span>Import</span>
        </button>
      </div>
    </footer>
  );
};
