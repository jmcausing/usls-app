// Faculty: today's classes, attendance with absence-limit alerts, AI grade checker before AIMS, class absence / make-up, class posts, consultation, office requests.
import { useState } from 'react';
import { Icon } from '../icons';
import {
  GRADE_DUE, TERMS, addSlot, atRisk, day, fileAbsence, fileRequest, fmtDate, freeRooms, gradeIssues, klass, limitOf, nowMin, postToClass, relTime, rosterOf,
  saveAttendance, setScore, submitGrades, t12, toMin, todays, useStore, type Absence, type Mark,
} from '../store';
import { Badge, Btn, Card, Empty, Field, Page, Row, Section, Tile, nav, useDelay } from '../ui';
import { AiCard, Hello, Progress } from './common';

export function FacultyHome() {
  const s = useStore(); const list = todays(s); const m = nowMin();
  const cur = list.find((k) => toMin(k.start) <= m && m < toMin(k.end)); const next = list.find((k) => toMin(k.start) > m);
  const focus = cur ?? next ?? list[0]!;
  const risk = s.classes.reduce((a, k) => a + atRisk(s, k.id).length, 0);
  const memo = s.memos.find((x) => !x.acked);
  return (
    <div className="page-body">
      <Hello sub={`${list.length} classes today · ${s.accounts.faculty.title.replace('Faculty · ', '')}`} />
      <Card className="now-card">
        <span className="now-tag">{cur ? 'Now' : next ? `Next · ${t12(focus.start)}` : 'Done for today'}</span>
        <b>{focus.code} · {focus.title}</b>
        <span className="muted">{focus.section} · {focus.room} · {t12(focus.start)}–{t12(focus.end)}</span>
        <div className="btn-pair"><Btn icon="check" onClick={() => nav('attend:' + focus.id)}>Take attendance</Btn><Btn kind="secondary" icon="megaphone" onClick={() => nav('post:' + focus.id)}>Post to class</Btn></div>
      </Card>
      <Card onClick={() => nav('grades')}>
        <Progress label="Final grades checked for AIMS" done={s.submitted.length} total={s.classes.length} note={`${s.submitted.length} of ${s.classes.length} · due ${fmtDate(GRADE_DUE)}`} tone={s.submitted.length < s.classes.length ? 'amber' : undefined} />
        <p className="muted small" style={{ margin: '6px 0 0' }}><Icon name="sparkles" size={12} /> AI found {gradeIssues(s, 'c2').length} things to fix in BUS 120 before encoding</p>
      </Card>
      {memo && <Card className="callout" onClick={() => nav('memos')}><Icon name="file" /><span><b>{memo.title}</b><small>{memo.from} · tap to read and acknowledge</small></span></Card>}
      {risk > 0 && <Card className="callout warn-callout" onClick={() => nav('classes')}><Icon name="alert" /><span><b>{risk} students near the absence limit</b><small>See who, before they get dropped</small></span></Card>}
      <Section title="Today">
        <Card className="list">{list.map((k) => <Row key={k.id} icon="book" tone={k === cur ? 'green' : 'blue'} title={`${t12(k.start)} · ${k.code} ${k.section}`} sub={`${k.title} · ${k.room}`} onClick={() => nav('class:' + k.id)} />)}</Card>
      </Section>
      <div className="tiles">
        <Tile icon="calendar" tone="amber" label="Can't make it to class" onClick={() => nav('absence')} />
        <Tile icon="users" tone="blue" label="Consultation hours" onClick={() => nav('consult')} />
        <Tile icon="briefcase" tone="purple" label="Office requests" onClick={() => nav('office')} />
        <Tile icon="sparkles" tone="green" label="Ask USLS AI" onClick={() => nav('assistant')} />
      </div>
    </div>
  );
}

export function Classes() {
  const s = useStore();
  return (
    <Page title="My classes" sub="1st semester · sample load">
      {s.classes.map((k) => { const r = atRisk(s, k.id); return (
        <Card key={k.id} onClick={() => nav('class:' + k.id)}>
          <div className="section-head"><h3>{k.code} · {k.section}</h3><span className="muted small">{k.days} {t12(k.start)}</span></div>
          <p className="muted" style={{ margin: 0 }}>{k.title} · {k.room} · {rosterOf(s, k.id).length} students</p>
          {r.length > 0 && <p className="bad-text small" style={{ margin: '6px 0 0' }}><Icon name="alert" size={12} /> {r.length} near the absence limit ({limitOf(k)})</p>}
        </Card>
      ); })}
    </Page>
  );
}

