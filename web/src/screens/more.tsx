import { useState } from 'react';
import { Icon } from '../icons';
import { resetDemo, update, useStore, type Role } from '../store';
import { Avatar, Btn, Card, Page, Row, Section, Sheet, nav, resetRoute } from '../ui';

type Item = { icon: string; label: string; route: string; tone?: string };
const MORE: Record<Role, Item[]> = {
  faculty: [{ icon: 'calendar', label: "Can't make it to class", route: 'absence', tone: 'amber' }, { icon: 'megaphone', label: 'Post to class', route: 'post', tone: 'green' }, { icon: 'users', label: 'Consultation', route: 'consult', tone: 'blue' }, { icon: 'briefcase', label: 'Office requests', route: 'office', tone: 'purple' }, { icon: 'sparkles', label: 'USLS AI', route: 'assistant', tone: 'green' }, { icon: 'bell', label: 'Alerts', route: 'notifications', tone: 'gold' }],
  chair: [{ icon: 'pen', label: 'AI memo writer', route: 'write-memo', tone: 'green' }, { icon: 'sparkles', label: 'USLS AI', route: 'assistant', tone: 'purple' }, { icon: 'bell', label: 'Alerts', route: 'notifications', tone: 'gold' }],
  student: [{ icon: 'external', label: 'Canvas & AIMS', route: 'links', tone: 'blue' }, { icon: 'users', label: 'Consultation', route: 'book', tone: 'green' }, { icon: 'bell', label: 'Alerts', route: 'notifications', tone: 'gold' }],
};
export const ROLE_LABEL: Record<Role, string> = { faculty: 'Faculty', chair: 'Department chair', student: 'Student' };

const logout = () => { update((d) => { d.role = null; }); resetRoute('home'); };
export function More() {
  const s = useStore();
  const role = s.role!, acc = s.accounts[role];
  return (
    <div className="page-body">
      <Card className="more-me"><Avatar name={acc.name} size={52} /><div><b>{acc.name}</b><span>{acc.title}</span></div></Card>
      <Section title="More">
        <div className="more-grid">{MORE[role].map((i) => <button key={i.label} className="more-item" onClick={() => nav(i.route)}><span className={`tile-ic tone-${i.tone ?? 'gold'}`}><Icon name={i.icon} size={22} /></span><span>{i.label}</span></button>)}</div>
      </Section>
      <Section title="Help and account">
        <Card className="list">
          <Row icon="book" tone="gold" title="Help & how-to" sub="Step-by-step for your role" onClick={() => nav('help')} />
          <Row icon="phone" tone="green" title="Install the app" sub="Add it to your phone's home screen or your PC" onClick={() => nav('help:install')} />
          <Row icon="swap" tone="purple" title="Switch demo role" sub="See the faculty, chair or student side" onClick={() => nav('switch')} />
          <Row icon="refresh" tone="gray" title="Reset demo data" sub="Puts back the sample data" onClick={() => { resetDemo(); resetRoute('home'); }} />
          <Row icon="logout" tone="red" title="Log out" chevron={false} onClick={logout} />
        </Card>
      </Section>
    </div>
  );
}

export function Switch() {
  const s = useStore();
  return (
    <Page title="Switch demo role" sub="Each role sees a different part of the app">
      <Card className="list">{(Object.keys(ROLE_LABEL) as Role[]).map((r) => <Row key={r} icon={r === s.role ? 'checkCircle' : 'user'} tone={r === s.role ? 'green' : 'gold'} title={ROLE_LABEL[r]} sub={s.accounts[r].name} onClick={() => { update((d) => { d.role = r; }); resetRoute('home'); }} />)}</Card>
      <p className="fine">Try this: as Faculty, tap "Can't make it to class" and pick a make-up time. Switch to Department chair and approve it. Then as Student, see the class change on your phone.</p>
    </Page>
  );
}

