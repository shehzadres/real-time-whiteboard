'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { getOrCreateUser } from '@/lib/canvas/userStore';
import { User, Participant, ToolType } from '@/types';
import Toolbar from '@/components/toolbar/Toolbar';
import Canvas from '@/components/canvas/Canvas';
import PresencePanel from '@/components/presence/PresencePanel';
import VersionHistoryPanel from '@/components/version/VersionHistoryPanel';
import VideoOverlay from '@/components/video/VideoOverlay';
import Icon from '@/components/ui/Icons';

interface Props {
  roomId: string;
}

export default function RoomClient({ roomId }: Props) {
  const [user] = useState<User | null>(() => (typeof window === 'undefined' ? null : getOrCreateUser()));
  const [tool, setTool] = useState<ToolType>('select');
  const [strokeColor, setStrokeColor] = useState('#6366F1');
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [fillColor, setFillColor] = useState('transparent');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [zoom, setZoom] = useState(1);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [aiRecognition, setAiRecognition] = useState(false);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<{
    undo: () => void; redo: () => void; clear: () => void;
    duplicate: () => void; deleteSelected: () => void;
    exportPNG: () => void; exportPDF: () => void;
  } | null>(null);

  const handleZoomIn = () => setZoom(z => Math.min(z + 0.1, 4));
  const handleZoomOut = () => setZoom(z => Math.max(z - 0.1, 0.1));
  const handleZoomReset = () => setZoom(1);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable (insecure context / permissions) — fail silently */
    }
  }

  if (!user) return null;

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      {/* Canvas fills the whole viewport; every control floats above it on glass. */}
      <div className="absolute inset-0">
        <Canvas
          ref={canvasRef}
          roomId={roomId}
          user={user}
          tool={tool}
          strokeColor={strokeColor}
          strokeWidth={strokeWidth}
          fillColor={fillColor}
          zoom={zoom}
          onZoomChange={setZoom}
          onParticipantsChange={setParticipants}
          aiRecognition={aiRecognition}
        />
      </div>

      {/* Room pill */}
      <div className="glass fixed left-3 top-3 z-20 flex max-w-[calc(100vw-10.5rem)] items-center gap-1 rounded-2xl p-1.5 md:left-4 md:top-4 md:max-w-none">
        <Link
          href="/"
          aria-label="Back to home"
          data-tip="Home"
          data-tip-pos="bottom"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 shadow-lg shadow-violet-500/30 ring-1 ring-white/25 transition-transform hover:scale-105"
        >
          <svg width="20" height="20" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <path d="M8 28 L18 8 L28 28" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="18" cy="20" r="3.2" fill="white" />
          </svg>
        </Link>
        <div className="min-w-0 px-2.5 leading-tight">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/40">Room</p>
          <code className="block truncate text-[13px] font-medium text-white/90" style={{ fontFamily: 'var(--font-mono), ui-monospace, monospace' }}>
            {roomId}
          </code>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy invite link"
          data-tip={copied ? 'Link copied!' : 'Copy invite link'}
          data-tip-pos="bottom"
          className={`btn-ghost h-10 shrink-0 rounded-xl px-3 text-xs ${copied ? '!border-emerald-400/40 !bg-emerald-400/15 !text-emerald-200' : ''}`}
        >
          <Icon name={copied ? 'check' : 'link'} size={15} />
          <span className="hidden sm:inline">{copied ? 'Copied' : 'Invite'}</span>
        </button>
      </div>

      {/* Presence */}
      <PresencePanel user={user} participants={participants} roomId={roomId} />

      {/* Tools, colors & actions */}
      <Toolbar
        tool={tool}
        onToolChange={setTool}
        strokeColor={strokeColor}
        onStrokeColorChange={setStrokeColor}
        strokeWidth={strokeWidth}
        onStrokeWidthChange={setStrokeWidth}
        fillColor={fillColor}
        onFillColorChange={setFillColor}
        onUndo={() => canvasRef.current?.undo()}
        onRedo={() => canvasRef.current?.redo()}
        onDuplicate={() => canvasRef.current?.duplicate()}
        onDelete={() => canvasRef.current?.deleteSelected()}
        onClear={() => canvasRef.current?.clear()}
        onExportPNG={() => canvasRef.current?.exportPNG()}
        onExportPDF={() => canvasRef.current?.exportPDF()}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onZoomReset={handleZoomReset}
        zoom={zoom}
        onOpenVersions={() => setVersionsOpen(true)}
        onOpenVideo={() => setVideoOpen(true)}
        aiRecognition={aiRecognition}
        onToggleAiRecognition={() => setAiRecognition(v => !v)}
      />

      {/* Version history drawer */}
      <VersionHistoryPanel
        roomId={roomId}
        userId={user.userId}
        isOpen={versionsOpen}
        onClose={() => setVersionsOpen(false)}
      />

      {/* Video call overlay */}
      <VideoOverlay
        roomId={roomId}
        userId={user.userId}
        participants={participants}
        isOpen={videoOpen}
        onOpenChange={setVideoOpen}
      />
    </div>
  );
}
