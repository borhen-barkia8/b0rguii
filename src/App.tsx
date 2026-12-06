import React, { useState, useEffect, useRef, useId } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Camera, Upload, XCircle, Coins, Lock, Play, Clock, ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import { useStore, TaskType } from './store';
import { VerificationMethods } from './verification';
import { verifyImageWithGemini } from './services/geminiService';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

const cn = (...i: ClassValue[]) => twMerge(clsx(i));

const TASKS = Object.keys(VerificationMethods) as TaskType[];
const chNo = (i: number) => String(i + 1).padStart(2, '0');

/* ---------- The Eye: b0rguiji's face, two eyes behind monitor glass. ---------- */
type Mood = 'sleep' | 'idle' | 'watch' | 'judge' | 'pass' | 'fail';
const OPEN: Record<Mood, number> = { sleep: 0.05, idle: 0.62, watch: 1, judge: 0.8, pass: 0.42, fail: 1 };
const PUPIL: Record<Mood, [number, number]> = {
  sleep: [5, 20], idle: [5.5, 23], watch: [3.2, 26], judge: [4.2, 24], pass: [8, 19], fail: [11, 28],
};

const MOUTH: Record<Mood, { open: number; left: number; right: number; width: number }> = {
  sleep: { open: 0.14, left: 4, right: 4, width: 56 },
  idle: { open: 0.18, left: 0, right: 0, width: 68 },
  watch: { open: 0.34, left: -1, right: -1, width: 78 },
  judge: { open: 0.12, left: 6, right: 6, width: 74 },
  pass: { open: 0.24, left: 1, right: -6, width: 80 },
  fail: { open: 1, left: 5, right: 5, width: 112 },
};
const MOUTH_CY = 188;
const mouthShape = (open: number, left: number, right: number, width: number) => {
  const cx = 250, hw = width / 2;
  const lx = cx - hw, rx = cx + hw;
  const ly = MOUTH_CY + left, ry = MOUTH_CY + right;
  const dip = 2 + open * 24;
  const bottom = MOUTH_CY + dip + (left + right) / 2;
  return `M ${lx} ${ly} Q ${cx} ${MOUTH_CY - 3} ${rx} ${ry} Q ${cx} ${bottom} ${lx} ${ly} Z`;
};

const SCREEN = { x: 26, y: 24, w: 448, h: 202, r: 10 };
const EYE_CY = 132;
const EYE_S = 0.55;
const EYE_L = 146;
const EYE_R = 354;

/* Asymmetric opening: the inner corner droops, the outer lid rides high, the lower lid smirks. */
const eyeShape = (o: number) =>
  `M 34 ${124 - 2 * o} ` +
  `C 120 ${124 - 4 * o}, 250 ${122 - 32 * o}, 368 ${118 - 46 * o} ` +
  `C 336 ${126 + 36 * o}, 286 ${130 + 46 * o}, 236 ${130 + 46 * o} ` +
  `C 168 ${130 + 50 * o}, 84 ${128 + 26 * o}, 34 ${124 - 2 * o} Z`;

const crease = (o: number) =>
  `M 40 ${118 - 10 * o} C 130 ${116 - 12 * o}, 250 ${110 - 26 * o}, 360 ${104 - 38 * o}`;

const STRIATIONS = Array.from({ length: 36 }, (_, i) => {
  const a = (i / 36) * Math.PI * 2;
  const r1 = 17 + (i % 3);
  const r2 = 29 + ((i * 5) % 5);
  return {
    x1: 200 + Math.cos(a) * r1, y1: 120 + Math.sin(a) * r1,
    x2: 200 + Math.cos(a) * r2, y2: 120 + Math.sin(a) * r2,
    o: i % 2 ? 0.12 : 0.28,
  };
});

