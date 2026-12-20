"use client";

import React, { useEffect, useState } from "react";
import { Hero, Lane } from "@/lib/types";
import { getHeroInitials } from "@/lib/heroData";

export function LaneIcon({
  lane,
  className = "w-3.5 h-3.5",
}: {
  lane: Lane;
  className?: string;
}) {
  switch (lane) {
    case "Clash":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="2">
          <path d="M14.5 17.5L3 6V3h3l11.5 11.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13 19l6-6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 16l4 4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 21l2-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "Jungle":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="2">
          <path d="M12 2L4 12h5l-2 10 13-12h-6l2-8z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "Mid":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="2">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "Farm":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3" strokeLinecap="round" />
        </svg>
      );
    case "Roam":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function TierBadge({ tier }: { tier: Hero["tier"] }) {
  const styles: Record<Hero["tier"], string> = {
    "S+": "bg-amber-500/20 text-amber-300 border-amber-400/50",
    S: "bg-purple-500/20 text-purple-300 border-purple-400/50",
    A: "bg-sky-500/20 text-sky-300 border-sky-400/40",
    B: "bg-slate-600/30 text-slate-300 border-slate-500/40",
  };
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider border ${styles[tier]}`}
    >
      {tier}
    </span>
  );
}

export function HeroAvatar({
  hero,
  size = "md",
  banned = false,
  showTier = false,
}: {
  hero: Hero;
  size?: "xs" | "sm" | "md" | "lg";
  banned?: boolean;
  showTier?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = hero.imageUrl || `/heroes/${hero.id}.jpg`;

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const dims = {
    xs: "w-7 h-7 text-[10px]",
    sm: "w-9 h-9 text-xs",
    md: "w-12 h-12 text-sm",
    lg: "w-16 h-16 text-base",
  }[size];

  const damageDotColor: Record<Hero["damageType"], string> = {
    Physical: "#f97316",
    Magical: "#38bdf8",
    True: "#facc15",
    Mixed: "#c084fc",
  };

  return (
    <div
      className={`relative shrink-0 rounded-xl flex items-center justify-center font-extrabold tracking-tight select-none border overflow-hidden ${dims} ${
        banned
          ? "grayscale opacity-65 border-red-500/60"
          : hero.tier === "S+"
          ? "border-gold-400/60"
          : "border-white/20"
      }`}
      style={{
        background: `radial-gradient(circle at 28% 22%, ${hero.accentColor}55 0%, ${hero.accentColor}22 45%, #0c1324 100%)`,
        boxShadow: banned ? "none" : `inset 0 0 12px ${hero.accentColor}30`,
      }}
    >
      {!imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={hero.name}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <span className="relative z-10 text-white drop-shadow">
          {getHeroInitials(hero.name)}
        </span>
      )}

      {/* Subtle inner glass ring */}
      <div className="absolute inset-0 rounded-xl ring-1 ring-inset ring-white/15 pointer-events-none" />

      {/* Damage type indicator pip */}
      <span
        title={`${hero.damageType} Damage`}
        className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full border border-obsidian-950 shadow"
        style={{ backgroundColor: damageDotColor[hero.damageType] }}
      />

      {showTier && hero.tier === "S+" && !banned && (
        <span className="absolute top-0 left-0 bg-amber-400 text-obsidian-950 text-[8px] font-black px-1 py-0.5 rounded-br-md leading-none shadow">
          S+
        </span>
      )}

      {banned && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-950/45">
          <div className="w-[140%] h-0.5 bg-red-500 -rotate-45 shadow" />
        </div>
      )}
    </div>
  );
}
