'use client';

import { useEffect, useRef, useState } from 'react';
import { ToolType } from '@/types';
import Icon, { IconName } from '@/components/ui/Icons';

interface ToolbarProps {
  tool: ToolType;
  onToolChange: (t: ToolType) => void;
  strokeColor: string;
  onStrokeColorChange: (c: string) => void;
  strokeWidth: number;
  onStrokeWidthChange: (w: number) => void;
  fillColor: string;
  onFillColorChange: (c: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onClear: () => void;
  onExportPNG: () => void;
  onExportPDF: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  zoom: number;
  onOpenVersions: () => void;
  onOpenVideo: () => void;
  aiRecognition: boolean;
  onToggleAiRecognition: () => void;
}

const TOOLS: { id: ToolType; label: string; icon: IconName }[] = [
  { id: 'select', label: 'Select', icon: 'select' },
  { id: 'pen', label: 'Pen', icon: 'pen' },
  { id: 'rectangle', label: 'Rectangle', icon: 'rectangle' },
  { id: 'circle', label: 'Circle', icon: 'circle' },
  { id: 'line', label: 'Line', icon: 'line' },
  { id: 'arrow', label: 'Arrow', icon: 'arrow' },
  { id: 'triangle', label: 'Triangle', icon: 'triangle' },
  { id: 'text', label: 'Text', icon: 'text' },
  { id: 'eraser', label: 'Eraser (drag to erase)', icon: 'eraser' },
];

const COLORS: { value: string; name: string }[] = [
  { value: '#6366F1', name: 'Indigo' },
  { value: '#3B82F6', name: 'Blue' },
  { value: '#10B981', name: 'Emerald' },
  { value: '#F59E0B', name: 'Amber' },
  { value: '#EF4444', name: 'Red' },
  { value: '#EC4899', name: 'Pink' },
  { value: '#FFFFFF', name: 'White' },
  { value: '#000000', name: 'Black' },
];

const WIDTHS = [1, 2, 4, 6];

const CHECKER = 'repeating-conic-gradient(rgba(255,255,255,.28) 0% 25%, transparent 0% 50%) 50% / 8px 8px';

function Swatch({
  color, name, selected, onClick,
}: { color: string; name: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={name}
      aria-pressed={selected}
      data-tip={name}
      data-tip-pos="top"
      className="relative h-7 w-7 rounded-full transition-transform duration-150 hover:scale-110 active:scale-95"
      style={{
        background: color,
        boxShadow: selected
          ? `0 0 0 2px #14122b, 0 0 0 4px rgba(255,255,255,.9), 0 4px 14px -2px ${color}`
          : 'inset 0 0 0 1px rgba(255,255,255,.22)',
      }}
    />
  );
}

function CustomSwatch({
  value, label, onChange,
}: { value: string; label: string; onChange: (c: string) => void }) {
  return (
    <label
      data-tip={label}
      data-tip-pos="top"
      className="relative flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden rounded-full transition-transform duration-150 hover:scale-110"
      style={{ background: 'conic-gradient(from 0deg, #f43f5e, #f59e0b, #84cc16, #22d3ee, #6366f1, #d946ef, #f43f5e)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.3)' }}
    >
      <span className="h-3 w-3 rounded-full bg-[#14122b]/80" style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.4)' }} />
      <input
        type="color"
        value={value}
        onChange={e => onChange(e.target.value)}
        aria-label={label}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </label>
  );
}

function Divider() {
  return <span aria-hidden="true" className="h-6 w-px shrink-0 self-center bg-white/12 md:h-px md:w-6" />;
}
function HDivider() {
  return <span aria-hidden="true" className="h-6 w-px shrink-0 self-center bg-white/12" />;
}

