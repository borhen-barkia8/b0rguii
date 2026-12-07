import React, { useState, useEffect, useRef, useId } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Mood, MOOD_STATUS_LABELS, computeGazeOffset, formatCountdown } from '../utils/discipline';
import { playSound } from '../utils/sound';

const cn = (...i: ClassValue[]) => twMerge(clsx(i));

interface EyePose {
  leftOpen: number;
  rightOpen: number;
  leftFlatTop: number;
  rightFlatTop: number;
  pupilW: number;
  pupilH: number;
  leftBrowY: number;
  rightBrowY: number;
  leftBrowTilt: number;
  rightBrowTilt: number;
  browBend: number;
}

const POSES: Record<Mood, EyePose> = {
  sleep: {
    leftOpen: 0.02,
    rightOpen: 0.02,
    leftFlatTop: 0.4,
    rightFlatTop: 0.4,
    pupilW: 13,
    pupilH: 18,
    leftBrowY: 84,
    rightBrowY: 84,
    leftBrowTilt: 1,
    rightBrowTilt: 1,
    browBend: -2,
  },
  /* Cold, dry, unimpressed b0rguii resting expression */
  idle: {
    leftOpen: 0.7,
    rightOpen: 0.7,
    leftFlatTop: 0.28,
    rightFlatTop: 0.28,
    pupilW: 14,
    pupilH: 22,
    leftBrowY: 74,
    rightBrowY: 73,
    leftBrowTilt: 7,
    rightBrowTilt: 5,
    browBend: -6,
  },
  /* Alert, locked-on monitoring */
  watch: {
    leftOpen: 0.94,
    rightOpen: 0.94,
    leftFlatTop: 0.06,
    rightFlatTop: 0.06,
    pupilW: 12,
    pupilH: 24,
    leftBrowY: 65,
    rightBrowY: 65,
    leftBrowTilt: 2,
    rightBrowTilt: 2,
    browBend: -9,
  },
  /* Asymmetric skeptical evaluation: left eye narrowed, right brow arched */
  judge: {
    leftOpen: 0.48,
    rightOpen: 0.82,
    leftFlatTop: 0.55,
    rightFlatTop: 0.12,
    pupilW: 12.5,
    pupilH: 21,
    leftBrowY: 77,
    rightBrowY: 62,
    leftBrowTilt: 12,
    rightBrowTilt: -5,
    browBend: -8,
  },
  /* Dry, smug half-lidded approval */
  pass: {
    leftOpen: 0.58,
    rightOpen: 0.58,
    leftFlatTop: 0.44,
    rightFlatTop: 0.44,
    pupilW: 14.5,
    pupilH: 20,
    leftBrowY: 69,
    rightBrowY: 64,
    leftBrowTilt: -3,
    rightBrowTilt: -7,
    browBend: -10,
  },
  /* Irritated / poked glare */
  annoyed: {
    leftOpen: 0.54,
    rightOpen: 0.54,
    leftFlatTop: 0.64,
    rightFlatTop: 0.64,
    pupilW: 12,
    pupilH: 20,
    leftBrowY: 78,
    rightBrowY: 78,
    leftBrowTilt: 14,
    rightBrowTilt: 14,
    browBend: -4,
  },
  /* Startled wide eyes with compact pupils */
  surprised: {
    leftOpen: 1.0,
    rightOpen: 1.0,
    leftFlatTop: 0,
    rightFlatTop: 0,
    pupilW: 9,
    pupilH: 14,
    leftBrowY: 57,
    rightBrowY: 57,
    leftBrowTilt: -6,
    rightBrowTilt: -6,
    browBend: -13,
  },
  /* Hostile crimson overload rage */
  fail: {
    leftOpen: 0.88,
    rightOpen: 0.88,
    leftFlatTop: 0.58,
    rightFlatTop: 0.58,
    pupilW: 9,
    pupilH: 26,
    leftBrowY: 76,
    rightBrowY: 76,
    leftBrowTilt: 21,
    rightBrowTilt: 21,
    browBend: -2,
  },
};

const SCREEN = { x: 26, y: 18, w: 488, h: 224, r: 10 };
const EYE_L_CX = 168;
const EYE_R_CX = 372;
const EYE_CY = 115;