const HOWTO: Record<Role, [string, string][]> = {
  faculty: [['Attendance', 'Everyone starts as present. Tap names to mark absent or late. The app shows who is near the absence limit.'], ['Grades', 'Before encoding in AIMS, AI checks for blanks, typos and big drops. Fix them in the app, then export a clean file.'], ["Can't make it to class", 'Choose make-up, online or a substitute. AI suggests times when the section and a room are free. Your chair approves and students are told.'], ['Post to class', 'Type quick notes. AI writes the announcement and it reaches every student, with a read count.']],
  chair: [['Approvals', 'Class absences arrive with the make-up plan. Approve and the students are told right away.'], ['Grade tracker', 'See which faculty are done encoding, and send a friendly reminder.'], ['Memos', 'Write from short notes and see who has acknowledged.']],
  student: [['Class changes', 'Cancelled classes, room changes and posts from your teachers show on your phone.'], ['Absences', 'See how many absences you have per class, before you reach the limit.'], ['Consultation', 'Book a slot with your teacher instead of waiting outside the faculty room.']],
};
export function Help({ tab }: { tab?: string }) {
  const s = useStore(); const role = s.role!;
  return (
    <Page title="Help & how-to" sub={ROLE_LABEL[role]}>
      {tab !== 'install' && <Card className="list">{HOWTO[role].map(([t, d], i) => <Row key={t} lead={<span className="step-n">{i + 1}</span>} title={t} sub={d} chevron={false} />)}</Card>}
      <Section title="Install the app">
        <Card className="list">
          <Row icon="phone" tone="green" title="Android (Chrome)" sub="Tap ⋮ at the top right, then Add to Home screen" chevron={false} />
          <Row icon="phone" tone="gold" title="iPhone (Safari)" sub="Tap the Share button, then Add to Home Screen" chevron={false} />
          <Row icon="grid" tone="gray" title="PC (Chrome or Edge)" sub="Open the link, then the install icon in the address bar" chevron={false} />
        </Card>
      </Section>
      <p className="fine">Proposed concept by Causing Designs for the University of St. La Salle. Sample data only.</p>
    </Page>
  );
}

const TIPS: Record<Role, string[]> = {
  faculty: ['Take attendance in a few taps.', 'Check grades with AI before AIMS.', 'File a make-up class: your chair and students are told.'],
  chair: ['Approve class absences.', 'See grade encoding by faculty.', 'Write a memo from short notes.'],
  student: ['See class changes and posts.', 'Check your absences per class.', 'Book a consultation.'],
};
export function Tour() {
  const s = useStore(); const role = s.role!;
  const [, force] = useState(0);
  if (s.tour.includes(role)) return null;
  const done = () => { update((d) => { d.tour = [...d.tour, role]; }); force(1); };
  return (
    <Sheet open onClose={done} title="Welcome to USLS Connect">
      <p className="muted" style={{ marginTop: 0 }}>A few things to try as <b>{ROLE_LABEL[role]}</b>:</p>
      <ol className="tips">{TIPS[role].map((t) => <li key={t}>{t}</li>)}</ol>
      <Btn full onClick={done}>Start exploring</Btn>
    </Sheet>
  );
}

export function AccountMenu() {
  const s = useStore(); const role = s.role!, acc = s.accounts[role];
  const [open, setOpen] = useState(false);
  const go = (r: string) => { setOpen(false); nav(r); };
  return (
    <div className="pm">
      <button className={`top-avatar ${open ? 'on' : ''}`} onClick={() => setOpen(!open)} aria-label="Account menu" aria-haspopup="menu" aria-expanded={open}><Avatar name={acc.name} size={32} /></button>
      {open && <>
        <div className="pm-scrim" onClick={() => setOpen(false)} />
        <div className="pm-menu" role="menu">
          <div className="pm-head"><Avatar name={acc.name} size={40} /><div><b>{acc.name}</b><span>{acc.title}</span></div></div>
          <button role="menuitem" onClick={() => go('help')}><Icon name="book" size={18} />Help & how-to</button>
          <button role="menuitem" onClick={() => go('switch')}><Icon name="swap" size={18} />Switch demo role</button>
          <button role="menuitem" onClick={() => go('help:install')}><Icon name="phone" size={18} />Install the app</button>
          <button role="menuitem" className="danger" onClick={() => { setOpen(false); logout(); }}><Icon name="logout" size={18} />Log out</button>
        </div>
      </>}
    </div>
  );
}