export default function Toolbar({
  tool, onToolChange,
  strokeColor, onStrokeColorChange,
  strokeWidth, onStrokeWidthChange,
  fillColor, onFillColorChange,
  onUndo, onRedo, onDuplicate, onDelete, onClear,
  onExportPNG, onExportPDF,
  onZoomIn, onZoomOut, onZoomReset,
  zoom,
  onOpenVersions,
  onOpenVideo,
  aiRecognition,
  onToggleAiRecognition,
}: ToolbarProps) {
  const [styleOpen, setStyleOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Close the style popover on outside press or Escape.
  useEffect(() => {
    if (!styleOpen) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      setStyleOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setStyleOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [styleOpen]);

  const noFill = fillColor === 'transparent';

  return (
    <>
      {/* ───────── Tool dock ───────── */}
      <div
        role="toolbar"
        aria-label="Drawing tools"
        className="glass no-scrollbar fixed bottom-3 left-3 right-3 z-20 flex items-center gap-1 overflow-x-auto rounded-2xl p-1.5 md:bottom-auto md:left-4 md:right-auto md:top-1/2 md:-translate-y-1/2 md:flex-col md:overflow-visible"
      >
        {TOOLS.map(t => (
          <button
            key={t.id}
            type="button"
            data-tip={t.label}
            data-tip-pos="right"
            aria-label={t.label}
            aria-pressed={tool === t.id}
            data-active={tool === t.id}
            onClick={() => onToolChange(t.id)}
            className="icon-btn"
          >
            <Icon name={t.icon} size={19} />
          </button>
        ))}

        <Divider />

        <button
          type="button"
          data-tip={aiRecognition ? 'Smart shapes: on' : 'Smart shapes: off'}
          data-tip-pos="right"
          aria-label={aiRecognition
            ? 'AI shape recognition: on — rough pen strokes snap to clean shapes'
            : 'AI shape recognition: off — pen strokes stay freehand'}
          aria-pressed={aiRecognition}
          data-active={aiRecognition}
          onClick={onToggleAiRecognition}
          className="icon-btn"
        >
          <Icon name="sparkles" size={19} />
        </button>

        <button
          ref={triggerRef}
          type="button"
          data-tip={styleOpen ? undefined : 'Colors & stroke'}
          data-tip-pos="right"
          aria-label="Colors and stroke"
          aria-expanded={styleOpen}
          aria-haspopup="dialog"
          onClick={() => setStyleOpen(o => !o)}
          className="icon-btn"
          style={styleOpen ? { background: 'rgba(255,255,255,.12)' } : undefined}
        >
          <span
            className="block h-[22px] w-[22px] rounded-full"
            style={{
              border: `3px solid ${strokeColor}`,
              background: noFill ? CHECKER : fillColor,
              boxShadow: `0 0 12px -2px ${strokeColor}`,
            }}
          />
        </button>
      </div>

      {/* ───────── Style popover ───────── */}
      {styleOpen && (
        <div className="fixed bottom-[140px] left-3 right-3 z-30 md:bottom-auto md:left-[84px] md:right-auto md:top-1/2 md:-translate-y-1/2">
          <div
            ref={popRef}
            role="dialog"
            aria-label="Colors and stroke"
            className="glass-strong anim-pop mx-auto w-full max-w-[300px] rounded-2xl p-4 md:mx-0 md:w-[268px]"
          >
            <p className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.12em] text-white/45">Stroke</p>
            <div className="flex flex-wrap gap-2.5">
              {COLORS.map(c => (
                <Swatch key={c.value} color={c.value} name={c.name} selected={strokeColor.toLowerCase() === c.value.toLowerCase()} onClick={() => onStrokeColorChange(c.value)} />
              ))}
              <CustomSwatch value={strokeColor} label="Custom stroke color" onChange={onStrokeColorChange} />
            </div>

            <p className="mb-2.5 mt-5 text-[11px] font-medium uppercase tracking-[0.12em] text-white/45">Fill</p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onFillColorChange('transparent')}
                aria-label="No fill"
                aria-pressed={noFill}
                data-tip="No fill"
                data-tip-pos="top"
                className="relative h-7 w-7 overflow-hidden rounded-full transition-transform duration-150 hover:scale-110"
                style={{
                  background: CHECKER,
                  boxShadow: noFill ? '0 0 0 2px #14122b, 0 0 0 4px rgba(255,255,255,.9)' : 'inset 0 0 0 1px rgba(255,255,255,.22)',
                }}
              >
                <span className="absolute left-1/2 top-1/2 h-px w-9 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-rose-400" />
              </button>
              {COLORS.map(c => (
                <Swatch key={c.value} color={c.value} name={c.name} selected={fillColor.toLowerCase() === c.value.toLowerCase()} onClick={() => onFillColorChange(c.value)} />
              ))}
              <CustomSwatch value={noFill ? '#000000' : fillColor} label="Custom fill color" onChange={onFillColorChange} />
            </div>

            <p className="mb-2.5 mt-5 text-[11px] font-medium uppercase tracking-[0.12em] text-white/45">Thickness</p>
            <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-black/25 p-1" role="group" aria-label="Stroke width">
              {WIDTHS.map(w => (
                <button
                  key={w}
                  type="button"
                  onClick={() => onStrokeWidthChange(w)}
                  aria-label={`Width ${w}`}
                  aria-pressed={strokeWidth === w}
                  className={`flex h-9 items-center justify-center rounded-lg transition-all ${strokeWidth === w ? 'bg-white/15 shadow-inner' : 'hover:bg-white/8'}`}
                >
                  <span className="block w-6 rounded-full" style={{ height: `${Math.max(w, 1.5)}px`, background: strokeWidth === w ? strokeColor : 'rgba(255,255,255,.7)' }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ───────── Action dock ───────── */}
      <div
        role="toolbar"
        aria-label="Canvas actions"
        className="glass no-scrollbar fixed bottom-[76px] left-1/2 z-20 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-2xl p-1.5 md:bottom-4 md:overflow-visible"
      >
        <button type="button" className="icon-btn" aria-label="Undo" data-tip="Undo (Ctrl+Z)" data-tip-pos="top" onClick={onUndo}><Icon name="undo" /></button>
        <button type="button" className="icon-btn" aria-label="Redo" data-tip="Redo (Ctrl+Shift+Z)" data-tip-pos="top" onClick={onRedo}><Icon name="redo" /></button>
        <HDivider />
        <button type="button" className="icon-btn" aria-label="Duplicate" data-tip="Duplicate (Ctrl+D)" data-tip-pos="top" onClick={onDuplicate}><Icon name="copy" /></button>
        <button type="button" className="icon-btn" data-danger="true" aria-label="Delete" data-tip="Delete (Del)" data-tip-pos="top" onClick={onDelete}><Icon name="trash" /></button>
        <button type="button" className="icon-btn" data-danger="true" aria-label="Clear all" data-tip="Clear canvas" data-tip-pos="top" onClick={onClear}><Icon name="clear" /></button>
        <HDivider />
        <button type="button" className="icon-btn" aria-label="Zoom out" data-tip="Zoom out" data-tip-pos="top" onClick={onZoomOut}><Icon name="zoomOut" /></button>
        <button
          type="button"
          aria-label="Reset zoom"
          data-tip="Reset zoom"
          data-tip-pos="top"
          onClick={onZoomReset}
          className="icon-btn !w-[54px] text-[12.5px] font-semibold tabular-nums"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" className="icon-btn" aria-label="Zoom in" data-tip="Zoom in" data-tip-pos="top" onClick={onZoomIn}><Icon name="zoomIn" /></button>
        <HDivider />
        <button type="button" className="icon-btn" aria-label="Export PNG" data-tip="Export as PNG" data-tip-pos="top" onClick={onExportPNG}><Icon name="image" /></button>
        <button type="button" className="icon-btn" aria-label="Export PDF" data-tip="Export as PDF" data-tip-pos="top" onClick={onExportPDF}><Icon name="file" /></button>
        <HDivider />
        <button type="button" className="icon-btn" aria-label="Version history" data-tip="Version history" data-tip-pos="top" onClick={onOpenVersions}><Icon name="history" /></button>
        <button type="button" className="icon-btn" aria-label="Video call" data-tip="Video call" data-tip-pos="top" onClick={onOpenVideo}><Icon name="video" /></button>
      </div>
    </>
  );
}
