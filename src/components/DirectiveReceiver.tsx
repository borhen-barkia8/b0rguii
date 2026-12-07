import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Camera,
  Upload,
  X,
  Lock,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { TaskType, ActiveChallenge } from '../store';
import { VerificationMethods } from '../verification';
import { formatChannelNumber, clampBetAmount } from '../utils/discipline';

const cn = (...i: ClassValue[]) => twMerge(clsx(i));

interface DirectiveReceiverProps {
  tasks: TaskType[];
  channel: number;
  activeIndex: number;
  selectedTask: TaskType | null;
  activeChallenge: ActiveChallenge | null;
  userCredits: number;
  betAmount: number;
  duration: number;
  switching: boolean;
  reduced: boolean;
  isVerifying: boolean;
  verificationResult: { success: boolean; message: string } | null;
  previewImage: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onTuneTo: (index: number) => void;
  onSelectTask: (task: TaskType) => void;
  onCloseTask: () => void;
  onBetChange: (amount: number) => void;
  onDurationChange: (minutes: number) => void;
  onLockIn: () => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemovePreview: () => void;
  onSubmitEvidence: () => void;
  onChallengeLogic: () => void;
}

const CornerScrew = ({ className }: { className: string }) => (
  <span
    aria-hidden="true"
    className={cn(
      'pointer-events-none absolute flex h-3 w-3 items-center justify-center rounded-full border border-white/10 bg-[#0b0b0f]',
      className
    )}
  >
    <span className="h-[1px] w-1.5 bg-white/25" />
  </span>
);

