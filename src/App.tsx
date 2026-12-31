import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Columns2,
  Download,
  Eye,
  FolderOpen,
  Redo2,
  RotateCcw,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  cloneSettings,
  createDefaultSettings,
  type CurvePoint,
  type EditSettings,
  type HistogramData,
  type HslBand,
  type HslBandKey,
  type PhotoItem,
  type Preset,
} from './types/editor';
import { LuminaEngine } from './engine/webglPipeline';
import { BUILTIN_PRESETS, loadCustomPresets, saveCustomPresets, type MoodPreset } from './data/presets';
import { createSamplePhotos } from './utils/samplePhotos';
import { LeftPanel } from './components/LeftPanel';
import { RightPanel } from './components/RightPanel';
import { Viewport } from './components/Viewport';
import { Filmstrip } from './components/Filmstrip';
import { ExportModal } from './components/ExportModal';
import { WebSnapCamera } from './components/WebSnapCamera';

export function App() {
  const [appMode, setAppMode] = useState<'camera' | 'studio'>('studio');
  const [cameraPreset, setCameraPreset] = useState<MoodPreset>(() => BUILTIN_PRESETS[0]);
  const [photos, setPhotos] = useState<PhotoItem[]>(() => createSamplePhotos());
  const [activeId, setActiveId] = useState<string>(() => 'sample-alpine');
  const [customPresets, setCustomPresets] = useState<Preset[]>(() => loadCustomPresets());
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [copiedSettings, setCopiedSettings] = useState<EditSettings | null>(null);

  const [compareMode, setCompareMode] = useState<'none' | 'split' | 'hold'>('none');
  const [splitX, setSplitX] = useState(0.5);
  const [showClipping, setShowClipping] = useState(false);
  const [cropMode, setCropMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showExport, setShowExport] = useState(false);
  const [histogram, setHistogram] = useState<HistogramData | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<LuminaEngine | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const histTimerRef = useRef<number | null>(null);

  const activePhoto = useMemo(
    () => photos.find((p) => p.id === activeId) ?? photos[0],
    [photos, activeId]
  );

  const allPresets = useMemo(
    () => [...BUILTIN_PRESETS, ...customPresets],
    [customPresets]
  );

  // Initialize WebGL2 engine when entering studio mode
  useEffect(() => {
    if (appMode !== 'studio' || !canvasRef.current) return;
    const engine = new LuminaEngine(canvasRef.current);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [appMode]);

  // Load active photo into WebGL2 texture whenever activePhoto.url or appMode changes
  useEffect(() => {
    if (appMode !== 'studio' || !activePhoto || !engineRef.current) return;
    const img = new Image();
    img.onload = () => {
      loadedImageRef.current = img;
      engineRef.current?.setImage(img);
      renderFrame();
    };
    img.src = activePhoto.url;
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [appMode, activePhoto?.id, activePhoto?.url]);

  const renderFrame = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || !activePhoto || !loadedImageRef.current) return;

    const effectiveSettings =
      compareMode === 'hold' ? createDefaultSettings() : activePhoto.settings;

    engine.render(effectiveSettings, {
      applyCrop: !cropMode,
      splitX: compareMode === 'split' ? splitX : -1,
      showClipping,
      maxPreviewDim: 1920,
    });

    if (histTimerRef.current) window.clearTimeout(histTimerRef.current);
    histTimerRef.current = window.setTimeout(() => {
      if (engineRef.current && loadedImageRef.current) {
        setHistogram(engineRef.current.computeHistogram(effectiveSettings, !cropMode));
      }
    }, 35);
  }, [activePhoto, compareMode, splitX, showClipping, cropMode]);

  useEffect(() => {
    const raf = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(raf);
  }, [renderFrame]);

  // Mutate active photo settings (live slider drag)
  const mutateSettings = useCallback(
    (updater: (prev: EditSettings) => EditSettings) => {
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === activePhoto.id ? { ...p, settings: updater(p.settings) } : p
        )
      );
      setActivePresetId(null);
    },
    [activePhoto?.id]
  );

  // Commit current settings to photo's undo history
  const commitHistory = useCallback(
    (label: string) => {
      setPhotos((prev) =>
        prev.map((p) => {
          if (p.id !== activePhoto.id) return p;
          const sliced = p.history.slice(0, p.historyIndex + 1);
          const entry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            label,
            timestamp: Date.now(),
            settings: cloneSettings(p.settings),
          };
          const nextHist = [...sliced, entry].slice(-50);
          return {
            ...p,
            history: nextHist,
            historyIndex: nextHist.length - 1,
          };
        })
      );
    },
    [activePhoto?.id]
  );

  const handleUpdateSetting = useCallback(
    <K extends keyof EditSettings>(key: K, value: EditSettings[K]) => {
      mutateSettings((s) => ({ ...s, [key]: value }));
    },
    [mutateSettings]
  );

  const handleCurveChange = useCallback(
    (ch: 'rgb' | 'red' | 'green' | 'blue', pts: CurvePoint[]) => {
      const key =
        ch === 'rgb'
          ? 'curveRgb'
          : ch === 'red'
          ? 'curveRed'
          : ch === 'green'
          ? 'curveGreen'
          : 'curveBlue';
      mutateSettings((s) => ({ ...s, [key]: pts }));
    },
    [mutateSettings]
  );

  const handleHslChange = useCallback(
    (band: HslBandKey, prop: keyof HslBand, val: number) => {
      mutateSettings((s) => ({
        ...s,
        hsl: {
          ...s.hsl,
          [band]: { ...s.hsl[band], [prop]: val },
        },
      }));
    },
    [mutateSettings]
  );

  const handleUndo = useCallback(() => {
    if (!activePhoto || activePhoto.historyIndex <= 0) return;
    const nextIdx = activePhoto.historyIndex - 1;
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === activePhoto.id
          ? {
              ...p,
              historyIndex: nextIdx,
              settings: cloneSettings(p.history[nextIdx].settings),
            }
          : p
      )
    );
  }, [activePhoto]);

  const handleRedo = useCallback(() => {
    if (!activePhoto || activePhoto.historyIndex >= activePhoto.history.length - 1) return;
    const nextIdx = activePhoto.historyIndex + 1;
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === activePhoto.id
          ? {
              ...p,
              historyIndex: nextIdx,
              settings: cloneSettings(p.history[nextIdx].settings),
            }
          : p
      )
    );
  }, [activePhoto]);

  const handleJumpHistory = useCallback(
    (idx: number) => {
      if (!activePhoto) return;
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === activePhoto.id
            ? {
                ...p,
                historyIndex: idx,
                settings: cloneSettings(p.history[idx].settings),
              }
            : p
        )
      );
    },
    [activePhoto]
  );

  const handleResetAll = useCallback(() => {
    const def = createDefaultSettings();
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== activePhoto.id) return p;
        const sliced = p.history.slice(0, p.historyIndex + 1);
        const nextHist = [
          ...sliced,
          {
            id: `${Date.now()}-reset`,
            label: 'Reset All',
            timestamp: Date.now(),
            settings: cloneSettings(def),
          },
        ];
        return {
          ...p,
          settings: def,
          history: nextHist,
          historyIndex: nextHist.length - 1,
        };
      })
    );
    setActivePresetId(null);
  }, [activePhoto?.id]);

  const handleAutoTone = useCallback(() => {
    if (!histogram) return;
    // Compute mean luminance from histogram to suggest balanced exposure & contrast
    let sum = 0;
    let count = 0;
    for (let i = 0; i < 256; i++) {
      sum += i * histogram.luma[i];
      count += histogram.luma[i];
    }
    const mean = count > 0 ? sum / count / 255 : 0.5;
    const expAdj = Math.max(-1.2, Math.min(1.2, (0.48 - mean) * 2.2));

    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== activePhoto.id) return p;
        const next: EditSettings = {
          ...p.settings,
          exposure: Number((p.settings.exposure + expAdj).toFixed(2)),
          contrast: 14,
          highlights: -24,
          shadows: 26,
          whites: 10,
          blacks: -8,
          vibrance: 16,
        };
        const sliced = p.history.slice(0, p.historyIndex + 1);
        const nextHist = [
          ...sliced,
          {
            id: `${Date.now()}-auto`,
            label: 'Auto Tone',
            timestamp: Date.now(),
            settings: cloneSettings(next),
          },
        ];
        return {
          ...p,
          settings: next,
          history: nextHist,
          historyIndex: nextHist.length - 1,
        };
      })
    );
  }, [activePhoto?.id, histogram]);

  const handleApplyPreset = useCallback(
    (preset: Preset) => {
      setPhotos((prev) =>
        prev.map((p) => {
          if (p.id !== activePhoto.id) return p;
          const base = createDefaultSettings();
          const merged: EditSettings = {
            ...base,
            ...preset.settings,
            crop: p.settings.crop,
            rotate90: p.settings.rotate90,
            straighten: p.settings.straighten,
            flipH: p.settings.flipH,
            flipV: p.settings.flipV,
            aspectRatio: p.settings.aspectRatio,
          };
          const sliced = p.history.slice(0, p.historyIndex + 1);
          const nextHist = [
            ...sliced,
            {
              id: `${Date.now()}-preset`,
              label: `Preset: ${preset.name}`,
              timestamp: Date.now(),
              settings: cloneSettings(merged),
            },
          ];
          return {
            ...p,
            settings: merged,
            history: nextHist,
            historyIndex: nextHist.length - 1,
          };
        })
      );
      setActivePresetId(preset.id);
    },
    [activePhoto?.id]
  );

  const handleSaveCustomPreset = useCallback(
    (name: string) => {
      if (!activePhoto) return;
      const newPreset: Preset = {
        id: `custom-${Date.now()}`,
        name,
        category: 'Custom',
        isCustom: true,
        settings: cloneSettings(activePhoto.settings),
      };
      const next = [...customPresets, newPreset];
      setCustomPresets(next);
      saveCustomPresets(next);
      setActivePresetId(newPreset.id);
    },
    [activePhoto, customPresets]
  );

  const handleDeleteCustomPreset = useCallback(
    (id: string) => {
      const next = customPresets.filter((p) => p.id !== id);
      setCustomPresets(next);
      saveCustomPresets(next);
      if (activePresetId === id) setActivePresetId(null);
    },
    [customPresets, activePresetId]
  );

  // Crop & Transform handlers
  const handleAspectChange = useCallback(
    (ratio: string) => {
      if (!activePhoto) return;
      let nextCrop = { x: 0, y: 0, w: 1, h: 1 };
      if (ratio !== 'original' && ratio !== 'free') {
        const [rw, rh] = ratio.split(':').map(Number);
        const targetRatio = rw / rh;
        const imgAspect = activePhoto.width / activePhoto.height;
        if (targetRatio > imgAspect) {
          const h = imgAspect / targetRatio;
          nextCrop = { x: 0, y: (1 - h) / 2, w: 1, h };
        } else {
          const w = targetRatio / imgAspect;
          nextCrop = { x: (1 - w) / 2, y: 0, w, h: 1 };
        }
      }
      mutateSettings((s) => ({ ...s, aspectRatio: ratio, crop: nextCrop }));
      commitHistory(`Aspect ${ratio}`);
      setCropMode(true);
    },
    [activePhoto, mutateSettings, commitHistory]
  );

  const handleRotate90 = useCallback(
    (dir: 1 | -1) => {
      mutateSettings((s) => ({
        ...s,
        rotate90: (((s.rotate90 + dir) % 4 + 4) % 4) as 0 | 1 | 2 | 3,
      }));
      commitHistory(dir === 1 ? 'Rotate 90° R' : 'Rotate 90° L');
    },
    [mutateSettings, commitHistory]
  );

  const handleFlip = useCallback(
    (axis: 'h' | 'v') => {
      mutateSettings((s) => ({
        ...s,
        flipH: axis === 'h' ? !s.flipH : s.flipH,
        flipV: axis === 'v' ? !s.flipV : s.flipV,
      }));
      commitHistory(axis === 'h' ? 'Flip Horizontal' : 'Flip Vertical');
    },
    [mutateSettings, commitHistory]
  );

  const handleResetCrop = useCallback(() => {
    mutateSettings((s) => ({
      ...s,
      rotate90: 0,
      straighten: 0,
      flipH: false,
      flipV: false,
      crop: { x: 0, y: 0, w: 1, h: 1 },
      aspectRatio: 'original',
    }));
    commitHistory('Reset Crop');
  }, [mutateSettings, commitHistory]);

  // Import local photos
  const handleImportFiles = useCallback((files: FileList) => {
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = 180;
        thumbCanvas.height = Math.max(60, Math.round((img.naturalHeight / img.naturalWidth) * 180));
        const ctx = thumbCanvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);

        const id = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const def = createDefaultSettings();
        const item: PhotoItem = {
          id,
          name: file.name,
          width: img.naturalWidth,
          height: img.naturalHeight,
          url,
          thumbnailUrl: thumbCanvas.toDataURL('image/jpeg', 0.8),
          fileSize: file.size,
          settings: def,
          history: [
            {
              id: `${id}-init`,
              label: 'Original Import',
              timestamp: Date.now(),
              settings: cloneSettings(def),
            },
          ],
          historyIndex: 0,
        };
        setPhotos((prev) => [...prev, item]);
        setActiveId(id);
        setAppMode('studio');
      };
      img.src = url;
    });
  }, []);

  const handleCaptureFromCamera = useCallback(
    (dataUrl: string, width: number, height: number) => {
      const id = `snap-${Date.now()}`;
      const base = createDefaultSettings();
      const applied: EditSettings = {
        ...base,
        ...cameraPreset.settings,
      };
      const item: PhotoItem = {
        id,
        name: `Snap_${new Date().toLocaleTimeString().replace(/[: ]/g, '-')}.jpg`,
        width,
        height,
        url: dataUrl,
        thumbnailUrl: dataUrl,
        settings: applied,
        history: [
          {
            id: `${id}-init`,
            label: `Snap (${cameraPreset.name})`,
            timestamp: Date.now(),
            settings: cloneSettings(applied),
          },
        ],
        historyIndex: 0,
      };
      setPhotos((prev) => [...prev, item]);
      setActiveId(id);
      setActivePresetId(cameraPreset.id);
      setAppMode('studio');
    },
    [cameraPreset]
  );

  // Copy / Paste settings
  const handleCopySettings = useCallback(() => {
    if (!activePhoto) return;
    setCopiedSettings(cloneSettings(activePhoto.settings));
  }, [activePhoto]);

  const handlePasteSettings = useCallback(() => {
    if (!copiedSettings || !activePhoto) return;
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== activePhoto.id) return p;
        const pasted = {
          ...cloneSettings(copiedSettings),
          crop: p.settings.crop,
          aspectRatio: p.settings.aspectRatio,
        };
        const sliced = p.history.slice(0, p.historyIndex + 1);
        const nextHist = [
          ...sliced,
          {
            id: `${Date.now()}-paste`,
            label: 'Paste Settings',
            timestamp: Date.now(),
            settings: cloneSettings(pasted),
          },
        ];
        return {
          ...p,
          settings: pasted,
          history: nextHist,
          historyIndex: nextHist.length - 1,
        };
      })
    );
  }, [copiedSettings, activePhoto]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === '\\') {
        e.preventDefault();
        setCompareMode((m) => (m === 'split' ? 'none' : 'split'));
      } else if (e.key.toLowerCase() === 'j') {
        setShowClipping((v) => !v);
      } else if (e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.metaKey) {
        setCropMode((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleExport = async (opts: {
    format: 'image/jpeg' | 'image/png' | 'image/webp';
    quality: number;
    fileName: string;
  }) => {
    if (!engineRef.current || !loadedImageRef.current || !activePhoto) return;
    const blob = await engineRef.current.exportBlob(
      loadedImageRef.current,
      activePhoto.settings,
      opts.format,
      opts.quality
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = opts.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const outDims =
    engineRef.current && activePhoto
      ? engineRef.current.getOutputDimensions(activePhoto.settings, true)
      : { width: activePhoto?.width ?? 0, height: activePhoto?.height ?? 0 };

  if (appMode === 'camera') {
    return (
      <>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) handleImportFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <WebSnapCamera
          selectedPreset={cameraPreset}
          sampleThumbUrl={activePhoto.thumbnailUrl}
          onSelectPreset={setCameraPreset}
          onCaptureDataUrl={handleCaptureFromCamera}
          onOpenStudio={() => setAppMode('studio')}
          onPickFile={() => fileInputRef.current?.click()}
        />
      </>
    );
  }

  return (
    <div className="app-shell">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) handleImportFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Top Toolbar */}
      <header className="top-bar">
        <div className="top-left">
          <div className="brand">
            <span className="brand-dot" />
            <span className="brand-name">Lumina</span>
          </div>
          <button
            type="button"
            className="top-btn"
            onClick={() => setAppMode('camera')}
          >
            <Camera size={15} /> Camera
          </button>
          <button
            type="button"
            className="top-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <FolderOpen size={15} /> Import
          </button>
        </div>

        <div className="top-center">
          <button
            type="button"
            className="top-icon-btn"
            onClick={handleUndo}
            disabled={!activePhoto || activePhoto.historyIndex <= 0}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            className="top-icon-btn"
            onClick={handleRedo}
            disabled={!activePhoto || activePhoto.historyIndex >= activePhoto.history.length - 1}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 size={15} />
          </button>
          <div className="top-sep" />
          <button
            type="button"
            className={`top-btn ${compareMode === 'split' ? 'is-active' : ''}`}
            onClick={() => setCompareMode((m) => (m === 'split' ? 'none' : 'split'))}
            title="Split Before/After (\)"
          >
            <Columns2 size={15} /> Split
          </button>
          <button
            type="button"
            className={`top-btn ${compareMode === 'hold' ? 'is-active' : ''}`}
            onMouseDown={() => setCompareMode('hold')}
            onMouseUp={() => setCompareMode('none')}
            onMouseLeave={() => {
              if (compareMode === 'hold') setCompareMode('none');
            }}
            title="Hold to view Original"
          >
            <Eye size={15} /> Original
          </button>
          <div className="top-sep" />
          <button
            type="button"
            className="top-icon-btn"
            onClick={() => setZoom((z) => Math.max(0.2, z * 0.85))}
            title="Zoom Out"
          >
            <ZoomOut size={15} />
          </button>
          <button
            type="button"
            className="zoom-readout"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            title="Reset Zoom to Fit"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="top-icon-btn"
            onClick={() => setZoom((z) => Math.min(5, z * 1.18))}
            title="Zoom In"
          >
            <ZoomIn size={15} />
          </button>
        </div>

        <div className="top-right">
          <button
            type="button"
            className="top-btn"
            onClick={handleResetAll}
            title="Reset all adjustments"
          >
            <RotateCcw size={14} /> Reset
          </button>
          <button
            type="button"
            className="export-cta"
            onClick={() => setShowExport(true)}
          >
            <Download size={15} /> Export
          </button>
        </div>
      </header>

      {/* Main 3-Column Darkroom */}
      <div className="workspace">
        <LeftPanel
          presets={allPresets}
          activePresetId={activePresetId}
          previewThumbUrl={activePhoto.thumbnailUrl}
          history={activePhoto?.history ?? []}
          historyIndex={activePhoto?.historyIndex ?? 0}
          onApplyPreset={handleApplyPreset}
          onSaveCustomPreset={handleSaveCustomPreset}
          onDeleteCustomPreset={handleDeleteCustomPreset}
          onJumpHistory={handleJumpHistory}
        />

        <Viewport
          canvasRef={canvasRef}
          settings={activePhoto.settings}
          cropMode={cropMode}
          compareMode={compareMode}
          splitX={splitX}
          zoom={zoom}
          pan={pan}
          onSplitChange={setSplitX}
          onZoomChange={setZoom}
          onPanChange={setPan}
          onCropChange={(c) => handleUpdateSetting('crop', c)}
          onCropCommit={() => commitHistory('Crop')}
          onFilesDropped={handleImportFiles}
        />

        <RightPanel
          settings={activePhoto.settings}
          histogram={histogram}
          showClipping={showClipping}
          cropMode={cropMode}
          onToggleClipping={() => setShowClipping((v) => !v)}
          onToggleCropMode={() => setCropMode((v) => !v)}
          onAutoTone={handleAutoTone}
          onUpdateSetting={handleUpdateSetting}
          onCommitHistory={commitHistory}
          onCurveChange={handleCurveChange}
          onCurveCommit={(ch, pts) => {
            handleCurveChange(ch, pts);
            commitHistory(`Tone Curve (${ch.toUpperCase()})`);
          }}
          onHslChange={handleHslChange}
          onAspectChange={handleAspectChange}
          onRotate90={handleRotate90}
          onFlip={handleFlip}
          onResetCrop={handleResetCrop}
        />
      </div>

      <Filmstrip
        photos={photos}
        activeId={activePhoto.id}
        hasCopiedSettings={copiedSettings !== null}
        onSelect={setActiveId}
        onRemove={(id) => {
          setPhotos((prev) => {
            const next = prev.filter((p) => p.id !== id);
            if (activeId === id && next.length > 0) setActiveId(next[0].id);
            return next;
          });
        }}
        onImportClick={() => fileInputRef.current?.click()}
        onCopySettings={handleCopySettings}
        onPasteSettings={handlePasteSettings}
      />

      {showExport && activePhoto && (
        <ExportModal
          fileName={activePhoto.name}
          width={outDims.width}
          height={outDims.height}
          onClose={() => setShowExport(false)}
          onExport={handleExport}
        />
      )}
    </div>
  );
}

export default App;
