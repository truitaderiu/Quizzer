import type { DiagramSpec } from '../types/quiz';

interface DiagramRendererProps {
  spec: DiagramSpec;
}

const mono = 'var(--font-mono)';

function ResistorH({ x, y, w = 44, label, labelY = -12 }: { x: number; y: number; w?: number; label?: string; labelY?: number }) {
  const seg = w / 6;
  const d = `M ${x} ${y} l ${seg * 0.5} -6 l ${seg} 12 l ${seg} -12 l ${seg} 12 l ${seg} -12 l ${seg} 12 l ${seg * 0.5} -6`;
  return (
    <g>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="bevel" />
      {label && (
        <text x={x + w / 2} y={y + labelY} textAnchor="middle" fontSize="11" fontFamily={mono} fill="currentColor">
          {label}
        </text>
      )}
    </g>
  );
}

function ResistorV({ x, y, h = 44, label, labelX = 14 }: { x: number; y: number; h?: number; label?: string; labelX?: number }) {
  const seg = h / 6;
  const d = `M ${x} ${y} l -6 ${seg * 0.5} l 12 ${seg} l -12 ${seg} l 12 ${seg} l -12 ${seg} l 12 ${seg} l -6 ${seg * 0.5}`;
  return (
    <g>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="bevel" />
      {label && (
        <text
          x={x + labelX}
          y={y + h / 2 + 4}
          textAnchor={labelX >= 0 ? 'start' : 'end'}
          fontSize="11"
          fontFamily={mono}
          fill="currentColor"
        >
          {label}
        </text>
      )}
    </g>
  );
}

function BatteryV({ x, y, label, labelX = -16, labelAnchor = 'end' }: { x: number; y: number; label?: string; labelX?: number; labelAnchor?: 'start' | 'end' }) {
  return (
    <g>
      <line x1={x - 13} y1={y - 5} x2={x + 13} y2={y - 5} stroke="currentColor" strokeWidth="1.7" />
      <line x1={x - 6} y1={y + 5} x2={x + 6} y2={y + 5} stroke="currentColor" strokeWidth="2.4" />
      {label && (
        <text x={x + labelX} y={y + 4} textAnchor={labelAnchor} fontSize="11" fontFamily={mono} fill="currentColor">
          {label}
        </text>
      )}
    </g>
  );
}

function MeterCircle({
  x,
  y,
  symbol,
  polTop,
  polBottom,
  polLeft,
  polRight,
}: {
  x: number;
  y: number;
  symbol: string;
  polTop?: string;
  polBottom?: string;
  polLeft?: string;
  polRight?: string;
}) {
  return (
    <g>
      <circle cx={x} cy={y} r="13" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.6" />
      <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="600" fontFamily={mono} fill="currentColor">
        {symbol}
      </text>
      {polTop && (
        <text x={x + 15} y={y - 10} textAnchor="start" fontSize="10" fontWeight="700" fontFamily={mono} fill="var(--accent)">
          {polTop}
        </text>
      )}
      {polBottom && (
        <text x={x + 15} y={y + 18} textAnchor="start" fontSize="10" fontWeight="700" fontFamily={mono} fill="var(--accent)">
          {polBottom}
        </text>
      )}
      {polLeft && (
        <text x={x - 19} y={y - 7} textAnchor="end" fontSize="10" fontWeight="700" fontFamily={mono} fill="var(--accent)">
          {polLeft}
        </text>
      )}
      {polRight && (
        <text x={x + 19} y={y - 7} textAnchor="start" fontSize="10" fontWeight="700" fontFamily={mono} fill="var(--accent)">
          {polRight}
        </text>
      )}
    </g>
  );
}

