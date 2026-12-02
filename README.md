# AdDUssistant

An independent academic planning, QPI tracking, and campus companion built for **Ateneo de Davao University (AdDU)** students.

> **Note:** AdDUssistant is an independent student project maintained by [Marco Senarillos](https://github.com/marcosenarillos) and is not an official Ateneo de Davao University service.

## Features

- **Course Roadmap & QPI Planner** — Compute semestral and cumulative QPI on AdDU's 4.0 grading scale (`A`–`F`, `FD`, `WP`) with automatic `NSTP`/`ASF` exclusion defaults, JSON backup export/import, and shareable snapshot links.
- **Honors & Target Projections** — Track President's List (`3.70+`), Dean's List (`3.40–3.69`), and Latin honors standing (`Cum Laude`, `Magna Cum Laude`, `Summa Cum Laude`) alongside required QPI projections for remaining units.
- **Prerequisite Flowchart & Curricula** — Browse official AdDU degree templates sourced from `account-uan.addu.edu.ph` and inspect or customize course prerequisite chains.
- **Term & Campus Tools** — Weekly class schedule conflict builder, Tardiness Tracker (`7` allowable absences for regular courses, `3` for `ASF`/`PATHFIT`, with `3 lates = 1 absence`), class & misc Backlogs list, and a Jacinto campus room decoder + student portals directory.
- **Local-First + Optional Google Sync** — Saves locally in browser `localStorage` with zero login required, or syncs privately across devices via optional Google Sign-In (Firebase Authentication & Cloud Firestore).

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Cloud Sync (Optional):** Firebase Authentication (Google Sign-In) & Cloud Firestore

## Getting Started

```bash
npm install
npm run dev
```

Other scripts:

```bash
npm run build   # Production build
npm run lint    # TypeScript type-check (tsc --noEmit)
```

## Author

Built by **Marco Senarillos** (`marcosenarillos@gmail.com`).
