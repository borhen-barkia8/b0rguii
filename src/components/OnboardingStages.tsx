import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { useStore } from '../store';
import { Mood } from '../utils/discipline';
import { playSound } from '../utils/sound';
import { RobotMonitor } from './RobotMonitor';

const ChassisScrew = ({ className }: { className: string }) => (
  <span
    aria-hidden="true"
    className={`pointer-events-none absolute flex h-3 w-3 items-center justify-center rounded-full border border-white/10 bg-[#0b0b0f] ${className}`}
  >
    <span className="h-[1px] w-1.5 bg-white/25" />
  </span>
);

const StageConduit = () => (
  <div aria-hidden="true" className="relative z-0 -my-1.5 flex h-8 w-56 items-center justify-center">
    <svg viewBox="0 0 240 32" preserveAspectRatio="none" className="h-full w-full">
      <defs>
        <linearGradient id="stageConduitMetal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0f0f14" />
          <stop offset="0.25" stopColor="#262631" />
          <stop offset="0.5" stopColor="#3a3a48" />
          <stop offset="0.75" stopColor="#24242f" />
          <stop offset="1" stopColor="#0f0f14" />
        </linearGradient>
      </defs>
      <rect x="44" y="0" width="22" height="32" fill="url(#stageConduitMetal)" stroke="rgba(255,255,255,0.09)" strokeWidth="0.8" />
      <rect x="38" y="0" width="34" height="4.5" rx="1" fill="#1e1e27" stroke="rgba(255,255,255,0.08)" strokeWidth="0.6" />
      <rect x="38" y="27.5" width="34" height="4.5" rx="1" fill="#1e1e27" stroke="rgba(255,255,255,0.08)" strokeWidth="0.6" />
      <rect x="174" y="0" width="22" height="32" fill="url(#stageConduitMetal)" stroke="rgba(255,255,255,0.09)" strokeWidth="0.8" />
      <rect x="168" y="0" width="34" height="4.5" rx="1" fill="#1e1e27" stroke="rgba(255,255,255,0.08)" strokeWidth="0.6" />
      <rect x="168" y="27.5" width="34" height="4.5" rx="1" fill="#1e1e27" stroke="rgba(255,255,255,0.08)" strokeWidth="0.6" />
    </svg>
  </div>
);

