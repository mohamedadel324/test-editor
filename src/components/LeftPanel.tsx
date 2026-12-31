import React, { useState } from 'react';
import { History, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { HistoryEntry, Preset } from '../types/editor';
import type { MoodPreset } from '../data/presets';

interface LeftPanelProps {
  presets: Preset[];
  activePresetId: string | null;
  previewThumbUrl: string;
  history: HistoryEntry[];
  historyIndex: number;
  onApplyPreset: (preset: Preset) => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
  onJumpHistory: (index: number) => void;
}

export const LeftPanel: React.FC<LeftPanelProps> = ({
  presets,
  activePresetId,
  previewThumbUrl,
  history,
  historyIndex,
  onApplyPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onJumpHistory,
}) => {
  const [tab, setTab] = useState<'moods' | 'history'>('moods');
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [creating, setCreating] = useState(false);
  const [presetName, setPresetName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSaveCustomPreset(trimmed);
    setPresetName('');
    setCreating(false);
  };

  const categories = ['All', ...Array.from(new Set(presets.map((p) => p.category)))];
  const visiblePresets =
    selectedCat === 'All' ? presets : presets.filter((p) => p.category === selectedCat);

  return (
    <aside className="left-panel">
      <div className="panel-tabs">
        <button
          type="button"
          className={`panel-tab-btn ${tab === 'moods' ? 'is-active' : ''}`}
          onClick={() => setTab('moods')}
        >
          <Sparkles size={14} /> Moods
        </button>
        <button
          type="button"
          className={`panel-tab-btn ${tab === 'history' ? 'is-active' : ''}`}
          onClick={() => setTab('history')}
        >
          <History size={14} /> History
        </button>
      </div>

      {tab === 'moods' ? (
        <div className="panel-scroll">
          <div className="preset-actions-bar">
            {creating ? (
              <form onSubmit={handleCreate} className="preset-create-form">
                <input
                  type="text"
                  placeholder="Mood name..."
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  autoFocus
                  className="preset-name-input"
                />
                <button type="submit" className="preset-save-btn">
                  Save
                </button>
              </form>
            ) : (
              <button
                type="button"
                className="add-preset-btn"
                onClick={() => setCreating(true)}
              >
                <Plus size={14} /> Save Current Mood
              </button>
            )}
          </div>

          <div className="mood-filter-pills">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`mood-cat-pill ${selectedCat === cat ? 'is-active' : ''}`}
                onClick={() => setSelectedCat(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="mood-grid">
            {visiblePresets.map((preset) => {
              const mp = preset as MoodPreset;
              return (
                <div
                  key={preset.id}
                  className={`mood-card ${activePresetId === preset.id ? 'is-active' : ''}`}
                  onClick={() => onApplyPreset(preset)}
                >
                  <div className="mood-swatch" style={{ overflow: 'hidden', padding: 0 }}>
                    <img
                      src={previewThumbUrl}
                      alt={preset.name}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        filter: mp.previewCss || 'none',
                      }}
                    />
                    {mp.vibe && (
                      <span className="mood-vibe" style={{ position: 'relative', zIndex: 2, margin: 5 }}>
                        {mp.vibe}
                      </span>
                    )}
                    {preset.isCustom && (
                      <button
                        type="button"
                        className="preset-del-btn"
                        style={{ position: 'relative', zIndex: 2, margin: 4 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCustomPreset(preset.id);
                        }}
                        title="Delete custom mood"
                      >
                        <Trash2 size={11} />
                      </button>
                    )}
                  </div>
                  <div className="mood-name">{preset.name}</div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="panel-scroll">
          <div className="history-list">
            {[...history].reverse().map((entry, revIdx) => {
              const idx = history.length - 1 - revIdx;
              const isCurrent = idx === historyIndex;
              const isFuture = idx > historyIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  className={`history-item ${isCurrent ? 'is-active' : ''} ${
                    isFuture ? 'is-future' : ''
                  }`}
                  onClick={() => onJumpHistory(idx)}
                >
                  <span className="history-dot" />
                  <span className="history-label">{entry.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
};
