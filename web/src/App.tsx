import { useEffect, useState } from 'react';
import { Icon } from './icons';
import { get, readNotices, relTime, resetDemo, update, useStore, type Role, type State } from './store';
import { Btn, Card, Empty, Page, Row, nav, resetRoute, useRoute } from './ui';
import * as F from './screens/faculty';
import * as O from './screens/others';
import * as M from './screens/more';

export const ROLE_INFO: Record<Role, { label: string; blurb: string; icon: string }> = {
  faculty: { label: 'Faculty', blurb: "Today's classes, attendance with absence alerts, AI grade checker before AIMS, make-up classes, posts to students", icon: 'book' },
  chair: { label: 'Department chair', blurb: 'Approve class absences, see grade encoding by faculty, memos with read count, AI memo writer', icon: 'briefcase' },
  student: { label: 'Student', blurb: 'Class changes and posts on your phone, absence count per subject, book a consultation', icon: 'user' },
};
const ROLES = Object.keys(ROLE_INFO) as Role[];

type Tab = { icon: string; label: string; route: string; badge?: (s: State) => number };
const MORE_TAB: Tab = { icon: 'grid', label: 'More', route: 'more' };
const TABS: Record<Role, Tab[]> = {
  faculty: [{ icon: 'home', label: 'Home', route: 'home' }, { icon: 'book', label: 'Classes', route: 'classes' }, { icon: 'file', label: 'Grades', route: 'grades' }, { icon: 'megaphone', label: 'Memos', route: 'memos', badge: (s) => s.memos.filter((m) => !m.acked).length }, MORE_TAB],
  chair: [{ icon: 'home', label: 'Home', route: 'home' }, { icon: 'check', label: 'Approvals', route: 'approvals', badge: (s) => s.absences.filter((a) => a.status === 'pending').length }, { icon: 'users', label: 'Grades', route: 'dept' }, { icon: 'megaphone', label: 'Memos', route: 'memos' }, MORE_TAB],
  student: [{ icon: 'home', label: 'Home', route: 'home' }, { icon: 'calendar', label: 'Classes', route: 'my-classes' }, { icon: 'users', label: 'Consult', route: 'book' }, { icon: 'sparkles', label: 'Ask AI', route: 'assistant' }, MORE_TAB],
};
const DESK: Record<Role, { icon: string; label: string; route: string }[]> = {
  faculty: [{ icon: 'calendar', label: "Can't make it to class", route: 'absence' }, { icon: 'megaphone', label: 'Post to class', route: 'post' }, { icon: 'users', label: 'Consultation', route: 'consult' }, { icon: 'briefcase', label: 'Office requests', route: 'office' }, { icon: 'sparkles', label: 'USLS AI', route: 'assistant' }],
  chair: [{ icon: 'pen', label: 'AI memo writer', route: 'write-memo' }, { icon: 'sparkles', label: 'USLS AI', route: 'assistant' }],
  student: [{ icon: 'external', label: 'Canvas & AIMS', route: 'links' }],
};

export function App() {
  const s = useStore();
  if (!s.role) return <Login />;
  return <Shell s={s} role={s.role} />;
}

function Login() {
  const [pick, setPick] = useState<Role>('faculty');
  const [busy, setBusy] = useState(false);
  const acc = get().accounts[pick];
  const go = () => { setBusy(true); setTimeout(() => { update((d) => { d.role = pick; }); resetRoute('home'); }, 500); };
  return (
    <div className="login">
      <div className="login-hero photo-hero" style={{ backgroundImage: 'url(/img/campus.jpg)' }}>
        <img className="login-wordmark" src="/img/logo-white.svg" alt="University of St. La Salle, Bacolod" width="260" height="104" />
        <h1>USLS Connect</h1>
        <p>For faculty, chairs and students. Classes, attendance, grades and approvals on your phone, alongside AIMS and Canvas.</p>
        <span className="concept-pill">Proposed concept · Interactive demo</span>
      </div>
      <div className="login-card">
        <h2>Choose a demo account</h2>
        <p className="muted">No sign-up needed. Tap a role, then Log in.</p>
        <div className="role-list" role="radiogroup">
          {ROLES.map((r) => (
            <button key={r} role="radio" aria-checked={pick === r} className={`role-opt ${pick === r ? 'on' : ''}`} onClick={() => setPick(r)}>
              <span className="row-ic tone-gold"><Icon name={ROLE_INFO[r].icon} size={20} /></span>
              <span className="row-main"><span className="row-title">{ROLE_INFO[r].label}</span><span className="row-sub">{ROLE_INFO[r].blurb}</span></span>
              <span className="radio" />
            </button>
          ))}
        </div>
        <div className="two">
          <label className="field"><span className="field-label">Username</span><input value={acc.username} readOnly aria-readonly /></label>
          <label className="field"><span className="field-label">Password</span><input type="password" value="demo-only" readOnly aria-readonly /></label>
        </div>
        <Btn full onClick={go} disabled={busy}>{busy ? 'Opening…' : `Log in as ${acc.greet}`}</Btn>
        <p className="fine">Proposed concept by Causing Designs for the University of St. La Salle. Not an official USLS app. Names, classes, grades and policies are sample data. Everything you do stays on this device.</p>
      </div>
    </div>
  );
}