/* Smooth sleek curved CRT eye outline — same b0rguii character, softer less-angular flow */
function buildEyeOutline(cx: number, cy: number, open: number, flatTop: number, flip: boolean): string {
  const hw = 50;
  const xOuter = flip ? cx - hw : cx + hw;
  const xInner = flip ? cx + hw : cx - hw;
  const dir = flip ? 1 : -1; // points from outer toward inner

  if (open <= 0.08) {
    return `M ${xOuter} ${cy + 2} Q ${cx} ${cy + 4} ${xInner} ${cy + 2}`;
  }

  const topH = 26 * open * (1 - flatTop * 0.42);
  const botH = 19 * open;
  const topY = cy - topH;
  const botY = cy + botH;

  const outerLidY = cy + 2 - open * 2;
  const innerLidY = cy + 3 - flatTop * 3;
  const upperCtrl1X = xOuter + dir * 24;
  const upperCtrl2X = xInner - dir * 20;
  const lowerCtrl1X = xInner - dir * 22;
  const lowerCtrl2X = xOuter + dir * 24;

  // Smooth upper lid (flattens naturally as flatTop increases) + rounded lower lid
  const upperC1Y = topY - (1 - flatTop) * 5;
  const upperC2Y = topY + flatTop * 3.5 - (1 - flatTop) * 3;
  const lowerCY = botY + 5;

  return (
    `M ${xOuter} ${outerLidY} ` +
    `C ${upperCtrl1X} ${upperC1Y}, ${upperCtrl2X} ${upperC2Y}, ${xInner} ${innerLidY} ` +
    `C ${lowerCtrl1X} ${lowerCY}, ${lowerCtrl2X} ${lowerCY}, ${xOuter} ${outerLidY} Z`
  );
}

/* Smooth curved eyebrow arc (same silhouette & tilt, less angular) */
function buildBrowPath(
  cx: number,
  y: number,
  tilt: number,
  bend: number,
  flip: boolean
): string {
  const hw = 52;
  const dir = flip ? 1 : -1;
  const xOuter = flip ? cx - hw : cx + hw;
  const xInner = flip ? cx + hw - 6 : cx - hw + 6;
  const xPeak = xOuter + dir * 34;

  const yOuter = y - tilt * 0.32;
  const yPeak = y - tilt * 0.08 + bend * 1.35;
  const yInner = y + tilt * 0.65;

  return `M ${xOuter} ${yOuter} Q ${xPeak} ${yPeak} ${xInner} ${yInner}`;
}

interface RobotMonitorProps {
  mood: Mood;
  className?: string;
  jolt?: number;
  activeExpiresAt?: number | null;
  onExpire?: () => void;
  onPoke?: () => void;
}

