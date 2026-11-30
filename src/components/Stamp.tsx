import type { Place, Entry } from "@/lib/types";

const INKS = ["var(--visited)", "var(--want)", "var(--lived)", "var(--violet)", "var(--gold)"];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** A generated passport entry stamp. Shape, ink and tilt come from the place id so each place always looks the same. */
export default function Stamp({ place, entry, size = 150, animate = false }: { place: Place; entry?: Entry; size?: number; animate?: boolean }) {
  const h = hash(place.id);
  const shape = h % 4;
  const ink = INKS[(h >>> 3) % INKS.length];
  const tilt = ((h >>> 6) % 25) - 12;
  const label = entry?.s === "lived" ? "Resident" : entry?.s === "want" ? "Visa pending" : "Admitted";
  const year = entry?.y ? String(entry.y) : "";
  const name = place.name.length > 16 ? place.name.slice(0, 15) + "." : place.name;
  const code = place.kind === "state" || place.kind === "province" ? place.iso2 : place.id;
  const dashed = entry?.s === "want";
  const common = { fill: "none", stroke: ink, strokeWidth: 3, strokeDasharray: dashed ? "6 4" : undefined };
  return (
    <svg
      viewBox="0 0 160 160"
      width={size}
      height={size}
      role="img"
      aria-label={`${place.name} stamp${year ? `, ${year}` : ""}`}
      className={animate ? "thud" : undefined}
      style={{ ["--r" as string]: `${tilt}deg`, transform: `rotate(${tilt}deg)` }}
    >
      <g opacity={0.9}>
        {shape === 0 && (
          <>
            <circle cx="80" cy="80" r="70" {...common} />
            <circle cx="80" cy="80" r="62" {...common} strokeWidth={1.5} />
          </>
        )}
        {shape === 1 && (
          <>
            <rect x="10" y="30" width="140" height="100" rx="14" {...common} />
            <rect x="17" y="37" width="126" height="86" rx="9" {...common} strokeWidth={1.5} />
          </>
        )}
        {shape === 2 && (
          <>
            <polygon points="52,12 108,12 148,52 148,108 108,148 52,148 12,108 12,52" {...common} />
            <polygon points="56,21 104,21 139,56 139,104 104,139 56,139 21,104 21,56" {...common} strokeWidth={1.5} />
          </>
        )}
        {shape === 3 && (
          <>
            <ellipse cx="80" cy="80" rx="72" ry="54" {...common} />
            <ellipse cx="80" cy="80" rx="64" ry="46" {...common} strokeWidth={1.5} />
          </>
        )}
        <text x="80" y={shape === 1 || shape === 3 ? 66 : 58} textAnchor="middle" fill={ink} style={{ font: "700 11px var(--font-stamp)", letterSpacing: "2px" }}>
          {label.toUpperCase()}
        </text>
        <text x="80" y={shape === 1 || shape === 3 ? 88 : 84} textAnchor="middle" fill={ink} style={{ font: `700 ${name.length > 11 ? 14 : 18}px var(--font-stamp)` }}>
          {name.toUpperCase()}
        </text>
        <line x1="34" x2="126" y1={shape === 1 || shape === 3 ? 96 : 94} y2={shape === 1 || shape === 3 ? 96 : 94} stroke={ink} strokeWidth="1.5" />
        <text x="80" y={shape === 1 || shape === 3 ? 114 : 114} textAnchor="middle" fill={ink} style={{ font: "700 13px var(--font-stamp)", letterSpacing: "1px" }}>
          {code}
          {year ? ` · ${year}` : ""}
        </text>
      </g>
    </svg>
  );
}