export function ClassView({ id }: { id: string }) {
  const s = useStore(); const k = klass(s, id);
  if (!k) return <Page title="Class"><Empty title="Not found" /></Page>;
  const risk = atRisk(s, id); const posts = s.posts.filter((p) => p.classId === id);
  return (
    <Page title={`${k.code} · ${k.section}`} sub={`${k.title} · ${k.days} ${t12(k.start)}–${t12(k.end)} · ${k.room}`}>
      <div className="btn-pair"><Btn icon="check" onClick={() => nav('attend:' + id)}>Attendance</Btn><Btn kind="secondary" icon="file" onClick={() => nav('grades:' + id)}>Grades</Btn></div>
      <AiCard title={risk.length ? `${risk.length} students near the absence limit` : 'Nobody near the absence limit'}>
        {risk.length ? risk.map((st) => <Progress key={st.id} label={st.name} done={st.absences[id]!} total={limitOf(k)} note={`${st.absences[id]} of ${limitOf(k)}`} tone={st.absences[id]! >= limitOf(k) ? 'red' : 'amber'} />) : <p style={{ margin: 0 }}>Everyone is well within {limitOf(k)} absences.</p>}
        {risk.length > 0 && <p className="muted small" style={{ margin: '8px 0 0' }}>The app already warned these students. Their adviser sees it too.</p>}
      </AiCard>
      <Section title="Posts to this class" action={<button className="small-link" onClick={() => nav('post:' + id)}>New</button>}>
        <Card className="list">{posts.length ? posts.map((p) => <Row key={p.id} icon={p.kind === 'cancel' ? 'alert' : 'megaphone'} tone={p.kind === 'cancel' ? 'amber' : 'blue'} title={p.title} sub={`Seen by ${p.reads} of ${p.total} · ${relTime(p.at)}`} chevron={false} />) : <Empty title="No posts yet" />}</Card>
      </Section>
    </Page>
  );
}

export function Attendance({ id }: { id: string }) {
  const s = useStore(); const k = klass(s, id); const roster = rosterOf(s, id);
  const saved = s.marks[id + '@' + day()];
  const [marks, setMarks] = useState<Record<string, Mark>>(() => saved ?? Object.fromEntries(roster.map((st) => [st.id, 'P' as Mark])));
  if (!k) return <Page title="Attendance"><Empty title="Not found" /></Page>;
  const cnt = (m: Mark) => Object.values(marks).filter((x) => x === m).length;
  const cycle = (sid: string) => setMarks((x) => ({ ...x, [sid]: x[sid] === 'P' ? 'A' : x[sid] === 'A' ? 'L' : 'P' }));
  return (
    <Page title={`Attendance · ${k.code}`} sub={`${k.section} · ${fmtDate(day(), { weekday: 'long', month: 'short', day: 'numeric' })}`}>
      <p className="fine" style={{ marginTop: 0 }}>Everyone starts as present. Tap a name to mark Absent, tap again for Late.</p>
      <div className="att-sum"><Badge tone="green">{cnt('P')} present</Badge><Badge tone="amber">{cnt('L')} late</Badge><Badge tone="red">{cnt('A')} absent</Badge></div>
      <Card className="list">
        {roster.map((st) => { const m = marks[st.id]!; const after = st.absences[id]! + (m === 'A' && saved?.[st.id] !== 'A' ? 1 : 0); const lim = limitOf(k); return (
          <button key={st.id} className="att-row" onClick={() => cycle(st.id)}>
            <span className="row-main"><span className="row-title">{st.name}</span><span className={`row-sub ${after >= lim - 1 ? 'bad-text' : ''}`}>{after} of {lim} absences{after > lim ? ' · over the limit' : after === lim ? ' · at the limit' : after === lim - 1 ? ' · one more is the limit' : ''}</span></span>
            <span className={`att-mark m-${m}`}>{m === 'P' ? 'Present' : m === 'A' ? 'Absent' : 'Late'}</span>
          </button>
        ); })}
      </Card>
      <Btn full icon="check" onClick={() => { saveAttendance(id, marks); nav('class:' + id); }}>{saved ? 'Update attendance' : 'Save attendance'}</Btn>
    </Page>
  );
}

