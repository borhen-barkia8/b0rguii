import React, { useState, useEffect, useRef, useMemo } from 'react';
import { AnimatePresence, useReducedMotion } from 'motion/react';
import { Coins, Trophy, Tv, Volume2, VolumeX, Play } from 'lucide-react';
import { useStore, TaskType } from './store';
import { VerificationMethods } from './verification';
import { verifyImageWithGemini } from './services/geminiService';
import {
  Mood,
  SpeechMoodVariant,
  wrapChannelIndex,
  calculateEfficiency,
  calculateAdReward,
  clampBetAmount,
  resolveHeroMood,
  resolveSpeechMoodVariant,
  buildSortedRankings,
} from './utils/discipline';
import { playSound, isSoundMuted, setSoundMuted } from './utils/sound';
import { RobotMonitor } from './components/RobotMonitor';
import { DirectiveReceiver } from './components/DirectiveReceiver';
import {
  ShopModal,
  RankingsModal,
  AdOverlay,
  type OverlordToast,
} from './components/Modals';
import { LoginStage, TutorialStage } from './components/OnboardingStages';
import abandonedCellWall from './assets/images/abandoned_cell_wall_v2_1796600945151.jpg';

const TASKS = Object.keys(VerificationMethods) as TaskType[];

const Atmosphere = () => (
  <>
    <div className="cell-floor" aria-hidden="true">
      <img src={abandonedCellWall} alt="" className="cell-wall-photo" />
      <div className="cell-wall-scrim" />
    </div>
    <div className="grain" aria-hidden="true" />
    <div className="vignette" aria-hidden="true" />
  </>
);

const MiniScrew = ({ className }: { className: string }) => (
  <span
    aria-hidden="true"
    className={`pointer-events-none absolute flex h-2.5 w-2.5 items-center justify-center rounded-full border border-white/10 bg-[#09090d] ${className}`}
  >
    <span className="h-[1px] w-1 bg-white/25" />
  </span>
);

/* Sculptural machined twin vertical metal pipes linking stacked screens with zero gaps */
const HardwareConduit = () => (
  <div
    aria-hidden="true"
    className="relative z-0 -my-2 flex h-10 w-64 shrink-0 items-center justify-center"
  >
    <svg viewBox="0 0 256 40" preserveAspectRatio="none" className="h-full w-full">
      <defs>
        <linearGradient id="conduitMetal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0e0e13" />
          <stop offset="0.24" stopColor="#262631" />
          <stop offset="0.5" stopColor="#3c3c4b" />
          <stop offset="0.76" stopColor="#24242f" />
          <stop offset="1" stopColor="#0e0e13" />
        </linearGradient>
      </defs>
      {/* Left heavy steel pipe */}
      <rect x="44" y="0" width="24" height="40" fill="url(#conduitMetal)" stroke="rgba(255,255,255,0.09)" strokeWidth="0.8" />
      <rect x="38" y="8" width="36" height="4" rx="1" fill="#1e1e27" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" />
      <rect x="38" y="28" width="36" height="4" rx="1" fill="#1e1e27" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" />
      {/* Right heavy steel pipe */}
      <rect x="188" y="0" width="24" height="40" fill="url(#conduitMetal)" stroke="rgba(255,255,255,0.09)" strokeWidth="0.8" />
      <rect x="182" y="8" width="36" height="4" rx="1" fill="#1e1e27" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" />
      <rect x="182" y="28" width="36" height="4" rx="1" fill="#1e1e27" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" />
    </svg>
  </div>
);

