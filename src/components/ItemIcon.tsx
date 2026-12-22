"use client";

import React, { useEffect, useState } from "react";
import { GameItem, ItemCategory } from "@/lib/types";
import { getItemByName } from "@/lib/itemData";

const CATEGORY_BORDER: Record<ItemCategory, string> = {
  Physical: "border-orange-500/50",
  Magical: "border-sky-400/50",
  Defense: "border-emerald-400/50",
  Movement: "border-amber-300/50",
  Jungle: "border-purple-400/50",
  Roam: "border-gold-400/60",
  Seasonal: "border-fuchsia-400/60",
};

export function ItemIcon({
  item,
  size = "sm",
}: {
  item: GameItem;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [item.imageUrl]);

  const dims = {
    xs: "w-5 h-5 rounded-md",
    sm: "w-7 h-7 rounded-lg",
    md: "w-10 h-10 rounded-xl",
    lg: "w-14 h-14 rounded-xl",
  }[size];

  return (
    <div
      title={`${item.name} (${item.cost}g) — ${item.stats} | ${item.passive}`}
      className={`relative shrink-0 overflow-hidden bg-obsidian-950 border ${CATEGORY_BORDER[item.category]} ${dims} flex items-center justify-center`}
    >
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.imageUrl}
          alt={item.name}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-[9px] font-black text-gold-300">
          {item.name.slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  );
}

export function ItemChip({
  name,
  onClick,
  compact = false,
}: {
  name: string;
  onClick?: (item: GameItem) => void;
  compact?: boolean;
}) {
  const item = getItemByName(name);

  if (!item) {
    return (
      <span className="text-[10px] px-1.5 py-0.5 rounded bg-obsidian-800/90 border border-slate-700/70 text-gold-300">
        {name}
      </span>
    );
  }

  const content = (
    <>
      <ItemIcon item={item} size="xs" />
      <span className={compact ? "text-[10px] font-semibold" : "text-[11px] font-semibold"}>
        {item.name}
      </span>
    </>
  );

  const classes =
    "inline-flex items-center gap-1.5 pr-2 pl-1 py-0.5 rounded-lg bg-obsidian-800/90 border border-slate-700/70 text-gold-200 hover:border-gold-400/60 transition-colors";

  if (onClick) {
    return (
      <button
        type="button"
        onClick={() => onClick(item)}
        title={`${item.name} (${item.cost}g) — ${item.stats}\n${item.passive}`}
        className={classes}
      >
        {content}
      </button>
    );
  }

  return (
    <span
      title={`${item.name} (${item.cost}g) — ${item.stats}\n${item.passive}`}
      className={classes}
    >
      {content}
    </span>
  );
}