function VoltmeterIncognita({ labels }: { labels?: { emf?: string; rv?: string; ri?: string } }) {
  return (
    <svg viewBox="0 0 280 140" width="280" height="140" role="img" aria-label="Esquema del voltímetro incógnita en serie">
      <path d="M 60 32 L 106 32 M 174 32 L 218 32 L 218 52 M 218 96 L 218 112 L 60 112 L 60 77 M 60 67 L 60 32" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <BatteryV x={60} y={72} label={labels?.emf ?? 'ε'} />
      <path d="M 106 32 L 118 32 M 162 32 L 174 32" stroke="currentColor" strokeWidth="1.6" />
      <MeterCircle x={140} y={32} symbol="V" />
      <text x={140} y={13} textAnchor="middle" fontSize="11" fontFamily={mono} fill="currentColor">
        {labels?.rv ?? 'Rv'}
      </text>
      <ResistorV x={218} y={52} label={labels?.ri ?? 'Ri'} labelX={14} />
    </svg>
  );
}

function ResistorIncognita({ labels }: { labels?: { emf?: string; rx?: string; ri?: string } }) {
  return (
    <svg viewBox="0 0 280 140" width="280" height="140" role="img" aria-label="Esquema de resistencia incógnita en serie con amperímetro">
      <path d="M 60 32 L 88 32 M 132 32 L 165 32 M 191 32 L 218 32 L 218 52 M 218 96 L 218 112 L 60 112 L 60 77 M 60 67 L 60 32" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <BatteryV x={60} y={72} label={labels?.emf ?? 'ε'} />
      <ResistorH x={88} y={32} label={labels?.rx ?? 'Rx'} />
      <MeterCircle x={178} y={32} symbol="A" />
      <ResistorV x={218} y={52} label={labels?.ri ?? 'Ri'} labelX={14} />
    </svg>
  );
}

function Kirchhoff3Branch({
  labels,
}: {
  labels?: {
    e1?: string;
    e2?: string;
    e3?: string;
    r1?: string;
    r2?: string;
    r3?: string;
    r4?: string;
    r5?: string;
    a1Pol?: 'normal' | 'inverted';
    a2Pol?: 'normal' | 'inverted';
    a3Pol?: 'normal' | 'inverted';
  };
}) {
  const a1Pol = labels?.a1Pol === 'inverted' ? ['-', '+'] : ['+', '-'];
  const a2Pol = labels?.a2Pol === 'inverted' ? ['-', '+'] : ['+', '-'];
  const a3Pol = labels?.a3Pol === 'inverted' ? ['+', '-'] : ['-', '+'];
  return (
    <svg viewBox="0 0 430 220" width="430" height="220" role="img" aria-label="Circuito de Kirchhoff de tres ramas">
      {/* Top & bottom rails */}
      <path d="M 65 34 L 116 34 M 160 34 L 178 34 M 204 34 L 266 34 M 292 34 L 310 34 M 354 34 L 375 34" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <line x1="65" y1="196" x2="375" y2="196" stroke="currentColor" strokeWidth="1.6" />
      {/* Junction dots */}
      <circle cx="218" cy="34" r="3" fill="currentColor" />
      <circle cx="218" cy="196" r="3" fill="currentColor" />
      {/* Top resistors and ammeters */}
      <ResistorH x={116} y={34} label={labels?.r1 ?? 'R1'} labelY={-11} />
      <MeterCircle x={191} y={34} symbol="A1" polLeft={a1Pol[0]} polRight={a1Pol[1]} />
      <MeterCircle x={279} y={34} symbol="A3" polLeft={a3Pol[0]} polRight={a3Pol[1]} />
      <ResistorH x={310} y={34} label={labels?.r4 ?? 'R4'} labelY={-11} />
      {/* Left branch */}
      <path d="M 65 34 L 65 78 M 65 88 L 65 126 M 65 170 L 65 196" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <BatteryV x={65} y={83} label={labels?.e1 ?? 'ε1'} />
      <ResistorV x={65} y={126} label={labels?.r2 ?? 'R2'} labelX={-13} />
      {/* Middle branch */}
      <path d="M 218 34 L 218 52 M 218 78 L 218 90 M 218 134 L 218 148 M 218 158 L 218 196" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <MeterCircle x={218} y={65} symbol="A2" polTop={a2Pol[0]} polBottom={a2Pol[1]} />
      <ResistorV x={218} y={90} label={labels?.r3 ?? 'R3'} labelX={14} />
      <BatteryV x={218} y={153} label={labels?.e2 ?? 'ε2'} labelX={-16} />
      {/* Right branch */}
      <path d="M 375 34 L 375 78 M 375 88 L 375 126 M 375 170 L 375 196" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <BatteryV x={375} y={83} label={labels?.e3 ?? 'ε3'} labelX={16} labelAnchor="start" />
      <ResistorV x={375} y={126} label={labels?.r5 ?? 'R5'} labelX={14} />
    </svg>
  );
}

