"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Timer, Volume2, VolumeX } from "lucide-react";

interface DraftTimerProps {
  /** Changes whenever the active draft step or game resets, restarting the countdown */
  stepKey: string;
  /** True when draft is finished (stops the clock) */
  disabled?: boolean;
}

function playBeep(freq: number, durationMs: number, volume = 0.08) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.value = volume;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + durationMs / 1000
    );
    osc.stop(ctx.currentTime + durationMs / 1000);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, durationMs + 100);
  } catch {
    // ignore audio restrictions
  }
}

export function DraftTimer({ stepKey, disabled = false }: DraftTimerProps) {
  const [duration, setDuration] = useState<number>(0); // 0 = OFF
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [paused, setPaused] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const lastBeepRef = useRef<number>(-1);

  // Reset clock whenever duration or stepKey changes
  useEffect(() => {
    setSecondsLeft(duration);
    setPaused(false);
    lastBeepRef.current = -1;
  }, [duration, stepKey]);

  // Countdown tick
  useEffect(() => {
    if (duration === 0 || paused || disabled) return;
    if (secondsLeft <= 0) return;

    const id = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [duration, paused, disabled, secondsLeft]);

  // 5-second audio alert
  useEffect(() => {
    if (duration === 0 || muted || paused || disabled) return;
    if (secondsLeft <= 5 && secondsLeft > 0 && lastBeepRef.current !== secondsLeft) {
      lastBeepRef.current = secondsLeft;
      playBeep(880, 120, 0.07);
    } else if (secondsLeft === 0 && lastBeepRef.current !== 0) {
      lastBeepRef.current = 0;
      playBeep(440, 320, 0.1);
    }
  }, [secondsLeft, duration, muted, paused, disabled]);

  const isUrgent = duration > 0 && !disabled && secondsLeft <= 5;
  const isWarning = duration > 0 && !disabled && secondsLeft <= 10 && secondsLeft > 5;

  return (
    <div className="inline-flex items-center gap-1 bg-obsidian-900 border border-slate-700/80 rounded-xl px-2 py-1">
      <Timer
        className={`w-3.5 h-3.5 shrink-0 ${
          isUrgent
            ? "text-red-400 animate-pulse"
            : isWarning
            ? "text-amber-400"
            : "text-gold-400"
        }`}
      />
      <select
        name="draftTimerDuration"
        aria-label="Pick/Ban Timer Duration"
        value={duration}
        onChange={(e) => setDuration(Number(e.target.value))}
        className="bg-transparent text-[11px] font-bold text-slate-200 focus:outline-none cursor-pointer"
      >
        <option value={0} className="bg-obsidian-950">
          Timer: OFF
        </option>
        <option value={30} className="bg-obsidian-950">
          Timer: 30s
        </option>
        <option value={45} className="bg-obsidian-950">
          Timer: 45s
        </option>
        <option value={60} className="bg-obsidian-950">
          Timer: 60s
        </option>
      </select>

      {duration > 0 && !disabled && (
        <>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[11px] font-black tabular-nums min-w-[34px] text-center ${
              secondsLeft === 0
                ? "bg-red-600/30 text-red-200 border border-red-500/50 animate-pulse"
                : isUrgent
                ? "bg-red-500/20 text-red-300 border border-red-400/50 animate-pulse"
                : isWarning
                ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                : "bg-obsidian-950 text-gold-300 border border-slate-700"
            }`}
          >
            {secondsLeft === 0 ? "0s!" : `${secondsLeft}s`}
          </span>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            title={paused ? "Resume timer" : "Pause timer"}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-obsidian-800"
          >
            {paused ? (
              <Play className="w-3 h-3 text-emerald-400" />
            ) : (
              <Pause className="w-3 h-3" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setSecondsLeft(duration);
              setPaused(false);
              lastBeepRef.current = -1;
            }}
            title="Restart turn timer"
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-obsidian-800"
          >
            <RotateCcw className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            title={muted ? "Unmute 5s alert" : "Mute 5s alert"}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-obsidian-800"
          >
            {muted ? (
              <VolumeX className="w-3 h-3 text-slate-500" />
            ) : (
              <Volume2 className="w-3 h-3 text-gold-300" />
            )}
          </button>
        </>
      )}
    </div>
  );
}
