'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { generateRoomId } from '@/lib/room/roomId';
import Icon, { IconName } from '@/components/ui/Icons';

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'bolt', title: 'Real-time sync', text: 'Every stroke, move and resize appears for everyone the instant it happens.' },
  { icon: 'video', title: 'Built-in video', text: 'Hop on a peer-to-peer call without leaving the canvas.' },
  { icon: 'history', title: 'Version history', text: 'Save snapshots, restore any moment, and replay how the board evolved.' },
  { icon: 'sparkles', title: 'Smart shapes', text: 'Rough sketches snap to clean circles, rectangles and arrows.' },
  { icon: 'undo', title: 'Shared undo / redo', text: 'One history for the whole room, so mistakes are never a big deal.' },
  { icon: 'image', title: 'Export anywhere', text: 'Download your board as a crisp PNG or a ready-to-share PDF.' },
];

function parseRoomCode(raw: string): string {
  const t = raw.trim();
  const fromUrl = t.match(/\/room\/([^/?#\s]+)/);
  return (fromUrl ? fromUrl[1] : t).trim();
}

function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366F1" />
          <stop offset="1" stopColor="#A855F7" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#logo-g)" />
      <rect x=".5" y=".5" width="35" height="35" rx="9.5" stroke="white" strokeOpacity=".28" />
      <path d="M8 28 L18 8 L28 28" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="18" cy="20" r="3" fill="white" />
    </svg>
  );
}

function AppPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[560px]" aria-hidden="true">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-tr from-indigo-500/30 via-fuchsia-500/20 to-cyan-400/20 blur-3xl" />
      <div className="glass-strong relative overflow-hidden rounded-3xl">
        {/* window chrome */}
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <div className="ml-3 flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1 text-[11px] text-white/60">
            <Icon name="link" size={11} />
            <span style={{ fontFamily: 'var(--font-mono), monospace' }}>room/a91f3c20e7b4</span>
          </div>
          <div className="ml-auto flex -space-x-2">
            {['#f472b6', '#38bdf8', '#a78bfa'].map(c => (
              <span key={c} className="h-6 w-6 rounded-full border-2 border-[#15132a]" style={{ background: c }} />
            ))}
          </div>
        </div>

        <div className="relative h-[330px] sm:h-[360px]">
          {/* dot grid */}
          <div className="absolute inset-0 opacity-[0.22]" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1.2px)', backgroundSize: '22px 22px' }} />
          {/* mini dock */}
          <div className="glass absolute left-3 top-1/2 flex -translate-y-1/2 flex-col gap-1 rounded-2xl p-1.5">
            {(['select', 'pen', 'rectangle', 'circle', 'arrow'] as IconName[]).map((n, i) => (
              <span key={n} className={`flex h-8 w-8 items-center justify-center rounded-lg ${i === 1 ? 'bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-lg shadow-violet-500/40' : 'text-white/60'}`}>
                <Icon name={n} size={15} />
              </span>
            ))}
          </div>

          <svg viewBox="0 0 520 340" className="absolute inset-0 h-full w-full">
            <defs>
              <linearGradient id="pv-a" x1="0" x2="1"><stop stopColor="#818cf8" /><stop offset="1" stopColor="#c084fc" /></linearGradient>
              <linearGradient id="pv-b" x1="0" x2="1"><stop stopColor="#22d3ee" /><stop offset="1" stopColor="#60a5fa" /></linearGradient>
            </defs>
            <rect x="110" y="70" width="150" height="92" rx="14" fill="rgba(129,140,248,.12)" stroke="url(#pv-a)" strokeWidth="2.5" />
            <circle cx="350" cy="116" r="52" fill="rgba(34,211,238,.10)" stroke="url(#pv-b)" strokeWidth="2.5" />
            <path d="M262 116 H296" stroke="#c4b5fd" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M290 108 L299 116 L290 124" fill="none" stroke="#c4b5fd" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M120 250 C 170 200, 210 300, 262 245 S 350 200, 400 252" fill="none" stroke="url(#pv-a)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="420" strokeDashoffset="420" style={{ animation: 'draw 2.4s .5s ease forwards' }} />
            <text x="135" y="122" fill="rgba(255,255,255,.85)" fontSize="15" fontWeight="600">Idea</text>
            <text x="325" y="121" fill="rgba(255,255,255,.85)" fontSize="15" fontWeight="600">Ship</text>
          </svg>

          {/* collaborator cursors */}
          <div className="absolute left-[58%] top-[58%]" style={{ animation: 'cursor-drift 6s ease-in-out infinite' }}>
            <svg width="20" height="20" viewBox="0 0 18 18"><path d="M2 1 L2 15 L6 11.5 L8.5 16.5 L10.5 15.5 L8 10.5 L13 10.5 Z" fill="#f472b6" stroke="#0b0a18" strokeWidth="1" /></svg>
            <span className="ml-4 -mt-1 inline-block rounded-full bg-pink-400 px-2 py-0.5 text-[10px] font-semibold text-white shadow-lg shadow-pink-500/40">Maya</span>
          </div>
          <div className="absolute left-[40%] top-[55%]" style={{ animation: 'cursor-drift 7.5s ease-in-out infinite reverse' }}>
            <svg width="20" height="20" viewBox="0 0 18 18"><path d="M2 1 L2 15 L6 11.5 L8.5 16.5 L10.5 15.5 L8 10.5 L13 10.5 Z" fill="#38bdf8" stroke="#0b0a18" strokeWidth="1" /></svg>
            <span className="ml-4 -mt-1 inline-block rounded-full bg-sky-400 px-2 py-0.5 text-[10px] font-semibold text-white shadow-lg shadow-sky-500/40">Sam</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');
  const [creating, setCreating] = useState(false);

  function handleCreate() {
    setCreating(true);
    const id = generateRoomId();
    router.push(`/room/${id}`);
  }

  function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const code = parseRoomCode(joinCode);
    if (code) router.push(`/room/${encodeURIComponent(code)}`);
  }

  return (
    <main className="relative h-dvh overflow-y-auto overflow-x-hidden">
      {/* aurora orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-32 top-10 h-[28rem] w-[28rem] rounded-full bg-indigo-500/25 blur-[110px]" style={{ animation: 'float-a 18s ease-in-out infinite' }} />
        <div className="absolute -right-24 top-1/3 h-[26rem] w-[26rem] rounded-full bg-fuchsia-500/20 blur-[110px]" style={{ animation: 'float-b 22s ease-in-out infinite' }} />
        <div className="absolute bottom-0 left-1/3 h-[22rem] w-[22rem] rounded-full bg-cyan-400/15 blur-[110px]" style={{ animation: 'float-a 26s ease-in-out infinite reverse' }} />
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1.2px)', backgroundSize: '28px 28px', maskImage: 'radial-gradient(ellipse at center, #000 30%, transparent 75%)', WebkitMaskImage: 'radial-gradient(ellipse at center, #000 30%, transparent 75%)' }} />
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-6xl flex-col px-5 sm:px-8">
        {/* nav */}
        <header className="flex items-center justify-between py-6">
          <div className="flex items-center gap-3">
            <Logo size={34} />
            <span className="text-[17px] font-semibold tracking-tight text-white">Whiteboard</span>
          </div>
          <a
            href="https://github.com/shehzadres/real-time-whiteboard"
            target="_blank"
            rel="noreferrer"
            className="btn-ghost rounded-full px-4 py-2 text-xs"
          >
            View on GitHub
          </a>
        </header>

        {/* hero */}
        <section className="grid flex-1 items-center gap-12 py-8 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:py-14">
          <div className="anim-rise">
            <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-white/80">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Multiplayer canvas · no sign-up
            </span>

            <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.035em] text-white sm:text-6xl">
              Think together,
              <br />
              <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-cyan-200 bg-clip-text text-transparent">on one canvas.</span>
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/60 sm:text-base">
              A fast, real-time whiteboard for sketching ideas, running workshops and designing side by side. Start a room and share the link.
            </p>

            <div className="glass-strong mt-8 w-full max-w-md rounded-3xl p-3">
              <button
                onClick={handleCreate}
                disabled={creating}
                className="btn-primary h-14 w-full rounded-2xl text-[15px]"
              >
                {creating ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white" style={{ animation: 'spin .7s linear infinite' }} />
                    Creating room…
                  </>
                ) : (
                  <>
                    Create new room
                    <Icon name="arrowRight" size={18} />
                  </>
                )}
              </button>

              <div className="my-3 flex items-center gap-3 px-2">
                <span className="sep h-px flex-1" />
                <span className="text-[11px] uppercase tracking-[0.14em] text-white/35">or join one</span>
                <span className="sep h-px flex-1" />
              </div>

              <form onSubmit={handleJoin} className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={e => setJoinCode(e.target.value)}
                  placeholder="Paste a room code or link"
                  aria-label="Room code or link"
                  autoComplete="off"
                  spellCheck={false}
                  className="field h-12 min-w-0 flex-1 rounded-2xl px-4 text-sm"
                />
                <button
                  type="submit"
                  disabled={!parseRoomCode(joinCode)}
                  className="btn-ghost h-12 rounded-2xl px-5 text-sm"
                >
                  Join
                </button>
              </form>
            </div>

            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/45">
              {['Live cursors', 'Peer-to-peer video', 'PNG & PDF export'].map(t => (
                <li key={t} className="flex items-center gap-1.5">
                  <Icon name="check" size={13} className="text-emerald-300/80" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="anim-rise" style={{ animationDelay: '.15s' }}>
            <AppPreview />
          </div>
        </section>

        {/* features */}
        <section className="pb-16 pt-6" aria-labelledby="features-title">
          <h2 id="features-title" className="sr-only">Features</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <article
                key={f.title}
                className="glass anim-rise group rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/25"
                style={{ animationDelay: `${0.25 + i * 0.07}s` }}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/30 to-violet-500/20 text-violet-200 ring-1 ring-white/10 transition-colors group-hover:from-indigo-500/50 group-hover:to-violet-500/40">
                  <Icon name={f.icon} size={19} />
                </span>
                <h3 className="mt-4 text-[15px] font-semibold tracking-tight text-white">{f.title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/55">{f.text}</p>
              </article>
            ))}
          </div>
          <p className="mt-12 text-center text-xs text-white/30">Built with Next.js, Konva, Socket.io, Redis and MongoDB.</p>
        </section>
      </div>
    </main>
  );
}