function RcDischargeCircuit({ labels }: { labels?: { v0?: string; c?: string; r?: string; rv?: string } }) {
  return (
    <svg viewBox="0 0 360 155" width="360" height="155" role="img" aria-label="Circuito RC de carga y descarga">
      <path d="M 48 34 L 136 34 M 168 34 L 310 34 M 48 128 L 310 128" fill="none" stroke="currentColor" strokeWidth="1.6" />
      {/* Battery V0 */}
      <path d="M 48 34 L 48 76 M 48 86 L 48 128" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <BatteryV x={48} y={81} label={labels?.v0 ?? 'V0'} />
      {/* Switch K */}
      <circle cx="136" cy="34" r="3" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="168" cy="34" r="3" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.5" />
      <line x1="138" y1="32" x2="164" y2="20" stroke="currentColor" strokeWidth="1.6" />
      <text x="152" y="15" textAnchor="middle" fontSize="11" fontFamily={mono} fill="currentColor">K</text>
      {/* Capacitor C */}
      <path d="M 188 34 L 188 76 M 188 86 L 188 128" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <line x1="176" y1="76" x2="200" y2="76" stroke="currentColor" strokeWidth="2.2" />
      <line x1="176" y1="86" x2="200" y2="86" stroke="currentColor" strokeWidth="2.2" />
      <text x="169" y="85" textAnchor="end" fontSize="11" fontFamily={mono} fill="currentColor">{labels?.c ?? 'C'}</text>
      {/* Resistor R */}
      <path d="M 248 34 L 248 59 M 248 103 L 248 128" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <ResistorV x={248} y={59} label={labels?.r ?? 'R'} labelX={-13} />
      {/* Voltmeter Rv */}
      <path d="M 310 34 L 310 68 M 310 94 L 310 128" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <MeterCircle x={310} y={81} symbol="V" />
      <text x="328" y="85" textAnchor="start" fontSize="11" fontFamily={mono} fill="currentColor">{labels?.rv ?? 'Rv'}</text>
    </svg>
  );
}

