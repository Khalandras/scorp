"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { facadeIntro } from "@/content/facade";

const lsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function VitrineLiveTelemetry() {
  const reduced = useReducedMotion();
  const [clock, setClock] = useState("");
  const [sector, setSector] = useState(0);

  useEffect(() => {
    const tickClock = () => setClock(lsFormatter.format(new Date()));
    tickClock();
    const id = window.setInterval(tickClock, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setSector(max > 0 ? Math.round((window.scrollY / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="scorp-telemetry-bar w-full px-4 py-1.5 uppercase">
      <span className="scorp-telemetry-cell">LS // {clock || "00:00:00"} PST</span>
      <span className="scorp-telemetry-cell">SECTOR // {sector}%</span>
      <span className="scorp-telemetry-cell">
        {facadeIntro.onlineTicker}
        {!reduced ? <span className="scorp-telemetry-dot" /> : null}
      </span>
    </div>
  );
}