import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Icon } from './icons';
import { avatarUri, initialsUri } from './avatar';

// ---------- hash router (phone back button works) ----------
function readHash() { return decodeURIComponent(location.hash.replace(/^#\/?/, '')) || 'home'; }
export function useRoute() {
  return useSyncExternalStore((l) => { window.addEventListener('hashchange', l); return () => window.removeEventListener('hashchange', l); }, readHash);
}
let depth = 0; // in-app pages pushed since the last reset, so Back never leaves the app
export function nav(route: string) {
  if (readHash() === route) return;
  depth++;
  location.hash = '/' + route;
  window.scrollTo(0, 0);
}
export function back(fallback = 'home') {
  if (depth > 0) { depth--; history.back(); }
  else resetRoute(fallback);
}
export function resetRoute(route = 'home') { depth = 0; history.replaceState(null, '', '#/' + route); window.dispatchEvent(new HashChangeEvent('hashchange')); window.scrollTo(0, 0); }

// ---------- building blocks ----------
export function Page({ title, children, action, sub }: { title: string; sub?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="page">
      <div className="subbar">
        <button className="icon-btn" onClick={() => back()} aria-label="Back"><Icon name="left" /></button>
        <div className="subbar-title"><div>{title}</div>{sub && <small>{sub}</small>}</div>
        <div className="subbar-action">{action}</div>
      </div>
      <div className="page-body">{children}</div>
    </div>
  );
}

export function Section({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="section">
      {title && <div className="section-head"><h3>{title}</h3>{action}</div>}
      {children}
    </section>
  );
}

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return onClick
    ? <button className={`card card-btn ${className}`} onClick={onClick}>{children}</button>
    : <div className={`card ${className}`}>{children}</div>;
}

export function Row({ icon, lead, tone = 'blue', title, sub, right, onClick, chevron = true }: {
  icon?: string; lead?: ReactNode; tone?: string; title: ReactNode; sub?: ReactNode; right?: ReactNode; onClick?: () => void; chevron?: boolean;
}) {
  const inner = (
    <>
      {lead && <span className="row-lead">{lead}</span>}
      {icon && <span className={`row-ic tone-${tone}`}><Icon name={icon} size={20} /></span>}
      <span className="row-main"><span className="row-title">{title}</span>{sub && <span className="row-sub">{sub}</span>}</span>
      {right}
      {onClick && chevron && <Icon name="right" size={18} className="row-chev" />}
    </>
  );
  return onClick ? <button className="row" onClick={onClick}>{inner}</button> : <div className="row">{inner}</div>;
}

export function Badge({ tone, children }: { tone: 'green' | 'amber' | 'red' | 'blue' | 'gray' | 'purple'; children: ReactNode }) {
  return <span className={`badge b-${tone}`}>{children}</span>;
}

export function Btn({ children, kind = 'primary', onClick, disabled, icon, full, type = 'button' }: {
  children: ReactNode; kind?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'red'; onClick?: () => void; disabled?: boolean; icon?: string; full?: boolean; type?: 'button' | 'submit';
}) {
  return (
    <button type={type} className={`btn btn-${kind} ${full ? 'btn-full' : ''}`} onClick={onClick} disabled={disabled}>
      {icon && <Icon name={icon} size={18} />}{children}
    </button>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="field"><span className="field-label">{label}</span>{children}{hint && <span className="field-hint">{hint}</span>}</label>;
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Avatar({ name, photo, size = 44 }: { name: string; photo?: string; size?: number; gender?: 'm' | 'f' }) {
  return <img className="avatar" src={photo || avatarUri(name, size)} alt="" width={size} height={size} loading="lazy" style={{ width: size, height: size }}
    onError={(e) => { const i = e.currentTarget; if (!i.dataset.fb) { i.dataset.fb = '1'; i.src = initialsUri(name); } }} />;
}

export function Stat({ n, label, tone = 'blue', onClick }: { n: ReactNode; label: string; tone?: string; onClick?: () => void }) {
  const C = onClick ? 'button' : 'div';
  return <C className={`stat tone-${tone}`} onClick={onClick}><b>{n}</b><span>{label}</span></C>;
}

export function Tile({ icon, label, tone = 'blue', onClick, badge }: { icon: string; label: string; tone?: string; onClick: () => void; badge?: number }) {
  return (
    <button className="tile" onClick={onClick}>
      <span className={`tile-ic tone-${tone}`}><Icon name={icon} size={24} />{badge ? <i className="dot-count">{badge}</i> : null}</span>
      <span>{label}</span>
    </button>
  );
}

export function Empty({ icon = 'inbox', title, sub }: { icon?: string; title: string; sub?: string }) {
  return <div className="empty"><Icon name={icon} size={34} stroke={1.6} /><b>{title}</b>{sub && <span>{sub}</span>}</div>;
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head"><b>{title}</b><button className="icon-btn dark" onClick={onClose} aria-label="Close"><Icon name="x" /></button></div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function DemoAI() { return <span className="demo-ai"><Icon name="sparkles" size={13} />AI Demo Mode · sample output</span>; }

export function Timeline({ items }: { items: { at: string; by: string; text: string }[] }) {
  return (
    <ol className="timeline">
      {items.map((h, i) => (
        <li key={i}><i /><div><b>{h.text}</b><span>{h.by} · {new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(h.at))}</span></div></li>
      ))}
    </ol>
  );
}

export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="steps">
      {steps.map((s, i) => <li key={s} className={i < current ? 'done' : i === current ? 'now' : ''}><i>{i < current ? <Icon name="check" size={12} stroke={3} /> : i + 1}</i><span>{s}</span></li>)}
    </ol>
  );
}

export function useDelay(ms: number, dep: unknown) {
  const [done, setDone] = useState(false);
  useEffect(() => { setDone(false); const t = setTimeout(() => setDone(true), ms); return () => clearTimeout(t); }, [ms, dep]);
  return done;
}