function CrkBox({
  title,
  jumpers = [],
  labels,
}: {
  title?: string;
  jumpers?: Array<[string, string]>;
  labels?: { v0?: string; c1?: string; c2?: string; r?: string; rv?: string };
}) {
  const pts: Record<string, [number, number]> = {
    a: [92, 134],
    b: [92, 42],
    c: [148, 42],
    d: [148, 134],
    e: [216, 42],
    f: [216, 134],
    g: [284, 42],
    h: [284, 134],
  };

  return (
    <svg viewBox="0 0 386 172" width="386" height="172" role="img" aria-label={title ?? 'Caja CRK con terminales a hasta h'}>
      <rect x="74" y="26" width="228" height="124" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)" strokeWidth="1.2" strokeDasharray="4 3" />
      {/* External source V0 */}
      <path d="M 36 42 L 92 42 M 36 134 L 92 134 M 36 42 L 36 83 M 36 93 L 36 134" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <BatteryV x={36} y={88} label={labels?.v0 ?? 'V0'} labelX={-13} />
      {/* External voltmeter */}
      <path d="M 284 42 L 336 42 L 336 75 M 336 101 L 336 134 L 284 134" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <MeterCircle x={336} y={88} symbol="V" />
      <text x="353" y="92" fontSize="10" fontFamily={mono} fill="currentColor">{labels?.rv ?? 'Rv'}</text>
      {/* Internal K */}
      <circle cx="92" cy="68" r="2.4" fill="currentColor" />
      <circle cx="92" cy="96" r="2.4" fill="currentColor" />
      <line x1="92" y1="42" x2="92" y2="68" stroke="currentColor" strokeWidth="1.5" />
      <line x1="92" y1="96" x2="92" y2="134" stroke="currentColor" strokeWidth="1.5" />
      <line x1="92" y1="68" x2="104" y2="91" stroke="currentColor" strokeWidth="1.6" />
      <text x="108" y="85" fontSize="10" fontFamily={mono} fill="currentColor">K</text>
      {/* C1 between c-d */}
      <path d="M 148 42 L 148 82 M 148 92 L 148 134" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="138" y1="82" x2="158" y2="82" stroke="currentColor" strokeWidth="2.1" />
      <line x1="138" y1="92" x2="158" y2="92" stroke="currentColor" strokeWidth="2.1" />
      <text x="163" y="91" fontSize="10" fontFamily={mono} fill="currentColor">{labels?.c1 ?? 'C1'}</text>
      {/* C2 between e-f */}
      <path d="M 216 42 L 216 82 M 216 92 L 216 134" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="206" y1="82" x2="226" y2="82" stroke="currentColor" strokeWidth="2.1" />
      <line x1="206" y1="92" x2="226" y2="92" stroke="currentColor" strokeWidth="2.1" />
      <text x="231" y="91" fontSize="10" fontFamily={mono} fill="currentColor">{labels?.c2 ?? 'C2'}</text>
      {/* R between g-h */}
      <path d="M 284 42 L 284 66 M 284 110 L 284 134" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <ResistorV x={284} y={66} label={labels?.r ?? 'R'} labelX={-12} />
      {/* Jumper cables drawn in accent */}
      {jumpers.map(([p1, p2], idx) => {
        const a = pts[p1];
        const b = pts[p2];
        if (!a || !b) return null;
        const isDiag = a[0] !== b[0] && a[1] !== b[1];
        const pathD = isDiag
          ? `M ${a[0]} ${a[1]} C ${a[0]} ${(a[1] + b[1]) / 2}, ${b[0]} ${(a[1] + b[1]) / 2}, ${b[0]} ${b[1]}`
          : a[1] === 42
            ? `M ${a[0]} ${a[1]} Q ${(a[0] + b[0]) / 2} ${a[1] - 26} ${b[0]} ${b[1]}`
            : `M ${a[0]} ${a[1]} Q ${(a[0] + b[0]) / 2} ${a[1] + 24} ${b[0]} ${b[1]}`;
        return <path key={idx} d={pathD} fill="none" stroke="var(--accent)" strokeWidth="2.3" strokeLinecap="round" />;
      })}
      {/* Terminal dots and labels */}
      {Object.entries(pts).map(([name, [x, y]]) => (
        <g key={name}>
          <circle cx={x} cy={y} r="3.4" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.5" />
          <text
            x={x}
            y={y < 80 ? y - 9 : y + 15}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fontFamily={mono}
            fill="currentColor"
          >
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}

function LinearPlot({
  title,
  xLabel,
  yLabel,
  xTicks,
  yTicks,
  lines,
  points,
}: {
  title?: string;
  xLabel: string;
  yLabel: string;
  xTicks: number[];
  yTicks: number[];
  lines: Array<{ label?: string; slope: number; intercept: number; dashed?: boolean }>;
  points?: Array<{ x: number; y: number }>;
}) {
  const W = 380;
  const H = 200;
  const padL = 50;
  const padR = 24;
  const padT = 22;
  const padB = 38;
  const xMin = Math.min(...xTicks);
  const xMax = Math.max(...xTicks);
  const yMin = Math.min(...yTicks);
  const yMax = Math.max(...yTicks);
  const sx = (v: number) => padL + ((v - xMin) / (xMax - xMin || 1)) * (W - padL - padR);
  const sy = (v: number) => H - padB - ((v - yMin) / (yMax - yMin || 1)) * (H - padT - padB);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={title ?? `Gráfica ${yLabel} frente a ${xLabel}`}>
      {/* Grid */}
      {xTicks.map((t) => (
        <g key={`x-${t}`}>
          <line x1={sx(t)} y1={padT} x2={sx(t)} y2={H - padB} stroke="var(--border-subtle)" strokeWidth="1" />
          <text x={sx(t)} y={H - padB + 14} textAnchor="middle" fontSize="10" fontFamily={mono} fill="var(--ink-muted)">
            {t}
          </text>
        </g>
      ))}
      {yTicks.map((t) => (
        <g key={`y-${t}`}>
          <line x1={padL} y1={sy(t)} x2={W - padR} y2={sy(t)} stroke="var(--border-subtle)" strokeWidth="1" />
          <text x={padL - 8} y={sy(t) + 3.5} textAnchor="end" fontSize="10" fontFamily={mono} fill="var(--ink-muted)">
            {t}
          </text>
        </g>
      ))}
      {/* Axes */}
      <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="currentColor" strokeWidth="1.4" />
      <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="currentColor" strokeWidth="1.4" />
      {/* Clipped lines */}
      <defs>
        <clipPath id="plot-clip">
          <rect x={padL} y={padT} width={W - padL - padR} height={H - padT - padB} />
        </clipPath>
      </defs>
      <g clipPath="url(#plot-clip)">
        {lines.map((line, i) => {
          const y1 = line.intercept + line.slope * xMin;
          const y2 = line.intercept + line.slope * xMax;
          const lx = xMin + (xMax - xMin) * (0.28 + i * 0.16);
          const ly = line.intercept + line.slope * lx;
          return (
            <g key={i}>
              <line
                x1={sx(xMin)}
                y1={sy(y1)}
                x2={sx(xMax)}
                y2={sy(y2)}
                stroke={i === 0 ? 'var(--accent)' : 'currentColor'}
                strokeWidth={i === 0 ? '2' : '1.5'}
                strokeDasharray={line.dashed ? '4 3' : undefined}
              />
              {line.label && ly >= yMin && ly <= yMax && (
                <text x={sx(lx) + 6} y={sy(ly) - 5} fontSize="10" fontWeight="700" fontFamily={mono} fill="currentColor">
                  {line.label}
                </text>
              )}
            </g>
          );
        })}
        {points?.map((p, i) => (
          <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r="3.2" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.6" />
        ))}
      </g>
      {title && (
        <text x={W / 2 + 12} y="14" textAnchor="middle" fontSize="10.5" fontWeight="600" fontFamily={mono} fill="currentColor">
          {title}
        </text>
      )}
      <text x={(padL + W - padR) / 2} y={H - 6} textAnchor="middle" fontSize="10.5" fontFamily={mono} fill="var(--ink-secondary)">
        {xLabel}
      </text>
      <text
        x="14"
        y={(padT + H - padB) / 2}
        textAnchor="middle"
        fontSize="10.5"
        fontFamily={mono}
        fill="var(--ink-secondary)"
        transform={`rotate(-90 14 ${(padT + H - padB) / 2})`}
      >
        {yLabel}
      </text>
    </svg>
  );
}

function CoilAxis({ labels }: { labels?: { r?: string; x?: string; n?: string; i?: string } }) {
  return (
    <svg viewBox="0 0 240 130" width="240" height="130" role="img" aria-label="Eje de una espira circular">
      {/* Vertical coil edge */}
      <line x1="62" y1="22" x2="62" y2="108" stroke="currentColor" strokeWidth="2.4" />
      {/* Current arrow */}
      <path d="M 62 36 L 62 56 M 57 49 L 62 57 L 67 49" fill="none" stroke="var(--accent)" strokeWidth="1.8" />
      {/* Radius marker */}
      <text x="48" y="46" textAnchor="end" fontSize="11" fontFamily={mono} fill="currentColor">{labels?.r ?? 'R'}</text>
      {/* Axis dashed */}
      <line x1="36" y1="65" x2="210" y2="65" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 3" />
      <path d="M 205 61 L 213 65 L 205 69" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <text x="218" y="69" fontSize="11" fontFamily={mono} fill="currentColor">x</text>
      {/* Point P at distance x */}
      <circle cx="148" cy="65" r="3" fill="var(--accent)" />
      <line x1="62" y1="80" x2="148" y2="80" stroke="var(--ink-muted)" strokeWidth="1" />
      <line x1="62" y1="76" x2="62" y2="84" stroke="var(--ink-muted)" strokeWidth="1" />
      <line x1="148" y1="76" x2="148" y2="84" stroke="var(--ink-muted)" strokeWidth="1" />
      <text x="105" y="94" textAnchor="middle" fontSize="10.5" fontFamily={mono} fill="currentColor">{labels?.x ?? 'x'}</text>
      <text x="62" y="122" textAnchor="middle" fontSize="10.5" fontFamily={mono} fill="var(--ink-secondary)">{labels?.n ?? 'N'}, {labels?.i ?? 'I'}</text>
    </svg>
  );
}

function MagneticTriangle({ labels }: { labels?: { bt?: string; bx?: string; b?: string; theta?: string } }) {
  return (
    <svg viewBox="0 0 190 140" width="190" height="140" role="img" aria-label="Superposición vectorial de Bt y Bx">
      {/* Dashed rectangle */}
      <rect x="46" y="28" width="96" height="82" fill="none" stroke="var(--border-strong)" strokeWidth="1" strokeDasharray="3 3" />
      {/* Bt vertical */}
      <line x1="46" y1="110" x2="46" y2="28" stroke="currentColor" strokeWidth="1.9" />
      <path d="M 41 36 L 46 26 L 51 36" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <text x="34" y="68" textAnchor="end" fontSize="11.5" fontFamily={mono} fill="currentColor">{labels?.bt ?? 'Bt'}</text>
      {/* Bx horizontal */}
      <line x1="46" y1="110" x2="142" y2="110" stroke="currentColor" strokeWidth="1.9" />
      <path d="M 134 105 L 144 110 L 134 115" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <text x="94" y="128" textAnchor="middle" fontSize="11.5" fontFamily={mono} fill="currentColor">{labels?.bx ?? 'Bx'}</text>
      {/* B resultant */}
      <line x1="46" y1="110" x2="142" y2="28" stroke="var(--accent)" strokeWidth="2.1" />
      <path d="M 131 30 L 143 27 L 138 39" fill="none" stroke="var(--accent)" strokeWidth="1.8" />
      <text x="150" y="28" fontSize="11.5" fontWeight="700" fontFamily={mono} fill="var(--accent)">{labels?.b ?? 'B'}</text>
      {/* Angle arc */}
      <path d="M 46 84 A 26 26 0 0 1 65 93" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <text x="58" y="80" fontSize="11" fontFamily={mono} fill="currentColor">{labels?.theta ?? 'θ'}</text>
    </svg>
  );
}

export function DiagramRenderer({ spec }: DiagramRendererProps) {
  switch (spec.kind) {
    case 'voltmeter-incognita':
      return <VoltmeterIncognita labels={spec.labels} />;
    case 'resistor-incognita':
      return <ResistorIncognita labels={spec.labels} />;
    case 'kirchhoff-3branch':
      return <Kirchhoff3Branch labels={spec.labels} />;
    case 'rc-discharge-circuit':
      return <RcDischargeCircuit labels={spec.labels} />;
    case 'crk-box':
      return <CrkBox title={spec.title} jumpers={spec.jumpers} labels={spec.labels} />;
    case 'linear-plot':
      return (
        <LinearPlot
          title={spec.title}
          xLabel={spec.xLabel}
          yLabel={spec.yLabel}
          xTicks={spec.xTicks}
          yTicks={spec.yTicks}
          lines={spec.lines}
          points={spec.points}
        />
      );
    case 'coil-axis':
      return <CoilAxis labels={spec.labels} />;
    case 'magnetic-triangle':
      return <MagneticTriangle labels={spec.labels} />;
    default:
      return null;
  }
}
