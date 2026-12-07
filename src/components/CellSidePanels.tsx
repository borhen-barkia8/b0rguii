import React from 'react';
import { Trophy, Tv, Play, Check, ShoppingBag, Shield, Zap } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ActiveChallenge, ShopItem } from '../store';
import { LeaderboardEntry } from '../utils/discipline';

const cn = (...i: ClassValue[]) => twMerge(clsx(i));

const OxidizedBolt = ({ className }: { className: string }) => (
  <span
    aria-hidden="true"
    className={cn(
      'pointer-events-none absolute flex h-2.5 w-2.5 items-center justify-center rounded-full border border-[#6e3d24]/55 bg-[#09090c] shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
      className
    )}
  >
    <span className="h-[1px] w-1 bg-white/25" />
  </span>
);

interface LeftCellWingProps {
  credits: number;
  streak: number;
  efficiency: number;
  activeChallenge: ActiveChallenge | null;
  rankings: LeaderboardEntry[];
  onOpenRankings: () => void;
}

export const LeftCellWing: React.FC<LeftCellWingProps> = ({
  credits,
  streak,
  efficiency,
  activeChallenge,
  rankings,
  onOpenRankings,
}) => {
  const userRank = rankings.findIndex((r) => r.isCurrentUser) + 1;

  return (
    <aside aria-label="Cell unit dossier and standings" className="flex w-full flex-col gap-4">
      {/* Module 1: Subject Dossier Plate */}
      <div className="cell-module p-3.5 sm:p-4">
        <OxidizedBolt className="left-2 top-2" />
        <OxidizedBolt className="right-2 top-2" />
        <OxidizedBolt className="bottom-2 left-2" />
        <OxidizedBolt className="bottom-2 right-2" />

        <div className="flex items-center justify-between border-b border-primary/12 pb-2.5 pl-1 pr-1">
          <div className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.12em] text-dim">
            <Shield size={12} className="text-primary/70" aria-hidden="true" />
            CELL-07 // DOSSIER
          </div>
          <span
            className={cn(
              'font-mono text-[10px] font-semibold tracking-wider',
              activeChallenge ? 'text-accent' : 'text-primary/70'
            )}
          >
            {activeChallenge ? 'LOCKED' : 'STANDBY'}
          </span>
        </div>

        {/* Recessed 2x2 Metric Grid */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="lcd-well px-2.5 py-2">
            <div className="font-mono text-[9px] tracking-[0.12em] text-dim">BALANCE</div>
            <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-primary">
              {credits} CR
            </div>
          </div>
          <div className="lcd-well px-2.5 py-2">
            <div className="font-mono text-[9px] tracking-[0.12em] text-dim">STREAK</div>
            <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-primary">
              {streak} {streak === 1 ? 'run' : 'runs'}
            </div>
          </div>
          <div className="lcd-well px-2.5 py-2">
            <div className="font-mono text-[9px] tracking-[0.12em] text-dim">EFFICIENCY</div>
            <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-primary">
              {efficiency}%
            </div>
          </div>
          <div className="lcd-well px-2.5 py-2">
            <div className="font-mono text-[9px] tracking-[0.12em] text-dim">CELL RANK</div>
            <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-primary">
              #{String(Math.max(1, userRank)).padStart(2, '0')}
            </div>
          </div>
        </div>

        {/* Active Directive Status Strip */}
        <div
          className={cn(
            'mt-3 rounded border px-2.5 py-2 font-mono text-[11px]',
            activeChallenge
              ? 'border-accent/45 bg-accent/[0.08] text-primary'
              : 'border-primary/12 bg-black/35 text-dim'
          )}
        >
          {activeChallenge ? (
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium text-accent">{activeChallenge.taskType}</span>
              <span className="shrink-0 tabular-nums text-primary">{activeChallenge.betAmount} CR</span>
            </div>
          ) : (
            <span>No directive locked. Tune a channel to begin.</span>
          )}
        </div>
      </div>

      {/* Module 2: Live Cell Block Standings */}
      <div className="cell-module p-3.5 sm:p-4">
        <OxidizedBolt className="left-2 top-2" />
        <OxidizedBolt className="right-2 top-2" />
        <OxidizedBolt className="bottom-2 left-2" />
        <OxidizedBolt className="bottom-2 right-2" />

        <div className="flex items-center justify-between border-b border-primary/12 pb-2.5 pl-1 pr-1">
          <div className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.12em] text-dim">
            <Trophy size={12} className="text-primary/70" aria-hidden="true" />
            BLOCK STANDINGS
          </div>
          <button
            type="button"
            onClick={onOpenRankings}
            className="font-mono text-[10px] text-dim underline-offset-2 transition-colors hover:text-primary hover:underline"
          >
            Expand
          </button>
        </div>

        <ol className="mt-3 space-y-1.5">
          {rankings.slice(0, 5).map((unit, idx) => (
            <li
              key={`${unit.name}-${idx}`}
              className={cn(
                'flex items-center justify-between gap-2 rounded border px-2.5 py-2 font-mono text-xs',
                unit.isCurrentUser
                  ? 'border-accent/55 bg-accent/[0.09] text-primary'
                  : 'border-primary/10 bg-black/35 text-foreground/80'
              )}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={cn(
                    'w-5 shrink-0 text-[10px] tabular-nums',
                    idx === 0 ? 'font-semibold text-primary' : 'text-dim'
                  )}
                >
                  #{String(idx + 1).padStart(2, '0')}
                </span>
                <span className="truncate font-medium">{unit.name}</span>
              </div>
              <span className="shrink-0 text-[11px] font-semibold tabular-nums text-primary">
                {unit.credits} CR
              </span>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
};

interface RightCellWingProps {
  adReward: number;
  isPlayingAd: boolean;
  onStartAd: () => void;
  shopItems: ShopItem[];
  purchasedItems: string[];
  credits: number;
  onBuyItem: (itemId: string) => void;
  onOpenShop: () => void;
}

export const RightCellWing: React.FC<RightCellWingProps> = ({
  adReward,
  isPlayingAd,
  onStartAd,
  shopItems,
  purchasedItems,
  credits,
  onBuyItem,
  onOpenShop,
}) => (
  <aside aria-label="Auxiliary ad deck and hardware upgrades" className="flex w-full flex-col gap-4">
    {/* Module 1: B0RG-09 Auxiliary Ad Buffer Deck */}
    <div className="cell-module p-3.5 sm:p-4">
      <OxidizedBolt className="left-2 top-2" />
      <OxidizedBolt className="right-2 top-2" />
      <OxidizedBolt className="bottom-2 left-2" />
      <OxidizedBolt className="bottom-2 right-2" />

      <div className="flex items-center justify-between border-b border-primary/12 pb-2.5 pl-1 pr-1">
        <div className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.12em] text-dim">
          <Tv size={12} className="text-primary/70" aria-hidden="true" />
          B0RG-09 // AD DECK
        </div>
        <span className="font-mono text-[10px] font-semibold tabular-nums text-primary">
          +{adReward} CR
        </span>
      </div>

      <p className="mt-2.5 font-mono text-[11px] leading-relaxed text-dim">
        Inject a 4-second sponsored transmission to salvage credits for your next stake.
      </p>

      <button
        type="button"
        onClick={onStartAd}
        disabled={isPlayingAd}
        className="hw-key mt-3 h-9 w-full px-3 text-primary"
      >
        <Play size={12} aria-hidden="true" />
        Run ad buffer (+{adReward} CR)
      </button>
    </div>

    {/* Module 2: Hardware Requisition / Quick Shop */}
    <div className="cell-module p-3.5 sm:p-4">
      <OxidizedBolt className="left-2 top-2" />
      <OxidizedBolt className="right-2 top-2" />
      <OxidizedBolt className="bottom-2 left-2" />
      <OxidizedBolt className="bottom-2 right-2" />

      <div className="flex items-center justify-between border-b border-primary/12 pb-2.5 pl-1 pr-1">
        <div className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.12em] text-dim">
          <ShoppingBag size={12} className="text-primary/70" aria-hidden="true" />
          B0RG-05 // UPGRADES
        </div>
        <button
          type="button"
          onClick={onOpenShop}
          className="font-mono text-[10px] text-dim underline-offset-2 transition-colors hover:text-primary hover:underline"
        >
          Details
        </button>
      </div>

      <div className="mt-3 space-y-2">
        {shopItems.map((item) => {
          const owned = purchasedItems.includes(item.id);
          const afford = credits >= item.price;
          return (
            <div
              key={item.id}
              className={cn(
                'rounded border px-2.5 py-2 transition-colors',
                owned
                  ? 'border-primary/30 bg-primary/[0.06]'
                  : 'border-primary/10 bg-black/35'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[11px] font-semibold text-primary">
                  {item.name}
                </span>
                <button
                  type="button"
                  disabled={owned || !afford}
                  onClick={() => onBuyItem(item.id)}
                  className={cn(
                    'hw-key shrink-0 px-2 py-1 text-[10px] tabular-nums',
                    !owned && afford && 'hw-key-primary'
                  )}
                >
                  {owned ? (
                    <>
                      <Check size={10} aria-hidden="true" /> Owned
                    </>
                  ) : (
                    `${item.price} CR`
                  )}
                </button>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-dim">{item.description}</p>
            </div>
          );
        })}
      </div>
    </div>

    {/* Module 3: Weathered Cell Protocol Stencil Plaque */}
    <div className="serial-plate rounded-lg px-3.5 py-2.5 font-mono text-[10px] leading-relaxed text-dim/85">
      <div className="flex items-center gap-1.5 font-semibold tracking-[0.12em] text-primary/75">
        <Zap size={11} aria-hidden="true" />
        CELL-07 PROTOCOLS
      </div>
      <div className="mt-1 space-y-0.5 text-[10px]">
        <div>Daily check-in: +10 CR · 48h absence: −20 CR</div>
        <div className="text-dim/65">All compliance logs stay local in your browser.</div>
      </div>
    </div>
  </aside>
);
