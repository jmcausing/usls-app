# USLS Connect (demo)

Proposed concept by Causing Designs for the University of St. La Salle, Bacolod. Not an official USLS app.

**Live demo:** https://usls-connect-demo-90ztc.sevalla.app

A mobile app for faculty, department chairs and students that works **alongside** AIMS, Canvas (La Salle Interactive), the Apps Portal and OASYS, without replacing them.

## Roles
- **Faculty:** today's classes with the current class first, attendance in a few taps with absence-limit alerts, AI grade checker before AIMS (blanks, typos, big drops, at-risk students) with a clean CSV export, "Can't make it to class" with AI make-up slots (section and room free), AI-written posts to a class with read count, consultation hours, office requests (leave, COE, room/AVR, AV, ITS, facilities), memos with acknowledge.
- **Department chair:** class absence approvals (students notified on approval), grade encoding tracker per faculty with AI reminder, memos with acknowledge count, AI memo writer.
- **Student:** class changes and posts, absences per class with warnings, consultation booking, links to Canvas, AIMS and OASYS.

All names, classes, grades and policies are sample data. AI is simulated and labelled "AI Demo Mode".

## Run
`cd web && npm install && npm run dev`. Build: `npm run build`. Never run `tsc -b`.
Deploy: `python3 tools/sevalla_deploy.py` (SEVALLA_API_KEY in .env, never committed).
