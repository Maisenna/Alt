import type React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";

/* Farger fra web/src/app/globals.css */
const C = {
  bg: "#fafaf9",
  ink: "#0d1016",
  inkMuted: "#68655e",
  line: "#d0cdc8",
  accent: "#005032",
  high: "#b42318",
  mid: "#9a5b00",
  white: "#ffffff",
};

export const FPS = 30;
const S = (s: number) => Math.round(s * FPS);
const SCENES = { hero: S(6), sensors: S(6), map: S(13), room: S(6), end: S(5) };
export const TOTAL = Object.values(SCENES).reduce((a, b) => a + b, 0);

const font: React.CSSProperties = { fontFamily: "Geist, Arial, sans-serif" };

const FontFace = () => (
  <style>{`
    @font-face { font-family: Geist; src: url(${staticFile("Geist-Regular.woff2")}) format("woff2"); font-weight: 400; }
    @font-face { font-family: Geist; src: url(${staticFile("Geist-Medium.woff2")}) format("woff2"); font-weight: 500; }
  `}</style>
);

const fade = (f: number, dur: number) =>
  interpolate(f, [0, 12, dur - 12, dur], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

function Tag({ text, bottom = false }: { text: string; bottom?: boolean }) {
  return (
    <div
      style={{
        ...font,
        position: "absolute",
        ...(bottom ? { bottom: 28, right: 28 } : { top: 28, left: 28 }),
        background: "rgba(255,255,255,0.92)",
        color: C.ink,
        fontSize: 18,
        fontWeight: 500,
        padding: "6px 14px",
        borderRadius: 999,
      }}
    >
      {text}
    </div>
  );
}

function Caption({ children, dur }: { children: React.ReactNode; dur: number }) {
  const f = useCurrentFrame();
  const y = interpolate(f, [0, 18], [16, 0], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <div
      style={{
        ...font,
        position: "absolute",
        left: 48,
        right: 48,
        bottom: 44,
        opacity: fade(f, dur),
        transform: `translateY(${y}px)`,
      }}
    >
      <div
        style={{
          display: "inline-block",
          background: "rgba(13,16,22,0.86)",
          color: C.white,
          fontSize: 38,
          lineHeight: 1.25,
          padding: "16px 24px",
          borderRadius: 14,
          maxWidth: 1000,
        }}
      >
        {children}
      </div>
    </div>
  );
}

function Photo({ src, dur, from = 1.04, to = 1.12, origin = "50% 50%" }: { src: string; dur: number; from?: number; to?: number; origin?: string }) {
  const f = useCurrentFrame();
  const scale = interpolate(f, [0, dur], [from, to]);
  return (
    <AbsoluteFill style={{ opacity: fade(f, dur), backgroundColor: C.ink }}>
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale})`, transformOrigin: origin }} />
    </AbsoluteFill>
  );
}

/* ---------- Kartet: et spor går fra info til advarsel til alarm ---------- */

const CX = 640;
const CY = 380;
const ZONE_R = 95; // sikringssonen
const KM_R = 250; // 1 km

type Level = "Info" | "Advarsel" | "Alarm";
const LEVEL_COLOR: Record<Level, string> = { Info: C.accent, Advarsel: C.mid, Alarm: C.high };

function Mark({ level, x, y, r = 13 }: { level: Level; x: number; y: number; r?: number }) {
  const fill = LEVEL_COLOR[level];
  if (level === "Alarm")
    return <path d={`M${x},${y - r * 1.2} L${x + r * 1.1},${y + r * 0.8} L${x - r * 1.1},${y + r * 0.8} Z`} fill={fill} stroke={C.white} strokeWidth={3} />;
  if (level === "Advarsel")
    return <path d={`M${x},${y - r} L${x + r},${y} L${x},${y + r} L${x - r},${y} Z`} fill={fill} stroke={C.white} strokeWidth={3} />;
  return <circle cx={x} cy={y} r={r * 0.8} fill={fill} stroke={C.white} strokeWidth={3} />;
}

function MapScene({ dur }: { dur: number }) {
  const f = useCurrentFrame();
  const t = interpolate(f, [S(0.8), S(10)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.quad) });
  // Rett linje fra nordøst inn mot midten av sonen
  const start = { x: CX + 470, y: CY - 300 };
  const end = { x: CX + 30, y: CY - 20 };
  const dx = start.x + (end.x - start.x) * t;
  const dy = start.y + (end.y - start.y) * t;
  const dist = Math.hypot(dx - CX, dy - CY);
  const level: Level = dist <= ZONE_R ? "Alarm" : dist <= KM_R ? "Advarsel" : "Info";
  const trail = Array.from({ length: 24 }, (_, i) => {
    const tt = Math.max(0, t - i * 0.012);
    return { x: start.x + (end.x - start.x) * tt, y: start.y + (end.y - start.y) * tt };
  });
  const pilot = { x: CX + 560, y: CY - 250 };
  const label: Record<Level, string> = {
    Info: "Drone langt unna",
    Advarsel: "Drone innenfor 1 km",
    Alarm: "Drone inne i sikringssonen",
  };

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, opacity: fade(f, dur) }}>
      <svg width={1280} height={720} viewBox="0 0 1280 720">
        <circle cx={CX} cy={CY} r={KM_R} fill="none" stroke={C.line} strokeWidth={2} />
        <text x={CX} y={CY - KM_R - 12} textAnchor="middle" fill={C.inkMuted} fontSize={20} style={font}>
          1 km
        </text>
        <circle cx={CX} cy={CY} r={ZONE_R} fill="rgba(180,35,24,0.07)" stroke={C.high} strokeWidth={2} />
        <ellipse cx={CX} cy={CY} rx={52} ry={36} fill="#e1dfda" />
        <rect x={CX - 22} y={CY - 14} width={44} height={28} rx={3} fill="#c7d8cd" />
        <text x={CX} y={CY + ZONE_R + 30} textAnchor="middle" fill={C.ink} fontSize={20} style={font}>
          Sikringssone
        </text>
        <polyline points={trail.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={LEVEL_COLOR[level]} strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" />
        <Mark level={level} x={dx} y={dy} />
        {level === "Alarm" && (
          <g>
            <line x1={dx} y1={dy} x2={pilot.x} y2={pilot.y} stroke={C.inkMuted} strokeWidth={1.5} />
            <rect x={pilot.x - 9} y={pilot.y - 9} width={18} height={18} fill={C.ink} stroke={C.white} strokeWidth={3} />
            <text x={pilot.x - 16} y={pilot.y + 34} fill={C.ink} fontSize={20} style={font}>
              Pilot
            </text>
          </g>
        )}
      </svg>
      <div style={{ ...font, position: "absolute", top: 40, left: 48, display: "flex", alignItems: "center", gap: 14 }}>
        <svg width={34} height={34} viewBox="0 0 34 34">
          <Mark level={level} x={17} y={18} r={12} />
        </svg>
        <div>
          <div style={{ fontSize: 40, fontWeight: 500, color: C.ink }}>{level}</div>
          <div style={{ fontSize: 24, color: C.inkMuted }}>{label[level]}</div>
        </div>
      </div>
      <Tag text="Forenklet animasjon" bottom />
      <Sequence from={S(10.5)}>
        <Caption dur={dur - S(10.5)}>Ved alarm vises også hvor piloten står.</Caption>
      </Sequence>
    </AbsoluteFill>
  );
}

function EndCard({ dur }: { dur: number }) {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ ...font, backgroundColor: C.ink, color: C.white, justifyContent: "center", padding: 96, opacity: fade(f, dur) }}>
      <div style={{ fontSize: 30, color: "rgba(255,255,255,0.6)", marginBottom: 20 }}>droned</div>
      <div style={{ fontSize: 64, lineHeight: 1.1, fontWeight: 500 }}>Oppdager og varsler.</div>
      <div style={{ fontSize: 64, lineHeight: 1.1, fontWeight: 500, color: "rgba(255,255,255,0.6)" }}>Stopper ikke droner.</div>
      <div style={{ fontSize: 26, marginTop: 36, color: "#e6e6e6" }}>Rå lyd og video blir på stedet.</div>
    </AbsoluteFill>
  );
}

export const Forklaring = () => {
  let at = 0;
  const seq = (d: number) => {
    const from = at;
    at += d;
    return { from, durationInFrames: d };
  };
  const a = seq(SCENES.hero);
  const b = seq(SCENES.sensors);
  const c = seq(SCENES.map);
  const d = seq(SCENES.room);
  const e = seq(SCENES.end);
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink }}>
      <FontFace />
      <Sequence {...a}>
        <Photo src="hero-stadion-1600.webp" dur={a.durationInFrames} origin="60% 40%" />
        <Tag text="Illustrasjon" />
        <Caption dur={a.durationInFrames}>Kampdag. En drone nærmer seg stadion.</Caption>
      </Sequence>
      <Sequence {...b}>
        <Photo src="pakke-stadion-1200.webp" dur={b.durationInFrames} from={1.0} to={1.06} />
        <Tag text="Illustrasjon" />
        <Caption dur={b.durationInFrames}>Sensorer på taket: Remote ID, radio, kamera, mikrofon og radar.</Caption>
      </Sequence>
      <Sequence {...c}>
        <MapScene dur={c.durationInFrames} />
      </Sequence>
      <Sequence {...d}>
        <Photo src="scene-kontrollrom-1600.webp" dur={d.durationInFrames} origin="55% 45%" />
        <Tag text="Illustrasjon" />
        <Caption dur={d.durationInFrames}>Vakten ser hvor dronen er, og ved alarm hvor piloten står.</Caption>
      </Sequence>
      <Sequence {...e}>
        <EndCard dur={e.durationInFrames} />
      </Sequence>
    </AbsoluteFill>
  );
};
