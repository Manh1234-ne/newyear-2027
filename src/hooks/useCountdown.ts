import { useEffect, useState } from 'react';
import type { CountdownState } from '../types';

const TARGET_TIMESTAMP = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();

function computeCountdown(now: number): CountdownState {
  const diff = Math.max(0, TARGET_TIMESTAMP - now);
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    totalMs: diff,
    isNewYear: diff <= 0,
  };
}

export function useCountdown(): CountdownState {
  const [state, setState] = useState<CountdownState>(() => computeCountdown(Date.now()));

  useEffect(() => {
    const tick = () => {
      setState(computeCountdown(Date.now()));
    };
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, []);

  return state;
}