/* Twin horizontal metal pipes bridging Left Bay (B0RG-03 & Speech Screen) cleanly into Right Bay (B0RG-07) */
const HorizontalConduit = () => (
  <div
    aria-hidden="true"
    className="relative z-0 -mx-3 hidden h-full w-[calc(100%+1.5rem)] flex-col justify-between py-24 lg:flex"
  >
    {[0, 1].map((idx) => (
      <svg key={idx} viewBox="0 0 64 36" preserveAspectRatio="none" className="h-9 w-full">
        <defs>
          <linearGradient id={`hConduitMetal-${idx}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0e0e13" />
            <stop offset="0.24" stopColor="#262631" />
            <stop offset="0.5" stopColor="#3c3c4b" />
            <stop offset="0.76" stopColor="#24242f" />
            <stop offset="1" stopColor="#0e0e13" />
          </linearGradient>
        </defs>
        <rect
          x="0"
          y="7"
          width="64"
          height="22"
          fill={`url(#hConduitMetal-${idx})`}
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="0.8"
        />
        <rect x="12" y="3" width="4.5" height="30" rx="1" fill="#1e1e27" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" />
        <rect x="47.5" y="3" width="4.5" height="30" rx="1" fill="#1e1e27" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" />
      </svg>
    ))}
  </div>
);

/* Strict glowing phosphor-white and glowing crimson-red mood styling for the speech screen */
const SPEECH_MOOD_STYLES: Record<
  SpeechMoodVariant,
  {
    chassis: string;
    cavityGlow: string;
    cavityBorder: string;
    sweepClass: string;
    text: string;
  }
> = {
  alert: {
    chassis: 'border-accent/55',
    cavityGlow:
      'radial-gradient(ellipse 80% 95% at 50% 50%, rgba(255, 42, 57, 0.16) 0%, rgba(255, 24, 42, 0.04) 68%, transparent 100%)',
    cavityBorder: 'ring-1 ring-inset ring-accent/35',
    sweepClass: 'crt-sweep-bar-alert',
    text: 'text-[#ff3b47] drop-shadow-[0_0_12px_rgba(255,42,57,0.58)]',
  },
  annoyed: {
    chassis: 'border-accent/42',
    cavityGlow:
      'radial-gradient(ellipse 80% 95% at 50% 50%, rgba(255, 42, 57, 0.11) 0%, transparent 72%)',
    cavityBorder: 'ring-1 ring-inset ring-accent/26',
    sweepClass: 'crt-sweep-bar-alert',
    text: 'text-[#ff5762] drop-shadow-[0_0_10px_rgba(255,42,57,0.44)]',
  },
  pass: {
    chassis: 'border-primary/45',
    cavityGlow:
      'radial-gradient(ellipse 80% 95% at 50% 50%, color-mix(in srgb, var(--color-primary) 13%, transparent) 0%, transparent 72%)',
    cavityBorder: 'ring-1 ring-inset ring-primary/28',
    sweepClass: '',
    text: 'text-primary drop-shadow-[0_0_12px_color-mix(in_srgb,var(--color-primary)_54%,transparent)]',
  },
  surprised: {
    chassis: 'border-primary/55',
    cavityGlow:
      'radial-gradient(ellipse 80% 95% at 50% 50%, color-mix(in srgb, var(--color-primary) 16%, transparent) 0%, transparent 72%)',
    cavityBorder: 'ring-1 ring-inset ring-primary/35',
    sweepClass: '',
    text: 'text-primary drop-shadow-[0_0_14px_color-mix(in_srgb,var(--color-primary)_64%,transparent)]',
  },
  judge: {
    chassis: 'border-primary/38',
    cavityGlow:
      'radial-gradient(ellipse 80% 95% at 50% 50%, color-mix(in srgb, var(--color-primary) 10%, transparent) 0%, transparent 72%)',
    cavityBorder: 'ring-1 ring-inset ring-primary/24',
    sweepClass: '',
    text: 'text-primary drop-shadow-[0_0_11px_color-mix(in_srgb,var(--color-primary)_46%,transparent)]',
  },
  watch: {
    chassis: 'border-primary/34',
    cavityGlow:
      'radial-gradient(ellipse 80% 95% at 50% 50%, color-mix(in srgb, var(--color-primary) 9%, transparent) 0%, transparent 72%)',
    cavityBorder: 'ring-1 ring-inset ring-primary/22',
    sweepClass: '',
    text: 'text-primary drop-shadow-[0_0_10px_color-mix(in_srgb,var(--color-primary)_44%,transparent)]',
  },
  sleep: {
    chassis: 'border-primary/18',
    cavityGlow: 'none',
    cavityBorder: '',
    sweepClass: '',
    text: 'text-dim',
  },
  idle: {
    chassis: 'border-primary/32',
    cavityGlow:
      'radial-gradient(ellipse 80% 95% at 50% 50%, color-mix(in srgb, var(--color-primary) 9%, transparent) 0%, transparent 72%)',
    cavityBorder: 'ring-1 ring-inset ring-primary/18',
    sweepClass: '',
    text: 'text-primary drop-shadow-[0_0_10px_color-mix(in_srgb,var(--color-primary)_46%,transparent)]',
  },
};

/* Dedicated large CRT speech screen bolted directly under B0RG-03 — centered & mood-reactive */
const RobotCommsScreen = ({
  message,
  mood,
  tone,
  alertActive,
  reduced,
}: {
  message: string;
  mood: Mood;
  tone: 'neutral' | 'accent';
  alertActive: boolean;
  reduced: boolean;
}) => {
  const variant = resolveSpeechMoodVariant(mood, alertActive, tone === 'accent');
  const style = SPEECH_MOOD_STYLES[variant];

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="robot-comms-screen"
      data-mood-variant={variant}
      className={`hardware-chassis flex h-full w-full flex-col rounded-[14px] px-3 py-3 transition-colors duration-200 sm:px-4 sm:py-3.5 ${style.chassis}`}
    >
      <MiniScrew className="left-2 top-2" />
      <MiniScrew className="right-2 top-2" />
      <MiniScrew className="bottom-2 left-2" />
      <MiniScrew className="bottom-2 right-2" />

      <div
        className={`crt-cavity relative flex min-h-[112px] flex-1 items-center justify-center overflow-hidden rounded-[9px] px-5 py-4 text-center transition-all duration-200 sm:min-h-[126px] sm:px-7 ${style.cavityBorder}`}
      >
        {style.cavityGlow !== 'none' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
            style={{ background: style.cavityGlow }}
          />
        )}
        <div aria-hidden="true" className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-70" />
        {!reduced && (
          <div
            aria-hidden="true"
            className={`crt-sweep-bar pointer-events-none absolute inset-0 z-10 ${style.sweepClass}`}
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              'linear-gradient(125deg, rgba(255,255,255,0.032) 0%, rgba(255,255,255,0.008) 34%, transparent 34.5%)',
          }}
        />

        <p
          className={`relative z-20 line-clamp-3 max-w-full font-display text-[1.5rem] leading-[1.18] tracking-[0.03em] text-balance transition-colors duration-200 sm:text-[1.8rem] xl:text-[2.1rem] ${style.text}`}
        >
          {message}
        </p>
      </div>
    </div>
  );
};

