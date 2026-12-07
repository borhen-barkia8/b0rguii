import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Play, Check, Trophy, ShoppingBag, AlertCircle } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ShopItem } from '../store';
import { LeaderboardEntry } from '../utils/discipline';

const cn = (...i: ClassValue[]) => twMerge(clsx(i));

const ChassisScrew = ({ className }: { className: string }) => (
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

interface ModalProps {
  title: string;
  subtitle?: string;
  moduleCode?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  title,
  subtitle,
  moduleCode = 'B0RG-AUX · UTILITY MODULE',
  onClose,
  children,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center bg-black/82 p-4 backdrop-blur-xs"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        initial={{ y: 16, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 12, opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="hardware-chassis max-h-[88vh] w-full max-w-lg px-3 pb-3 pt-3 sm:px-5 sm:pb-4 sm:pt-5"
      >
        <ChassisScrew className="left-2.5 top-2.5" />
        <ChassisScrew className="right-2.5 top-2.5" />
        <ChassisScrew className="bottom-2.5 left-2.5" />
        <ChassisScrew className="bottom-2.5 right-2.5" />

        {/* Recessed CRT Utility Cavity */}
        <div className="crt-cavity relative max-h-[calc(88vh-5.5rem)] overflow-y-auto overflow-x-hidden">
          <div aria-hidden="true" className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-65" />
          <div aria-hidden="true" className="crt-sweep-bar pointer-events-none absolute inset-0 z-10" />
          <div className="relative z-20 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-4 border-b border-primary/14 pb-3.5">
              <div>
                <h2 className="font-display text-3xl leading-none tracking-wide text-primary sm:text-4xl">
                  {title}
                </h2>
                {subtitle && <p className="mt-1.5 font-mono text-xs text-dim">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="hw-key h-8 w-8 shrink-0 px-0 hover:border-accent hover:text-accent"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4">{children}</div>
          </div>
        </div>

        {/* Matching Hardware Bezel Chin */}
        <div className="mt-3 flex items-center justify-between gap-4 border-t border-primary/10 px-1 pt-2.5">
          <span className="font-mono text-[10px] tracking-[0.09em] text-dim">{moduleCode}</span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-dim/80">ONLINE</span>
            <span
              aria-hidden="true"
              className="flex h-3 w-3 items-center justify-center rounded-full border border-white/10 bg-[#09090c]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-primary/70 shadow-[0_0_6px_var(--color-primary)]" />
            </span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

interface ShopModalProps {
  items: ShopItem[];
  purchasedItems: string[];
  credits: number;
  onBuy: (itemId: string) => void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  items,
  purchasedItems,
  credits,
  onBuy,
  onClose,
}) => (
  <Modal
    title="Unit enhancement shop"
    subtitle={`Available balance: ${credits} CR`}
    moduleCode="B0RG-05 · HARDWARE UPGRADES"
    onClose={onClose}
  >
    <div className="space-y-2.5">
      {items.map((item) => {
        const owned = purchasedItems.includes(item.id);
        const afford = credits >= item.price;
        return (
          <div
            key={item.id}
            className={cn(
              'flex items-center justify-between gap-4 rounded-md border px-3.5 py-3 transition-colors',
              owned
                ? 'border-primary/30 bg-primary/[0.06]'
                : 'border-primary/14 bg-black/40'
            )}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <ShoppingBag size={14} className="shrink-0 text-dim" aria-hidden="true" />
                <span className="font-mono text-sm font-semibold text-primary">{item.name}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-dim">{item.description}</p>
            </div>
            <button
              type="button"
              disabled={owned || !afford}
              onClick={() => onBuy(item.id)}
              className={cn(
                'hw-key shrink-0 px-3.5 py-2 text-xs tabular-nums',
                !owned && afford && 'hw-key-primary'
              )}
            >
              {owned ? (
                <>
                  <Check size={13} aria-hidden="true" /> Owned
                </>
              ) : (
                `${item.price} CR`
              )}
            </button>
          </div>
        );
      })}
    </div>
  </Modal>
);

interface RankingsModalProps {
  entries: LeaderboardEntry[];
  onClose: () => void;
}

export const RankingsModal: React.FC<RankingsModalProps> = ({ entries, onClose }) => (
  <Modal
    title="Unit rankings"
    subtitle="Compliance standings across active units"
    moduleCode="B0RG-04 · COMPLIANCE LEDGER"
    onClose={onClose}
  >
    <ol className="space-y-2">
      {entries.map((unit, idx) => (
        <li
          key={`${unit.name}-${idx}`}
          className={cn(
            'flex items-center justify-between gap-4 rounded-md border px-3.5 py-2.5',
            unit.isCurrentUser
              ? 'border-accent/55 bg-accent/[0.08]'
              : 'border-primary/14 bg-black/40'
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={cn(
                'w-6 font-mono text-xs tabular-nums',
                idx === 0 ? 'font-semibold text-primary' : 'text-dim'
              )}
            >
              #{String(idx + 1).padStart(2, '0')}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 truncate text-sm font-medium text-primary">
                {idx === 0 && <Trophy size={13} className="shrink-0 text-accent" aria-hidden="true" />}
                <span className="truncate">{unit.name}</span>
              </div>
              <div className="font-mono text-[11px] tabular-nums text-dim">
                {unit.streak} streak
              </div>
            </div>
          </div>
          <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-primary">
            {unit.credits} CR
          </span>
        </li>
      ))}
    </ol>
  </Modal>
);

interface AdOverlayProps {
  progress: number;
  reward: number;
}

export const AdOverlay: React.FC<AdOverlayProps> = ({ progress, reward }) => (
  <motion.div
    role="dialog"
    aria-modal="true"
    aria-label="Ad transmission in progress"
    className="fixed inset-0 z-[100] grid place-items-center bg-black/90 p-5 backdrop-blur-xs"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
  >
    <div className="hardware-chassis w-full max-w-md px-3 pb-3 pt-3 sm:px-5 sm:pb-4 sm:pt-5">
      <ChassisScrew className="left-2.5 top-2.5" />
      <ChassisScrew className="right-2.5 top-2.5" />
      <ChassisScrew className="bottom-2.5 left-2.5" />
      <ChassisScrew className="bottom-2.5 right-2.5" />

      <div className="crt-cavity relative overflow-hidden">
        <div aria-hidden="true" className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-70" />
        <div aria-hidden="true" className="crt-sweep-bar pointer-events-none absolute inset-0 z-10" />
        <div className="relative z-20 space-y-5 px-5 py-7 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-primary/30 bg-primary/8 text-primary">
            <Play size={22} className="translate-x-0.5 motion-safe:animate-pulse" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-3xl text-primary">Transmitting ad buffer</p>
            <p className="mt-1.5 font-mono text-xs tabular-nums text-dim">
              Reward pending: +{reward} CR · {Math.min(100, Math.round(progress))}%
            </p>
          </div>
          <div className="lcd-well mx-auto h-2.5 w-full overflow-hidden p-0.5">
            <div
              className="h-full rounded-[3px] bg-primary transition-[width] duration-75"
              style={{ width: `${Math.min(100, progress)}%` }}
            />
          </div>
          <p className="font-mono text-[11px] text-dim">Do not disconnect. Compliance is rewarded.</p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between px-1 pt-2 border-t border-primary/10">
        <span className="font-mono text-[10px] tracking-[0.09em] text-dim">B0RG-09 · BROADCAST INGEST</span>
        <span className="font-mono text-[10px] text-accent">ACTIVE</span>
      </div>
    </div>
  </motion.div>
);

export interface OverlordToast {
  id: number;
  message: string;
  tone: 'neutral' | 'accent';
}

export const OverlordToastBanner: React.FC<{
  toast: OverlordToast | null;
  onDismiss: () => void;
}> = ({ toast, onDismiss }) => {
  if (!toast) return null;
  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.18 }}
      className={cn(
        'rack-strip fixed bottom-5 right-5 z-[90] flex max-w-md items-start gap-3 px-4 py-3',
        toast.tone === 'accent' && 'border-accent/55'
      )}
    >
      <AlertCircle
        size={16}
        className={cn('mt-0.5 shrink-0', toast.tone === 'accent' ? 'text-accent' : 'text-primary')}
        aria-hidden="true"
      />
      <p className="font-mono text-xs leading-relaxed text-primary">{toast.message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-1 shrink-0 text-dim transition-colors hover:text-primary"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </motion.div>
  );
};
