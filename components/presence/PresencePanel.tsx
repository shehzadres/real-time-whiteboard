'use client';

import { Participant, User } from '@/types';
import { useEffect, useState } from 'react';
import Icon from '@/components/ui/Icons';

interface Props {
  user: User;
  participants: Participant[];
  roomId: string;
}

function initialsOf(name: string): string {
  return name.split(' ').map(w => w[0]).filter(Boolean).join('').slice(0, 2).toUpperCase() || '?';
}

function Avatar({
  color, name, isEditing, size = 32,
}: { color: string; name: string; isEditing: boolean; size?: number }) {
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      {isEditing && (
        <span className="absolute -inset-1 animate-ping rounded-full opacity-30" style={{ backgroundColor: color }} />
      )}
      <div
        className="relative flex h-full w-full items-center justify-center rounded-full text-[11px] font-semibold text-white transition-shadow duration-300"
        style={{
          background: `linear-gradient(135deg, ${color}, ${color}cc)`,
          boxShadow: isEditing
            ? `0 0 0 2px #14122b, 0 0 0 4px ${color}, 0 0 16px ${color}99`
            : 'inset 0 0 0 1px rgba(255,255,255,.28), 0 2px 8px -2px rgba(0,0,0,.5)',
        }}
      >
        {initialsOf(name)}
      </div>
    </div>
  );
}

function TimeAgo({ ts }: { ts: number }) {
  const [label, setLabel] = useState('');
  useEffect(() => {
    const update = () => {
      const s = Math.floor((Date.now() - ts) / 1000);
      if (s < 5) setLabel('just now');
      else if (s < 60) setLabel(`${s}s ago`);
      else if (s < 3600) setLabel(`${Math.floor(s / 60)}m ago`);
      else setLabel(`${Math.floor(s / 3600)}h ago`);
    };
    update();
    const id = setInterval(update, 5000);
    return () => clearInterval(id);
  }, [ts]);
  return <span className="text-[11px] text-white/40">{label}</span>;
}

export default function PresencePanel({ user, participants }: Props) {
  const [open, setOpen] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches,
  );

  // `me` is a display-only stand-in for the local user's own presence row -- joinedAt/
  // lastActiveAt aren't read anywhere for "me" (see the isYou branches below), so a fixed
  // sentinel avoids calling Date.now() during render (impure) without changing behavior.
  const me: Participant = {
    userId: user.userId,
    username: user.username,
    color: user.color,
    isEditing: false,
    joinedAt: 0,
    lastActiveAt: 0,
  };

  const all = [me, ...participants.filter(p => p.userId !== user.userId)];
  const editingCount = participants.filter(p => p.isEditing).length;
  const stack = all.slice(0, 3);
  const extra = all.length - stack.length;

  return (
    <aside
      aria-label="Participants"
      className={`glass fixed right-3 top-3 z-20 overflow-hidden rounded-2xl md:right-4 md:top-4 ${open ? 'w-[min(17.5rem,calc(100vw-1.5rem))]' : 'w-auto'}`}
    >
      {/* Header / toggle */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-label={open ? 'Collapse participants' : 'Expand participants'}
        className="flex w-full items-center gap-3 p-2 pr-3 text-left transition-colors hover:bg-white/[0.04]"
      >
        <div className="flex -space-x-2.5">
          {stack.map(p => (
            <div key={p.userId} className="rounded-full ring-2 ring-[#16142b]">
              <Avatar color={p.color} name={p.username} isEditing={false} size={32} />
            </div>
          ))}
          {extra > 0 && (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[11px] font-semibold text-white/80 ring-2 ring-[#16142b]">
              +{extra}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span className="whitespace-nowrap text-[13px] font-medium text-white/90">{all.length} online</span>
          </div>
          {editingCount > 0 && (
            <span className="text-[11px] font-medium text-violet-300">{editingCount} editing</span>
          )}
        </div>
        <Icon
          name="chevronDown"
          size={16}
          className={`text-white/45 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Participant list */}
      {open && (
        <div className="anim-pop max-h-[min(50vh,22rem)] space-y-0.5 overflow-y-auto border-t border-white/10 p-1.5">
          {all.map(p => {
            const isYou = p.userId === user.userId;
            return (
              <div
                key={p.userId}
                className="group flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors duration-150 hover:bg-white/[0.06]"
              >
                <Avatar color={p.color} name={p.username} isEditing={!isYou && p.isEditing} size={30} />
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[13px] font-medium text-white/90">
                      {isYou ? 'You' : p.username}
                    </span>
                    {isYou && (
                      <span className="rounded-md bg-white/10 px-1.5 py-px text-[10px] font-medium text-white/55">you</span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1">
                    {!isYou && p.isEditing ? (
                      <span className="flex items-center gap-1.5">
                        <span className="flex items-end gap-0.5">
                          {[0, 1, 2].map(d => (
                            <span
                              key={d}
                              className="h-2 w-0.5 animate-bounce rounded-full"
                              style={{ backgroundColor: p.color, animationDelay: `${d * 0.15}s` }}
                            />
                          ))}
                        </span>
                        <span className="text-[11px] font-medium" style={{ color: p.color }}>editing</span>
                      </span>
                    ) : isYou ? (
                      <span className="text-[11px] text-emerald-300/90">online</span>
                    ) : (
                      <TimeAgo ts={p.lastActiveAt || p.joinedAt} />
                    )}
                  </div>
                </div>
                {p.inCall && (
                  <span
                    className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-emerald-400/15 text-emerald-300"
                    title="In video call"
                  >
                    <Icon name="video" size={13} />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