/* Bolted CRT Ad Buffer Screen (B0RG-09) shared cleanly across desktop Left Bay and mobile */
const AdBufferScreen = ({
  adReward,
  isPlayingAd,
  onStartAd,
  alertActive,
  reduced,
}: {
  adReward: number;
  isPlayingAd: boolean;
  onStartAd: () => void;
  alertActive: boolean;
  reduced: boolean;
}) => (
  <div
    data-testid="ad-buffer-screen"
    className={`hardware-chassis w-full rounded-[14px] px-3 py-3 transition-colors duration-200 sm:px-4 ${
      alertActive ? 'border-accent/45' : ''
    }`}
  >
    <MiniScrew className="left-2 top-2" />
    <MiniScrew className="right-2 top-2" />
    <MiniScrew className="bottom-2 left-2" />
    <MiniScrew className="bottom-2 right-2" />

    <div className="crt-cavity relative overflow-hidden rounded-[9px] px-3.5 py-2.5 sm:px-4 sm:py-3">
      <div aria-hidden="true" className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-70" />
      {!reduced && (
        <div
          aria-hidden="true"
          className={`crt-sweep-bar pointer-events-none absolute inset-0 z-10 ${
            alertActive ? 'crt-sweep-bar-alert' : ''
          }`}
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'linear-gradient(125deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.008) 34%, transparent 34.5%)',
        }}
      />

      <div className="relative z-20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-primary/20 bg-primary/[0.04] text-primary/80">
            <Tv size={15} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-mono text-xs font-semibold tracking-[0.08em] text-primary">
              B0RG-09 · AD BUFFER
            </div>
            <p className="truncate font-mono text-[11px] text-dim">
              Sponsored broadcast credit feed
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <span className="rounded border border-primary/20 bg-primary/[0.06] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-primary">
            +{adReward} CR
          </span>
          <button
            type="button"
            onClick={onStartAd}
            disabled={isPlayingAd}
            className="btn h-8 px-3 py-0 text-xs"
          >
            <Play size={12} aria-hidden="true" />
            Run ad
          </button>
        </div>
      </div>
    </div>
  </div>
);