export const DirectiveReceiver: React.FC<DirectiveReceiverProps> = ({
  tasks,
  channel,
  activeIndex,
  selectedTask,
  activeChallenge,
  userCredits,
  betAmount,
  duration,
  switching,
  reduced,
  isVerifying,
  verificationResult,
  previewImage,
  fileInputRef,
  onTuneTo,
  onSelectTask,
  onCloseTask,
  onBetChange,
  onDurationChange,
  onLockIn,
  onFileChange,
  onRemovePreview,
  onSubmitEvidence,
  onChallengeLogic,
}) => {
  const tunedTask = tasks[channel];
  const locked = !!activeChallenge && activeChallenge.taskType === selectedTask;
  const maxBet = Math.max(10, Math.min(Math.floor(userCredits / 10) * 10, 100));
  const safeBet = clampBetAmount(betAmount, userCredits);
  const canAffordBet = userCredits >= 10;

  return (
    <div className="flex h-full w-full flex-col" data-testid="directive-receiver">
      <p className="sr-only" aria-live="polite">
        Channel {formatChannelNumber(channel)}: {tunedTask}. {VerificationMethods[tunedTask].description}
      </p>

      {/* Hardware Monitor Chassis matching B0RG-03 */}
      <div className="hardware-chassis flex flex-1 flex-col px-3 pb-3 pt-3 sm:px-5 sm:pb-4 sm:pt-5">
        {/* Rack-ear accent bars */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-1.5 top-12 hidden h-14 w-1.5 rounded-l border border-r-0 border-primary/15 bg-[#15151b] sm:block"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-1.5 top-12 hidden h-14 w-1.5 rounded-r border border-l-0 border-primary/15 bg-[#15151b] sm:block"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-1.5 bottom-16 hidden h-14 w-1.5 rounded-l border border-r-0 border-primary/15 bg-[#15151b] sm:block"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-1.5 bottom-16 hidden h-14 w-1.5 rounded-r border border-l-0 border-primary/15 bg-[#15151b] sm:block"
        />

        {/* Corner machined hex screws */}
        <CornerScrew className="left-2.5 top-2.5" />
        <CornerScrew className="right-2.5 top-2.5" />
        <CornerScrew className="bottom-2.5 left-2.5" />
        <CornerScrew className="bottom-2.5 right-2.5" />

        {/* Recessed CRT Glass Cavity */}
        <div className="crt-cavity relative flex flex-1 flex-col overflow-hidden">
          {/* Subtle CRT scanlines, diagonal glare, and matching refresh sweep band */}
          <div aria-hidden="true" className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-70" />
          {!reduced && (
            <div
              aria-hidden="true"
              className={cn(
                'crt-sweep-bar pointer-events-none absolute inset-0 z-10',
                locked && 'crt-sweep-bar-alert'
              )}
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10"
            style={{
              background:
                'linear-gradient(125deg, rgba(255,255,255,0.032) 0%, rgba(255,255,255,0.01) 34%, transparent 34.5%)',
            }}
          />

          {/* Channel-switch static burst */}
          <AnimatePresence>
            {switching && !reduced && (
              <motion.div
                key={`static-${channel}`}
                aria-hidden="true"
                initial={{ opacity: 0.92 }}
                animate={{ opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: 'linear' }}
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/80"
              >
                <div className="absolute inset-x-0 top-1/2 h-8 -translate-y-1/2 bg-primary/35" />
                <span className="font-display text-6xl text-primary/70 tabular-nums">
                  {formatChannelNumber(channel)}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Screen Content */}
          {selectedTask ? (
            <div
              role="region"
              aria-label={`${selectedTask} directive`}
              className="relative z-20 flex min-h-[296px] flex-1 flex-col p-4 sm:min-h-[320px] sm:p-6"
            >
              {/* Top Glass Status Bar */}
              <div className="flex items-center justify-between gap-3 border-b border-primary/12 pb-3 font-mono text-xs text-dim">
                <div className="flex min-w-0 items-center gap-3">
                  {!locked && (
                    <button
                      type="button"
                      onClick={onCloseTask}
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-primary/30 bg-primary/6 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:border-primary hover:bg-primary hover:text-background"
                    >
                      <ChevronLeft size={14} aria-hidden="true" />
                      Guide
                    </button>
                  )}
                  <span className="tabular-nums text-primary/85">CH {formatChannelNumber(channel)}</span>
                  <span className="hidden text-dim/70 sm:inline">· Directive brief</span>
                </div>

                <div className="flex shrink-0 items-center gap-3 font-mono text-xs">
                  {locked && activeChallenge && (
                    <span className="tabular-nums text-primary/85">
                      Stake {activeChallenge.betAmount} CR
                    </span>
                  )}
                  {channel === activeIndex ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-accent">
                      <span className="rec-dot h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                      ON AIR
                    </span>
                  ) : (
                    <span className="text-dim">STANDBY</span>
                  )}
                </div>
              </div>

              {/* Balanced 2-Column Workspace (Hairline divider, zero dead gaps) */}
              <div className="mt-4 grid flex-1 items-stretch gap-5 md:grid-cols-[1.04fr_0.96fr] md:gap-0">
                {/* Left Column: Directive Header + Balanced Criteria & Gesture Panels */}
                <div className="flex flex-col gap-4 md:pr-6">
                  <div className="shrink-0">
                    <h2
                      className={cn(
                        'font-display text-5xl leading-none tracking-wide sm:text-[3.4rem] xl:text-[4rem]',
                        channel === activeIndex ? 'text-accent' : 'text-primary'
                      )}
                    >
                      {selectedTask}
                    </h2>
                    <p className="mt-2 text-sm leading-snug text-foreground/80 sm:text-base xl:text-lg">
                      {VerificationMethods[selectedTask].description}
                    </p>
                  </div>

                  <div className="flex flex-1 flex-col justify-center rounded-md border border-primary/16 bg-primary/[0.03] px-4 py-4 sm:px-5 sm:py-5">
                    <div className="font-mono text-xs tracking-[0.12em] text-dim sm:text-sm">
                      VERIFICATION CRITERIA
                    </div>
                    <p className="mt-2 font-display text-2xl leading-snug text-primary sm:text-[1.7rem] xl:text-[1.95rem]">
                      {VerificationMethods[selectedTask].successCriteria}
                    </p>
                  </div>

                  <div className="flex flex-1 flex-col justify-center rounded-md border border-accent/50 bg-accent/[0.08] px-4 py-4 sm:px-5 sm:py-5">
                    <div className="flex items-center gap-1.5 font-mono text-xs font-medium tracking-[0.12em] text-accent sm:text-sm">
                      <ShieldAlert size={15} aria-hidden="true" />
                      MANDATORY GESTURE
                    </div>
                    <p className="mt-2 font-display text-2xl leading-snug text-primary sm:text-[1.75rem] xl:text-[2.05rem]">
                      {VerificationMethods[selectedTask].randomRequirement}
                    </p>
                  </div>
                </div>

                {/* Right Column: Stake Controls / Evidence Capture / Verdict */}
                <div className="flex min-h-0 flex-col border-t border-primary/12 pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                  {verificationResult || isVerifying ? (
                    <div className="flex flex-1 flex-col items-center justify-center gap-3.5 py-4 text-center">
                      {isVerifying ? (
                        <>
                          <div className="relative h-14 w-14 overflow-hidden rounded-full border border-primary/30 bg-primary/5">
                            <motion.div
                              className="absolute inset-x-0 h-0.5 bg-accent"
                              animate={reduced ? undefined : { top: ['10%', '88%', '10%'] }}
                              transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                            />
                          </div>
                          <p className="font-display text-2xl text-primary">Examining your evidence…</p>
                          <p className="text-xs text-dim">Cross-referencing gesture and timestamp.</p>
                        </>
                      ) : (
                        <>
                          <div
                            className={cn(
                              'inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-wider',
                              verificationResult!.success ? 'text-emerald-400' : 'text-accent'
                            )}
                          >
                            {verificationResult!.success ? (
                              <>
                                <CheckCircle2 size={15} aria-hidden="true" /> COMPLIANCE VERIFIED
                              </>
                            ) : (
                              <>
                                <AlertTriangle size={15} aria-hidden="true" /> COMPLIANCE REJECTED
                              </>
                            )}
                          </div>
                          <p className="text-sm leading-relaxed text-primary">
                            “{verificationResult!.message}”
                          </p>
                          <div className="mt-1 flex w-full flex-col gap-2">
                            <button
                              type="button"
                              onClick={onCloseTask}
                              className="btn btn-primary w-full"
                            >
                              Acknowledge
                            </button>
                            {!verificationResult!.success && (
                              <button
                                type="button"
                                onClick={onChallengeLogic}
                                className="py-1 font-mono text-xs text-accent underline underline-offset-4 transition-opacity hover:opacity-80"
                              >
                                Appeal verdict
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  ) : locked ? (
                    <div className="flex min-h-0 flex-1 flex-col gap-4">
                      <div className="shrink-0">
                        <div className="font-mono text-xs font-medium tracking-wider text-accent">
                          EVIDENCE REQUIRED
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-foreground/75">
                          Submit a live photo showing both the criteria and mandatory gesture before the alert countdown ends.
                        </p>
                      </div>

                      {previewImage ? (
                        <div className="flex min-h-0 flex-1 flex-col gap-3">
                          <div
                            data-testid="evidence-preview-frame"
                            className="relative min-h-[200px] w-full flex-1 overflow-hidden rounded-md border border-primary/25 bg-black"
                          >
                            <img
                              src={previewImage}
                              alt="Uploaded evidence preview"
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={onRemovePreview}
                              aria-label="Remove uploaded photo"
                              className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded border border-white/25 bg-black/80 text-primary transition-colors hover:border-accent hover:bg-accent hover:text-background"
                            >
                              <X size={15} aria-hidden="true" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={onSubmitEvidence}
                            className="btn btn-primary w-full shrink-0 py-2.5"
                          >
                            <Upload size={15} aria-hidden="true" />
                            Submit evidence
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="finder group flex min-h-[160px] w-full flex-1 flex-col items-center justify-center gap-2 px-4 py-5 text-foreground/75 transition-colors hover:text-primary"
                        >
                          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/25 bg-primary/6 text-primary transition-colors group-hover:border-primary/60 group-hover:bg-primary/12">
                            <Camera size={19} aria-hidden="true" />
                          </div>
                          <span className="font-mono text-xs font-medium text-primary">
                            Capture or upload evidence
                          </span>
                          <span className="text-xs text-dim">JPG, PNG, or mobile camera photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={onFileChange}
                            ref={fileInputRef}
                            className="hidden"
                          />
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-1 flex-col gap-4">
                      {/* Credit Stake Control Panel */}
                      <div className="flex flex-1 flex-col justify-center rounded-md border border-primary/16 bg-primary/[0.03] px-4 py-4 sm:px-5 sm:py-5">
                        <div className="flex items-baseline justify-between gap-2">
                          <label
                            htmlFor="bet-slider"
                            className="font-mono text-xs tracking-[0.12em] text-dim sm:text-sm"
                          >
                            CREDIT STAKE
                          </label>
                          <span className="font-display text-3xl leading-none tabular-nums text-primary sm:text-4xl">
                            {safeBet} CR
                          </span>
                        </div>
                        <input
                          id="bet-slider"
                          type="range"
                          min={10}
                          max={maxBet}
                          step={10}
                          value={safeBet}
                          disabled={!canAffordBet}
                          onChange={(e) => onBetChange(Number(e.target.value))}
                          className="rig-slider mt-4"
                        />
                        <div className="mt-4 grid grid-cols-2 gap-2 font-mono text-xs tabular-nums sm:text-sm">
                          <div className="rounded border border-primary/18 bg-black/35 px-3 py-2 text-center text-primary">
                            PASS +{safeBet} CR
                          </div>
                          <div className="rounded border border-accent/35 bg-accent/[0.07] px-3 py-2 text-center text-accent">
                            FAIL −{safeBet} CR
                          </div>
                        </div>
                      </div>

                      {/* Time Limit Control Panel + Quick Presets */}
                      <div className="flex flex-1 flex-col justify-center rounded-md border border-primary/16 bg-primary/[0.03] px-4 py-4 sm:px-5 sm:py-5">
                        <div className="flex items-baseline justify-between gap-2">
                          <label
                            htmlFor="duration-slider"
                            className="font-mono text-xs tracking-[0.12em] text-dim sm:text-sm"
                          >
                            TIME LIMIT
                          </label>
                          <span className="font-display text-3xl leading-none tabular-nums text-primary sm:text-4xl">
                            {duration} MIN
                          </span>
                        </div>
                        <input
                          id="duration-slider"
                          type="range"
                          min={5}
                          max={120}
                          step={5}
                          value={duration}
                          onChange={(e) => onDurationChange(Number(e.target.value))}
                          className="rig-slider mt-4"
                        />
                        <div className="mt-4 grid grid-cols-4 gap-2">
                          {[15, 30, 60, 90].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => onDurationChange(preset)}
                              className={cn(
                                'rounded border py-2 font-mono text-xs tabular-nums transition-colors sm:text-sm',
                                duration === preset
                                  ? 'border-primary bg-primary/18 font-semibold text-primary'
                                  : 'border-primary/16 bg-black/35 text-dim hover:border-primary/45 hover:text-primary'
                              )}
                            >
                              {preset}m
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={onLockIn}
                        disabled={!!activeChallenge || !canAffordBet}
                        className="btn btn-primary w-full shrink-0 py-3.5 text-sm sm:text-base"
                      >
                        <Lock size={15} aria-hidden="true" />
                        {activeChallenge
                          ? 'Another directive is active'
                          : !canAffordBet
                            ? 'Insufficient credits'
                            : 'Lock in directive'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Broadcast Channel View */
            <div className="relative z-20 flex min-h-[244px] flex-1 flex-col justify-between p-4 sm:min-h-[280px] sm:p-6">
              {/* Top Broadcast Telemetry */}
              <div className="flex items-center justify-between gap-3 font-mono text-xs text-dim">
                <span className="tabular-nums text-primary/85">
                  CH {formatChannelNumber(channel)} / {formatChannelNumber(tasks.length - 1)}
                </span>
                <span className="hidden sm:inline">Directive feed</span>
                {channel === activeIndex ? (
                  <span className="inline-flex items-center gap-1.5 text-accent">
                    <span className="rec-dot h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                    ON AIR
                  </span>
                ) : (
                  <span>STANDBY</span>
                )}
              </div>

              {/* Center Broadcast Channel Focus */}
              <div className="relative my-3 flex items-center justify-between gap-2 sm:gap-4">
                <button
                  type="button"
                  onClick={() => onTuneTo(channel - 1)}
                  aria-label="Previous channel"
                  className="inline-flex h-12 w-10 shrink-0 items-center justify-center rounded-md border border-primary/25 bg-black/55 text-primary/80 transition-colors hover:border-primary hover:bg-primary hover:text-background sm:h-16 sm:w-11"
                >
                  <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
                </button>

                <div className="min-w-0 flex-1 px-1 text-center">
                  <h2 className="font-display text-5xl leading-none tracking-wide text-balance sm:text-[3.4rem]">
                    <span className={channel === activeIndex ? 'text-accent' : 'text-primary'}>
                      {tunedTask}
                    </span>
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-foreground/75">
                    {VerificationMethods[tunedTask].description}
                  </p>
                  <div className="mt-4 flex justify-center">
                    <button
                      type="button"
                      onClick={() => onSelectTask(tunedTask)}
                      className={cn(
                        'btn',
                        channel === activeIndex ? 'btn-danger' : 'btn-primary'
                      )}
                    >
                      {channel === activeIndex ? 'Open active directive' : 'Tune in'}
                      <ChevronRight size={15} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onTuneTo(channel + 1)}
                  aria-label="Next channel"
                  className="inline-flex h-12 w-10 shrink-0 items-center justify-center rounded-md border border-primary/25 bg-black/55 text-primary/80 transition-colors hover:border-primary hover:bg-primary hover:text-background sm:h-16 sm:w-11"
                >
                  <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              {/* Bottom Interactive Channel Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 pt-3">
                <div className="flex items-center gap-1.5 font-mono text-[11px] text-dim">
                  <span className="flex items-end gap-0.5" aria-hidden="true">
                    {[4, 6, 8, 10].map((h, i) => (
                      <span
                        key={h}
                        style={{ height: h }}
                        className={cn('w-0.5 rounded-t-[1px]', i < 3 ? 'bg-primary/75' : 'bg-primary/25')}
                      />
                    ))}
                  </span>
                  <span>SIGNAL 98%</span>
                </div>

                {/* Direct channel quick-selector pips */}
                <div className="flex items-center gap-1" role="tablist" aria-label="Directive channels">
                  {tasks.map((task, idx) => {
                    const isCurrent = idx === channel;
                    const isActiveTask = idx === activeIndex;
                    return (
                      <button
                        key={task}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`Channel ${formatChannelNumber(idx)}: ${task}`}
                        onClick={() => onTuneTo(idx)}
                        className={cn(
                          'flex h-6 min-w-[22px] items-center justify-center rounded-[3px] px-1 font-mono text-[10px] tabular-nums transition-colors',
                          isCurrent && isActiveTask && 'bg-accent text-background font-semibold',
                          isCurrent && !isActiveTask && 'bg-primary text-background font-semibold',
                          !isCurrent && isActiveTask && 'border border-accent/60 text-accent hover:bg-accent/15',
                          !isCurrent && !isActiveTask && 'text-dim hover:bg-primary/12 hover:text-primary'
                        )}
                      >
                        {formatChannelNumber(idx)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Hardware Chin: Nameplate, Cooling Louvers, Status LED */}
        <div className="mt-3 flex items-center justify-between gap-4 border-t border-primary/10 px-1 pt-2.5">
          <span className="font-mono text-[10px] tracking-[0.09em] text-dim">
            B0RG-07 · DIRECTIVE RECEIVER
          </span>

          <div className="hidden flex-1 justify-end pr-3 sm:flex" aria-hidden="true">
            <div className="flex w-32 flex-col gap-[3px]">
              <span className="h-[1.5px] w-full rounded bg-primary/14" />
              <span className="h-[1.5px] w-full rounded bg-primary/14" />
              <span className="h-[1.5px] w-full rounded bg-primary/14" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-dim/80">
              {activeChallenge ? 'LOCKED' : 'READY'}
            </span>
            <span
              aria-hidden="true"
              className="relative flex h-3 w-3 items-center justify-center rounded-full border border-white/10 bg-[#09090c]"
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  activeChallenge
                    ? 'bg-accent shadow-[0_0_8px_var(--color-accent)]'
                    : 'bg-primary/65 shadow-[0_0_6px_var(--color-primary)]'
                )}
              />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