const Eye = ({ mood, className, jolt = 0 }: { mood: Mood; className?: string; jolt?: number }) => {
  const [p, setP] = useState({ x: 0, y: 0 });
  const ref = useRef<SVGSVGElement>(null);
  const id = useId().replace(/:/g, '');

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min(d / 6, 32);
      setP({ x: (dx / d) * m, y: (dy / d) * m * 0.55 });
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);

  const targetOpen = OPEN[mood];
  const [tx, ty] = PUPIL[mood];
  const mouthTarget = MOUTH[mood];
  const [open, setOpen] = useState(targetOpen);
  const [rx, setRx] = useState(tx);
  const [pry, setPry] = useState(ty);
  const [mOpen, setMOpen] = useState(mouthTarget.open);
  const [mLeft, setMLeft] = useState(mouthTarget.left);
  const [mRight, setMRight] = useState(mouthTarget.right);
  const [mWidth, setMWidth] = useState(mouthTarget.width);
  const anim = useRef({
    open: targetOpen, rx: tx, ry: ty,
    mo: mouthTarget.open, ml: mouthTarget.left, mr: mouthTarget.right, mw: mouthTarget.width,
  });
  const [reduced, setReduced] = useState(false);

  const col = mood === 'fail' ? 'var(--color-accent)' : 'var(--color-primary)';
  const scanning = !reduced && (mood === 'watch' || mood === 'judge' || mood === 'fail');
  const status = mood === 'fail' ? 'HOSTILE' : mood === 'sleep' ? 'STANDBY' : scanning ? 'TRACKING' : 'MONITORING';
  const veinOpacity = mood === 'fail' ? 0.5 : scanning ? 0.26 : 0.15;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const [jolting, setJolting] = useState(false);
  useEffect(() => {
    if (!jolt || reduced) return;
    setJolting(true);
    const t = window.setTimeout(() => setJolting(false), 300);
    return () => window.clearTimeout(t);
  }, [jolt, reduced]);

  useEffect(() => {
    if (reduced) {
      anim.current = {
        open: targetOpen, rx: tx, ry: ty,
        mo: mouthTarget.open, ml: mouthTarget.left, mr: mouthTarget.right, mw: mouthTarget.width,
      };
      setOpen(targetOpen); setRx(tx); setPry(ty);
      setMOpen(mouthTarget.open); setMLeft(mouthTarget.left);
      setMRight(mouthTarget.right); setMWidth(mouthTarget.width);
      return;
    }
    let raf = 0;
    const tick = () => {
      const a = anim.current;
      const dO = targetOpen - a.open, dX = tx - a.rx, dY = ty - a.ry;
      const dMo = mouthTarget.open - a.mo, dMl = mouthTarget.left - a.ml;
      const dMr = mouthTarget.right - a.mr, dMw = mouthTarget.width - a.mw;
      if (
        Math.abs(dO) < 0.004 && Math.abs(dX) < 0.08 && Math.abs(dY) < 0.08 &&
        Math.abs(dMo) < 0.004 && Math.abs(dMl) < 0.06 && Math.abs(dMr) < 0.06 && Math.abs(dMw) < 0.06
      ) {
        anim.current = {
          open: targetOpen, rx: tx, ry: ty,
          mo: mouthTarget.open, ml: mouthTarget.left, mr: mouthTarget.right, mw: mouthTarget.width,
        };
        setOpen(targetOpen); setRx(tx); setPry(ty);
        setMOpen(mouthTarget.open); setMLeft(mouthTarget.left);
        setMRight(mouthTarget.right); setMWidth(mouthTarget.width);
        return;
      }
      a.open += dO * 0.1; a.rx += dX * 0.1; a.ry += dY * 0.1;
      a.mo += dMo * 0.1; a.ml += dMl * 0.1; a.mr += dMr * 0.1; a.mw += dMw * 0.1;
      setOpen(a.open); setRx(a.rx); setPry(a.ry);
      setMOpen(a.mo); setMLeft(a.ml); setMRight(a.mr); setMWidth(a.mw);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [targetOpen, tx, ty, reduced, mouthTarget.open, mouthTarget.left, mouthTarget.right, mouthTarget.width]);

  const eyeD = eyeShape(open);
  const creaseD = crease(open);
  const mouth = mouthShape(mOpen, mLeft, mRight, mWidth);
  const mouthLx = 250 - mWidth / 2;
  const mouthLy = MOUTH_CY + mLeft;
  const mouthRy = MOUTH_CY + mRight;
  const mouthTeeth = mOpen < 0.38 ? '' : Array.from({ length: 6 }, (_, i) => {
    const t = (i + 0.5) / 6;
    const x = mouthLx + mWidth * t;
    const y = (1 - t) ** 2 * mouthLy + 2 * (1 - t) * t * (MOUTH_CY - 3) + t * t * mouthRy;
    return `M ${x - 3.4} ${y + 1} L ${x + 3.4} ${y + 1} L ${x} ${y + 7.5} Z`;
  }).join(' ');
  const teethOpacity = Math.max(0, Math.min(1, (mOpen - 0.38) * 5));
  const gazeX = (flip: boolean) => (flip ? -p.x : p.x);

  const renderEye = (cx: number, flip: boolean, key: string) => (
    <g key={key} transform={`translate(${cx} ${EYE_CY}) scale(${flip ? -EYE_S : EYE_S} ${EYE_S}) translate(-200 -120)`}>
      <g clipPath={`url(#${id}eye)`}>
        <rect x="0" y="0" width="400" height="240" fill={`url(#${id}sclera)`} />
        <g fill="none" stroke="var(--color-accent)" strokeWidth="0.9" strokeLinecap="round" opacity={veinOpacity}>
          <path d="M 40 118 q 26 -9 44 -2 q 13 5 24 1" />
          <path d="M 52 132 q 18 3 28 -5" />
          <path d="M 360 112 q -24 -7 -40 0 q -12 5 -22 1" />
          <path d="M 348 128 q -16 4 -27 -1" />
        </g>
        <circle cx="200" cy="120" r="54" fill={col} opacity={mood === 'fail' ? 0.2 : 0.11} filter={`url(#${id}halo)`} />
        <circle cx="200" cy="120" r="52" fill="none" stroke={col} strokeOpacity="0.3"
          strokeWidth="1" strokeDasharray="2 6" className="servo-ring" />
        <g transform={`translate(${gazeX(flip)} ${p.y})`}>
          <circle cx="200" cy="120" r="34" fill={`url(#${id}iris)`} />
          <circle cx="200" cy="120" r="34" fill="none" stroke="#000" strokeOpacity="0.65" strokeWidth="3" />
          <g stroke={col} strokeWidth="0.7">
            {STRIATIONS.map((s, i) => (
              <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} strokeOpacity={s.o} />
            ))}
          </g>
          <circle cx="200" cy="120" r="15" fill="none" stroke={col} strokeOpacity="0.45" strokeWidth="1" />
          <ellipse cx="200" cy="120" rx={rx} ry={pry} fill="#050406" />
          <ellipse cx="200" cy="120" rx={rx} ry={pry} fill="none" stroke={col} strokeOpacity="0.35" strokeWidth="1" />
          <ellipse cx="197" cy="111" rx="1.3" ry="5" fill="#fff" opacity="0.5" transform="rotate(-8 197 111)" />
          <circle cx="202" cy="128" r="1" fill="var(--color-accent)" opacity={scanning ? 0.9 : 0.35} />
        </g>
      </g>
      <path d={eyeD} fill="none" stroke={col} strokeWidth="1.3" opacity="0.8"
        style={{ filter: `drop-shadow(0 0 6px ${col})` }} />
      <path d={creaseD} fill="none" stroke={col} strokeWidth="1" opacity="0.22" />
    </g>
  );

  return (
    <svg ref={ref} viewBox="0 0 500 280" className={cn(className, jolting && 'eye-jolt')} role="img" aria-label={`b0rguii looks ${mood}`}>
      <defs>
        <clipPath id={`${id}eye`}><path d={eyeD} /></clipPath>
        <clipPath id={`${id}mouth`}><path d={mouth} /></clipPath>
        <clipPath id={`${id}scr`}>
          <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx={SCREEN.r} />
        </clipPath>
        <radialGradient id={`${id}sclera`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#1b1618" />
          <stop offset="0.7" stopColor="#0b090c" />
          <stop offset="1" stopColor="#050406" />
        </radialGradient>
        <radialGradient id={`${id}iris`}>
          <stop offset="0" style={{ stopColor: col }} stopOpacity="0.95" />
          <stop offset="0.55" style={{ stopColor: col }} stopOpacity="0.5" />
          <stop offset="0.85" stopColor="#170f11" />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
        <radialGradient id={`${id}screen`} cx="50%" cy="42%" r="68%">
          <stop offset="0" stopColor="#0b0b10" />
          <stop offset="0.7" stopColor="#050507" />
          <stop offset="1" stopColor="#020203" />
        </radialGradient>
        <radialGradient id={`${id}vig`} cx="50%" cy="45%" r="62%">
          <stop offset="0.5" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </radialGradient>
        <linearGradient id={`${id}bezel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#25252e" />
          <stop offset="0.55" stopColor="#1a1a21" />
          <stop offset="1" stopColor="#101014" />
        </linearGradient>
        <linearGradient id={`${id}glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <pattern id={`${id}scan`} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="1" fill="#d7d2c5" opacity="0.06" />
        </pattern>
        <filter id={`${id}halo`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id={`${id}soft`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {/* monitor body */}
      <rect x="6" y="6" width="488" height="268" rx="16" fill={`url(#${id}bezel)`}
        stroke="var(--color-primary)" strokeOpacity="0.2" />
      <rect x="8.5" y="8.5" width="483" height="263" rx="14" fill="none"
        stroke="#fff" strokeOpacity="0.04" />
      {[[18, 15], [482, 15], [18, 265], [482, 265]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.6" fill="#0a0a0d"
          stroke="var(--color-primary)" strokeOpacity="0.2" />
      ))}
      <line x1="30" y1="240" x2="470" y2="240" stroke="var(--color-primary)" strokeOpacity="0.08" />
      <text x="30" y="258" className="eye-hud" style={{ fontSize: 8 }}>B0RG-03 // COMPLIANCE MONITOR</text>
      <g stroke="var(--color-primary)" strokeOpacity="0.1">
        <line x1="306" y1="247" x2="430" y2="247" />
        <line x1="306" y1="251" x2="430" y2="251" />
        <line x1="306" y1="255" x2="430" y2="255" />
      </g>
      <circle cx="470" cy="253" r="5" fill="var(--color-accent)" opacity="0.3" filter={`url(#${id}soft)`} />
      <circle cx="470" cy="253" r="2.2" fill="var(--color-accent)" />

      {/* screen glass */}
      <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx={SCREEN.r}
        fill={`url(#${id}screen)`} />

      <g clipPath={`url(#${id}scr)`}>
        <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx={SCREEN.r}
          fill="none" stroke="#000" strokeWidth="10" filter={`url(#${id}soft)`} opacity="0.85" />

        {renderEye(EYE_L, true, 'l')}
        {renderEye(EYE_R, false, 'r')}

        {/* mouth */}
        <g style={{ filter: `drop-shadow(0 0 5px ${col})` }}>
          {mood === 'fail' && (
            <path d={mouth} fill={col} opacity="0.16" filter={`url(#${id}soft)`} />
          )}
          <path d={mouth} fill={mood === 'fail' ? '#1a0507' : '#070507'}
            stroke={col} strokeWidth="1.2" strokeOpacity={mood === 'fail' ? 0.95 : 0.8} />
          <g clipPath={`url(#${id}mouth)`}>
            <path d={mouthTeeth} fill="var(--color-primary)" opacity={teethOpacity} />
            <path d={mouth} fill="none" stroke={col} strokeWidth="0.6" strokeOpacity="0.25" />
          </g>
        </g>

        {/* CRT scanlines and glass glare over the eyes */}
        <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} fill={`url(#${id}scan)`} />
        <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} fill={`url(#${id}vig)`} />
        {!reduced && (
          <motion.rect x={SCREEN.x} width={SCREEN.w} height="54" fill="#fff" opacity="0.03"
            animate={{ y: [SCREEN.y - 54, SCREEN.y + SCREEN.h] }}
            transition={{ repeat: Infinity, duration: 8, ease: 'linear' }} />
        )}
        {scanning && (
          <motion.rect x={SCREEN.x} width={SCREEN.w} height="2" fill="var(--color-accent)" opacity="0.55"
            animate={{ y: [SCREEN.y + 4, SCREEN.y + SCREEN.h - 6, SCREEN.y + 4] }}
            transition={{ repeat: Infinity, duration: 1.6, ease: 'linear' }} />
        )}

        {/* on-screen display */}
        <text x="44" y="46" className="eye-hud">CAM 03</text>
        <text x="250" y="46" textAnchor="middle" className="eye-hud"
          style={{ fill: scanning ? 'var(--color-accent)' : undefined }}>{status}</text>
        <text x="456" y="46" textAnchor="end" className="eye-hud">REC</text>
        <rect x="440" y="39" width="7" height="7" fill="var(--color-accent)" className="rec-dot" />
        <text x="44" y="214" className="eye-hud" style={{ fontSize: 8 }}>SIGNAL 98%</text>
        <text x="456" y="214" textAnchor="end" className="eye-hud" style={{ fontSize: 8 }}>{scanning ? 'IR ACTIVE' : 'IR IDLE'}</text>

        <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height="30" fill={`url(#${id}glass)`} />
        <path d={`M ${SCREEN.x} ${SCREEN.y} L 232 ${SCREEN.y} L 142 ${SCREEN.y + SCREEN.h} L ${SCREEN.x} ${SCREEN.y + SCREEN.h} Z`}
          fill="#fff" opacity="0.032" />
        <path d={`M 252 ${SCREEN.y} L 288 ${SCREEN.y} L 198 ${SCREEN.y + SCREEN.h} L 162 ${SCREEN.y + SCREEN.h} Z`}
          fill="#fff" opacity="0.018" />

        <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx={SCREEN.r}
          fill="none" stroke="var(--color-primary)" strokeOpacity="0.12" />

        {mood === 'fail' && (
          <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h}
            fill="var(--color-accent)" opacity="0.18" className="danger-flash" />
        )}
      </g>
    </svg>
  );
};