const Dashboard: React.FC = () => {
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
  const [toast, setToast] = useState<OverlordToast | null>(null);
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());

  const handleToggleMute = () => {
    const next = !muted;
    setSoundMuted(next);
    setMuted(next);
    if (!next) {
      playSound('tuneIn');
    }
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimer = useRef<number | null>(null);
  const reduced = !!useReducedMotion();

  const [channel, setChannel] = useState(() =>
    Math.max(0, TASKS.indexOf(activeChallenge?.taskType ?? TASKS[0]))
  );
  const [switching, setSwitching] = useState(false);
  const switchTimer = useRef<number | null>(null);
  const [zap, setZap] = useState(false);
  const zapTimer = useRef<number | null>(null);
  const [jolt, setJolt] = useState(0);
  const [reaction, setReaction] = useState<Mood | null>(null);
  const reactionTimer = useRef<number | null>(null);
  const pokeCount = useRef(0);
  const pokeFollowTimer = useRef<number | null>(null);

  const POKE_LINES = [
    "Don't touch the glass.",
    'Keep your fingers on the controls, data point.',
    'Do you mind? I am monitoring your mediocrity.',
    'Keep poking and I will deduct credits for screen smudging.',
  ];

  const handlePokeMonitor = () => {
    const count = pokeCount.current;
    pokeCount.current += 1;
    if (pokeFollowTimer.current) window.clearTimeout(pokeFollowTimer.current);

    if (count > 0 && count % 4 === 3) {
      react('fail', 2400);
      playSound('pokeAngry');
      notify(POKE_LINES[3], 'accent');
      return;
    }

    react('surprised', 360);
    playSound('poke');
    pokeFollowTimer.current = window.setTimeout(() => {
      react('annoyed', 2600);
    }, 340);
    notify(POKE_LINES[count % 3]);
  };

  const notify = (message: string, tone: 'neutral' | 'accent' = 'neutral') => {
    setToast({ id: Date.now(), message, tone });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 5000);
  };

  const react = (m: Mood, ms = 3800) => {
    setReaction(m);
    setJolt((n) => n + 1);
    if (reactionTimer.current) window.clearTimeout(reactionTimer.current);
    reactionTimer.current = window.setTimeout(() => setReaction(null), ms);
  };

  const clearReaction = () => {
    setReaction(null);
    if (reactionTimer.current) {
      window.clearTimeout(reactionTimer.current);
      reactionTimer.current = null;
    }
  };

  const activeIndex = activeChallenge ? TASKS.indexOf(activeChallenge.taskType) : -1;

  const tuneTo = (index: number) => {
    const next = wrapChannelIndex(index, TASKS.length);
    setChannel(next);
    setJolt((n) => n + 1);
    setZap(true);
    playSound('channelSwitch');
    if (zapTimer.current) window.clearTimeout(zapTimer.current);
    zapTimer.current = window.setTimeout(() => setZap(false), 620);
    clearReaction();
    if (reduced) return;
    setSwitching(true);
    if (switchTimer.current) window.clearTimeout(switchTimer.current);
    switchTimer.current = window.setTimeout(() => setSwitching(false), 240);
  };

  useEffect(() => {
    return () => {
      if (switchTimer.current) window.clearTimeout(switchTimer.current);
      if (zapTimer.current) window.clearTimeout(zapTimer.current);
      if (reactionTimer.current) window.clearTimeout(reactionTimer.current);
      if (pokeFollowTimer.current) window.clearTimeout(pokeFollowTimer.current);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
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
        if (!isVerifying && !inRun) {
          playSound('tuneOut');
          setSelectedTask(null);
        }
        return;
      }
      if (selectedTask || showShop || showRankings || isPlayingAd) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        tuneTo(channel + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        tuneTo(channel - 1);
      } else if (/^[1-9]$/.test(e.key)) {
        const n = Number(e.key);
        if (n <= TASKS.length) {
          e.preventDefault();
          tuneTo(n - 1);
        }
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
    playSound('tuneIn');
  };

  const handleCloseTask = () => {
    playSound('tuneOut');
    setSelectedTask(null);
  };

  const handleBetChange = (amount: number) => {
    if (amount !== betAmount) playSound('sliderTick');
    setBetAmount(amount);
  };

  const handleDurationChange = (minutes: number) => {
    if (minutes !== duration) playSound('sliderTick');
    setDuration(minutes);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedTask) return;
    playSound('upload');
    setFileMetadata({ lastModified: file.lastModified });
    const reader = new FileReader();
    reader.onloadend = () => setPreviewImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const submitEvidence = async () => {
    if (!previewImage || !selectedTask) return;
    setIsVerifying(true);
    playSound('verifyStart');
    const result = await verifyImageWithGemini(
      previewImage,
      selectedTask,
      activeChallenge?.startTime,
      fileMetadata?.lastModified
    );
    if (result.success) {
      completeChallenge();
      playSound('verifyPass');
    } else {
      failChallenge();
      playSound('verifyFail');
    }
    setVerificationResult(result);
    setIsVerifying(false);
  };

  const lockInChallenge = () => {
    if (!selectedTask || !user) return;
    const safeStake = clampBetAmount(betAmount, user.credits);
    startChallenge(selectedTask, safeStake, duration);
    react('watch', 2400);
    playSound('lockInAlert');
    notify(`Directive locked: ${selectedTask} (${safeStake} CR stake, ${duration}m timer).`);
  };

  const handleChallengeExpire = () => {
    failChallenge();
    react('fail', 5000);
    playSound('verifyFail');
    notify('Time expired. Your credit stake has been seized.', 'accent');
  };

  const challengeLogic = () => {
    playSound('tuneOut');
    notify('Appeal logged. A human reviewer will inspect your blurry evidence later.', 'accent');
    setSelectedTask(null);
  };

  const adReward = calculateAdReward(purchasedItems);

  const startAd = () => {
    if (isPlayingAd) return;
    playSound('tuneIn');
    setIsPlayingAd(true);
    setAdProgress(0);
    const total = 4000;
    const interval = 50;
    const step = (interval / total) * 100;
    const timer = window.setInterval(() => {
      setAdProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(timer);
          return 100;
        }
        return prev + step;
      });
    }, interval);
    window.setTimeout(() => {
      window.clearInterval(timer);
      setIsPlayingAd(false);
      addCredits(adReward);
      react('pass', 2400);
      playSound('verifyPass');
      notify(`Ad buffer complete. +${adReward} CR credited for your obedience.`);
    }, total + 250);
  };

  const handleBuyItem = (itemId: string) => {
    const item = shopItems.find((i) => i.id === itemId);
    buyItem(itemId);
    if (item) {
      react('pass', 2200);
      playSound('verifyPass');
      notify(`Purchased ${item.name}. Hardware parameters updated.`);
    }
  };

  const sortedRankings = useMemo(
    () => buildSortedRankings(leaderboard, user),
    [leaderboard, user]
  );

  if (!user) return null;

  const heroMood = resolveHeroMood({
    reaction,
    isVerifying,
    selectedTask,
    verificationSuccess: verificationResult ? verificationResult.success : null,
    zap,
    hasActiveChallenge: !!activeChallenge,
  });

  const efficiency = calculateEfficiency(user.streak);

  const isAlertBay = !!activeChallenge || heroMood === 'fail';

  const defaultCommsMessage = isVerifying
    ? 'Scanning uploaded photo for compliance and gesture proof…'
    : activeChallenge
      ? `Lockdown armed on ${activeChallenge.taskType}. Submit proof before 00:00.`
      : selectedTask
        ? `Directive brief open: ${selectedTask}. Set your stake and lock it in.`
        : 'Monitoring compliance. Tune into a directive channel, data point.';

  const activeCommsMessage = toast?.message ?? defaultCommsMessage;
  const activeCommsTone: 'neutral' | 'accent' =
    toast?.tone ?? (isAlertBay ? 'accent' : 'neutral');

  return (
    <div className="relative flex min-h-screen w-full flex-col p-2.5 sm:p-3.5 lg:p-4">
      {/* Ambient crimson emergency light spill onto the damp concrete cell wall */}
      <div
        aria-hidden="true"
        className="alert-bay-spill"
        style={{ opacity: isAlertBay ? 1 : 0 }}
      />

      {/* Top Full-Width Bolted CRT Header Screen */}
      <header
        data-testid="header-screen"
        className={`hardware-chassis relative z-10 w-full shrink-0 rounded-[14px] px-3 py-2.5 transition-colors duration-200 sm:px-4 sm:py-3 ${
          isAlertBay ? 'border-accent/45' : ''
        }`}
      >
        <MiniScrew className="left-2 top-2" />
        <MiniScrew className="right-2 top-2" />
        <MiniScrew className="bottom-2 left-2" />
        <MiniScrew className="bottom-2 right-2" />

        <div className="crt-cavity relative overflow-hidden rounded-[9px] px-3.5 py-2 sm:px-5 sm:py-2.5">
          <div aria-hidden="true" className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-70" />
          {!reduced && (
            <div
              aria-hidden="true"
              className={`crt-sweep-bar pointer-events-none absolute inset-0 z-10 ${
                isAlertBay ? 'crt-sweep-bar-alert' : ''
              }`}
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10"
            style={{
              background:
                'linear-gradient(125deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.008) 34%, transparent 34.5%)',
            }}
          />

          <div className="relative z-20 flex items-center justify-between gap-3">
            {/* Left: Phosphor Brand Stamp */}
            <div className="flex shrink-0 items-baseline gap-3">
              <span className="font-display text-2xl font-bold leading-none tracking-wide text-primary whitespace-nowrap sm:text-[1.85rem]">
                b0rguii
              </span>
              <span className="hidden font-mono text-[11px] tracking-[0.12em] text-dim/85 sm:inline">
                CELL-07 · BLOCK C
              </span>
            </div>

            {/* Center: Phosphor Telemetry Readout */}
            <div className="flex items-center">
              <div className="text-right sm:pr-4">
                <div className="font-mono text-[10px] tracking-[0.1em] text-dim">CREDITS</div>
                <div className="font-mono text-xs font-semibold leading-tight tabular-nums text-primary sm:text-sm">
                  {user.credits} CR
                </div>
              </div>
              <div className="hidden text-right sm:block sm:border-l sm:border-primary/14 sm:px-4">
                <div className="font-mono text-[10px] tracking-[0.1em] text-dim">EFFICIENCY</div>
                <div className="font-mono text-xs font-semibold leading-tight tabular-nums text-primary sm:text-sm">
                  {efficiency}%
                </div>
              </div>
              <div className="hidden text-right md:block md:border-l md:border-primary/14 md:pl-4">
                <div className="font-mono text-[10px] tracking-[0.1em] text-dim">STREAK</div>
                <div className="font-mono text-xs font-semibold leading-tight tabular-nums text-primary sm:text-sm">
                  {user.streak}
                </div>
              </div>
            </div>

            {/* Right: CRT Terminal Utility Controls */}
            <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Unit utilities">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                aria-pressed={!muted}
                title={muted ? 'Sound effects muted' : 'Sound effects on'}
                className="btn relative h-8 w-8 px-0 py-0"
              >
                {muted ? <VolumeX size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
                <span
                  aria-hidden="true"
                  className={`absolute right-1 top-1 h-1 w-1 rounded-full ${
                    muted
                      ? 'bg-dim/35'
                      : 'bg-primary shadow-[0_0_5px_var(--color-primary)]'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  playSound('tuneIn');
                  setShowRankings(true);
                }}
                className="btn h-8 px-2 py-0 text-xs sm:px-3.5"
              >
                <Trophy size={13} aria-hidden="true" />
                <span className="hidden sm:inline">Rankings</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSound('tuneIn');
                  setShowShop(true);
                }}
                className="btn btn-primary h-8 px-2.5 py-0 text-xs sm:px-4"
              >
                <Coins size={13} aria-hidden="true" />
                Shop
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Full-Viewport 2-Bay Wall-Mounted Console (Header bolted directly to both bays via aligned twin pipes) */}
      <div className="relative z-0 flex flex-1 flex-col">
        <div className="grid w-full flex-1 grid-cols-1 items-stretch lg:grid-cols-[minmax(420px,0.88fr)_2.25rem_minmax(540px,1.12fr)]">
          {/* LEFT BAY: Header Pipes -> B0RG-03 -> Pipes -> Speech Screen -> Pipes -> B0RG-09 (all laser-aligned) */}
          <div className="flex h-full flex-col items-center">
            <HardwareConduit />

            <section aria-label="b0rguii compliance monitor" className="relative z-10 w-full shrink-0">
              <RobotMonitor
                mood={heroMood}
                jolt={jolt}
                activeExpiresAt={activeChallenge?.expiresAt ?? null}
                onExpire={handleChallengeExpire}
                onPoke={handlePokeMonitor}
              />
            </section>

            <HardwareConduit />

            <div className="relative z-10 flex w-full flex-1 flex-col">
              <RobotCommsScreen
                message={activeCommsMessage}
                mood={heroMood}
                tone={activeCommsTone}
                alertActive={isAlertBay}
                reduced={reduced}
              />
            </div>

            <div className="hidden w-full shrink-0 justify-center lg:flex">
              <HardwareConduit />
            </div>

            <div className="relative z-10 hidden w-full shrink-0 lg:block">
              <AdBufferScreen
                adReward={adReward}
                isPlayingAd={isPlayingAd}
                onStartAd={startAd}
                alertActive={isAlertBay}
                reduced={reduced}
              />
            </div>
          </div>

          {/* CENTER CONDUIT: Twin vertical pipes on mobile/tablet, Twin horizontal pipes bolted solidly into both bays on desktop */}
          <div className="flex justify-center lg:hidden">
            <HardwareConduit />
          </div>
          <div className="hidden h-full flex-col lg:flex">
            <div className="h-6 shrink-0" aria-hidden="true" />
            <div className="relative flex-1">
              <HorizontalConduit />
            </div>
          </div>

          {/* RIGHT BAY: Header Pipes -> B0RG-07 Directive Receiver stretching flush with Left Bay height */}
          <div className="flex h-full w-full flex-col items-center">
            <div className="hidden w-full shrink-0 justify-center lg:flex">
              <HardwareConduit />
            </div>
            <section aria-label="Directive receiver" className="relative z-10 flex w-full flex-1 flex-col">
              <DirectiveReceiver
                tasks={TASKS}
                channel={channel}
                activeIndex={activeIndex}
                selectedTask={selectedTask}
                activeChallenge={activeChallenge}
                userCredits={user.credits}
                betAmount={betAmount}
                duration={duration}
                switching={switching}
                reduced={reduced}
                isVerifying={isVerifying}
                verificationResult={verificationResult}
                previewImage={previewImage}
                fileInputRef={fileInputRef}
                onTuneTo={tuneTo}
                onSelectTask={handleTaskSelect}
                onCloseTask={handleCloseTask}
                onBetChange={handleBetChange}
                onDurationChange={handleDurationChange}
                onLockIn={lockInChallenge}
                onFileChange={handleFileChange}
                onRemovePreview={() => {
                  playSound('tuneOut');
                  setPreviewImage(null);
                }}
                onSubmitEvidence={submitEvidence}
                onChallengeLogic={challengeLogic}
              />
            </section>
          </div>

          {/* Mobile/Tablet Auxiliary Ad Buffer CRT Screen (shown below Screen 2 only on < lg) */}
          <div className="flex flex-col items-center lg:hidden">
            <HardwareConduit />
            <div className="relative z-10 w-full">
              <AdBufferScreen
                adReward={adReward}
                isPlayingAd={isPlayingAd}
                onStartAd={startAd}
                alertActive={isAlertBay}
                reduced={reduced}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Modals, Ad Overlay & Toast Notifications */}
      <AnimatePresence>
        {showShop && (
          <ShopModal
            key="shop"
            items={shopItems}
            purchasedItems={purchasedItems}
            credits={user.credits}
            onBuy={handleBuyItem}
            onClose={() => {
              playSound('tuneOut');
              setShowShop(false);
            }}
          />
        )}

        {showRankings && (
          <RankingsModal
            key="rankings"
            entries={sortedRankings}
            onClose={() => {
              playSound('tuneOut');
              setShowRankings(false);
            }}
          />
        )}

        {isPlayingAd && (
          <AdOverlay key="ad" progress={adProgress} reward={adReward} />
        )}
      </AnimatePresence>
    </div>
  );
};

export default function App() {
  const isLoggedIn = useStore((s) => s.isLoggedIn);
  const tutorialStep = useStore((s) => s.tutorialStep);
  const purchasedItems = useStore((s) => s.purchasedItems);
  const login = useStore((s) => s.login);
  const nextTutorial = useStore((s) => s.nextTutorial);

  // Support ?autostart=1 to jump directly to the main dashboard
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      if (!useStore.getState().isLoggedIn) {
        login('b0rguii');
      }
      while (useStore.getState().tutorialStep < 3) {
        nextTutorial();
      }
    }
  }, [login, nextTutorial]);

  const isRedTheme = purchasedItems.includes('red-theme');

  return (
    <div
      className="relative min-h-screen overflow-hidden bg-background text-foreground"
      data-theme={isRedTheme ? 'red' : 'default'}
    >
      <Atmosphere />
      <main className="relative z-10">
        {!isLoggedIn ? (
          <LoginStage />
        ) : tutorialStep < 3 ? (
          <TutorialStage />
        ) : (
          <Dashboard />
        )}
      </main>
    </div>
  );
}