function Shell({ s, role }: { s: State; role: Role }) {
  const route = useRoute();
  const tabs = TABS[role];
  const base = route.split(':')[0]!;
  const isTab = tabs.some((t) => t.route === route);
  const desk = [...DESK[role], { icon: 'book', label: 'Help', route: 'help' }];
  const active = tabs.find((t) => t.route === route)?.route ?? desk.find((t) => t.route === route)?.route ?? tabs.find((t) => t.route.split(':')[0] === base)?.route ?? desk.find((t) => t.route.split(':')[0] === base)?.route ?? (route === 'switch' || route.startsWith('help') ? 'more' : '');
  const unread = s.notices.filter((n) => n.role === role && !n.read).length;
  return (
    <div className={`shell role-${role}`}>
      <header className="topbar">
        <button className="brand" onClick={() => resetRoute('home')} aria-label="USLS Connect home">
          <img className="brand-logo" src="/img/icon-192.png" alt="" width="34" height="34" />
          <span><b>USLS Connect</b><small>{s.accounts[role].title}</small></span>
        </button>
        <button className="icon-btn" onClick={() => nav('notifications')} aria-label={`Alerts, ${unread} unread`}><Icon name="bell" />{unread > 0 && <i className="bell-dot">{unread}</i>}</button>
        <button className="icon-btn" onClick={() => nav('help')} aria-label="Help"><Icon name="book" /></button>
        <M.AccountMenu key={route} />
      </header>
      <div className="demo-strip">Proposed concept · Demo only · sample data</div>
      <main className={`content ${isTab ? '' : 'no-tabs'} ${base === 'home' ? 'home' : ''}`} key={role + route}><Screen role={role} route={route} /></main>
      <nav className="tabbar" aria-label="Main">
        {tabs.map((t) => { const n = t.badge?.(s) ?? 0; return (
          <button key={t.route} className={active === t.route ? 'on' : ''} onClick={() => nav(t.route)}>
            <span className="tab-ic"><Icon name={t.icon} size={22} />{n > 0 && <i className="dot-count">{n}</i>}</span><span>{t.label}</span>
          </button>
        ); })}
        {desk.length > 1 && <span className="desk-only side-label">Shortcuts</span>}
        {desk.filter((t) => !tabs.some((x) => x.route === t.route)).map((t) => <button key={t.route} className={`desk-only ${active === t.route ? 'on' : ''}`} onClick={() => nav(t.route)}><span className="tab-ic"><Icon name={t.icon} size={20} /></span><span>{t.label}</span></button>)}
      </nav>
      <M.Tour />
      {s.toast && <div className="toast" role="status"><Icon name="checkCircle" size={18} />{s.toast}</div>}
    </div>
  );
}

function Screen({ role, route }: { role: Role; route: string }) {
  const [base, arg = ''] = route.split(/:(.*)/s) as [string, string?];
  const common: Record<string, () => React.ReactNode> = { notifications: () => <Notifications />, more: () => <M.More />, help: () => <M.Help tab={arg} />, switch: () => <M.Switch /> };
  const all: Record<string, () => React.ReactNode> = { assistant: () => <O.Assistant />, memos: () => <O.Memos /> };
  const byRole: Record<Role, Record<string, () => React.ReactNode>> = {
    faculty: { ...all, home: () => <F.FacultyHome />, classes: () => <F.Classes />, class: () => <F.ClassView id={arg} />, attend: () => <F.Attendance id={arg} />, grades: () => arg ? <F.GradeCheck id={arg} /> : <F.Grades />, absence: () => <F.FileAbsence />, post: () => <F.PostClass id={arg} />, consult: () => <F.Consult />, office: () => <F.Office /> },
    chair: { ...all, home: () => <O.ChairHome />, approvals: () => <O.Approvals />, dept: () => <O.Dept />, 'write-memo': () => <O.WriteMemo /> },
    student: { ...all, home: () => <O.StudentHome />, 'my-classes': () => <O.MyClasses />, book: () => <O.Book />, links: () => <O.Links /> },
  };
  const f = byRole[role][route] ?? byRole[role][base] ?? common[base];
  return f ? <>{f()}</> : <Page title="Not available"><Empty title="This page isn't part of this role" sub="Switch role from the account menu." /></Page>;
}

function Notifications() {
  const s = useStore(); const role = s.role!;
  const list = s.notices.filter((n) => n.role === role);
  useEffect(() => { const t = setTimeout(() => readNotices(role), 1200); return () => clearTimeout(t); }, [role]);
  return (
    <Page title="Alerts" sub="Updates for your role">
      <Card className="list">
        {list.length === 0 && <Empty icon="bell" title="No alerts yet" />}
        {list.map((n) => <Row key={n.id} icon="bell" tone={n.read ? 'gray' : 'gold'} title={n.title} sub={`${n.body} · ${relTime(n.at)}`} onClick={n.go ? () => nav(n.go!) : undefined} />)}
      </Card>
      <button className="link-btn center-block" onClick={() => { resetDemo(); resetRoute('home'); }}>Reset demo data</button>
    </Page>
  );
}
