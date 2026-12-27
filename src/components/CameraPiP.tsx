import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Mic, MicOff, RefreshCw } from 'lucide-react';

interface CameraPiPProps {
  stream: MediaStream | null;
  cameraActive: boolean;
  micActive: boolean;
  mirrored: boolean;
  borderColor: string;
  label: string;
  error?: string | null;
  onStartCamera?: () => void;
  onToggleMic?: () => void;
  onFlipCamera?: () => void;
  sizeClass: string;
  interactiveControls?: boolean;
}

export function CameraPiP({
  stream,
  cameraActive,
  micActive,
  mirrored,
  borderColor,
  label,
  error,
  onStartCamera,
  onToggleMic,
  onFlipCamera,
  sizeClass,
  interactiveControls = false,
}: CameraPiPProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (stream && cameraActive) {
      video.srcObject = stream;
      video.play().catch(() => {});
    } else {
      video.srcObject = null;
    }
  }, [stream, cameraActive]);

  useEffect(() => {
    if (!stream || !micActive) {
      setAudioLevel(0);
      return;
    }
    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0) return;

    let rafId = 0;
    let ctx: AudioContext | null = null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length / 180;
        setAudioLevel(Math.min(1, avg));
        rafId = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Ignore audio analyser failures on restricted devices
    }

    return () => {
      cancelAnimationFrame(rafId);
      if (ctx) ctx.close().catch(() => {});
    };
  }, [stream, micActive]);

  return (
    <div
      className={`group relative overflow-hidden rounded-xl bg-slate-950 shadow-2xl ${sizeClass}`}
      style={{
        border: `4px solid ${borderColor}`,
        boxShadow: `0 12px 32px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.22)`,
      }}
    >
      {cameraActive && stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${mirrored ? 'scale-x-[-1]' : ''}`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center px-3 text-center bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900">
          <div className="w-12 h-12 rounded-full bg-slate-800/90 border border-slate-700 flex items-center justify-center mb-2">
            {error ? (
              <CameraOff className="w-6 h-6 text-amber-400" />
            ) : (
              <Camera className="w-6 h-6 text-slate-300" />
            )}
          </div>
          <p className="font-broadcast text-base font-bold tracking-wide text-slate-200 leading-tight">
            {error ? 'CAMERA BLOCKED' : 'YOUR CAMERA'}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
            {error ? 'Allow permission in browser' : 'Start cam for live commentary'}
          </p>
          {interactiveControls && onStartCamera && (
            <button
              type="button"
              onClick={onStartCamera}
              className="mt-2.5 px-3 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold tracking-wide uppercase transition-colors"
            >
              Start Camera
            </button>
          )}
        </div>
      )}

      {/* Bottom caption + live audio meter */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2.5 py-1.5 flex items-center justify-between gap-2">
        <span className="font-broadcast text-[13px] font-bold tracking-wider text-white uppercase truncate">
          {label || 'LIVE HOST'}
        </span>
        {cameraActive && (
          <div className="flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
            {[0.4, 0.75, 1, 0.65].map((m, idx) => (
              <span
                key={idx}
                className="w-[3px] rounded-sm bg-emerald-400 transition-transform duration-75"
                style={{
                  height: '12px',
                  transform: `scaleY(${Math.max(0.22, micActive ? audioLevel * m * 1.4 : 0.18)})`,
                  transformOrigin: 'bottom',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Quick hover controls (only in interactive Studio mode) */}
      {interactiveControls && cameraActive && (
        <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onToggleMic && (
            <button
              type="button"
              onClick={onToggleMic}
              title={micActive ? 'Mute Mic' : 'Unmute Mic'}
              className="w-7 h-7 rounded-md bg-black/75 hover:bg-black text-white flex items-center justify-center"
            >
              {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5 text-red-400" />}
            </button>
          )}
          {onFlipCamera && (
            <button
              type="button"
              onClick={onFlipCamera}
              title="Flip Camera"
              className="w-7 h-7 rounded-md bg-black/75 hover:bg-black text-white flex items-center justify-center"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
