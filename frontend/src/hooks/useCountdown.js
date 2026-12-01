import { useEffect, useMemo, useState } from "react";

function getTimeParts(deadline, now) {
  if (!deadline) {
    return { days: "--", hours: "--", minutes: "--", seconds: "--" };
  }

  const remaining = Math.max(0, deadline * 1000 - now);
  const totalSeconds = Math.floor(remaining / 1000);
  const pad = (value) => String(value).padStart(2, "0");

  return {
    days: pad(Math.floor(totalSeconds / 86_400)),
    hours: pad(Math.floor((totalSeconds % 86_400) / 3_600)),
    minutes: pad(Math.floor((totalSeconds % 3_600) / 60)),
    seconds: pad(totalSeconds % 60),
  };
}

export function useCountdown(deadline, isActive) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!deadline || !isActive) return undefined;

    // Refresh immediately when a newly started election supplies its deadline.
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(interval);
  }, [deadline, isActive]);

  return useMemo(() => getTimeParts(deadline, now), [deadline, now]);
}
