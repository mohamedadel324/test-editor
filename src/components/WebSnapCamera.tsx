import React, { useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, ImagePlus, Sparkles, SwitchCamera } from 'lucide-react';
import { BUILTIN_PRESETS, type MoodPreset } from '../data/presets';

interface WebSnapCameraProps {
  selectedPreset: MoodPreset;
  sampleThumbUrl: string;
  onSelectPreset: (preset: MoodPreset) => void;
  onCaptureDataUrl: (dataUrl: string, width: number, height: number) => void;
  onOpenStudio: () => void;
  onPickFile: () => void;
}

export const WebSnapCamera: React.FC<WebSnapCameraProps> = ({
  selectedPreset,
  sampleThumbUrl,
  onSelectPreset,
  onCaptureDataUrl,
  onOpenStudio,
  onPickFile,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camError, setCamError] = useState<string | null>(null);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [showDemo, setShowDemo] = useState(false);
  const [liveThumb, setLiveThumb] = useState<string>(sampleThumbUrl);

  useEffect(() => {
    if (showDemo) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

    let active = true;
    const startCamera = async () => {
      try {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
        }
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setCamError(null);
      } catch {
        setCamError('Camera unavailable');
        setShowDemo(true);
      }
    };
    startCamera();
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [facing, showDemo]);

  // Periodically grab a tiny 96x96 frame from the live webcam for the filter circles
  useEffect(() => {
    if (showDemo) {
      setLiveThumb(sampleThumbUrl);
      return;
    }
    const timer = window.setInterval(() => {
      const v = videoRef.current;
      if (!v || !v.videoWidth) return;
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 96;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      if (facing === 'user') {
        ctx.translate(96, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(v, 0, 0, 96, 96);
      setLiveThumb(c.toDataURL('image/jpeg', 0.6));
    }, 450);
    return () => window.clearInterval(timer);
  }, [showDemo, facing, sampleThumbUrl]);

  const cyclePreset = (dir: 1 | -1) => {
    const idx = BUILTIN_PRESETS.findIndex((p) => p.id === selectedPreset.id);
    const next = BUILTIN_PRESETS[(idx + dir + BUILTIN_PRESETS.length) % BUILTIN_PRESETS.length];
    onSelectPreset(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') cyclePreset(1);
      else if (e.key === 'ArrowLeft') cyclePreset(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPreset.id]);

  const handleSnap = () => {
    if (showDemo) {
      onOpenStudio();
      return;
    }
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d')!;
    if (facing === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    onCaptureDataUrl(canvas.toDataURL('image/jpeg', 0.94), canvas.width, canvas.height);
  };

  const cssFilter = selectedPreset.previewCss;

  return (
    <div className="snap-cam-shell">
      <div
        className="snap-cam-card"
        style={{
          boxShadow: `0 28px 80px -12px ${selectedPreset.gradient[0]}45, 0 12px 32px rgba(17,19,21,0.12)`,
        }}
      >
        {/* Top Floating Controls */}
        <div className="snap-cam-top">
          <button type="button" className="snap-pill-btn" onClick={onOpenStudio}>
            <Sparkles size={14} /> Studio
          </button>

          <div className="snap-mood-pill">
            <span
              className="snap-mood-dot"
              style={{
                background: `linear-gradient(135deg, ${selectedPreset.gradient[0]}, ${selectedPreset.gradient[1]})`,
              }}
            />
            <span>{selectedPreset.name}</span>
          </div>

          <div className="snap-top-right">
            <button
              type="button"
              className="snap-pill-btn"
              onClick={() => setShowDemo((v) => !v)}
              title="Switch between Live Webcam and Demo Scene"
            >
              <Camera size={14} /> {showDemo ? 'Live Cam' : 'Demo'}
            </button>
            {!showDemo && (
              <button
                type="button"
                className="snap-icon-btn"
                onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}
                title="Flip Camera"
              >
                <SwitchCamera size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Camera / Demo Viewfinder */}
        <div className="snap-video-wrap">
          {showDemo ? (
            <div
              className="snap-demo-scene"
              style={{
                filter: cssFilter,
                background: `radial-gradient(circle at 65% 32%, #fde68a 0%, #fb923c 24%, #6366f1 62%, #0f172a 100%)`,
              }}
            >
              <div className="snap-demo-mountain-1" />
              <div className="snap-demo-mountain-2" />
              <div className="snap-demo-badge">
                {camError ? 'Demo Preview (No Webcam Signal)' : 'Demo Preview'}
              </div>
            </div>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              onLoadedMetadata={() => videoRef.current?.play().catch(() => {})}
              className="snap-video"
              style={{
                filter: cssFilter,
                transform: facing === 'user' ? 'scaleX(-1)' : 'none',
              }}
            />
          )}

          {/* Left/Right Quick Swipe Arrows */}
          <button
            type="button"
            className="snap-arrow-btn left"
            onClick={() => cyclePreset(-1)}
            title="Previous Filter (←)"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className="snap-arrow-btn right"
            onClick={() => cyclePreset(1)}
            title="Next Filter (→)"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Bottom Snapchat-Style Dock */}
        <div className="snap-bottom-dock">
          <div className="snap-filter-strip">
            {BUILTIN_PRESETS.map((p) => {
              const active = p.id === selectedPreset.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`snap-lens-btn ${active ? 'is-active' : ''}`}
                  onClick={() => onSelectPreset(p)}
                >
                  <span className="snap-lens-bubble">
                    <img
                      src={liveThumb}
                      alt={p.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        filter: p.previewCss,
                        display: 'block',
                      }}
                    />
                  </span>
                  <span className="snap-lens-label">{p.name}</span>
                </button>
              );
            })}
          </div>

          <div className="snap-shutter-bar">
            <button type="button" className="snap-soft-btn" onClick={onPickFile}>
              <ImagePlus size={16} /> Gallery
            </button>

            <button
              type="button"
              className="snap-shutter-btn"
              onClick={handleSnap}
              title="Snap Photo"
            >
              <span
                className="snap-shutter-inner"
                style={{
                  background: `linear-gradient(135deg, ${selectedPreset.gradient[0]}, ${selectedPreset.gradient[1]})`,
                }}
              />
            </button>

            <button type="button" className="snap-ink-btn" onClick={onOpenStudio}>
              <Sparkles size={15} /> Edit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
