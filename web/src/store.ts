// USLS Connect demo data. Client-only: everything lives in this browser (localStorage). Sample data only.
import { useSyncExternalStore } from 'react';

export type Role = 'faculty' | 'chair' | 'student';
export type Mark = 'P' | 'L' | 'A';
export interface Klass { id: string; code: string; title: string; section: string; days: string; start: string; end: string; room: string; meetings: number }
export interface Stu { id: string; name: string; absences: Record<string, number>; scores: Record<string, (number | null)[]> }
export interface Absence { id: string; classId: string; date: string; reason: string; plan: 'Make-up class' | 'Online (Canvas)' | 'Substitute'; detail: string; status: 'pending' | 'approved' | 'returned'; at: string }
export interface Post { id: string; classId: string; title: string; body: string; at: string; reads: number; total: number; kind: 'info' | 'cancel' | 'room' }
export interface Memo { id: string; from: string; title: string; body: string; at: string; acked: boolean; acks: number; total: number; due?: string }
export interface Slot { id: string; date: string; time: string; student?: string; topic?: string }
export interface OfficeReq { id: string; kind: string; detail: string; status: 'Sent' | 'In progress' | 'Done'; at: string; who: string }
export interface Peer { name: string; classes: number; encoded: number }
export interface Account { name: string; title: string; username: string; greet: string }
export interface Notice { id: string; role: Role; title: string; body: string; at: string; read: boolean; go?: string }
export interface State {
  v: number; role: Role | null; accounts: Record<Role, Account>;
  classes: Klass[]; students: Stu[]; marks: Record<string, Record<string, Mark>>; submitted: string[];
  absences: Absence[]; posts: Post[]; memos: Memo[]; slots: Slot[]; requests: OfficeReq[]; peers: Peer[];
  notices: Notice[]; toast: string | null; tour: Role[];
}

export const TERMS = ['Prelim', 'Midterm', 'Pre-final', 'Final'];
export const ABS_LIMIT = 0.2; // 20% of class meetings (sample rule)
export const ME_STUDENT = 's3';

