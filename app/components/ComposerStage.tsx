"use client";

import type { ReactNode } from "react";
import { PerchedPingMascot, type MascotMood } from "./HeroStickers";

/**
 * Shared PingCue Sky-and-Meadow stage frame for live interactive template tools.
 * Carries PingCue's Distinctive Brand Assets on the outer frame while leaving
 * the inner compose sheet pure white and free of overflow clipping (so anchored
 * Details popovers render cleanly with zero CLS).
 */
export function ComposerStage({
  id,
  ariaLabel,
  mood = "friendly",
  children,
}: {
  id: string;
  ariaLabel: string;
  mood?: MascotMood;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-label={ariaLabel}
      className="relative rounded-[28px] border border-black/[0.06] p-3 pt-10 shadow-[0_22px_54px_-22px_rgba(37,99,235,0.22)] sm:p-4 sm:pt-11"
    >
      {/* Clipped Sky, Clouds & Meadow backdrop (separate from inner window so popovers never clip) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px] bg-[#84D6FF]"
      >
        <div className="absolute inset-x-0 top-0 h-[34%] bg-[#5BC2FF]" />
        <div className="absolute inset-x-0 bottom-0 h-[42%] bg-[#B5E8FF]" />

        {/* Proportional sky clouds */}
        <svg
          viewBox="0 0 1000 130"
          preserveAspectRatio="xMidYMin slice"
          className="absolute inset-x-0 top-0 h-[110px] w-full"
          fill="none"
        >
          <g>
            <rect x="44" y="28" width="142" height="28" rx="14" fill="#FFFFFF" />
            <rect x="76" y="14" width="78" height="26" rx="13" fill="#FFFFFF" />
            <rect x="64" y="46" width="106" height="9" rx="4.5" fill="#FFE0EB" />
          </g>
          <g>
            <rect x="780" y="22" width="162" height="30" rx="15" fill="#FFFFFF" />
            <rect x="816" y="8" width="88" height="28" rx="14" fill="#FFFFFF" />
            <rect x="802" y="42" width="122" height="9" rx="4.5" fill="#FFE0EB" />
          </g>
          <g opacity="0.92">
            <rect x="424" y="16" width="108" height="20" rx="10" fill="#FFFFFF" />
            <rect x="448" y="8" width="60" height="18" rx="9" fill="#FFFFFF" />
          </g>
        </svg>

        {/* Rolling mint-lime meadow hills */}
        <svg
          viewBox="0 0 1000 130"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-x-0 bottom-0 h-[110px] w-full"
          fill="none"
        >
          <path
            d="M0 36C160 -2 340 8 510 42C690 78 850 12 1000 32V130H0V36Z"
            fill="#C7F584"
          />
          <path
            d="M0 74C210 46 390 94 630 68C790 50 910 72 1000 60V130H0V74Z"
            fill="#A8EC62"
          />
          <circle cx="82" cy="94" r="4" fill="#FFE875" />
          <circle cx="122" cy="108" r="3.5" fill="#FFFFFF" />
          <circle cx="888" cy="92" r="4" fill="#FFE875" />
          <circle cx="924" cy="106" r="3.5" fill="#FF9AA2" />
        </svg>
      </div>

      {/* Perched diegetic PingCue mascot gripping top-left of the compose window */}
      <div className="relative z-10">
        <PerchedPingMascot
          sleeping={false}
          mood={mood}
          className="absolute -top-[38px] left-4 z-20 h-[50px] w-[78px] sm:-top-[44px] sm:left-6 sm:h-[58px] sm:w-[92px]"
        />

        {/* Crisp macOS-framed white compose window (no overflow-hidden so popovers float cleanly) */}
        <div className="relative rounded-[22px] border border-black/[0.08] bg-[#FFFFFF] shadow-[0_20px_50px_-16px_rgba(15,23,42,0.22)]">
          {children}
        </div>
      </div>
    </section>
  );
}
