import { useState, type ReactNode } from 'react';
import { Icon } from '../icons';
import { useStore } from '../store';

function greet() { const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', hour12: false }).format(new Date())) % 24; return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }
const EYEBROW: Record<string, string> = { faculty: 'USLS · Faculty', chair: 'USLS · Department chair', student: 'USLS · Student' };
/** Photo hero with a navy overlay: eyebrow, greeting, one sub line. */
export function Hello({ sub }: { sub?: string }) {
  const s = useStore(); const a = s.accounts[s.role!];
  return (
    <div className="hello hello-photo" style={{ backgroundImage: 'url(/img/campus.jpg)' }}>
      <div>
        <span className="hello-eyebrow">{EYEBROW[s.role!]}</span>
        <b>{greet()}, {a.greet}</b>
        <small>{sub ?? a.title}</small>
      </div>
    </div>
  );
}

/** One labelled progress bar. */
export function Progress({ label, done, total, note, unit = '', tone }: { label: string; done: number; total: number; note?: string; unit?: string; tone?: 'red' | 'amber' }) {
  const p = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return (
    <div className={`prog ${tone ? 'prog-' + tone : ''}`}>
      <span className="prog-top"><b>{label}</b><span>{note ?? `${done}/${total} ${unit}`}</span></span>
      <span className="prog-bar" role="img" aria-label={`${label}: ${note ?? `${done} of ${total}`}`}><i style={{ width: p + '%' }} /></span>
    </div>
  );
}

/** One-hue bar chart with hover/tap values. Bars marked `alt` use the accent (e.g. a flagged night). */
export function Bars({ data, label, fmt = (v) => String(v), min = 0, compare }: { data: { label: string; v: number; now?: boolean; alt?: boolean }[]; label: string; fmt?: (v: number) => string; min?: number; compare?: number[] }) {
  const max = Math.max(...data.map((d) => d.v), ...(compare ?? []), min + 1);
  const [hi, setHi] = useState<number | null>(null);
  return (
    <div className={`daybars ${data.length > 9 ? 'dense' : ''}`} role="img" aria-label={label + ': ' + data.map((d) => `${d.label} ${fmt(d.v)}`).join(', ')} onMouseLeave={() => setHi(null)}>
      {data.map((d, i) => (
        <div key={d.label + i} className={`daybar ${d.now ? 'today' : ''} ${d.alt ? 'alt' : ''} ${hi === i ? 'hi' : ''} ${i === data.length - 1 ? 'last' : ''}`} onMouseEnter={() => setHi(i)} onClick={() => setHi(hi === i ? null : i)}>
          <span className="daybar-v">{fmt(d.v)}</span>
          <span className="daybar-col">
            {compare && <b className="daybar-cmp" style={{ height: Math.max(2, ((compare[i]! - min) / (max - min)) * 100) + '%' }} />}
            <i style={{ height: Math.max(3, ((d.v - min) / (max - min)) * 100) + '%' }} />
          </span>
          <span className="daybar-l">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Horizontal bars, label left, value right. */
export function HBars({ rows, fmt = (v) => String(v) }: { rows: { label: string; v: number; sub?: string; alt?: boolean }[]; fmt?: (v: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <div className="hbars">
      {rows.map((r) => (
        <div key={r.label} className={`hbar ${r.alt ? 'alt' : ''}`}>
          <span className="hbar-top"><b>{r.label}</b><span>{fmt(r.v)}{r.sub ? <small> · {r.sub}</small> : null}</span></span>
          <span className="hbar-track"><i style={{ width: Math.max(2, (r.v / max) * 100) + '%' }} /></span>
        </div>
      ))}
    </div>
  );
}

/** A 100% stacked bar with a legend (parts of a whole, max 4 parts + Other). */
export function Split({ parts, fmt }: { parts: { label: string; v: number }[]; fmt: (v: number) => string }) {
  const sum = parts.reduce((n, p) => n + p.v, 0) || 1;
  return (
    <div className="split">
      <div className="split-bar" role="img" aria-label={parts.map((p) => `${p.label} ${Math.round((p.v / sum) * 100)}%`).join(', ')}>
        {parts.map((p, i) => <i key={p.label} className={`c${i}`} style={{ width: (p.v / sum) * 100 + '%' }} title={`${p.label} ${fmt(p.v)}`} />)}
      </div>
      <div className="split-legend">{parts.map((p, i) => <span key={p.label}><i className={`c${i}`} />{p.label} <b>{Math.round((p.v / sum) * 100)}%</b> <small>{fmt(p.v)}</small></span>)}</div>
    </div>
  );
}

/** Small line chart with a limit line (e.g. freezer temperature vs −12°C). */
export function Line({ pts, limit, label, unit = '' }: { pts: { label: string; v: number }[]; limit?: number; label: string; unit?: string }) {
  const W = 320, H = 110, P = 18;
  const vals = pts.map((p) => p.v).concat(limit ?? []);
  const lo = Math.min(...vals) - 1, hi = Math.max(...vals) + 1;
  const x = (i: number) => P + (i * (W - P * 2)) / Math.max(1, pts.length - 1), y = (v: number) => 8 + ((hi - v) / (hi - lo)) * (H - 26);
  const [sel, setSel] = useState<number | null>(null);
  return (
    <div className="linechart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label + ': ' + pts.map((p) => `${p.label} ${p.v}${unit}`).join(', ')} onMouseLeave={() => setSel(null)}>
        {limit !== undefined && <><line x1={P} x2={W - P} y1={y(limit)} y2={y(limit)} className="lc-limit" /><text x={W - P} y={y(limit) - 4} textAnchor="end" className="lc-lt">limit {limit}{unit}</text></>}
        <polyline points={pts.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')} className="lc-line" />
        {pts.map((p, i) => <g key={i} onMouseEnter={() => setSel(i)} onClick={() => setSel(i)}>
          <rect x={x(i) - 8} y={0} width={16} height={H} fill="transparent" />
          <circle cx={x(i)} cy={y(p.v)} r={sel === i ? 5 : 3.5} className={limit !== undefined && p.v > limit ? 'lc-bad' : 'lc-dot'} />
        </g>)}
        {[0, pts.length - 1].map((i) => <text key={i} x={x(i)} y={H - 4} textAnchor={i ? 'end' : 'start'} className="lc-xl">{pts[i]?.label}</text>)}
      </svg>
      <div className="lc-read">{sel !== null ? <><b>{pts[sel]!.v}{unit}</b> · {pts[sel]!.label}</> : <span className="muted">Tap a point to see the reading</span>}</div>
    </div>
  );
}

/** KPI with change vs last period. good = whether up is good. */
export function Kpi({ n, label, delta, good = 'up', unit = '', vs = 'vs last week', onClick }: { n: string; label: string; delta?: number; good?: 'up' | 'down'; unit?: string; vs?: string; onClick?: () => void }) {
  const better = delta === undefined || Math.abs(delta) < 0.05 ? null : (delta > 0) === (good === 'up');
  const C = onClick ? 'button' : 'div';
  return (
    <C className="kpi" onClick={onClick}>
      <b>{n}</b><span>{label}</span>
      {delta !== undefined && <small className={better === null ? '' : better ? 'up' : 'down'}>{delta > 0.05 ? '▲' : delta < -0.05 ? '▼' : '•'} {Math.abs(Math.round(delta * 10) / 10)}{unit} {vs}</small>}
    </C>
  );
}

export function ChartCard({ title, note, children, action }: { title: string; note?: string; children: ReactNode; action?: ReactNode }) {
  return <div className="card chart-card"><div className="chart-head"><b className="chart-title">{title}</b>{note && <span className="chart-note">{note}</span>}{action}</div>{children}</div>;
}

export function AiCard({ title, children, icon = 'sparkles' }: { title: string; children: ReactNode; icon?: string }) {
  return <div className="card ai-card"><div className="ai-head"><Icon name={icon} size={18} /><b>{title}</b></div><span className="demo-ai"><Icon name="sparkles" size={13} />AI Demo Mode · sample output</span>{children}</div>;
}

export function Pill({ icon, children, tone = 'gray' }: { icon?: string; children: ReactNode; tone?: string }) {
  return <span className={`pill tone-${tone}`}>{icon && <Icon name={icon} size={13} />}{children}</span>;
}

export function copy(text: string) { void navigator.clipboard?.writeText(text).catch(() => {}); }
