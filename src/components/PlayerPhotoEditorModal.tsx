import { useEffect, useRef, useState } from 'react';
import { Check, RotateCw, Trash2, Upload, X, ZoomIn, ZoomOut } from 'lucide-react';
import { compressImageToDataUrl } from '../utils/cricketMath';
import { validateImageFile } from '../utils/security';

interface PlayerPhotoEditorModalProps {
  open: boolean;
  playerName: string;
  currentPhotoUrl?: string;
  primaryColor: string;
  title?: string;
  saveLabel?: string;
  onClose: () => void;
  onSave: (photoUrl: string | undefined) => void;
}

export function PlayerPhotoEditorModal({
  open,
  playerName,
  currentPhotoUrl,
  primaryColor,
  title = 'Edit Player Photo',
  saveLabel = 'Save Photo',
  onClose,
  onSave,
}: PlayerPhotoEditorModalProps) {
  const [sourceUrl, setSourceUrl] = useState<string | undefined>(currentPhotoUrl);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0); // -100 to 100
  const [offsetY, setOffsetY] = useState(0); // -100 to 100
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (open) {
      setSourceUrl(currentPhotoUrl);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setRotation(0);
      setSaving(false);
      setUploadError(null);
    }
  }, [open, currentPhotoUrl]);

  if (!open) return null;

  const handlePickFile = async (file: File) => {
    const check = validateImageFile(file);
    if (!check.ok) {
      setUploadError(check.reason);
      return;
    }
    setUploadError(null);
    try {
      const dataUrl = await compressImageToDataUrl(file, 720, 0.9);
      setSourceUrl(dataUrl);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setRotation(0);
    } catch {
      setUploadError('Could not process this image file');
    }
  };

  const handleSave = async () => {
    if (!sourceUrl) {
      onSave(undefined);
      onClose();
      return;
    }

    setSaving(true);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('load failed'));
        img.src = sourceUrl;
      });

      const canvas = document.createElement('canvas');
      const SIZE = 320;
      canvas.width = SIZE;
      canvas.height = SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no ctx');

      ctx.fillStyle = primaryColor || '#0f172a';
      ctx.fillRect(0, 0, SIZE, SIZE);

      ctx.save();
      ctx.translate(SIZE / 2 + (offsetX / 100) * (SIZE * 0.55), SIZE / 2 + (offsetY / 100) * (SIZE * 0.55));
      ctx.rotate((rotation * Math.PI) / 180);

      // Cover-fit image inside 320x320 square, then apply zoom
      const baseScale = Math.max(SIZE / img.width, SIZE / img.height);
      const drawW = img.width * baseScale * zoom;
      const drawH = img.height * baseScale * zoom;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      const finalDataUrl = canvas.toDataURL('image/jpeg', 0.86);
      onSave(finalDataUrl);
      onClose();
    } catch {
      // Fallback: save raw sourceUrl
      onSave(sourceUrl);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl bg-[#121826] border border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white">{title}</h2>
            <p className="text-xs text-slate-400 truncate max-w-[260px]">{playerName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Square live crop preview */}
          <div className="flex flex-col items-center">
            <div
              className="relative w-56 h-56 rounded-xl overflow-hidden border-2 border-amber-400/80 shadow-xl flex items-center justify-center"
              style={{ backgroundColor: primaryColor || '#0f172a' }}
            >
              {sourceUrl ? (
                <img
                  ref={imgRef}
                  src={sourceUrl}
                  alt={playerName}
                  className="w-full h-full object-cover pointer-events-none select-none"
                  style={{
                    transform: `translate(${offsetX * 0.55}%, ${offsetY * 0.55}%) rotate(${rotation}deg) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                />
              ) : (
                <div className="text-center px-4">
                  <Upload className="w-8 h-8 text-white/70 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-white/90">No photo uploaded</p>
                  <p className="text-[11px] text-white/60 mt-0.5">Choose an image from your device</p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold"
              >
                <Upload className="w-3.5 h-3.5" />
                {sourceUrl ? 'Change Image' : 'Upload Image'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePickFile(file);
                  e.target.value = '';
                }}
              />
              {sourceUrl && (
                <>
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                    title="Rotate 90 degrees"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Rotate
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceUrl(undefined)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/35 text-xs font-semibold text-red-300"
                    title="Remove photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
            {uploadError && (
              <p className="mt-2 text-xs font-semibold text-red-300 text-center">
                {uploadError}
              </p>
            )}
          </div>

          {/* Zoom & Position sliders */}
          {sourceUrl && (
            <div className="space-y-2.5 pt-2 border-t border-slate-800">
              <div className="flex items-center gap-3">
                <ZoomOut className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="range"
                  min={0.8}
                  max={2.6}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="flex-1 accent-amber-400"
                />
                <ZoomIn className="w-4 h-4 text-slate-400 shrink-0" />
              </div>

              <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-400">
                <label className="block">
                  Left / Right ({offsetX}%)
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    value={offsetX}
                    onChange={(e) => setOffsetX(Number(e.target.value))}
                    className="w-full accent-sky-400 mt-1"
                  />
                </label>
                <label className="block">
                  Up / Down ({offsetY}%)
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    value={offsetY}
                    onChange={(e) => setOffsetY(Number(e.target.value))}
                    className="w-full accent-sky-400 mt-1"
                  />
                </label>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white"
            >
              <Check className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : saveLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
