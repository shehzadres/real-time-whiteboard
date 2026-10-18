'use client';

import { useEffect, useRef, useState } from 'react';
import { Participant } from '@/types';
import { useWebRTC } from '@/lib/webrtc/useWebRTC';
import Icon from '@/components/ui/Icons';

interface Props {
  roomId: string;
  userId: string;
  participants: Participant[];
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

function nameFor(participants: Participant[], id: string): string {
  return participants.find((p) => p.userId === id)?.username ?? 'Guest';
}
function colorFor(participants: Participant[], id: string): string {
  return participants.find((p) => p.userId === id)?.color ?? '#6366F1';
}
function initialsOf(name: string): string {
  return name.split(' ').map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?';
}

function VideoTile({
  stream, label, color, mirrored, cameraOff,
}: {
  stream: MediaStream | null; label: string; color: string; mirrored?: boolean; cameraOff?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="relative aspect-video w-full flex-shrink-0 overflow-hidden rounded-2xl bg-black/30 ring-1 ring-white/12">
      {stream && !cameraOff ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={mirrored}
          className={`h-full w-full object-cover ${mirrored ? '[transform:scaleX(-1)]' : ''}`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-white/[0.06] to-transparent">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold text-white"
            style={{ background: `linear-gradient(135deg, ${color}, ${color}bb)`, boxShadow: `0 0 24px -4px ${color}` }}
          >
            {initialsOf(label)}
          </div>
        </div>
      )}
      <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/45 px-2 py-0.5 text-[10.5px] font-medium leading-none text-white/95 backdrop-blur-md">
        {label}
      </span>
    </div>
  );
}

export default function VideoOverlay({ roomId, userId, participants, isOpen, onOpenChange }: Props) {
  const [active, setActive] = useState(false);
  const {
    localStream, remoteStreams, cameraOn, micOn, error, toggleCamera, toggleMic,
  } = useWebRTC({ roomId, userId, participants, active });

  const remoteEntries = Array.from(remoteStreams.entries());
  const callSize = remoteEntries.length + (active ? 1 : 0);

  // Panel is closed but the call is still running -- show a small reopen pill instead of
  // unmounting anything, so audio/video keeps flowing while the user works on the canvas.
  if (!isOpen) {
    if (!active) return null;
    return (
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        className="glass fixed bottom-[140px] right-3 z-30 flex items-center gap-2.5 rounded-full py-2 pl-3 pr-4 transition-transform hover:scale-[1.03] md:bottom-4 md:right-4"
        aria-label="Reopen video call"
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
        </span>
        <Icon name="video" size={15} className="text-white/80" />
        <span className="text-xs font-medium text-white/90">In call · {callSize}</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-[140px] right-3 z-30 md:bottom-4 md:right-4">
      <div className="glass-strong anim-pop flex w-[min(19rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 pb-2 pt-3">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${active ? 'animate-pulse bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-white/30'}`} />
            <p className="text-[13px] font-semibold tracking-tight text-white">
              {active ? `Video call · ${callSize}` : 'Video call'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="icon-btn !h-8 !w-8 !rounded-lg"
            aria-label="Minimize video call"
            data-tip="Minimize (call keeps running)"
            data-tip-pos="bottom-end"
          >
            <Icon name="chevronDown" size={16} />
          </button>
        </div>

        {error && (
          <div role="alert" className="mx-3 mb-2 flex items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-2.5 py-2 text-[11px] leading-relaxed text-rose-200">
            <Icon name="alert" size={14} className="mt-px shrink-0" />
            {error}
          </div>
        )}

        {/* Tiles */}
        {active ? (
          <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto px-3 pb-3">
            <VideoTile
              stream={localStream}
              label="You"
              color={colorFor(participants, userId)}
              mirrored
              cameraOff={!cameraOn}
            />
            {remoteEntries.map(([peerId, stream]) => (
              <VideoTile
                key={peerId}
                stream={stream}
                label={nameFor(participants, peerId)}
                color={colorFor(participants, peerId)}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center px-5 pb-3 pt-1 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/30 to-violet-500/20 text-violet-200 ring-1 ring-white/10">
              <Icon name="video" size={22} />
            </span>
            <p className="mt-3 text-xs leading-relaxed text-white/55">
              Share your camera and mic with everyone in this room. Video is peer-to-peer.
            </p>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center justify-center gap-2 border-t border-white/10 px-3 py-3">
          {active ? (
            <>
              <button
                type="button"
                onClick={toggleMic}
                aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
                aria-pressed={!micOn}
                data-tip={micOn ? 'Mute microphone' : 'Unmute microphone'}
                data-tip-pos="top"
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95 ${
                  micOn ? 'bg-white/10 text-white hover:bg-white/18' : 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/40'
                }`}
              >
                <Icon name={micOn ? 'mic' : 'micOff'} size={19} />
              </button>
              <button
                type="button"
                onClick={toggleCamera}
                aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
                aria-pressed={!cameraOn}
                data-tip={cameraOn ? 'Turn camera off' : 'Turn camera on'}
                data-tip-pos="top"
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95 ${
                  cameraOn ? 'bg-white/10 text-white hover:bg-white/18' : 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/40'
                }`}
              >
                <Icon name={cameraOn ? 'video' : 'videoOff'} size={19} />
              </button>
              <button
                type="button"
                onClick={() => setActive(false)}
                aria-label="Leave call"
                className="flex h-11 items-center gap-2 rounded-full bg-gradient-to-br from-rose-500 to-red-600 px-5 text-xs font-semibold text-white shadow-lg shadow-rose-600/30 transition-all hover:scale-105 hover:brightness-110 active:scale-95"
              >
                <Icon name="leave" size={16} />
                Leave
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setActive(true)}
              className="btn-primary h-11 w-full rounded-full text-sm"
            >
              <Icon name="video" size={17} />
              Join call
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