const KEY = 'usls-connect-demo';
const VERSION = 1;
const now = () => new Date().toISOString();
export function day(offset = 0) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date(Date.now() + offset * 86400000)); }
export const GRADE_DUE = day(4);
export function fmtDate(iso: string, o: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) {
  return new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', ...o }).format(new Date(iso.length === 10 ? iso + 'T12:00:00+08:00' : iso));
}
export function relTime(iso: string) { const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hr ago` : fmtDate(iso); }
const ago = (min: number) => new Date(Date.now() - min * 60000).toISOString();
function rng(seed: number) { let x = seed; return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; }; }
export const nowMin = () => { const p = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()); return (Number(p.find((x) => x.type === 'hour')!.value) % 24) * 60 + Number(p.find((x) => x.type === 'minute')!.value); };
export const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h! * 60 + m!; };
export const t12 = (t: string) => { const [h, m] = t.split(':').map(Number); return `${((h! + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h! < 12 ? 'AM' : 'PM'}`; };
export const limitOf = (k: Klass) => Math.floor(k.meetings * ABS_LIMIT);

const FN = ['Andrea', 'Paolo', 'Carlo', 'Bianca', 'Miguel', 'Sofia', 'Rafael', 'Nina', 'Joaquin', 'Isabel', 'Marco', 'Patricia', 'Enzo', 'Camille', 'Luis', 'Jasmine', 'Gabriel', 'Trisha', 'Daniel', 'Kyla', 'Adrian', 'Rica', 'Vince', 'Alyssa'];
const LN = ['Lacson', 'Yulo', 'Ledesma', 'Gamboa', 'Jalandoni', 'Montelibano', 'Araneta', 'Villanueva', 'Tan', 'Sy', 'Gonzaga', 'Lopez', 'Benedicto', 'Golez', 'Hilado', 'Torres'];

function seed(): State {
  const r = rng(1952);
  const classes: Klass[] = [
    { id: 'c1', code: 'MGT 101', title: 'Principles of Management', section: 'BSBA 1A', days: 'MWF', start: '08:00', end: '09:00', room: 'Room 204', meetings: 54 },
    { id: 'c2', code: 'BUS 120', title: 'Business Ethics', section: 'BSBA 2B', days: 'MWF', start: '10:30', end: '11:30', room: 'Room 311', meetings: 54 },
    { id: 'c3', code: 'MGT 214', title: 'Human Resource Management', section: 'BSBA 3A', days: 'MWF', start: '13:00', end: '14:00', room: 'Room 118', meetings: 54 },
    { id: 'c4', code: 'MGT 230', title: 'Operations Management', section: 'BSBA 3C', days: 'TTh', start: '15:00', end: '16:30', room: 'Room 207', meetings: 36 },
  ];
  const students: Stu[] = [];
  for (let i = 0; i < 24; i++) {
    const absences: Record<string, number> = {}; const scores: Record<string, (number | null)[]> = {};
    for (const k of classes) {
      absences[k.id] = Math.floor(r() * r() * 7);
      const base = 78 + r() * 17;
      scores[k.id] = TERMS.map((_, t) => t < 3 ? Math.round(Math.min(99, base + (r() - 0.5) * 10)) : null);
    }
    students.push({ id: 's' + i, name: `${FN[i]} ${LN[Math.floor(r() * LN.length)]}`, absences, scores });
  }
  // Make the AI checks find real things.
  students[3]!.name = 'Carlo Reyes'; students[3]!.absences.c2 = 9; students[3]!.absences.c1 = 3;
  students[7]!.absences.c2 = 10; students[12]!.absences.c2 = 8; students[5]!.absences.c1 = 9; students[9]!.absences.c3 = 10;
  students[6]!.scores.c2![2] = null; students[14]!.scores.c2![1] = null; students[10]!.scores.c2![2] = 9; students[18]!.scores.c2![0] = 104; students[20]!.scores.c2 = [70, 68, 71, null]; students[16]!.scores.c2 = [88, 90, 61, null];
  const fac = 'Prof. Miguel Santos';
  return {
    v: VERSION, role: null,
    accounts: {
      faculty: { name: fac, title: 'Faculty · Management Dept.', username: 'faculty.demo', greet: 'Prof. Santos' },
      chair: { name: 'Dr. Lea Villanueva', title: 'Chair · Management Dept.', username: 'chair.demo', greet: 'Dr. Villanueva' },
      student: { name: 'Carlo Reyes', title: 'BSBA 2B · Student', username: 'student.demo', greet: 'Carlo' },
    },
    classes, students, marks: {}, submitted: ['c4'],
    absences: [{ id: 'A-31', classId: 'c4', date: day(-6), reason: 'Seminar on AUN-QA documentation', plan: 'Online (Canvas)', detail: 'Module 6 posted on Canvas with a short quiz', status: 'approved', at: ago(9000) }],
    posts: [
      { id: 'p1', classId: 'c2', title: 'Case study due Friday', body: 'Submit your group case analysis on Canvas before 11:59 PM Friday. Use the rubric in Module 5.', at: ago(1500), reads: 19, total: 22, kind: 'info' },
      { id: 'p2', classId: 'c1', title: 'Quiz 3 moved to Wednesday', body: 'Quiz 3 covers Chapters 6 and 7. Bring a pen and your ID.', at: ago(3000), reads: 22, total: 24, kind: 'info' },
    ],
    memos: [
      { id: 'M-1', from: 'Office of the VCA', title: 'Final grade encoding deadline', body: `Final grades for all college classes must be encoded in AIMS by ${fmtDate(GRADE_DUE, { month: 'long', day: 'numeric' })}. Grades with INC need a completion form.`, at: ago(600), acked: false, acks: 61, total: 88, due: GRADE_DUE },
      { id: 'M-2', from: 'Quality Assurance Office', title: 'AUN-QA evidence: course syllabi', body: 'Please upload the updated OBE syllabus for each course you handle to the department folder.', at: ago(4000), acked: true, acks: 70, total: 88 },
      { id: 'M-3', from: 'Human Resource Office', title: 'Christmas break schedule', body: 'Offices are closed Dec 24 to Jan 1. Faculty consultation hours resume on the first class day of January.', at: ago(7000), acked: true, acks: 80, total: 88 },
    ],
    slots: [
      { id: 'sl1', date: day(1), time: '2:00–2:30 PM', student: 'Bianca Gamboa', topic: 'Thesis topic' },
      { id: 'sl2', date: day(1), time: '2:30–3:00 PM' }, { id: 'sl3', date: day(1), time: '3:00–3:30 PM' },
      { id: 'sl4', date: day(3), time: '9:00–9:30 AM' }, { id: 'sl5', date: day(3), time: '9:30–10:00 AM', student: 'Rafael Yulo', topic: 'Midterm grade' },
    ],
    requests: [
      { id: 'R-12', kind: 'Projector / AV', detail: 'Room 311 projector has no display', status: 'In progress', at: ago(1440), who: fac },
      { id: 'R-11', kind: 'Certificate of employment', detail: 'For a bank loan', status: 'Done', at: ago(5000), who: fac },
    ],
    peers: [{ name: fac, classes: 4, encoded: 1 }, { name: 'Prof. Ana Ledesma', classes: 5, encoded: 5 }, { name: 'Prof. Jose Hilado', classes: 4, encoded: 2 }, { name: 'Prof. Grace Tan', classes: 3, encoded: 3 }, { name: 'Prof. Ramon Golez', classes: 5, encoded: 0 }, { name: 'Prof. Joy Benedicto', classes: 4, encoded: 4 }],
    notices: [
      { id: 'n1', role: 'faculty', title: 'Grade encoding due ' + fmtDate(GRADE_DUE), body: '3 classes left. AI found issues in BUS 120 to fix first.', at: now(), read: false, go: 'grades:c2' },
      { id: 'n2', role: 'chair', title: '1 faculty has not started encoding', body: 'Prof. Ramon Golez · 0 of 5 classes', at: now(), read: false, go: 'dept' },
      { id: 'n3', role: 'student', title: 'BUS 120: you have 9 absences', body: 'The limit is 10. One more and you may be dropped.', at: now(), read: false, go: 'my-classes' },
    ],
    toast: null, tour: [],
  };
}

function load(): State | null { try { const raw = localStorage.getItem(KEY); if (!raw) return null; const s = JSON.parse(raw) as State; return s.v === VERSION ? s : null; } catch { return null; } }
let state: State = load() ?? seed();
const listeners = new Set<() => void>();
function emit() { listeners.forEach((l) => l()); }
function save() { try { localStorage.setItem(KEY, JSON.stringify({ ...state, toast: null })); } catch { /* storage full */ } }
save();
export function get() { return state; }
export function useStore(): State { return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state); }
let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function update(fn: (d: State) => void, toast?: string) {
  const d = structuredClone(state); d.toast = null; fn(d); if (toast) d.toast = toast;
  state = d; save(); emit();
  if (d.toast) { clearTimeout(toastTimer); toastTimer = setTimeout(() => { state = { ...state, toast: null }; emit(); }, 2600); }
}
export function resetDemo() { const { role, tour } = state; state = { ...seed(), role, tour }; save(); emit(); }
function notify(d: State, role: Role, title: string, body: string, go?: string) { d.notices.unshift({ id: Math.random().toString(36).slice(2), role, title, body, at: now(), read: false, go }); }
export function readNotices(role: Role) { update((d) => { d.notices.forEach((n) => { if (n.role === role) n.read = true; }); }); }

// ---------- reads ----------
export const klass = (s: State, id: string) => s.classes.find((k) => k.id === id)!;
export const rosterOf = (s: State, id: string) => s.students.slice(0, id === 'c1' ? 24 : id === 'c2' ? 22 : id === 'c3' ? 20 : 18);
/** Today's classes: MWF on Mon/Wed/Fri, TTh on Tue/Thu. On weekends the demo shows the MWF classes. */
export function todays(s: State) { const wd = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', weekday: 'short' }).format(new Date()); const tth = wd === 'Tue' || wd === 'Thu'; return s.classes.filter((k) => (k.days === 'TTh') === tth); }
/** AI grade check: missing scores, impossible values, big drops, students likely to fail. */
export function gradeIssues(s: State, id: string) {
  const out: { sid: string; who: string; text: string; kind: 'missing' | 'error' | 'drop' | 'risk' }[] = [];
  for (const st of rosterOf(s, id)) {
    const sc = st.scores[id]!;
    sc.forEach((x, t) => { if (t < 3 && x === null) out.push({ sid: st.id, who: st.name, text: `No ${TERMS[t]} grade yet`, kind: 'missing' }); if (x !== null && (x > 100 || x < 50)) out.push({ sid: st.id, who: st.name, text: `${TERMS[t]} grade is ${x}. Typo? Grades run 50–100`, kind: 'error' }); });
    if (sc[1] !== null && sc[2] !== null && sc[1]! - sc[2]! > 20 && sc[2]! >= 50) out.push({ sid: st.id, who: st.name, text: `Dropped from ${sc[1]} to ${sc[2]}. Check the encoding or talk to the student`, kind: 'drop' });
    const done = sc.filter((x): x is number => x !== null && x >= 50 && x <= 100); if (done.length >= 2 && done.reduce((a, b) => a + b, 0) / done.length < 75) out.push({ sid: st.id, who: st.name, text: `Averaging ${Math.round(done.reduce((a, b) => a + b, 0) / done.length)}, at risk of failing`, kind: 'risk' });
  }
  return out;
}
export function atRisk(s: State, id: string) { const k = klass(s, id); return rosterOf(s, id).filter((st) => st.absences[id]! >= limitOf(k) - 2).sort((a, b) => b.absences[id]! - a.absences[id]!); }
export function freeRooms(date: string) { const r = rng(date.split('-').reduce((a, x) => a + Number(x), 0)); const all = ['Room 105', 'Room 118', 'Room 207', 'Room 214', 'Room 302', 'AVR 2']; const f = all.filter(() => r() > 0.35); return (f.length ? f : all).slice(0, 3); }

// ---------- actions ----------
export function saveAttendance(classId: string, marks: Record<string, Mark>) {
  update((d) => { const key = classId + '@' + day(); const prev = d.marks[key] ?? {}; d.marks[key] = marks; const k = d.classes.find((x) => x.id === classId)!;
    for (const [sid, m] of Object.entries(marks)) { if ((m === 'A') === (prev[sid] === 'A')) continue; const st = d.students.find((x) => x.id === sid)!; st.absences[classId] = Math.max(0, (st.absences[classId] ?? 0) + (m === 'A' ? 1 : -1)); if (sid === ME_STUDENT && m === 'A') notify(d, 'student', `Marked absent in ${k.code}`, `You now have ${st.absences[classId]} of ${limitOf(k)} allowed absences.`, 'my-classes'); } }, 'Attendance saved');
}
export function setScore(classId: string, sid: string, t: number, v: number | null) { update((d) => { const st = d.students.find((x) => x.id === sid)!; st.scores[classId]![t] = v; }); }
export function submitGrades(classId: string) { update((d) => { if (!d.submitted.includes(classId)) d.submitted.push(classId); const me = d.peers.find((p) => p.name === d.accounts.faculty.name); if (me) me.encoded = d.submitted.length; notify(d, 'chair', `Grades checked · ${d.classes.find((k) => k.id === classId)!.code}`, `${d.accounts.faculty.name} exported the class record for AIMS.`, 'dept'); }, 'Checked · file ready for AIMS'); }
export function fileAbsence(a: Omit<Absence, 'id' | 'status' | 'at'>) { update((d) => { const id = 'A-' + (40 + d.absences.length); d.absences.unshift({ ...a, id, status: 'pending', at: now() }); const k = d.classes.find((x) => x.id === a.classId)!; notify(d, 'chair', `Class absence · ${k.code} ${k.section}`, `${fmtDate(a.date)} · ${a.reason} · ${a.plan}`, 'approvals'); }, 'Sent to your chair'); }
export function decideAbsence(id: string, ok: boolean) {
  update((d) => { const a = d.absences.find((x) => x.id === id); if (!a) return; a.status = ok ? 'approved' : 'returned'; const k = d.classes.find((x) => x.id === a.classId)!;
    notify(d, 'faculty', ok ? `Approved: ${k.code} on ${fmtDate(a.date)}` : `Returned: ${k.code} absence`, ok ? 'Your students have been told.' : 'Please call your chair.', 'absence');
    if (ok) { const n = rosterOf(d, a.classId).length; d.posts.unshift({ id: 'p' + Date.now(), classId: a.classId, title: `No face-to-face class on ${fmtDate(a.date, { weekday: 'short', month: 'short', day: 'numeric' })}`, body: `${a.plan}: ${a.detail}`, at: now(), reads: 0, total: n, kind: 'cancel' }); if (a.classId === 'c2') notify(d, 'student', `${k.code}: class on ${fmtDate(a.date)} changed`, `${a.plan}: ${a.detail}`, 'home'); } }, ok ? 'Approved · students notified' : 'Returned to faculty');
}
export function postToClass(classId: string, title: string, body: string) { update((d) => { const n = rosterOf(d, classId).length; d.posts.unshift({ id: 'p' + Date.now(), classId, title, body, at: now(), reads: 0, total: n, kind: 'info' }); if (classId === 'c2') notify(d, 'student', `BUS 120: ${title}`, body.slice(0, 90), 'home'); }, 'Posted to the class · also on Canvas'); }
export function ackMemo(id: string) { update((d) => { const m = d.memos.find((x) => x.id === id); if (m && !m.acked) { m.acked = true; m.acks++; } }, 'Acknowledged'); }
export function publishMemo(title: string, body: string) { update((d) => { d.memos.unshift({ id: 'M-' + Date.now(), from: 'Management Department', title, body, at: now(), acked: false, acks: 0, total: 6 }); notify(d, 'faculty', `New memo: ${title}`, body.slice(0, 90), 'memos'); }, 'Sent to the department'); }
export function bookSlot(id: string, topic: string) { update((d) => { const sl = d.slots.find((x) => x.id === id); if (!sl) return; sl.student = d.accounts.student.name; sl.topic = topic; notify(d, 'faculty', 'New consultation booked', `${sl.student} · ${fmtDate(sl.date)} ${sl.time} · ${topic}`, 'consult'); }, 'Booked · Prof. Santos is notified'); }
export function addSlot(date: string, time: string) { update((d) => { d.slots.push({ id: 'sl' + Date.now(), date, time }); d.slots.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); }, 'Slot opened for students'); }
export function fileRequest(kind: string, detail: string) { update((d) => { d.requests.unshift({ id: 'R-' + (13 + d.requests.length), kind, detail, status: 'Sent', at: now(), who: d.accounts.faculty.name }); }, 'Request sent to the office'); }
