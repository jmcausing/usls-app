// Department chair, student, and shared screens (memos, AI assistant).
import { useState } from 'react';
import { Icon } from '../icons';
import {
  GRADE_DUE, ME_STUDENT, ackMemo, atRisk, bookSlot, decideAbsence, fmtDate, klass, limitOf, publishMemo, relTime, rosterOf, t12, todays, useStore, type State,
} from '../store';
import { Badge, Btn, Card, Empty, Field, Page, Row, Section, Tile, nav, useDelay } from '../ui';
import { AiCard, HBars, Hello, Kpi, Progress, copy } from './common';

// ---------- chair ----------
export function ChairHome() {
  const s = useStore(); const pend = s.absences.filter((a) => a.status === 'pending');
  const enc = s.peers.reduce((a, p) => a + p.encoded, 0), tot = s.peers.reduce((a, p) => a + p.classes, 0);
  const late = s.peers.filter((p) => p.encoded === 0); const memo = s.memos.find((m) => m.from === 'Office of the VCA');
  const risk = s.classes.reduce((a, k) => a + atRisk(s, k.id).length, 0);
  return (
    <div className="page-body">
      <Hello sub={`Management Department · ${s.peers.length} faculty`} />
      <div className="kpis">
        <Kpi n={String(pend.length)} label="Class absences to approve" onClick={() => nav('approvals')} />
        <Kpi n={`${Math.round((enc / tot) * 100)}%`} label={`Grades ready · due ${fmtDate(GRADE_DUE)}`} onClick={() => nav('dept')} />
        <Kpi n={String(risk)} label="Students near absence limit" />
        <Kpi n={memo ? `${memo.acks}/${memo.total}` : '—'} label="Read the VCA grade memo" onClick={() => nav('memos')} />
      </div>
      <AiCard title="AI brief for today">
        <ul className="brief">
          {pend[0] && <li><b>{pend.length} class absence{pend.length > 1 ? 's' : ''}</b> waiting. Each already has a make-up or online plan.</li>}
          {late.length > 0 && <li><b>{late.map((p) => p.name).join(', ')}</b> hasn't started grade encoding. Due in 4 days.</li>}
          <li><b>{risk} students</b> in the department are 2 absences or less from being dropped.</li>
        </ul>
        <div className="btn-pair"><Btn icon="check" onClick={() => nav('approvals')}>Approvals</Btn><Btn kind="secondary" icon="send" onClick={() => nav('dept')}>Grade tracker</Btn></div>
      </AiCard>
      <div className="tiles">
        <Tile icon="megaphone" tone="green" label="AI memo writer" onClick={() => nav('write-memo')} />
        <Tile icon="file" tone="blue" label="Memos & read count" onClick={() => nav('memos')} />
        <Tile icon="sparkles" tone="purple" label="Ask USLS AI" onClick={() => nav('assistant')} />
        <Tile icon="users" tone="amber" label="Grade tracker" onClick={() => nav('dept')} />
      </div>
    </div>
  );
}

export function Approvals() {
  const s = useStore(); const list = [...s.absences].sort((a) => (a.status === 'pending' ? -1 : 1));
  return (
    <Page title="Class absences" sub="Approve, and students are told right away">
      {list.map((a) => { const k = klass(s, a.classId); return (
        <Card key={a.id}>
          <div className="section-head"><h3>{k.code} · {k.section}</h3><Badge tone={a.status === 'approved' ? 'green' : a.status === 'returned' ? 'red' : 'amber'}>{a.status === 'pending' ? 'To approve' : a.status === 'approved' ? 'Approved' : 'Returned'}</Badge></div>
          <p style={{ margin: '0 0 4px' }}><b>{s.accounts.faculty.name}</b> · {fmtDate(a.date, { weekday: 'short', month: 'short', day: 'numeric' })} · {a.reason}</p>
          <p className="muted" style={{ margin: '0 0 8px' }}>{a.plan}: {a.detail}</p>
          {a.status === 'pending' && <div className="btn-pair"><Btn kind="secondary" onClick={() => decideAbsence(a.id, false)}>Return</Btn><Btn icon="check" onClick={() => decideAbsence(a.id, true)}>Approve · tell students</Btn></div>}
        </Card>
      ); })}
      {!list.length && <Card><Empty icon="checkCircle" title="Nothing to approve" /></Card>}
    </Page>
  );
}

export function Dept() {
  const s = useStore(); const [sent, setSent] = useState(false); const late = s.peers.filter((p) => p.encoded < p.classes);
  return (
    <Page title="Grade encoding tracker" sub={`Management Department · due ${fmtDate(GRADE_DUE, { month: 'long', day: 'numeric' })}`}>
      <Card><HBars rows={s.peers.map((p) => ({ label: p.name.replace('Prof. ', ''), v: p.encoded, sub: `${p.encoded} of ${p.classes} classes`, alt: p.encoded < p.classes }))} fmt={(v) => String(v)} /></Card>
      <AiCard title={`Friendly reminder to ${late.length} faculty`}>
        <p style={{ margin: '0 0 10px' }}>Good day! A reminder that final grades are due in AIMS on {fmtDate(GRADE_DUE, { month: 'long', day: 'numeric' })}. The app's grade checker can find blanks and typos in a minute. Thank you for your hard work this semester!</p>
        <Btn full icon="send" disabled={sent} onClick={() => setSent(true)}>{sent ? 'Sent to their phones' : 'Send to those not done'}</Btn>
      </AiCard>
      <p className="fine">Today chairs usually check AIMS one faculty at a time, or ask in a group chat. This shows the whole department at a glance.</p>
    </Page>
  );
}

export function WriteMemo() {
  const [notes, setNotes] = useState('dept meeting fri 3pm AVR 2, agenda: AUN-QA evidence, grade encoding, christmas party'); const [out, setOut] = useState<{ t: string; b: string } | null>(null); const [busy, setBusy] = useState(false);
  const write = () => { setBusy(true); setTimeout(() => { const n = notes.trim(); const meet = /meet/i.test(n);
    setOut({ t: meet ? 'Department meeting' : 'Department advisory', b: `Dear colleagues,\n\n${meet ? 'You are invited to a department meeting. Details: ' : 'Please be advised: '}${n.replace(/^./, (c) => c.toUpperCase())}.\n\nKindly acknowledge this memo in the app. Thank you.\n\nDr. Lea Villanueva\nChair, Management Department` }); setBusy(false); }, 900); };
  return (
    <Page title="AI memo writer" sub="Short notes in, a proper memo out">
      <Card><Field label="Your notes"><textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field><Btn full icon="sparkles" disabled={!notes.trim() || busy} onClick={write}>{busy ? 'Writing…' : 'Write the memo'}</Btn></Card>
      {out && <AiCard title={out.t}><p style={{ whiteSpace: 'pre-wrap', margin: '0 0 10px' }}>{out.b}</p><div className="btn-pair"><Btn kind="secondary" onClick={() => copy(out.b)}>Copy</Btn><Btn icon="send" onClick={() => { publishMemo(out.t, out.b.split('\n\n').slice(1, -2).join(' ')); nav('memos'); }}>Send to department</Btn></div></AiCard>}
    </Page>
  );
}

// ---------- shared ----------
export function Memos() {
  const s = useStore(); const fac = s.role === 'faculty';
  return (
    <Page title="Memos" sub="From the VCA, deans, HR and your department">
      {s.memos.map((m) => (
        <Card key={m.id}>
          <div className="section-head"><h3>{m.title}</h3>{m.acked && fac ? <Badge tone="green">Acknowledged</Badge> : m.due ? <Badge tone="amber">Due {fmtDate(m.due)}</Badge> : null}</div>
          <p className="muted small" style={{ margin: '0 0 6px' }}>{m.from} · {relTime(m.at)}</p>
          <p style={{ margin: '0 0 8px' }}>{m.body}</p>
          {fac && !m.acked && <Btn kind="secondary" icon="check" onClick={() => ackMemo(m.id)}>Acknowledge</Btn>}
          {s.role === 'chair' && <Progress label="Acknowledged" done={m.acks} total={m.total} note={`${m.acks} of ${m.total}`} />}
        </Card>
      ))}
    </Page>
  );
}

function answer(q: string, s: State): string {
  const t = q.toLowerCase();
  if (/absen|drop|limit/.test(t)) return s.role === 'student' ? 'Under the sample rule, missing more than 20% of class meetings can get you dropped. That\'s 10 absences for a MWF class. Your counts are under My classes.' : 'Sample rule: more than 20% of meetings (10 for MWF, 7 for TTh) can mean a drop. The app warns students and shows you who is close, per class.';
  if (/grade|aims|inc|encod/.test(t)) return s.role === 'student' ? 'Final grades appear in AIMS after your teachers encode them. For a grade concern, book a consultation with your teacher in the app.' : `Final grades are due in AIMS on ${fmtDate(GRADE_DUE, { month: 'long', day: 'numeric' })}. Run the grade checker first: it finds blanks, typos and big drops. INC grades need a completion form.`;
  if (/leave|sick|vacation/.test(t)) return 'File leave under Office requests, at least 3 days ahead except for sick leave. If you miss a class, also use "Can\'t make it to class" so your chair and students know. (Sample policy.)';
  if (/make.?up|substitut|cancel/.test(t)) return 'Use "Can\'t make it to class". AI suggests make-up times when the section and a room are both free. Once the chair approves, students are notified.';
  if (/canvas|lms|interactive/.test(t)) return 'Canvas (La Salle Interactive) stays your LMS for modules and submissions. This app adds quick phone access: class posts, attendance, grade checks and approvals.';
  if (/consult/.test(t)) return s.role === 'student' ? 'Go to Consultation and pick an open slot. Your teacher is notified right away.' : 'Open your consultation hours under Consultation. Students book a slot from their phones.';
  if (/aun|qa|syllab|accredit/.test(t)) return 'AUN-QA needs updated OBE syllabi and evidence per course. The QA Office memo lists what to upload. (In the full app, this links to the department folder.)';
  return 'Ask me about absences and the drop limit, grades and AIMS, leave, make-up classes, Canvas, consultation, or AUN-QA. In the full app I answer from the USLS faculty and student manuals.';
}
const CHIPS: Record<string, string[]> = { faculty: ['When are grades due?', 'How do I file a make-up class?', 'Absence limit?'], chair: ['Grades due?', 'AUN-QA syllabus?'], student: ['How many absences before I get dropped?', 'How do I book a consultation?', 'When do grades come out?'] };
export function Assistant() {
  const s = useStore(); const role = s.role!;
  const [msgs, setMsgs] = useState<{ me?: boolean; text: string }[]>([{ text: `Hi ${s.accounts[role].greet}! I'm the USLS assistant. Ask me anything about classes, grades or policies.` }]);
  const [q, setQ] = useState(''); const [busy, setBusy] = useState(false);
  const ask = (text: string) => { if (!text.trim() || busy) return; setMsgs((m) => [...m, { me: true, text }]); setQ(''); setBusy(true); setTimeout(() => { setMsgs((m) => [...m, { text: answer(text, s) }]); setBusy(false); }, 700); };
  return (
    <Page title="USLS AI" sub="AI Demo Mode · sample output">
      <div className="chips ask-chips">{CHIPS[role]!.map((c) => <button key={c} className="chip" onClick={() => ask(c)}>{c}</button>)}</div>
      <div className="chat">{msgs.map((m, i) => <div key={i} className={`bubble ${m.me ? 'me' : ''}`}>{m.text}</div>)}{busy && <div className="bubble">…</div>}</div>
      <form className="chat-bar" onSubmit={(e) => { e.preventDefault(); ask(q); }}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask anything…" aria-label="Question" /><button className="send" disabled={!q.trim() || busy} aria-label="Send"><Icon name="send" size={18} /></button></form>
    </Page>
  );
}

// ---------- student ----------
const myClasses = (s: State) => s.classes.filter((k) => rosterOf(s, k.id).some((st) => st.id === ME_STUDENT));
export function StudentHome() {
  const s = useStore(); const me = s.students.find((x) => x.id === ME_STUDENT)!; const today = todays(s).filter((k) => myClasses(s).includes(k));
  const posts = s.posts.filter((p) => myClasses(s).some((k) => k.id === p.classId)).slice(0, 4);
  const warn = myClasses(s).filter((k) => me.absences[k.id]! >= limitOf(k) - 2);
  return (
    <div className="page-body">
      <Hello sub="BSBA 2B · 1st semester" />
      {warn.map((k) => <Card key={k.id} className="callout warn-callout" onClick={() => nav('my-classes')}><Icon name="alert" /><span><b>{k.code}: {me.absences[k.id]} of {limitOf(k)} absences</b><small>{me.absences[k.id]! >= limitOf(k) ? 'You are at the limit. See your teacher.' : 'Be careful: you are close to the limit.'}</small></span></Card>)}
      <Section title="Today"><Card className="list">{today.map((k) => { const cancel = s.posts.find((p) => p.classId === k.id && p.kind === 'cancel' && p.title.includes(fmtDate(new Date().toISOString(), { weekday: 'short', month: 'short', day: 'numeric' }))); return <Row key={k.id} icon="book" tone={cancel ? 'amber' : 'blue'} title={`${t12(k.start)} · ${k.code}`} sub={cancel ? 'No face-to-face class today' : `${k.title} · ${k.room}`} chevron={false} />; })}</Card></Section>
      <Section title="From your teachers"><Card className="list">{posts.length ? posts.map((p) => <Row key={p.id} icon={p.kind === 'cancel' ? 'alert' : 'megaphone'} tone={p.kind === 'cancel' ? 'amber' : 'green'} title={`${klass(s, p.classId).code}: ${p.title}`} sub={`${p.body} · ${relTime(p.at)}`} chevron={false} />) : <Empty title="No posts yet" />}</Card></Section>
      <div className="tiles">
        <Tile icon="users" tone="blue" label="Book a consultation" onClick={() => nav('book')} />
        <Tile icon="calendar" tone="green" label="My classes & absences" onClick={() => nav('my-classes')} />
        <Tile icon="sparkles" tone="purple" label="Ask USLS AI" onClick={() => nav('assistant')} />
        <Tile icon="external" tone="amber" label="Canvas & AIMS" onClick={() => nav('links')} />
      </div>
    </div>
  );
}
export function MyClasses() {
  const s = useStore(); const me = s.students.find((x) => x.id === ME_STUDENT)!;
  return (
    <Page title="My classes" sub="Absences so far, per class">
      {myClasses(s).map((k) => <Card key={k.id}><div className="section-head"><h3>{k.code} · {k.title}</h3></div><p className="muted small" style={{ margin: '0 0 8px' }}>{k.days} {t12(k.start)} · {k.room} · {s.accounts.faculty.name}</p><Progress label="Absences" done={me.absences[k.id]!} total={limitOf(k)} note={`${me.absences[k.id]} of ${limitOf(k)} allowed`} tone={me.absences[k.id]! >= limitOf(k) ? 'red' : me.absences[k.id]! >= limitOf(k) - 2 ? 'amber' : undefined} /></Card>)}
    </Page>
  );
}
export function Book() {
  const s = useStore(); const [pick, setPick] = useState(''); const [topic, setTopic] = useState('Grade concern'); const ready = useDelay(10, 'x');
  const open = s.slots.filter((x) => !x.student); const mine = s.slots.filter((x) => x.student === s.accounts.student.name);
  return (
    <Page title="Book a consultation" sub={`${s.accounts.faculty.name} · BUS 120`}>
      {ready && <Card className="list">{open.length ? open.map((sl) => <button key={sl.id} className={`att-row ${pick === sl.id ? 'picked' : ''}`} onClick={() => setPick(sl.id)}><span className="row-main"><span className="row-title">{fmtDate(sl.date, { weekday: 'short', month: 'short', day: 'numeric' })}</span><span className="row-sub">{sl.time} · Faculty room</span></span><Icon name={pick === sl.id ? 'checkCircle' : 'clock'} size={20} /></button>) : <Empty title="No open slots" />}</Card>}
      <Field label="Topic"><select value={topic} onChange={(e) => setTopic(e.target.value)}>{['Grade concern', 'Missed activity', 'Thesis / project', 'Absences', 'Other'].map((x) => <option key={x}>{x}</option>)}</select></Field>
      <Btn full icon="calendar" disabled={!pick} onClick={() => { bookSlot(pick, topic); setPick(''); }}>Book this slot</Btn>
      {mine.length > 0 && <Section title="My bookings"><Card className="list">{mine.map((sl) => <Row key={sl.id} icon="checkCircle" tone="green" title={`${fmtDate(sl.date, { weekday: 'short', month: 'short', day: 'numeric' })} · ${sl.time}`} sub={sl.topic} chevron={false} />)}</Card></Section>}
    </Page>
  );
}
export function Links() {
  return (
    <Page title="Canvas & AIMS" sub="Your other USLS accounts">
      <Card className="list">
        <Row icon="book" tone="green" title="La Salle Interactive (Canvas)" sub="Modules, submissions, quizzes" onClick={() => window.open('https://usls.instructure.com/login/canvas', '_blank', 'noopener')} />
        <Row icon="file" tone="blue" title="AIMS" sub="Grades, enrollment, student account" onClick={() => window.open('https://aims.usls.edu.ph/lasalle/students', '_blank', 'noopener')} />
        <Row icon="calendar" tone="amber" title="OASYS" sub="Online appointments with offices" onClick={() => window.open('https://oasys.usls.edu.ph/', '_blank', 'noopener')} />
      </Card>
      <p className="fine">USLS Connect doesn't replace these. It links to them, and in the full version it can show grades and deadlines from them in one place.</p>
    </Page>
  );
}