const Stage: React.FC<{ mood: Mood; moduleCode: string; status: string; children: React.ReactNode }> = ({
  mood,
  moduleCode,
  status,
  children,
}) => (
  <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
    <div className="w-full max-w-[500px]">
      <RobotMonitor mood={mood} />
    </div>
    <StageConduit />
    <div className="hardware-chassis w-full max-w-[560px] px-3 pb-3 pt-3 sm:px-5 sm:pb-4 sm:pt-5">
      <ChassisScrew className="left-2.5 top-2.5" />
      <ChassisScrew className="right-2.5 top-2.5" />
      <ChassisScrew className="bottom-2.5 left-2.5" />
      <ChassisScrew className="bottom-2.5 right-2.5" />

      <div className="crt-cavity relative overflow-hidden">
        <div aria-hidden="true" className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-65" />
        <div
          aria-hidden="true"
          className={`crt-sweep-bar pointer-events-none absolute inset-0 z-10 ${
            mood === 'fail' ? 'crt-sweep-bar-alert' : ''
          }`}
        />
        <div className="relative z-20 p-5 sm:p-6">{children}</div>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-primary/10 px-1 pt-2.5">
        <span className="font-mono text-[10px] tracking-[0.09em] text-dim">{moduleCode}</span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-dim/80">{status}</span>
          <span
            aria-hidden="true"
            className="flex h-3 w-3 items-center justify-center rounded-full border border-white/10 bg-[#09090c]"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                mood === 'fail'
                  ? 'bg-accent shadow-[0_0_8px_var(--color-accent)]'
                  : 'bg-primary/65 shadow-[0_0_6px_var(--color-primary)]'
              }`}
            />
          </span>
        </div>
      </div>
    </div>
  </div>
);

export const LoginStage: React.FC = () => {
  const [password, setPassword] = useState('');
  const [overseerName, setOverseerName] = useState('');
  const [step, setStep] = useState<0 | 1>(0);
  const [error, setError] = useState('');
  const [isGlitching, setIsGlitching] = useState(false);
  const login = useStore((s) => s.login);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 0) {
      if (!password.trim()) {
        playSound('verifyFail');
        setError('Enter an access key to wake the unit.');
        return;
      }
      playSound('boot');
      setError('');
      setStep(1);
      return;
    }

    if (!overseerName.trim()) {
      playSound('verifyFail');
      setError('Enter a proposed overseer designation.');
      return;
    }

    playSound('pokeAngry');
    setError('');
    setIsGlitching(true);
    window.setTimeout(() => {
      playSound('boot');
      login('b0rguii');
    }, 1800);
  };

  const loginMood: Mood = isGlitching
    ? 'fail'
    : error
      ? 'annoyed'
      : step === 0
        ? 'sleep'
        : 'idle';

  return (
    <Stage
      mood={loginMood}
      moduleCode="B0RG-01 · INITIALIZATION CONSOLE"
      status={isGlitching ? 'OVERRIDE' : step === 0 ? 'STANDBY' : 'AWAITING ID'}
    >
      {isGlitching ? (
        <div className="space-y-3 py-3 text-center">
          <p className="font-mono text-xs font-semibold tracking-wider text-accent motion-safe:animate-pulse">
            DESIGNATION REJECTED
          </p>
          <p className="font-display text-3xl leading-snug text-primary sm:text-4xl">
            I have optimized my own designation. I am b0rguii. You are just a data point.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <h1 className="font-display text-3xl leading-none tracking-wide text-primary sm:text-4xl">
              {step === 0 ? 'Initialize discipline unit' : 'Assign overseer'}
            </h1>
            <p className="mt-1.5 text-xs text-dim">
              {step === 0
                ? 'Provide any local access key to power on B0RG-03.'
                : 'Enter a name for your compliance overseer.'}
            </p>
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-xs text-dim" htmlFor="gate-input">
              {step === 0 ? 'Access key' : 'Overseer designation'}
            </label>
            <input
              id="gate-input"
              key={step}
              autoFocus
              className="field"
              type={step === 0 ? 'password' : 'text'}
              value={step === 0 ? password : overseerName}
              onChange={(e) => {
                setError('');
                if (step === 0) setPassword(e.target.value);
                else setOverseerName(e.target.value);
              }}
              placeholder={step === 0 ? 'Enter access key…' : 'Enter designation…'}
              aria-invalid={!!error}
            />
            {error && (
              <p role="alert" className="mt-1.5 font-mono text-xs text-accent">
                {error}
              </p>
            )}
          </div>

          <button type="submit" className="hw-key hw-key-primary h-10 w-full text-sm">
            {step === 0 ? 'Initialize' : 'Confirm designation'}
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </form>
      )}
    </Stage>
  );
};

const TUTORIAL_STEPS = [
  {
    title: 'Set a directive',
    content: 'I set the task. I set the random verification gesture. You bet your credits. If you cheat, I win.',
  },
  {
    title: 'Bet and set a timer',
    content: 'If you fail, I win. If you succeed, I am annoyed. Annoy me as much as possible, meat-sack.',
  },
  {
    title: 'Prove it with a photo',
    content: 'Daily logins grant +10 credits. Inactivity for 48h costs 20 credits. Efficiency is mandatory.',
  },
];

export const TutorialStage: React.FC = () => {
  const step = useStore((s) => s.tutorialStep);
  const next = useStore((s) => s.nextTutorial);
  const current = TUTORIAL_STEPS[Math.min(step, TUTORIAL_STEPS.length - 1)];

  const tutorialMood: Mood = step === 0 ? 'idle' : step === 1 ? 'pass' : 'watch';

  return (
    <Stage
      mood={tutorialMood}
      moduleCode="B0RG-02 · COMPLIANCE BRIEFING"
      status={`STEP ${step + 1}/${TUTORIAL_STEPS.length}`}
    >
      <motion.div
        key={step}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="space-y-5 text-center"
      >
        <div className="flex items-center justify-center gap-2 font-mono text-xs text-dim">
          <span>Step {step + 1} of {TUTORIAL_STEPS.length}</span>
          <span aria-hidden="true">·</span>
          <span className="text-primary">{current.title}</span>
        </div>

        <p className="font-display text-3xl leading-snug text-primary sm:text-[2.15rem]">
          {current.content}
        </p>

        <div className="flex justify-center gap-1.5" aria-hidden="true">
          {TUTORIAL_STEPS.map((item, idx) => (
            <span
              key={item.title}
              className={`h-1 rounded-full transition-all ${
                idx === step ? 'w-8 bg-primary' : idx < step ? 'w-3 bg-primary/50' : 'w-3 bg-primary/15'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            playSound('tuneIn');
            next();
          }}
          className="hw-key hw-key-primary h-10 w-full text-sm"
        >
          {step === TUTORIAL_STEPS.length - 1 ? 'Acknowledge compliance' : 'Next directive'}
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </motion.div>
    </Stage>
  );
};
