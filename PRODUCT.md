# PRODUCT.md — Quizzer

## Purpose
Quizzer is a reusable, precision technical study and exam-simulation workbench. It loads modular JSON quiz packs (bundled in `src/data/quizzes/*/pack.json` or imported locally in the browser) and provides immediate diagnostic learning feedback alongside faithful timed exam simulation with configurable penalty scoring.

## Audience & Usage Scene
University engineering and science students preparing under time pressure on laptops or phones, across daylight desk sessions and late-night review sessions. Every screen prioritizes scannability, zero distraction, keyboard fluency, and clear mathematical rendering.

## Core Capabilities
- **Quiz Hub**: Lists all active packs with topic counts, mastery bars, and direct launch into Study or Exam Simulation. When no packs are installed, guides the user to import a `.json` pack or download a starter template.
- **Study Mode**: Filterable question queue (topic, question type, pending/missed/mastered status, shuffle). Selecting an option immediately reveals why the answer is right or why the chosen option is wrong, followed by a step-by-step derivation and breakdown of every remaining option.
- **Exam Simulator**: Stratified timed exam respecting each pack's `examConfig` (section weights, penalty formula `1/(n-1)`, blank answers = 0 penalty, question matrix, review flags, and graded review).
- **Reference Sheet Drawer**: Optional pack-defined formula sheet rendered with bundled KaTeX and crisp vector schematics.
- **Automatic Expiry & Clean Reset**: Packs declaring an ISO `expiresAt` timestamp are automatically removed from the UI and `localStorage` on expiry, and purged from the repository by a scheduled workflow.

## Language & Identity
- Permanent UI chrome, controls, importer, and documentation: **Catalan**.
- Individual quiz packs supply their own language (e.g. Spanish, Catalan, English) so technical terminology stays faithful to each exam.
- Aesthetic commitment: Swiss Technical Manual (Braun / Dieter Rams — Operate mode). Restrained warm-neutral light chassis default, matte dark chassis toggle, Public Sans + JetBrains Mono (`tabular-nums`), single signal red-orange accent, crisp 1px rules, zero decorative clutter.