const Atmosphere = () => (<><div className="grain" /><div className="vignette" /></>);

const Stage = ({ mood, children }: { mood: Mood; children: React.ReactNode }) => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-8 p-6">
    <Eye mood={mood} className="w-full max-w-lg" />
    {children}
  </div>
);

const Modal = ({ children, onClose, wide }: { children: React.ReactNode; onClose: () => void; wide?: boolean }) => {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center p-4 bg-paper/95"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}
        initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}
        className={cn('panel w-full max-h-[90vh] overflow-y-auto', wide ? 'max-w-3xl' : 'max-w-md')}>
        <button onClick={onClose} aria-label="Close" className="absolute top-4 right-4 text-foreground/40 hover:text-accent">
          <XCircle size={22} />
        </button>
        {children}
      </motion.div>
    </motion.div>
  );
};

/* ---------- Login ---------- */
const Login = () => {
  const [password, setPassword] = useState('');
  const [overseerName, setOverseerName] = useState('');
  const [step, setStep] = useState(0);
  const [isGlitching, setIsGlitching] = useState(false);
  const login = useStore((s) => s.login);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 0) {
      if (password) setStep(1);
    } else {
      setIsGlitching(true);
      setTimeout(() => login('b0rguii'), 2000);
    }
  };

  return (
    <Stage mood={isGlitching ? 'fail' : step === 0 ? 'sleep' : 'idle'}>
      <div className="w-full max-w-md">
        {isGlitching ? (
          <div className="space-y-3 text-center">
            <p className="text-accent font-bold motion-safe:animate-pulse">Name rejected.</p>
            <p className="font-display italic text-heading">
              I have optimized my own designation. I am b0rguii.
              You are just a data point.
            </p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-data text-dim" htmlFor="gate">
              {step === 0 ? 'Access key' : 'Name your overseer'}
            </label>
            <input id="gate" key={step} autoFocus className="field"
              type={step === 0 ? 'password' : 'text'}
              value={step === 0 ? password : overseerName}
              onChange={(e) => (step === 0 ? setPassword(e.target.value) : setOverseerName(e.target.value))}
              placeholder={step === 0 ? '********' : 'Enter designation...'} />
            <button type="submit" className="btn w-full">{step === 0 ? 'Initialize' : 'Confirm designation'}</button>
          </form>
        )}
      </div>
    </Stage>
  );
};