export function Grades() {
  const s = useStore();
  return (
    <Page title="Final grades" sub={`Check with AI, then encode in AIMS · due ${fmtDate(GRADE_DUE, { month: 'long', day: 'numeric' })}`}>
      <Card className="list">{s.classes.map((k) => { const n = gradeIssues(s, k.id).filter((x) => x.kind === 'missing' || x.kind === 'error').length; const done = s.submitted.includes(k.id); return (
        <Row key={k.id} icon="file" tone={done ? 'green' : n ? 'amber' : 'blue'} title={`${k.code} · ${k.section}`} sub={done ? 'Checked · file ready for AIMS' : n ? `${n} to fix before encoding` : 'No problems found'} right={<Badge tone={done ? 'green' : n ? 'amber' : 'blue'}>{done ? 'Done' : n ? 'Fix' : 'Ready'}</Badge>} onClick={() => nav('grades:' + k.id)} />
      ); })}</Card>
      <p className="fine">This doesn't replace AIMS. It catches blanks and typos first, then gives you a clean file to upload.</p>
    </Page>
  );
}

export function GradeCheck({ id }: { id: string }) {
  const s = useStore(); const k = klass(s, id); const ready = useDelay(900, id); const [edit, setEdit] = useState<string | null>(null); const [val, setVal] = useState('');
  if (!k) return <Page title="Grades"><Empty title="Not found" /></Page>;
  const issues = gradeIssues(s, id); const blocking = issues.filter((x) => x.kind === 'missing' || x.kind === 'error'); const done = s.submitted.includes(id);
  const termOf = (text: string) => Math.max(0, TERMS.findIndex((t) => text.includes(t)));
  return (
    <Page title={`Grades · ${k.code}`} sub={`${k.section} · ${rosterOf(s, id).length} students`}>
      <AiCard title={!ready ? 'Checking the class record…' : issues.length ? `AI found ${issues.length} things to look at` : 'All clear'}>
        {!ready ? <p className="muted" style={{ margin: 0 }}><span className="spinner" /> Reading {rosterOf(s, id).length * 3} grades</p> : issues.length === 0 ? <p style={{ margin: 0 }}>No blanks, typos or big drops. Ready for AIMS.</p> :
          issues.map((x, i) => { const key = x.sid + i; const fix = x.kind === 'missing' || x.kind === 'error'; return (
            <div key={key} className="issue">
              <Icon name={x.kind === 'risk' || x.kind === 'drop' ? 'alert' : 'pen'} size={16} />
              <span><b>{x.who}</b><br /><small>{x.text}</small></span>
              {fix && edit !== key && <button className="small-link" onClick={() => { setEdit(key); setVal(''); }}>Fix</button>}
              {fix && edit === key && <form className="fix-form" onSubmit={(e) => { e.preventDefault(); const n = Number(val); if (n >= 50 && n <= 100) { setScore(id, x.sid, termOf(x.text), n); setEdit(null); } }}><input inputMode="numeric" autoFocus value={val} onChange={(e) => setVal(e.target.value.replace(/\D/g, '').slice(0, 3))} aria-label={`${TERMS[termOf(x.text)]} grade for ${x.who}`} placeholder="85" /><button className="small-link" disabled={!(Number(val) >= 50 && Number(val) <= 100)}>Save</button></form>}
            </div>
          ); })}
      </AiCard>
      {ready && (done ? <Card className="done-card"><Icon name="checkCircle" size={32} /><b>Checked · file ready for AIMS</b><span>Upload it in the AIMS grade portal. Your chair can see it's done.</span></Card>
        : <Btn full icon="upload" disabled={blocking.length > 0} onClick={() => { const rows = [['Student', ...TERMS.slice(0, 3)], ...rosterOf(s, id).map((st) => [st.name, ...st.scores[id]!.slice(0, 3).map((x) => String(x ?? ''))])]; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' })); a.download = `${k.code.replace(' ', '')}-${k.section.replace(' ', '')}-grades.csv`; a.click(); submitGrades(id); }}>{blocking.length ? `Fix ${blocking.length} first` : 'Export clean file for AIMS'}</Btn>)}
      <Section title="Class record">
        <div className="grade-table-wrap"><table className="grade-table"><thead><tr><th>Student</th>{TERMS.slice(0, 3).map((t) => <th key={t}>{t.replace('Pre-final', 'Pre-fin')}</th>)}</tr></thead>
          <tbody>{rosterOf(s, id).map((st) => <tr key={st.id}><td>{st.name}</td>{st.scores[id]!.slice(0, 3).map((x, t) => <td key={t} className={x === null || x > 100 || x < 50 ? 'bad-cell' : ''}>{x ?? '—'}</td>)}</tr>)}</tbody></table></div>
      </Section>
    </Page>
  );
}

const PLANS: Absence['plan'][] = ['Make-up class', 'Online (Canvas)', 'Substitute'];
export function FileAbsence() {
  const s = useStore(); const [cid, setCid] = useState(s.classes[1]!.id); const [date, setDate] = useState(day(2)); const [reason, setReason] = useState('');
  const [plan, setPlan] = useState<Absence['plan']>('Make-up class'); const [slot, setSlot] = useState(''); const rooms = freeRooms(day(5));
  const k = klass(s, cid);
  const detail = plan === 'Make-up class' ? (slot ? `${fmtDate(day(5), { weekday: 'short', month: 'short', day: 'numeric' })}, ${slot}` : '') : plan === 'Online (Canvas)' ? 'Lesson and activity posted on Canvas, same class time' : 'Prof. Ana Ledesma (free at this time) will take the class';
  const mine = s.absences;
  return (
    <Page title="Can't make it to class" sub="Tell your chair and students in one step">
      <Card>
        <Field label="Class"><select value={cid} onChange={(e) => setCid(e.target.value)}>{s.classes.map((x) => <option key={x.id} value={x.id}>{x.code} · {x.section} · {x.days} {t12(x.start)}</option>)}</select></Field>
        <div className="two"><Field label="Date"><input type="date" value={date} min={day(0)} onChange={(e) => setDate(e.target.value)} /></Field><Field label="Reason"><select value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Choose…</option>{['Sick leave', 'Official business', 'Seminar / training', 'Family emergency', 'Other'].map((x) => <option key={x}>{x}</option>)}</select></Field></div>
        <span className="field-label">What happens to the class?</span>
        <div className="chips" style={{ margin: '6px 0 10px' }}>{PLANS.map((p) => <button key={p} className={`chip ${plan === p ? 'on' : ''}`} onClick={() => setPlan(p)}>{p}</button>)}</div>
        {plan === 'Make-up class' && <div className="ai-inline"><p className="muted small" style={{ margin: '0 0 6px' }}><Icon name="sparkles" size={12} /> AI Demo Mode: times when {k.section} has no other class and a room is free</p>
          <div className="chips">{[`${t12('10:30')} · ${rooms[0]}`, `${t12('14:30')} · ${rooms[1] ?? rooms[0]}`, `${t12('16:00')} · ${rooms[2] ?? rooms[0]}`].map((x) => <button key={x} className={`chip ${slot === x ? 'on' : ''}`} onClick={() => setSlot(x)}>{fmtDate(day(5), { weekday: 'short' })} {x}</button>)}</div></div>}
        {plan !== 'Make-up class' && <p className="muted small"><Icon name="sparkles" size={12} /> {detail}</p>}
        <Btn full icon="send" disabled={!reason || !detail} onClick={() => { fileAbsence({ classId: cid, date, reason, plan, detail }); setReason(''); setSlot(''); }}>Send to chair</Btn>
        <p className="fine" style={{ marginBottom: 0 }}>Once your chair approves, your students get the notice on their phones. No need to message every class group.</p>
      </Card>
      <Section title="My requests"><Card className="list">{mine.map((a) => { const kk = klass(s, a.classId); return <Row key={a.id} icon="calendar" tone={a.status === 'approved' ? 'green' : a.status === 'returned' ? 'red' : 'amber'} title={`${kk.code} · ${fmtDate(a.date)} · ${a.reason}`} sub={`${a.plan}: ${a.detail}`} right={<Badge tone={a.status === 'approved' ? 'green' : a.status === 'returned' ? 'red' : 'amber'}>{a.status === 'approved' ? 'Approved' : a.status === 'returned' ? 'Returned' : 'With chair'}</Badge>} chevron={false} />; })}</Card></Section>
    </Page>
  );
}

export function PostClass({ id }: { id?: string }) {
  const s = useStore(); const [cid, setCid] = useState(id && klass(s, id) ? id : s.classes[1]!.id); const [notes, setNotes] = useState(''); const [out, setOut] = useState<{ t: string; b: string } | null>(null); const [busy, setBusy] = useState(false);
  const k = klass(s, cid);
  const write = () => { setBusy(true); setTimeout(() => { const n = notes.trim(); const quiz = /quiz|exam|test/i.test(n); const room = /room|move|transfer/i.test(n);
    setOut({ t: quiz ? 'Reminder: quiz coming up' : room ? 'Room change' : 'Class announcement', b: `Good day, ${k.section}! ${n.replace(/^./, (c) => c.toUpperCase()).replace(/\.?$/, '.')} Please read and react so I know you've seen this. Thank you!` }); setBusy(false); }, 900); };
  return (
    <Page title="Post to class" sub="Reaches every student's phone, with read count">
      <Card>
        <Field label="Class"><select value={cid} onChange={(e) => setCid(e.target.value)}>{s.classes.map((x) => <option key={x.id} value={x.id}>{x.code} · {x.section}</option>)}</select></Field>
        <Field label="Quick notes (Hiligaynon, English or Taglish)"><textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. quiz on ch 8 next wed, bring calculator" /></Field>
        <div className="chips" style={{ margin: '0 0 10px' }}>{['quiz on chapter 8 next Wednesday, bring a calculator', 'class moved to Room 214 today', 'submit reflection paper on Canvas by Friday'].map((x) => <button key={x} className="chip" onClick={() => setNotes(x)}>{x}</button>)}</div>
        <Btn full icon="sparkles" disabled={!notes.trim() || busy} onClick={write}>{busy ? 'Writing…' : 'Write it for me'}</Btn>
      </Card>
      {out && <AiCard title={out.t}><p style={{ margin: '0 0 10px' }}>{out.b}</p><Btn full icon="send" onClick={() => { postToClass(cid, out.t, out.b); nav('class:' + cid); }}>Post to {k.code} {k.section}</Btn></AiCard>}
    </Page>
  );
}

export function Consult() {
  const s = useStore(); const [d, setD] = useState(day(2)); const [t, setT] = useState('10:00–10:30 AM');
  return (
    <Page title="Consultation hours" sub="Students book a slot instead of waiting outside the faculty room">
      <Card className="list">{s.slots.map((sl) => <Row key={sl.id} icon={sl.student ? 'user' : 'clock'} tone={sl.student ? 'blue' : 'gray'} title={`${fmtDate(sl.date, { weekday: 'short', month: 'short', day: 'numeric' })} · ${sl.time}`} sub={sl.student ? `${sl.student} · ${sl.topic}` : 'Open'} right={sl.student ? <Badge tone="blue">Booked</Badge> : <Badge tone="gray">Open</Badge>} chevron={false} />)}</Card>
      <Card><span className="field-label">Open another slot</span><div className="two" style={{ marginTop: 6 }}><Field label="Day"><input type="date" value={d} min={day(0)} onChange={(e) => setD(e.target.value)} /></Field><Field label="Time"><select value={t} onChange={(e) => setT(e.target.value)}>{['9:00–9:30 AM', '10:00–10:30 AM', '1:00–1:30 PM', '2:00–2:30 PM', '4:00–4:30 PM'].map((x) => <option key={x}>{x}</option>)}</select></Field></div><Btn full kind="secondary" icon="plus" onClick={() => addSlot(d, t)}>Open slot</Btn></Card>
    </Page>
  );
}

const KINDS: [string, string][] = [['Leave', 'calendar'], ['Certificate of employment', 'file'], ['Room / AVR booking', 'book'], ['Projector / AV', 'bolt'], ['IT support (Canvas, AIMS, email)', 'settings'], ['Facilities / repair', 'tool']];
export function Office() {
  const s = useStore(); const [kind, setKind] = useState(''); const [detail, setDetail] = useState('');
  return (
    <Page title="Office requests" sub="HR, ITS, facilities. File from your phone, track it here">
      <div className="kind-grid">{KINDS.map(([k, ic]) => <button key={k} className={`kind ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}><Icon name={ic} size={20} /><span>{k}</span></button>)}</div>
      {kind && <Card><Field label={`Details · ${kind}`}><textarea rows={2} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder={kind === 'Leave' ? 'Dates and type of leave' : kind.startsWith('Room') ? 'Room, date and time' : 'What do you need?'} /></Field><Btn full icon="send" disabled={detail.trim().length < 3} onClick={() => { fileRequest(kind, detail.trim()); setKind(''); setDetail(''); }}>Send request</Btn></Card>}
      <Section title="My requests"><Card className="list">{s.requests.map((r) => <Row key={r.id} icon="briefcase" tone={r.status === 'Done' ? 'green' : 'amber'} title={r.kind} sub={`${r.detail} · ${relTime(r.at)}`} right={<Badge tone={r.status === 'Done' ? 'green' : r.status === 'In progress' ? 'blue' : 'amber'}>{r.status}</Badge>} chevron={false} />)}</Card></Section>
    </Page>
  );
}

