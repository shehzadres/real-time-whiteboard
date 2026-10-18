'use client';

import { useCallback, useEffect, useState } from 'react';
import { getSocket } from '@/lib/socket/client';
import { Version } from '@/types';
import Icon from '@/components/ui/Icons';

interface Props {
  roomId: string;
  userId: string;
  isOpen: boolean;
  onClose: () => void;
}

const REPLAY_STEP_MS = 900;

function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (sameDay) return `Today, ${time}`;
  return `${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, ${time}`;
}

export default function VersionHistoryPanel({ roomId, userId, isOpen, onClose }: Props) {
  const [versions, setVersions] = useState<Version[]>([]);
  const [everLoaded, setEverLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [label, setLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [replaying, setReplaying] = useState(false);
  const [replayLabel, setReplayLabel] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load the list whenever the panel opens, and keep it live: a version saved by any
  // participant (including us) arrives via 'version:saved' and gets prepended -- no need to
  // re-fetch the whole list for that.
  useEffect(() => {
    const socket = getSocket();

    const handleList = (list: Version[]) => {
      setVersions(list);
      setEverLoaded(true);
    };
    const handleSaved = (v: Version) => {
      if (v.roomId !== roomId) return;
      setVersions((prev) => [v, ...prev]);
      setSaving(false);
    };
    // Server-side failures (e.g. MongoDB unreachable) surface here rather than hanging silently
    // -- version:save/list/restore are the only handlers in the app that emit this event.
    const handleError = (msg: string) => {
      setSaving(false);
      setErrorMsg(msg);
    };

    socket.on('version:list', handleList);
    socket.on('version:saved', handleSaved);
    socket.on('error', handleError);

    // Request the current list every time the panel opens -- a pure external-system call, no
    // local state write here (that happens in handleList above, in response to the server's
    // reply, which is the pattern React's set-state-in-effect rule wants).
    if (isOpen) {
      socket.emit('version:list', { roomId });
    }
    return () => {
      socket.off('version:list', handleList);
      socket.off('version:saved', handleSaved);
      socket.off('error', handleError);
    };
  }, [isOpen, roomId]);

  // If the server hasn't answered after a few seconds, say so instead of spinning forever.
  useEffect(() => {
    if (!isOpen || everLoaded) return;
    const t = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(t);
  }, [isOpen, everLoaded]);

  // Escape closes the drawer.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handleSave = useCallback(() => {
    setSaving(true);
    getSocket().emit('version:save', { roomId, userId, label: label.trim() || 'Snapshot' });
    setLabel('');
  }, [roomId, userId, label]);

  const handleRestore = useCallback((versionId: string) => {
    setRestoringId(versionId);
    getSocket().emit('version:restore', { roomId, versionId, userId });
    setTimeout(() => setRestoringId(null), 500);
  }, [roomId, userId]);

  // Client-driven replay: step through every saved version oldest -> newest, restoring each in
  // turn with a short pause. This is deliberately simple (no server-side replay state) -- each
  // step is just a normal version:restore, so every participant sees the same replay live via the
  // existing history:state broadcast, and it's fully undoable afterwards like any other restore.
  const handleReplay = useCallback(async () => {
    if (versions.length === 0 || replaying) return;
    setReplaying(true);
    const ordered = [...versions].reverse(); // oldest first
    for (const v of ordered) {
      setReplayLabel(v.label);
      getSocket().emit('version:restore', { roomId, versionId: v.id, userId });
      await new Promise((r) => setTimeout(r, REPLAY_STEP_MS));
    }
    setReplayLabel(null);
    setReplaying(false);
  }, [versions, replaying, roomId, userId]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-30 bg-[#05050c]/45 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Drawer */}
      <aside
        role="dialog"
        aria-label="Version history"
        className="glass-strong anim-slide fixed bottom-3 right-3 top-3 z-40 flex w-[min(23rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-3 pt-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/35 to-violet-500/25 text-violet-200 ring-1 ring-white/10">
              <Icon name="history" size={18} />
            </span>
            <div className="leading-tight">
              <h2 className="text-[15px] font-semibold tracking-tight text-white">Version history</h2>
              <p className="text-xs text-white/45">{versions.length} snapshot{versions.length === 1 ? '' : 's'}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="icon-btn !h-9 !w-9" aria-label="Close version history" data-tip="Close" data-tip-pos="bottom-end">
            <Icon name="close" size={17} />
          </button>
        </div>

        {/* Save new version */}
        <div className="space-y-2.5 px-5 pb-4">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Name this snapshot (optional)"
            aria-label="Snapshot label"
            className="field h-11 rounded-xl px-3.5 text-sm"
            onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); }}
          />
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn-primary h-11 w-full rounded-xl text-sm"
          >
            <Icon name="save" size={16} />
            {saving ? 'Saving…' : 'Save current state'}
          </button>
        </div>

        {/* Error banner (e.g. MongoDB unreachable) */}
        {errorMsg && (
          <div role="alert" className="mx-5 mb-3 flex items-start gap-2.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2.5">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0 text-rose-300" />
            <p className="flex-1 text-xs leading-relaxed text-rose-200">{errorMsg}</p>
            <button type="button" onClick={() => setErrorMsg(null)} className="text-rose-300/70 transition-colors hover:text-rose-100" aria-label="Dismiss error">
              <Icon name="close" size={14} />
            </button>
          </div>
        )}

        {/* Replay */}
        {versions.length > 1 && (
          <div className="px-5 pb-3">
            <button
              type="button"
              onClick={handleReplay}
              disabled={replaying}
              className="btn-ghost h-10 w-full rounded-xl text-[13px]"
            >
              <Icon name="play" size={13} className="fill-current" />
              {replaying ? `Replaying: ${replayLabel ?? ''}` : `Replay ${versions.length} versions`}
            </button>
          </div>
        )}

        <div className="sep mx-5 h-px" />

        {/* Timeline */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          {!everLoaded && (
            <div className="space-y-3 px-2" aria-live="polite">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex items-center gap-3">
                  <span className="skeleton h-9 w-9 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <span className="skeleton block h-3 w-2/3 rounded-md" />
                    <span className="skeleton block h-2.5 w-1/3 rounded-md" />
                  </div>
                </div>
              ))}
              <p className="pt-2 text-center text-xs leading-relaxed text-white/45">
                {slow
                  ? 'Still trying to reach the room server. Snapshots will appear here once it connects.'
                  : 'Loading versions…'}
              </p>
            </div>
          )}

          {everLoaded && versions.length === 0 && (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.06] text-white/40 ring-1 ring-white/10">
                <Icon name="layers" size={24} />
              </span>
              <p className="mt-4 text-sm font-medium text-white/85">No snapshots yet</p>
              <p className="mt-1 text-xs leading-relaxed text-white/45">
                Save the current canvas to create a restore point you can return to anytime.
              </p>
            </div>
          )}

          <ol className="relative">
            {versions.map((v, i) => (
              <li key={v.id} className="group relative flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-white/[0.05]">
                {/* timeline rail */}
                {i < versions.length - 1 && (
                  <span aria-hidden="true" className="absolute left-[25px] top-[44px] h-[calc(100%-26px)] w-px bg-gradient-to-b from-white/20 to-white/5" />
                )}
                <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${i === 0 ? 'bg-gradient-to-br from-indigo-500/40 to-violet-500/30 text-violet-100 ring-violet-300/30' : 'bg-white/[0.06] text-white/50 ring-white/10'}`}>
                  <Icon name="layers" size={16} />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-[13.5px] font-medium text-white/90">{v.label}</p>
                  <p className="mt-0.5 text-[11.5px] text-white/40">{formatTimestamp(v.timestamp)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRestore(v.id)}
                  disabled={restoringId === v.id || replaying}
                  className="btn-ghost h-8 shrink-0 rounded-lg px-2.5 text-xs"
                >
                  <Icon name="restore" size={13} />
                  {restoringId === v.id ? 'Restoring…' : 'Restore'}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </aside>
    </>
  );
}