export const RobotMonitor: React.FC<RobotMonitorProps> = ({
  mood,
  className,
  jolt = 0,
  activeExpiresAt,
  onExpire,
  onPoke,
}) => {
  const [gaze, setGaze] = useState({ x: 5, y: 0 });
  const [blinking, setBlinking] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [jolting, setJolting] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(() =>
    activeExpiresAt ? Math.max(0, activeExpiresAt - Date.now()) : 0
  );

  const svgRef = useRef<SVGSVGElement>(null);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;
  const id = useId().replace(/:/g, '');

  const isTimerFace = !!activeExpiresAt;

  // Live countdown loop when a directive is locked in (updates only when displayed second changes)
  useEffect(() => {
    if (!activeExpiresAt) {
      setTimeLeft(0);
      return;
    }
    const initial = Math.max(0, activeExpiresAt - Date.now());
    setTimeLeft(initial);
    let lastSec = Math.ceil(initial / 1000);

    const interval = window.setInterval(() => {
      const remaining = activeExpiresAt - Date.now();
      if (remaining <= 0) {
        window.clearInterval(interval);
        setTimeLeft(0);
        onExpireRef.current?.();
      } else {
        const nextSec = Math.ceil(remaining / 1000);
        if (nextSec !== lastSec) {
          lastSec = nextSec;
          setTimeLeft(remaining);
          if (nextSec <= 10 && nextSec > 0) {
            playSound('timerTick');
          }
        }
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [activeExpiresAt]);

  const target = POSES[mood];
  const [pose, setPose] = useState<EyePose>(target);
  const animRef = useRef<EyePose>({ ...target });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Pointer gaze tracking
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const r = svgRef.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      setGaze(computeGazeOffset(dx, dy, 21, 0.26));
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // Natural involuntary blink loop
  useEffect(() => {
    if (reduced || mood === 'sleep' || mood === 'fail' || mood === 'surprised') {
      setBlinking(false);
      return;
    }
    let timeoutId = 0;
    let openId = 0;
    const schedule = () => {
      const wait = 3800 + Math.random() * 3200;
      timeoutId = window.setTimeout(() => {
        setBlinking(true);
        openId = window.setTimeout(() => {
          setBlinking(false);
          schedule();
        }, 125);
      }, wait);
    };
    schedule();
    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(openId);
    };
  }, [mood, reduced]);

  // Jolt feedback on interaction
  useEffect(() => {
    if (!jolt || reduced) return;
    setJolting(true);
    const t = window.setTimeout(() => setJolting(false), 260);
    return () => window.clearTimeout(t);
  }, [jolt, reduced]);

  // Smooth expression morphing
  const targetLeftOpen = blinking ? 0.02 : target.leftOpen;
  const targetRightOpen = blinking ? 0.02 : target.rightOpen;

  useEffect(() => {
    if (reduced) {
      const snapped = { ...target, leftOpen: targetLeftOpen, rightOpen: targetRightOpen };
      animRef.current = snapped;
      setPose(snapped);
      return;
    }

    let raf = 0;
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
    const tick = () => {
      const a = animRef.current;
      const kEye = blinking ? 0.48 : 0.18;
      const k = 0.18;
      const next: EyePose = {
        leftOpen: lerp(a.leftOpen, targetLeftOpen, kEye),
        rightOpen: lerp(a.rightOpen, targetRightOpen, kEye),
        leftFlatTop: lerp(a.leftFlatTop, target.leftFlatTop, k),
        rightFlatTop: lerp(a.rightFlatTop, target.rightFlatTop, k),
        pupilW: lerp(a.pupilW, target.pupilW, k),
        pupilH: lerp(a.pupilH, target.pupilH, k),
        leftBrowY: lerp(a.leftBrowY, target.leftBrowY, k),
        rightBrowY: lerp(a.rightBrowY, target.rightBrowY, k),
        leftBrowTilt: lerp(a.leftBrowTilt, target.leftBrowTilt, k),
        rightBrowTilt: lerp(a.rightBrowTilt, target.rightBrowTilt, k),
        browBend: lerp(a.browBend, target.browBend, k),
      };

      const settled =
        Math.abs(targetLeftOpen - next.leftOpen) < 0.005 &&
        Math.abs(targetRightOpen - next.rightOpen) < 0.005 &&
        Math.abs(target.leftBrowY - next.leftBrowY) < 0.08 &&
        Math.abs(target.rightBrowY - next.rightBrowY) < 0.08 &&
        Math.abs(target.leftBrowTilt - next.leftBrowTilt) < 0.08 &&
        Math.abs(target.pupilW - next.pupilW) < 0.06;

      if (settled) {
        const donePose = { ...target, leftOpen: targetLeftOpen, rightOpen: targetRightOpen };
        animRef.current = donePose;
        setPose(donePose);
        return;
      }
      animRef.current = next;
      setPose(next);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, targetLeftOpen, targetRightOpen, blinking, reduced]);

  const isAlertScreen = isTimerFace || mood === 'fail';
  const faceCol = isAlertScreen ? 'var(--color-accent)' : 'var(--color-face)';
  const faceOpacity = mood === 'sleep' && !isTimerFace ? 0.38 : 0.98;
  const formattedTimer = formatCountdown(timeLeft);

  const leftEyeD = buildEyeOutline(EYE_L_CX, EYE_CY, pose.leftOpen, pose.leftFlatTop, true);
  const rightEyeD = buildEyeOutline(EYE_R_CX, EYE_CY, pose.rightOpen, pose.rightFlatTop, false);
  const leftBrowD = buildBrowPath(EYE_L_CX, pose.leftBrowY, pose.leftBrowTilt, pose.browBend, true);
  const rightBrowD = buildBrowPath(EYE_R_CX, pose.rightBrowY, pose.rightBrowTilt, pose.browBend, false);

  const renderPupil = (cx: number) => {
    const px = cx + gaze.x - pose.pupilW / 2;
    const py = EYE_CY + 1 + gaze.y - pose.pupilH / 2;
    return (
      <rect
        x={px}
        y={py}
        width={pose.pupilW}
        height={pose.pupilH}
        rx={pose.pupilW * 0.48}
        fill={faceCol}
        stroke="none"
      />
    );
  };

  const renderMouth = () => {
    switch (mood) {
      case 'sleep':
        return <path d="M 248 195 Q 270 196.5 292 195" />;

      case 'idle':
        /* Cold deadpan b0rguii mouth with gentle downturned right edge + subtle under-lip accent */
        return (
          <>
            <path d="M 226 196 Q 272 190 312 199" />
            <path d="M 258 205 Q 269 206 280 204" strokeOpacity="0.48" strokeWidth="3.2" />
          </>
        );

      case 'watch':
        /* Focused twin-bar curved digital mouth */
        return (
          <>
            <path d="M 234 192 Q 270 190 306 192" />
            <path d="M 250 201 Q 270 200 290 201" strokeOpacity="0.6" strokeWidth="3.4" />
          </>
        );

      case 'judge':
        /* Skeptical slanted curve with subtle asymmetric quirk */
        return (
          <>
            <path d="M 228 199 Q 272 195 312 187" />
            <path d="M 309 180 Q 315 184 316 189" strokeOpacity="0.72" strokeWidth="3.4" />
          </>
        );

      case 'pass':
        /* Dry, cocky asymmetric upward smirk */
        return (
          <>
            <path d="M 228 196 Q 278 198 314 182" />
            <path d="M 311 175 Q 317 179 319 185" strokeOpacity="0.78" strokeWidth="3.4" />
          </>
        );

      case 'annoyed':
        /* Smooth displeased scowl */
        return <path d="M 228 202 Q 270 183 312 202" />;

      case 'surprised':
        /* Soft rounded oval open mouth */
        return <ellipse cx="270" cy="194" rx="14" ry="11.5" fill="none" />;

      case 'fail':
        /* Wide furious curved crimson snarl with vertical tooth bars */
        return (
          <>
            <path d="M 212 201 Q 270 172 328 201 Q 270 207 212 201 Z" fill="#210408" />
            <path d="M 244 189 L 244 202 M 270 186 L 270 203 M 296 189 L 296 202" strokeWidth="3.2" />
          </>
        );
    }
  };

  const renderTimerFace = (forGlow = false) => (
    <g>
      {/* Crisp crimson alert perimeter & corner targeting brackets */}
      <g fill="none" stroke="var(--color-accent)" strokeWidth="1.8" strokeOpacity={forGlow ? 0.55 : 0.88}>
        <path d="M 46 58 L 46 38 L 70 38" />
        <path d="M 494 58 L 494 38 L 470 38" />
        <path d="M 46 202 L 46 222 L 70 222" />
        <path d="M 494 202 L 494 222 L 470 222" />
      </g>

      {/* Top alert banner — animated beacon dots only on crisp non-filtered pass */}
      {!forGlow && (
        <g fill="var(--color-accent)">
          <rect
            x="166"
            y="41"
            width="6"
            height="6"
            rx="1"
            className={reduced ? undefined : 'rec-dot'}
          />
          <text
            x="270"
            y="48"
            textAnchor="middle"
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              fontWeight: 600,
              letterSpacing: '0.2em',
            }}
          >
            ALERT · LOCKDOWN
          </text>
          <rect
            x="368"
            y="41"
            width="6"
            height="6"
            rx="1"
            className={reduced ? undefined : 'rec-dot'}
          />
        </g>
      )}

      {/* Subtle horizontal alert framing rules with precision tick marks */}
      {!forGlow && (
        <g stroke="var(--color-accent)" strokeOpacity="0.34" strokeWidth="1">
          <line x1="84" y1="68" x2="456" y2="68" />
          <line x1="84" y1="65" x2="84" y2="71" />
          <line x1="456" y1="65" x2="456" y2="71" />
          <line x1="84" y1="192" x2="456" y2="192" />
          <line x1="84" y1="189" x2="84" y2="195" />
          <line x1="456" y1="189" x2="456" y2="195" />
        </g>
      )}

      {/* Hero crimson countdown digits */}
      <text
        x="270"
        y="165"
        textAnchor="middle"
        fill="var(--color-accent)"
        opacity={faceOpacity}
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: '122px',
          fontWeight: 600,
          letterSpacing: '0.07em',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {formattedTimer}
      </text>

      {/* Quiet bottom alert caption */}
      {!forGlow && (
        <text
          x="270"
          y="214"
          textAnchor="middle"
          fill="var(--color-accent)"
          opacity="0.78"
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '9px',
            letterSpacing: '0.18em',
          }}
        >
          COMPLIANCE DEADLINE
        </text>
      )}
    </g>
  );

  const renderFaceGraphics = (forGlow = false) =>
    isTimerFace ? (
      renderTimerFace(forGlow)
    ) : (
      <g
        fill="none"
        stroke={faceCol}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={faceOpacity}
      >
        {/* Left & Right Angular Eyebrows */}
        <path d={leftBrowD} />
        <path d={rightBrowD} />

        {/* Left Eye + Crisp Pill Pupil */}
        {pose.leftOpen > 0.08 && (
          <g clipPath={`url(#${id}eyeL)`}>{renderPupil(EYE_L_CX)}</g>
        )}
        <path d={leftEyeD} />

        {/* Right Eye + Crisp Pill Pupil */}
        {pose.rightOpen > 0.08 && (
          <g clipPath={`url(#${id}eyeR)`}>{renderPupil(EYE_R_CX)}</g>
        )}
        <path d={rightEyeD} />

        {/* Mouth Expression */}
        {renderMouth()}
      </g>
    );

  const statusText = isTimerFace ? 'ALERT · LOCKED' : MOOD_STATUS_LABELS[mood];

  return (
    <div className={cn('relative w-full select-none', className)}>
      <svg
        ref={svgRef}
        viewBox="10 6 520 290"
        className={cn(
          'block w-full overflow-visible drop-shadow-[0_22px_46px_rgba(0,0,0,0.85)]',
          jolting && 'eye-jolt',
          !isTimerFace && onPoke && 'cursor-pointer'
        )}
        role="img"
        aria-label={
          isTimerFace
            ? `b0rguii countdown timer: ${formattedTimer}`
            : `b0rguii monitor expression: ${mood}`
        }
        data-testid="robot-monitor"
        data-mood={isTimerFace ? 'timer' : mood}
        onClick={!isTimerFace ? onPoke : undefined}
      >
        <defs>
          <clipPath id={`${id}scr`}>
            <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx={SCREEN.r} />
          </clipPath>
          <clipPath id={`${id}eyeL`}>
            <path d={leftEyeD} />
          </clipPath>
          <clipPath id={`${id}eyeR`}>
            <path d={rightEyeD} />
          </clipPath>

          {/* Outer gunmetal chassis matching B0RG-07 */}
          <linearGradient id={`${id}bezel`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#272730" />
            <stop offset="0.22" stopColor="#1c1c23" />
            <stop offset="0.68" stopColor="#16161c" />
            <stop offset="1" stopColor="#0f0f13" />
          </linearGradient>

          {/* Deep obsidian CRT screen shifting to crimson alert glow when locked/hostile */}
          <radialGradient id={`${id}crtBg`} cx="50%" cy="48%" r="68%">
            <stop offset="0" stopColor={isAlertScreen ? '#34070e' : '#141419'} />
            <stop offset="0.62" stopColor={isAlertScreen ? '#1b0408' : '#0b0b0f'} />
            <stop offset="1" stopColor={isAlertScreen ? '#0b0204' : '#050507'} />
          </radialGradient>

          <radialGradient id={`${id}vig`} cx="50%" cy="48%" r="64%">
            <stop offset="0.54" stopColor="#000000" stopOpacity="0" />
            <stop offset="1" stopColor="#000000" stopOpacity="0.65" />
          </radialGradient>

          {/* Subtle vertical CRT aperture-grille texture */}
          <pattern id={`${id}vstripes`} width="4" height="4" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="2" height="4" fill="#000000" opacity="0.22" />
            <rect x="2" y="0" width="2" height="4" fill="#ffffff" opacity="0.018" />
          </pattern>

          {/* Crisp subtle phosphor bloom */}
          <filter id={`${id}glow`} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4.4" result="blur" />
          </filter>

          <filter id={`${id}ledGlow`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>

        {/* Rack-ear mounting flanges matching B0RG-07 */}
        <rect x="2" y="42" width="10" height="54" rx="3" fill="#16161c" stroke={isAlertScreen ? 'var(--color-accent)' : 'var(--color-primary)'} strokeOpacity={isAlertScreen ? 0.28 : 0.14} />
        <rect x="528" y="42" width="10" height="54" rx="3" fill="#16161c" stroke={isAlertScreen ? 'var(--color-accent)' : 'var(--color-primary)'} strokeOpacity={isAlertScreen ? 0.28 : 0.14} />
        <rect x="2" y="186" width="10" height="54" rx="3" fill="#16161c" stroke={isAlertScreen ? 'var(--color-accent)' : 'var(--color-primary)'} strokeOpacity={isAlertScreen ? 0.28 : 0.14} />
        <rect x="528" y="186" width="10" height="54" rx="3" fill="#16161c" stroke={isAlertScreen ? 'var(--color-accent)' : 'var(--color-primary)'} strokeOpacity={isAlertScreen ? 0.28 : 0.14} />

        {/* Main hardware bezel */}
        <rect
          x="10"
          y="6"
          width="520"
          height="290"
          rx="16"
          fill={`url(#${id}bezel)`}
          stroke={isAlertScreen ? 'var(--color-accent)' : 'var(--color-primary)'}
          strokeOpacity={isAlertScreen ? 0.42 : 0.2}
          strokeWidth="1"
        />
        <rect
          x="12.5"
          y="8.5"
          width="515"
          height="285"
          rx="14"
          fill="none"
          stroke={isAlertScreen ? 'var(--color-accent)' : '#ffffff'}
          strokeOpacity={isAlertScreen ? 0.12 : 0.06}
        />

        {/* Corner machined hex screws matching B0RG-07 */}
        {[
          [20, 16],
          [520, 16],
          [20, 286],
          [520, 286],
        ].map(([bx, by], i) => (
          <g key={i} aria-hidden="true">
            <circle cx={bx} cy={by} r="3.4" fill="#0b0b0f" stroke="#ffffff" strokeOpacity="0.09" />
            <line x1={bx - 1.6} y1={by} x2={bx + 1.6} y2={by} stroke="#ffffff" strokeOpacity="0.22" strokeWidth="0.8" />
          </g>
        ))}

        {/* Recessed screen rim */}
        <rect
          x={SCREEN.x - 3}
          y={SCREEN.y - 3}
          width={SCREEN.w + 6}
          height={SCREEN.h + 6}
          rx={SCREEN.r + 2}
          fill="#060608"
          stroke={isAlertScreen ? 'var(--color-accent)' : '#ffffff'}
          strokeOpacity={isAlertScreen ? 0.24 : 0.06}
        />

        {/* CRT Screen */}
        <rect
          x={SCREEN.x}
          y={SCREEN.y}
          width={SCREEN.w}
          height={SCREEN.h}
          rx={SCREEN.r}
          fill={`url(#${id}crtBg)`}
        />

        <g clipPath={`url(#${id}scr)`}>
          {/* Subtle vertical CRT grille */}
          <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} fill={`url(#${id}vstripes)`} />

          {/* Subtle curved inner glass contour */}
          <rect
            x={SCREEN.x + 8}
            y={SCREEN.y + 8}
            width={SCREEN.w - 16}
            height={SCREEN.h - 16}
            rx={8}
            fill="none"
            stroke={isAlertScreen ? 'var(--color-accent)' : '#ffffff'}
            strokeOpacity={isAlertScreen ? 0.14 : 0.03}
            strokeWidth="1"
          />

          {/* Soft phosphor bloom layer behind crisp face/timer (static so blur caches cleanly) */}
          <g filter={`url(#${id}glow)`} opacity={mood === 'sleep' && !isTimerFace ? 0.34 : isAlertScreen ? 0.85 : 0.72}>
            {renderFaceGraphics(true)}
          </g>

          {/* Crisp core b0rguii face/timer layer */}
          {renderFaceGraphics(false)}

          {/* Subtle CRT sweep & edge vignette */}
          {!reduced && (
            <rect
              x={SCREEN.x}
              y={SCREEN.y}
              width={SCREEN.w}
              height="44"
              fill={isAlertScreen ? 'var(--color-accent)' : '#ffffff'}
              opacity={isAlertScreen ? 0.05 : 0.022}
              className="crt-sweep"
            />
          )}
          <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} fill={`url(#${id}vig)`} />

          {/* Subtle diagonal glass reflection */}
          <path
            d={`M ${SCREEN.x} ${SCREEN.y} L 208 ${SCREEN.y} L 122 ${SCREEN.y + SCREEN.h} L ${SCREEN.x} ${SCREEN.y + SCREEN.h} Z`}
            fill="#ffffff"
            opacity="0.022"
          />

          {isAlertScreen && (
            <rect
              x={SCREEN.x}
              y={SCREEN.y}
              width={SCREEN.w}
              height={SCREEN.h}
              fill="var(--color-accent)"
              opacity={isTimerFace ? 0.09 : 0.13}
              className={!isTimerFace && !reduced ? 'danger-flash' : undefined}
            />
          )}

          <rect
            x={SCREEN.x}
            y={SCREEN.y}
            width={SCREEN.w}
            height={SCREEN.h}
            rx={SCREEN.r}
            fill="none"
            stroke={isAlertScreen ? 'var(--color-accent)' : 'var(--color-primary)'}
            strokeOpacity={isAlertScreen ? 0.65 : 0.14}
            strokeWidth={isAlertScreen ? 1.75 : 1}
          />
        </g>

        {/* Bottom Bezel Chin — original b0rguii industrial hardware details */}
        <line x1="34" y1="252" x2="506" y2="252" stroke={isAlertScreen ? 'var(--color-accent)' : 'var(--color-primary)'} strokeOpacity={isAlertScreen ? 0.24 : 0.1} />

        <text
          x="38"
          y="274"
          className="eye-hud"
          style={{ fontSize: 8.5, fill: isAlertScreen ? 'var(--color-accent)' : undefined }}
        >
          B0RG-03 · {statusText}
        </text>

        {/* Precision horizontal speaker louver slots matching B0RG-07 */}
        <g stroke="var(--color-primary)" strokeOpacity="0.16" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
          <line x1="226" y1="265" x2="314" y2="265" />
          <line x1="226" y1="270" x2="314" y2="270" />
          <line x1="226" y1="275" x2="314" y2="275" />
        </g>

        {/* Twin machined tactile micro-switches + power LED on right */}
        <g transform="translate(432 264)" aria-hidden="true">
          <rect x="0" y="0" width="16" height="11" rx="2" fill="#101016" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="0.8" />
          <rect x="22" y="0" width="16" height="11" rx="2" fill="#101016" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="0.8" />
        </g>

        <g transform="translate(494 270)" aria-hidden="true">
          <circle cx="0" cy="0" r="5.2" fill="#09090d" stroke="#ffffff" strokeOpacity="0.08" />
          <circle
            cx="0"
            cy="0"
            r="4.4"
            fill={isAlertScreen ? 'var(--color-accent)' : faceCol}
            opacity={mood === 'sleep' && !isTimerFace ? 0.14 : isAlertScreen ? 0.55 : 0.34}
            filter={`url(#${id}ledGlow)`}
          />
          <circle
            cx="0"
            cy="0"
            r="2"
            fill={mood === 'sleep' && !isTimerFace ? 'var(--color-dim)' : isAlertScreen ? 'var(--color-accent)' : faceCol}
          />
        </g>
      </svg>
    </div>
  );
};