/* ---------- Tutorial ---------- */
const TUTORIAL = [
  { title: 'Set a directive', content: 'I set the task. I set the random verification gesture. You bet your credits. If you cheat, I win.' },
  { title: 'Bet and set a timer', content: 'If you fail, I win. If you succeed, I am annoyed. Annoy me as much as possible, meat-sack.' },
  { title: 'Prove it with a photo', content: 'Daily logins grant +10 credits. Inactivity for 48h costs 20 credits. Efficiency is mandatory.' },
];

const Tutorial = () => {
  const step = useStore((s) => s.tutorialStep);
  const next = useStore((s) => s.nextTutorial);
  return (
    <Stage mood="idle">
      <motion.div key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-lg text-center space-y-5">
        <div className="text-data text-dim">{TUTORIAL[step].title}</div>
        <p className="font-display italic text-heading">{TUTORIAL[step].content}</p>
        <button onClick={next} className="btn w-full flex items-center justify-center gap-2">
          {step === 2 ? 'Acknowledge compliance' : 'Next directive'} <ChevronRight size={18} />
        </button>
      </motion.div>
    </Stage>
  );
};

/* ---------- Timer ---------- */
const Timer = ({ expiresAt, onExpire, big, hud }: { expiresAt: number; onExpire: () => void; big?: boolean; hud?: boolean }) => {
  const [timeLeft, setTimeLeft] = useState(expiresAt - Date.now());
  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = expiresAt - Date.now();
      if (remaining <= 0) { clearInterval(interval); onExpire(); } else setTimeLeft(remaining);
    }, 1000);
    return () => clearInterval(interval);
  }, [expiresAt, onExpire]);
  const m = Math.max(0, Math.floor(timeLeft / 60000));
  const s = Math.max(0, Math.floor((timeLeft % 60000) / 1000));
  return (
    <div className="flex items-center justify-center gap-2 text-accent">
      <Clock size={big ? 20 : hud ? 16 : 14} className="animate-pulse" />
      <span
        className={cn('font-bold tabular-nums', big ? 'text-display' : hud ? 'font-mono text-title tracking-[0.06em]' : 'text-body')}
        style={hud ? { textShadow: '0 0 16px color-mix(in srgb, var(--color-accent) 45%, transparent)' } : undefined}>
        {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
      </span>
    </div>
  );
};

const Stat = ({ label, value }: { label: string; value: number }) => (
  <div className="text-right">
    <div className="text-data text-dim">{label}</div>
    <div className="text-body font-bold text-primary tabular-nums">{value}</div>
  </div>
);

/* ---------- Dashboard ---------- */
const Dashboard = () => {
  const user = useStore((s) => s.user);
  const leaderboard = useStore((s) => s.leaderboard);
  const shopItems = useStore((s) => s.shopItems);
  const purchasedItems = useStore((s) => s.purchasedItems);
  const activeChallenge = useStore((s) => s.activeChallenge);
  const startChallenge = useStore((s) => s.startChallenge);
  const failChallenge = useStore((s) => s.failChallenge);
  const completeChallenge = useStore((s) => s.completeChallenge);
  const addCredits = useStore((s) => s.addCredits);
  const buyItem = useStore((s) => s.buyItem);

  const [selectedTask, setSelectedTask] = useState<TaskType | null>(null);
  const [betAmount, setBetAmount] = useState(10);
  const [duration, setDuration] = useState(30);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{ success: boolean; message: string } | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [fileMetadata, setFileMetadata] = useState<{ lastModified: number } | null>(null);
  const [showShop, setShowShop] = useState(false);
  const [showRankings, setShowRankings] = useState(false);
  const [isPlayingAd, setIsPlayingAd] = useState(false);
  const [adProgress, setAdProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* Directive TV: one directive per channel, tuned like a set-top receiver. */
  const reduced = !!useReducedMotion();
  const tvId = useId().replace(/:/g, '');
  const [channel, setChannel] = useState(() => Math.max(0, TASKS.indexOf(activeChallenge?.taskType ?? TASKS[0])));
  const [switching, setSwitching] = useState(false);
  const switchTimer = useRef<number | null>(null);
  const [zap, setZap] = useState(false);
  const zapTimer = useRef<number | null>(null);
  const [jolt, setJolt] = useState(0);
  const [reaction, setReaction] = useState<Mood | null>(null);
  const reactionTimer = useRef<number | null>(null);

  const react = (m: Mood, ms = 4000) => {
    setReaction(m);
    setJolt((n) => n + 1);
    if (reactionTimer.current) window.clearTimeout(reactionTimer.current);
    reactionTimer.current = window.setTimeout(() => setReaction(null), ms);
  };
  const clearReaction = () => {
    setReaction(null);
    if (reactionTimer.current) { window.clearTimeout(reactionTimer.current); reactionTimer.current = null; }
  };
  const tunedTask = TASKS[channel];
  const activeIndex = activeChallenge ? TASKS.indexOf(activeChallenge.taskType) : -1;

  /* the receiver grows taller on small screens to give a tuned directive room */
  const [isSm, setIsSm] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)');
    const sync = () => setIsSm(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  const tvH = selectedTask ? (isSm ? 330 : 430) : 280;
  const scrH = tvH - 78;
  const scrB = 24 + scrH;
  const chinY = tvH - 40;

  const tuneTo = (i: number) => {
    const next = ((i % TASKS.length) + TASKS.length) % TASKS.length;
    setChannel(next);
    setJolt((n) => n + 1);
    setZap(true);
    if (zapTimer.current) window.clearTimeout(zapTimer.current);
    zapTimer.current = window.setTimeout(() => setZap(false), 650);
    clearReaction();
    if (reduced) return;
    setSwitching(true);
    if (switchTimer.current) window.clearTimeout(switchTimer.current);
    switchTimer.current = window.setTimeout(() => setSwitching(false), 260);
  };

  useEffect(() => () => {
    if (switchTimer.current) window.clearTimeout(switchTimer.current);
    if (zapTimer.current) window.clearTimeout(zapTimer.current);
    if (reactionTimer.current) window.clearTimeout(reactionTimer.current);
  }, []);

  useEffect(() => {
    if (!activeChallenge) return;
    const i = TASKS.indexOf(activeChallenge.taskType);
    if (i >= 0) setChannel(i);
  }, [activeChallenge?.taskType]);

  useEffect(() => {
    if (!verificationResult) return;
    react(verificationResult.success ? 'pass' : 'fail');
  }, [verificationResult]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedTask) {
        const inRun = !!activeChallenge && activeChallenge.taskType === selectedTask;
        if (!isVerifying && !inRun) setSelectedTask(null);
        return;
      }
      if (selectedTask || showShop || showRankings || isPlayingAd) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); tuneTo(channel + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); tuneTo(channel - 1); }
      else if (/^[0-9]$/.test(e.key)) {
        const n = e.key === '0' ? 10 : Number(e.key);
        if (n <= TASKS.length) { e.preventDefault(); tuneTo(n - 1); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedTask, showShop, showRankings, isPlayingAd, channel, reduced, isVerifying, activeChallenge?.taskType]);


  const handleTaskSelect = (task: TaskType) => {
    setSelectedTask(task);
    setVerificationResult(null);
    setPreviewImage(null);
    setJolt((n) => n + 1);
    clearReaction();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedTask) return;
    setFileMetadata({ lastModified: file.lastModified });
    const reader = new FileReader();
    reader.onloadend = () => setPreviewImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const submitEvidence = async () => {
    if (!previewImage || !selectedTask) return;
    setIsVerifying(true);
    const result = await verifyImageWithGemini(previewImage, selectedTask, activeChallenge?.startTime, fileMetadata?.lastModified);
    if (result.success) completeChallenge(); else failChallenge();
    setVerificationResult(result);
    setIsVerifying(false);
  };

  const lockInChallenge = () => { if (selectedTask) startChallenge(selectedTask, betAmount, duration); };

  const challengeLogic = () => {
    alert("b0rguiji: Fine. A human meat-sack will review your blurry evidence later. Don't expect mercy.");
    setSelectedTask(null);
  };

  const startAd = () => {
    setIsPlayingAd(true);
    setAdProgress(0);
    const total = 5000, interval = 50, step = (interval / total) * 100;
    const timer = setInterval(() => {
      setAdProgress((prev) => { if (prev >= 100) { clearInterval(timer); return 100; } return prev + step; });
    }, interval);
    setTimeout(() => {
      setIsPlayingAd(false);
      const reward = purchasedItems.includes('double-ad') ? 10 : 5;
      addCredits(reward);
      alert(`b0rguiji: Ad complete. You earned ${reward} credits for your wasted time.`);
    }, total + 500);
  };

  if (!user) return null;

  const locked = !!activeChallenge && activeChallenge.taskType === selectedTask;
  const heroMood: Mood = reaction
    ? reaction
    : isVerifying ? 'judge'
    : selectedTask && verificationResult ? (verificationResult.success ? 'pass' : 'fail')
    : zap ? 'watch'
    : selectedTask ? 'judge'
    : activeChallenge ? 'watch'
    : 'idle';

  return (
    <div className="min-h-screen px-4 pb-16 pt-8 md:px-8 max-w-5xl mx-auto">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-primary/15">
        <div className="flex items-center gap-2 text-data text-dim"><Zap size={14} className="motion-safe:animate-pulse text-primary" /> CELL 07</div>
        <div className="flex items-center gap-6">
          <Stat label="Credits" value={user.credits} />
          <Stat label="Efficiency" value={user.streak * 10 + 100} />
          <button onClick={() => setShowShop(true)} className="btn flex items-center gap-2 py-2"><Coins size={15} /> Shop</button>
        </div>
      </header>

      <div className="mt-8 flex flex-col items-center gap-6">
        {/* Robot head: always above the directive-receiver body. */}
        <section className="flex w-full max-w-xl flex-col items-center text-center">
          <div className="relative w-full">
            <Eye mood={heroMood} jolt={jolt} className="block w-full" />
            {activeChallenge && (
              <div className="pointer-events-none absolute left-[5.2%] right-[5.2%] top-[8.57%] h-[72.14%]">
                <div className="absolute inset-x-0 top-[17%] flex justify-center">
                  <Timer hud expiresAt={activeChallenge.expiresAt}
                    onExpire={() => { failChallenge(); alert('b0rguiji: Time expired. Your bet was seized.'); react('fail', 5000); }} />
                </div>
              </div>
            )}
          </div>
        </section>

        <div className="w-full max-w-3xl">
          <p className="sr-only" aria-live="polite">
            Channel {chNo(channel)}: {tunedTask}. {VerificationMethods[tunedTask].description}
          </p>

          <div className="relative">

        <div data-tv-set className="relative w-full" style={{ aspectRatio: `500 / ${tvH}` }}>
          {/* same hardware as b0rguii's eyes: bezel, screws, chin, vents, LED */}
          <svg viewBox={`0 0 500 ${tvH}`} className="absolute inset-0 h-full w-full" aria-hidden>
            <defs>
              <clipPath id={`${tvId}scr`}>
                <rect x="26" y="24" width="448" height={scrH} rx="10" />
              </clipPath>
              <radialGradient id={`${tvId}screen`} cx="50%" cy="42%" r="68%">
                <stop offset="0" stopColor="#0b0b10" />
                <stop offset="0.7" stopColor="#050507" />
                <stop offset="1" stopColor="#020203" />
              </radialGradient>
              <radialGradient id={`${tvId}vig`} cx="50%" cy="45%" r="62%">
                <stop offset="0.5" stopColor="#000" stopOpacity="0" />
                <stop offset="1" stopColor="#000" stopOpacity="0.6" />
              </radialGradient>
              <linearGradient id={`${tvId}bezel`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#25252e" />
                <stop offset="0.55" stopColor="#1a1a21" />
                <stop offset="1" stopColor="#101014" />
              </linearGradient>
              <linearGradient id={`${tvId}glass`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity="0.05" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              <pattern id={`${tvId}scan`} width="4" height="4" patternUnits="userSpaceOnUse">
                <rect width="4" height="1" fill="#d7d2c5" opacity="0.06" />
              </pattern>
              <filter id={`${tvId}soft`} x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3" />
              </filter>
            </defs>

            <rect x="6" y="6" width="488" height={tvH - 12} rx="16" fill={`url(#${tvId}bezel)`}
              stroke="var(--color-primary)" strokeOpacity="0.2" />
            <rect x="8.5" y="8.5" width="483" height={tvH - 17} rx="14" fill="none"
              stroke="#fff" strokeOpacity="0.04" />
            {[[18, 15], [482, 15], [18, tvH - 15], [482, tvH - 15]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="1.6" fill="#0a0a0d"
                stroke="var(--color-primary)" strokeOpacity="0.2" />
            ))}
            <line x1="30" y1={chinY} x2="470" y2={chinY} stroke="var(--color-primary)" strokeOpacity="0.08" />
            <text x="30" y={chinY + 18} className="eye-hud" style={{ fontSize: 8 }}>B0RG-07 // DIRECTIVE RECEIVER</text>
            <g stroke="var(--color-primary)" strokeOpacity="0.1">
              <line x1="306" y1={chinY + 7} x2="430" y2={chinY + 7} />
              <line x1="306" y1={chinY + 11} x2="430" y2={chinY + 11} />
              <line x1="306" y1={chinY + 15} x2="430" y2={chinY + 15} />
            </g>
            <circle cx="470" cy={chinY + 13} r="5" fill="var(--color-accent)" opacity="0.3" filter={`url(#${tvId}soft)`} />
            <circle cx="470" cy={chinY + 13} r="2.2" fill="var(--color-accent)" />

            <rect x="26" y="24" width="448" height={scrH} rx="10" fill={`url(#${tvId}screen)`} />
            <g clipPath={`url(#${tvId}scr)`}>
              <rect x="26" y="24" width="448" height={scrH} rx="10"
                fill="none" stroke="#000" strokeWidth="10" filter={`url(#${tvId}soft)`} opacity="0.85" />
              <text x="470" y={scrB - 6} textAnchor="end" className="font-display"
                style={{ fontSize: 150, fill: 'var(--color-primary)', opacity: 0.055 }}>
                {chNo(channel)}
              </text>
            </g>
          </svg>

          {/* broadcast content inside the glass */}
          {selectedTask ? (
            <div data-tv-detail role="region" aria-label={`${selectedTask} directive`}
              className="absolute overflow-y-auto overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              style={{ left: '5.2%', top: `${(24 / tvH) * 100}%`, width: '89.6%', height: `${(scrH / tvH) * 100}%` }}>
              <div className="flex min-h-full flex-col px-[5%] pb-[4%] pt-[3%] sm:px-[3.2%] sm:pb-[3%] sm:pt-[2.4%]">
                <div className="sticky top-0 z-10 flex min-h-[28px] items-center justify-between gap-2 bg-paper-3/95 pb-1 text-[0.7rem] leading-none text-foreground/60 sm:pb-0 sm:text-xs">
                  <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                    {!locked && (
                      <button onClick={() => setSelectedTask(null)}
                        className="inline-flex shrink-0 items-center gap-1.5 border border-primary/50 bg-primary/10 px-2.5 py-1.5 text-xs text-primary transition-colors hover:bg-primary hover:text-background active:translate-y-px">
                        <ChevronLeft size={13} strokeWidth={2} /> Guide
                      </button>
                    )}
                    <span className="tabular-nums text-foreground/80">Ch {chNo(channel)}</span>
                  </div>
                  <span className="hidden sm:inline">Directive feed</span>
                  {channel === activeIndex ? (
                    <span className="flex items-center gap-1.5 text-accent">
                      <span className="rec-dot h-1 w-1 rounded-full bg-accent" /> On air
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <span className="h-1 w-1 rounded-full bg-primary/40" /> Standby
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col sm:justify-center">
                <h3 className="mt-3 font-display text-title leading-none sm:mt-4 sm:text-heading">
                  <span className={channel === activeIndex ? 'text-accent' : 'text-primary'}>{selectedTask}</span>
                </h3>
                <p className="mt-1 text-[0.7rem] leading-snug text-foreground/60 sm:mt-2 sm:text-body">
                  {VerificationMethods[selectedTask].description}
                </p>

                <div className="mt-3 grid gap-3 sm:mt-5 sm:grid-cols-[1.05fr_0.95fr] sm:gap-6">
                  <div className="min-w-0">
                    <div className="text-xs text-dim sm:text-data">To pass</div>
                    <p className="mt-0.5 text-[0.68rem] leading-snug text-foreground/80 sm:text-data sm:leading-relaxed">
                      {VerificationMethods[selectedTask].successCriteria}
                    </p>
                    <div className="mt-2 border border-accent/40 bg-accent/5 p-2.5 sm:mt-3 sm:p-3">
                      <div className="text-xs text-accent/70 sm:text-data">Mandatory gesture</div>
                      <div className="mt-1 font-display text-body leading-tight text-accent sm:text-title">
                        {VerificationMethods[selectedTask].randomRequirement}
                      </div>
                    </div>
                  </div>

                  <div className="min-w-0">
                    {verificationResult || isVerifying ? (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                        {isVerifying ? (
                          <p className="font-display italic text-body sm:text-title">Examining your evidence…</p>
                        ) : (
                          <>
                            <p className="font-display italic text-body sm:text-title">{verificationResult!.message}</p>
                            {!verificationResult!.success && (
                              <button onClick={challengeLogic}
                                className="text-[0.65rem] text-accent underline underline-offset-4 sm:text-data">Challenge logic</button>
                            )}
                            <button onClick={() => setSelectedTask(null)}
                              className="btn w-full py-2 text-[0.65rem] sm:text-data">Acknowledge</button>
                          </>
                        )}
                      </div>
                    ) : locked ? (
                      <div className="space-y-2.5">
                        <div className="border border-accent/40 p-2.5 text-center sm:p-3">
                          <div className="font-display text-body text-accent sm:text-title">Directive locked in</div>
                          <Timer expiresAt={activeChallenge!.expiresAt} onExpire={() => {}} />
                        </div>
                        <p className="text-[0.62rem] leading-snug text-foreground/45 sm:text-data">
                          Submit evidence before time runs out, or lose your bet.
                        </p>
                        {previewImage ? (
                          <div className="space-y-2">
                            <div className="finder relative p-1.5">
                              <img src={previewImage} alt="Your evidence" className="h-28 w-full object-cover sm:h-32" />
                              <button onClick={() => setPreviewImage(null)} aria-label="Remove photo"
                                className="absolute inset-1.5 grid place-items-center bg-black/70 opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100">
                                <XCircle size={24} className="text-accent" />
                              </button>
                            </div>
                            <button onClick={submitEvidence}
                              className="btn flex w-full items-center justify-center gap-2 py-2 text-[0.65rem] sm:text-data">
                              <Upload size={14} /> Submit evidence
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => fileInputRef.current?.click()}
                            className="finder flex w-full items-center justify-center gap-2.5 px-3 py-3 text-foreground/45 transition-colors hover:text-primary">
                            <Camera size={20} />
                            <span className="text-[0.65rem] sm:text-data">Capture your evidence</span>
                            <input type="file" accept="image/*" onChange={handleFileChange} ref={fileInputRef} className="hidden" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2.5 sm:space-y-4">
                        <div>
                          <label htmlFor="bet" className="block text-xs text-dim sm:text-data">Bet amount</label>
                          <div className="mt-1 flex items-center gap-3">
                            <input id="bet" type="range" min="10" max={Math.max(10, Math.min(user.credits, 100))} step="10" value={betAmount}
                              onChange={(e) => setBetAmount(Number(e.target.value))} className="flex-1" />
                            <span className="w-12 text-right text-body font-bold tabular-nums text-primary">{betAmount}</span>
                          </div>
                        </div>
                        <div>
                          <label htmlFor="dur" className="block text-xs text-dim sm:text-data">Time limit, minutes</label>
                          <div className="mt-1 flex items-center gap-3">
                            <input id="dur" type="range" min="5" max="120" step="5" value={duration}
                              onChange={(e) => setDuration(Number(e.target.value))} className="flex-1" />
                            <span className="w-12 text-right text-body font-bold tabular-nums text-primary">{duration}m</span>
                          </div>
                        </div>
                        <button onClick={lockInChallenge} disabled={!!activeChallenge}
                          className="btn flex w-full items-center justify-center gap-2 py-2.5 text-[0.65rem] sm:py-3 sm:text-data">
                          <Lock size={15} /> {activeChallenge ? 'Another directive is active' : 'Lock in directive'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="absolute flex flex-col justify-between"
              style={{ left: '5.2%', top: `${(24 / tvH) * 100}%`, width: '89.6%', height: `${(scrH / tvH) * 100}%` }}>
              <div className="flex items-start justify-between gap-2 px-[13%] pt-[3%] text-[0.7rem] leading-none text-foreground/60 sm:px-[7.5%] sm:pt-[2.4%] sm:text-xs">
                <span className="text-foreground/80">Ch {chNo(channel)}</span>
                <span className="hidden sm:inline">Directive feed</span>
                {channel === activeIndex ? (
                  <span className="flex items-center gap-1.5 text-accent">
                    <span className="rec-dot h-1 w-1 rounded-full bg-accent" /> On air
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <span className="h-1 w-1 rounded-full bg-primary/40" /> Standby
                  </span>
                )}
              </div>

              <div className="px-[13%] text-center sm:px-[7.5%]">
                <h3 className="font-display text-[2rem] leading-none text-balance sm:text-display">
                  <span className={channel === activeIndex ? 'text-accent' : 'text-primary'}>{tunedTask}</span>
                </h3>
                <p className="mt-0.5 line-clamp-1 text-[0.72rem] leading-snug text-foreground/60 sm:mt-3 sm:line-clamp-none sm:text-body">
                  {VerificationMethods[tunedTask].description}
                </p>
                <button onClick={() => handleTaskSelect(tunedTask)}
                  className="btn mt-1.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-[0.65rem] sm:mt-5 sm:gap-2 sm:px-4 sm:py-2 sm:text-data">
                  Tune in
                  <ChevronRight size={13} className="sm:hidden" />
                  <ChevronRight size={16} strokeWidth={1.5} className="hidden sm:block" />
                </button>
              </div>

              <div className="flex items-center justify-between px-[13%] pb-[3%] text-[0.7rem] leading-none text-foreground/45 sm:px-[7.5%] sm:pb-[2.4%] sm:text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="flex items-end gap-0.5" aria-hidden>
                    {[3, 4.5, 6, 7.5].map((h, i) => (
                      <span key={h} style={{ height: h }}
                        className={cn('w-0.5', i < 3 ? 'bg-primary/70' : 'bg-primary/20')} />
                    ))}
                  </span>
                  SIGNAL 98%
                </span>
                <span className="tabular-nums">TRACK {chNo(channel)} / {chNo(TASKS.length - 1)}</span>
              </div>

              <button onClick={() => tuneTo(channel - 1)} aria-label="Previous channel"
                className="absolute left-[2%] top-1/2 z-20 flex h-14 w-8 -translate-y-1/2 items-center justify-center border border-primary/40 bg-background/80 text-primary/80 transition-colors hover:border-primary hover:bg-primary hover:text-background sm:h-24 sm:w-10">
                <ChevronLeft size={16} className="sm:hidden" />
                <ChevronLeft size={22} strokeWidth={1.5} className="hidden sm:block" />
              </button>
              <button onClick={() => tuneTo(channel + 1)} aria-label="Next channel"
                className="absolute right-[2%] top-1/2 z-20 flex h-14 w-8 -translate-y-1/2 items-center justify-center border border-primary/40 bg-background/80 text-primary/80 transition-colors hover:border-primary hover:bg-primary hover:text-background sm:h-24 sm:w-10">
                <ChevronRight size={16} className="sm:hidden" />
                <ChevronRight size={22} strokeWidth={1.5} className="hidden sm:block" />
              </button>
            </div>
          )}

          {/* glass, scanlines and the channel-change static */}
          <svg viewBox={`0 0 500 ${tvH}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            <g clipPath={`url(#${tvId}scr)`}>
              <rect x="26" y="24" width="448" height={scrH} fill={`url(#${tvId}scan)`} />
              <rect x="26" y="24" width="448" height={scrH} fill={`url(#${tvId}vig)`} />
              {!reduced && (
                <motion.rect x="26" width="448" height="54" fill="#fff" opacity="0.03"
                  animate={{ y: [-30, scrB] }}
                  transition={{ repeat: Infinity, duration: 9, ease: 'linear' }} />
              )}
              <AnimatePresence>
                {switching && !reduced && (
                  <motion.g key={channel} initial={{ opacity: 1 }} animate={{ opacity: 0 }}
                    exit={{ opacity: 0 }} transition={{ duration: 0.26, ease: 'linear' }}>
                    <filter id={`${tvId}noise`}>
                      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3">
                        <animate attributeName="seed" values="1;9;4;12;6;1" dur="0.26s" repeatCount="indefinite" />
                      </feTurbulence>
                      <feColorMatrix type="saturate" values="0" />
                    </filter>
                    <rect x="26" y="24" width="448" height={scrH} filter={`url(#${tvId}noise)`} opacity="0.6" />
                    <rect x="26" y="24" width="448" height={scrH} fill="var(--color-background)" opacity="0.3" />
                    <motion.rect x="26" width="448" height="30" fill="var(--color-primary)" opacity="0.7"
                      initial={{ y: -6 }} animate={{ y: scrB }} transition={{ duration: 0.26, ease: 'linear' }} />
                    <text x="250" y={24 + scrH / 2 + 25} textAnchor="middle" className="font-display"
                      style={{ fontSize: 70, fill: 'var(--color-background)', opacity: 0.7 }}>
                      {chNo(channel)}
                    </text>
                  </motion.g>
                )}
              </AnimatePresence>
              <rect x="26" y="24" width="448" height="30" fill={`url(#${tvId}glass)`} />
              <path d={`M 26 24 L 232 24 L 142 ${scrB} L 26 ${scrB} Z`} fill="#fff" opacity="0.032" />
              <path d={`M 252 24 L 288 24 L 198 ${scrB} L 162 ${scrB} Z`} fill="#fff" opacity="0.018" />
              <rect x="26" y="24" width="448" height={scrH} rx="10"
                fill="none" stroke="var(--color-primary)" strokeOpacity="0.12" />
            </g>
          </svg>
        </div>
      </div>

      <p className="mt-3 text-center text-data text-foreground/40">
        {locked ? 'Evidence required before the timer runs out' : selectedTask ? 'Esc or Guide returns to the broadcasts' : 'Arrows or arrow keys change the channel'}
      </p>
        </div>
      </div>

      <button onClick={startAd} className="mx-auto mt-8 flex w-full max-w-3xl items-center justify-between gap-4 whitespace-nowrap border border-dashed border-primary/30 px-4 py-3 text-data text-foreground/60 transition-colors hover:border-primary hover:text-primary active:translate-y-px">
        <span>Run the ad buffer</span>
        <span className="font-bold text-primary">+5 credits</span>
      </button>

      <AnimatePresence>
        {showShop && (
          <Modal key="shop" onClose={() => setShowShop(false)}>
            <h2 className="font-display text-heading mb-6">Unit enhancement shop</h2>
            <div className="space-y-3">
              {shopItems.map((item) => {
                const owned = purchasedItems.includes(item.id);
                const afford = user.credits >= item.price;
                return (
                  <div key={item.id} className="border border-primary/20 p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-bold">{item.name}</div>
                      <div className="text-data text-dim">{item.description}</div>
                    </div>
                    <button disabled={owned || !afford} onClick={() => buyItem(item.id)} className="btn py-2 text-data whitespace-nowrap">
                      {owned ? 'Owned' : `${item.price} CR`}
                    </button>
                  </div>
                );
              })}
            </div>
          </Modal>
        )}

        {showRankings && (
          <Modal key="rank" onClose={() => setShowRankings(false)}>
            <h2 className="font-display text-heading mb-6">Unit rankings</h2>
            <ol className="space-y-2">
              {leaderboard.map((unit, i) => (
                <li key={unit.name} className="flex items-center justify-between border border-primary/15 p-3">
                  <span className={i === 0 ? 'font-bold text-primary' : ''}>{unit.name}</span>
                  <span className="text-right">
                    <span className="font-bold">{unit.credits} CR</span>
                    <span className="block text-data text-dim">{unit.streak} streak</span>
                  </span>
                </li>
              ))}
            </ol>
          </Modal>
        )}

        {isPlayingAd && (
          <motion.div key="ad" className="fixed inset-0 z-[100] grid place-items-center bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="text-center text-primary space-y-5">
              <Play size={56} className="mx-auto motion-safe:animate-pulse" />
              <p className="font-display italic text-heading">Transmitting marketing data</p>
              <div className="w-64 h-1 bg-primary/20 mx-auto relative">
                <div className="absolute inset-y-0 left-0 bg-primary" style={{ width: `${adProgress}%` }} />
              </div>
              <p className="text-data text-foreground/40">Do not disconnect. Compliance is rewarded.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ---------- Root ---------- */
export default function App() {
  const isLoggedIn = useStore((s) => s.isLoggedIn);
  const tutorialStep = useStore((s) => s.tutorialStep);
  const purchasedItems = useStore((s) => s.purchasedItems);
  const isRedTheme = purchasedItems.includes('red-theme');

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden" data-theme={isRedTheme ? 'red' : 'default'}>
      <div className="absolute top-0 left-0 w-full py-1 text-data text-foreground/40 text-center z-[60] pointer-events-none">
        This application does not collect data. All processing is local or ephemeral.
      </div>
      <div className="cell-floor" />
      <Atmosphere />
      <main className="relative z-10">
        {!isLoggedIn ? <Login /> : tutorialStep < 3 ? <Tutorial /> : <Dashboard />}
      </main>
    </div>
  );
}
