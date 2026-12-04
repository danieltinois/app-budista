# Audiobook, slice 1 (infrastructure, design, chapter 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the "História" tab with a working audiobook player (lock screen, resume, synced script, speed, sleep timer, mini-player) and chapter 1 narrated by a local Chatterbox voice chosen by Daniel (amended: was Google TTS).

**Architecture:** Chapters are JSON content in the `content` module; a new `audiobook` module (api + impl) owns the player state machine (over an `AudioPort` so it is testable) and listening progress in SQLite; a dev-only script narrates chapters with Google Cloud TTS and writes the audio asset plus paragraph timings back into the chapter JSON. Screens follow the approved Figma design.

**Tech Stack:** Expo SDK 58, TypeScript, Expo Router, expo-audio 58, expo-sqlite, Reanimated (via `ui/impl/motion.tsx` only), Jest + RNTL, Maestro; Node 24 + `@google-cloud/text-to-speech` 7.x (dev), `afconvert` (macOS).

**Spec:** `docs/superpowers/specs/2026-12-03-audiobook-design.md`

## Global Constraints

- Design before code: every new or changed screen is approved by Daniel in the Figma file `23CA6ornc3DLNSNC7Sn1qU` (light and dark, D · Cozy tokens) before it is coded.
- Module rules: `src/modules/<name>/{api,impl}`; impl imports APIs only; screens import APIs only; no new exception in `module-rules.json`. `pnpm check:modules` must pass.
- Practice days are derived from the practice log; never store a streak.
- Canonical quotes only from Bhikkhu Sujato's CC0 translations with the reference shown; AI text has `review: pending`; every chapter shows "Narrado por voz de IA · roteiro com revisão pendente".
- Credentials: Application Default Credentials only (`gcloud auth application-default login`); never read, print or commit keys; project id from `GOOGLE_CLOUD_PROJECT`.
- Narration cost guard: default ceiling 900,000 characters per run (inside the monthly free quota); exceed only with `--allow-over`.
- Audio format: AAC mono 48 kbps `.m4a` in `assets/audiobook/history-NN.m4a`; pauses 0.6 s between paragraphs, 1.2 s around quotes.
- Heard threshold: position ≥ 95% of `durationMs`; practice recorded once per chapter with origin `'listening'`.
- Rates: `0.8 | 1 | 1.25 | 1.5`; sleep timer: `15 | 30` minutes or off; position saved every 5 s while playing, on pause, on app background.
- Lock-screen controls require `interruptionMode: 'doNotMix'` while a chapter plays; restore `'mixWithOthers'` on close.
- Tests run with the React Compiler on; motion and cues are mocked (`test/setup.ts`); Reanimated only inside `src/modules/ui/impl/motion.tsx`.
- Git: branch `feat/audiobook`, Conventional Commits, atomic, no AI attribution; slice ends with a PR to `main` and tag `v0.3.0`.

## Review Focus

- App killed or backgrounded mid-chapter: reopening resumes within 5 s of where it stopped (save on `AppState` change to `background`).
- Switching chapter while one plays: the old position is saved, the new one loads at its own resume point, only one sound plays.
- Seeking or skipping past the end (+15 s near the end, tap last paragraph): clamps to duration, marks heard once, never records practice twice.
- Sleep timer firing while paused or after the chapter ended: no crash, timer cleared, state stays consistent.
- Chapter not narrated yet (no `audio`): listed as "Em breve", not playable, no crash in the player route if opened by deep link.

---

### Task 1: Design the audiobook screens in Figma (approval gate)

**Files:** none in the repo (Figma file `23CA6ornc3DLNSNC7Sn1qU`, new row "Audiolivro").

**Interfaces:**
- Produces: approved artboards (light and dark) for: História tab list (parts, chapter states: not heard, in progress, heard, em breve), Player (orb with lotus, synced script with highlighted paragraph and a quote card, controls, speed and sleep sheet, AI notice and sources), mini-player above the 4-tab bar, end-of-chapter state, Progresso with "capítulos ouvidos". Tab order: Trilha, História, Meditar, Progresso.

- [ ] **Step 1:** Build the artboards with the `D · Cozy` variables (light), clone to dark by switching the collection mode.
- [ ] **Step 2:** Screenshot each artboard, fix spacing/contrast issues, send them to Daniel.
- [ ] **Step 3:** STOP until Daniel approves; apply requested changes with before/after artboards side by side.

### Task 2: History content model and validation

**Files:**
- Modify: `src/modules/content/api/index.ts` (types + `ContentService` methods)
- Modify: `src/modules/content/impl/validate.ts`, `src/modules/content/impl/index.ts`
- Create: `content/history/parts.json`, `content/history/01-india-antiga.json` (stub: title, summary, sources, 3 short placeholder-free paragraphs written for real, no timings yet)
- Modify: `content/index.ts` (`rawHistoryParts`, `rawChapters`)
- Test: `src/modules/content/impl/history.test.ts`

**Interfaces:**
- Produces (API): `HistoryPart`, `HistoryParagraph`, `HistoryChapter` exactly as in the spec; `ContentService.listHistoryParts(): HistoryPart[]`, `listChapters(): HistoryChapter[]` (part order, then chapter order), `getChapter(id): HistoryChapter | undefined`; `createContentService(rawUnits, rawLessons, rawHistoryParts?, rawChapters?)`.

- [ ] **Step 1: Write failing tests** `history.test.ts`: `lists the bundled parts and chapters in order` (5 parts, chapter `01-india-antiga` first, `review === 'pending'`); `rejects a chapter quote without source` (throws `'every quote needs a "source"'`); `rejects timings that do not increase` (paragraphs `startMs` `[0, 500, 400]` → throws `'startMs must increase'`); `rejects narrated chapter whose duration is not after the last paragraph` (`durationMs: 400`, last `startMs: 500` → throws `'durationMs'`); `rejects a part pointing to a missing chapter` (throws `'not found'`).
- [ ] **Step 2: Run** `pnpm exec jest src/modules/content` → FAIL (types/methods missing).
- [ ] **Step 3: Implement** `parseChapter(raw): HistoryChapter` and `parseHistoryPart(raw)` in `validate.ts` reusing `quote()`; timings are optional but, if any paragraph has `startMs`, all must, first is `0`, strictly increasing, and `durationMs > last startMs`; extend `createContentService`.
- [ ] **Step 4: Run** `pnpm exec jest src/modules/content` → PASS; `pnpm typecheck` → no errors.
- [ ] **Step 5: Commit** `feat(content): add the history chapter model and validation`.

### Task 3: Listening practice origin and listening progress

**Files:**
- Modify: `src/modules/progress/api/index.ts` (`PracticeOrigin = 'lesson' | 'meditation' | 'listening'`)
- Create: `src/modules/audiobook/api/index.ts` (progress part), `src/modules/audiobook/impl/listening-progress.ts`
- Modify: `module-rules.json` (`modules` gains `"audiobook"`)
- Test: `src/modules/audiobook/impl/listening-progress.test.ts`

**Interfaces:**
- Produces (API): `ChapterProgress = { chapterId: string; positionMs: number; heardAt: string | null; updatedAt: string }`; `ListeningProgress { getChapterProgress(id): Promise<ChapterProgress | null>; listProgress(): Promise<ChapterProgress[]>; savePosition(id, positionMs): Promise<void>; markHeard(id, listenedSeconds): Promise<boolean> /* true only the first time */; lastInProgress(): Promise<ChapterProgress | null> }`; `listeningSchema: string`; `createListeningProgress(db: SqlDatabase, clock: Clock, progress: ProgressService): ListeningProgress`.

- [ ] **Step 1: Write failing tests**: `saves and resumes the position`; `marks heard once and records one practice` (`markHeard` twice → `[true, false]`, `getPracticeSummary().totalDays === 1`); `lastInProgress ignores heard chapters` (heard `a`, position on `b` → returns `b`); `keeps position after heard` (re-listening does not reset `heardAt`).
- [ ] **Step 2: Run** `pnpm exec jest src/modules/audiobook` → FAIL.
- [ ] **Step 3: Implement** table `listening_progress(chapter_id TEXT PK, position_ms INTEGER NOT NULL, heard_at TEXT, updated_at TEXT NOT NULL)`; `markHeard` sets `heard_at` only when null and then calls `progress.recordPractice('listening', listenedSeconds)`.
- [ ] **Step 4: Run** tests and `pnpm check:modules` → PASS, no violations.
- [ ] **Step 5: Commit** `feat(audiobook): track listening progress and count heard chapters as practice`.

### Task 4: Player timing helpers

**Files:**
- Create: `src/modules/audiobook/impl/timing.ts`
- Test: `src/modules/audiobook/impl/timing.test.ts`

**Interfaces:**
- Produces: `paragraphAt(startsMs: number[], positionMs: number): number` (index of last start ≤ position, 0 before the first); `clampPosition(positionMs, durationMs): number`; `isHeard(positionMs, durationMs): boolean` (≥ 0.95 × duration); `sleepDeadline(nowMs: number, minutes: 15 | 30 | null): number | null`.

- [ ] **Step 1: Write failing tests**: `paragraphAt([0,1000,5000], 999) === 0`, `(…, 1000) === 1`, `(…, 99999) === 2`, `(…, -5) === 0`; `clampPosition(-10, 100) === 0`, `clampPosition(150, 100) === 100`; `isHeard(95, 100) === true`, `isHeard(94, 100) === false`; `sleepDeadline(1000, 15) === 901000`, `sleepDeadline(1000, null) === null`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** (binary search not required; linear is fine for < 200 paragraphs). **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(audiobook): add player timing helpers`.

### Task 5: Audiobook player state machine

**Files:**
- Modify: `src/modules/audiobook/api/index.ts` (player part)
- Create: `src/modules/audiobook/impl/player.ts`
- Test: `src/modules/audiobook/impl/player.test.ts` (with a `FakeAudioPort` and test clock)

**Interfaces:**
- Consumes: `ContentService.getChapter`, `ListeningProgress` (Task 3), timing helpers (Task 4).
- Produces (API): `PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'ended'`; `Rate = 0.8 | 1 | 1.25 | 1.5`; `PlayerSnapshot = { chapterId: string | null; status: PlayerStatus; positionMs: number; durationMs: number; paragraphIndex: number; rate: Rate; sleepEndsAt: number | null }`; `AudiobookPlayer { load(chapterId, opts: { resume: boolean }): Promise<void>; play(): void; pause(): void; seekBy(ms: number): void; seekToParagraph(i: number): void; setRate(r: Rate): void; setSleepTimer(min: 15 | 30 | null): void; close(): Promise<void>; snapshot(): PlayerSnapshot; subscribe(fn: (s: PlayerSnapshot) => void): () => void; onAppBackground(): Promise<void> }`; `AudioPort { open(source: number, meta: { title: string; artist: string }): void; play(); pause(); seekTo(ms); setRate(r); positionMs(): number; durationMs(): number; onTick(fn: (positionMs: number, finished: boolean) => void): () => void; release(): void }`; `createAudiobookPlayer(deps: { content; listening: ListeningProgress; port: AudioPort; audioSource: (key: string) => number | undefined; clock: Clock }): AudiobookPlayer`.

- [ ] **Step 1: Write failing tests**: `loads at the saved position when resume is true`; `starts at 0 when resume is false`; `seekBy clamps to [0, duration]`; `seekToParagraph seeks to the paragraph startMs`; `saves position every 5 s of playback and on pause` (ticks at 0..12 s → 2 saves before pause, 1 on pause); `marks heard once when crossing 95% and emits ended on finish`; `loading another chapter saves the current position first`; `sleep timer pauses at the deadline and clears itself`; `sleep deadline passing while paused or ended only clears the timer` (no play/pause call on the port, `sleepEndsAt === null`); `refuses to load a chapter without audio` (rejects with `'not narrated'`); `onAppBackground saves the position`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** the state machine; ticks come from `port.onTick`; sleep checked on each tick against `clock.now()`.
- [ ] **Step 4: Run** `pnpm exec jest src/modules/audiobook` → PASS.
- [ ] **Step 5: Commit** `feat(audiobook): add the player state machine`.

### Task 6: expo-audio port and wiring

**Files:**
- Create: `src/modules/audiobook/impl/expo-audio-port.ts`, `content/audio.ts` (static `require` registry: `history-01` → `assets/audiobook/history-01.m4a`)
- Modify: `src/services/index.ts` (`Services` gains `listening: ListeningProgress`; schema includes `listeningSchema`), `src/services/provider.tsx` (creates `audiobook: AudiobookPlayer` with the expo port; `AppState` `background` → `onAppBackground()`), `src/screens/lesson/lesson-screen.test.tsx` mock (adds `audiobook` stub)
- Test: `src/services/services.test.ts` (listening service wired)

**Interfaces:**
- Consumes: `AudioPort` (Task 5). Produces: `useServices().audiobook` and `useServices().listening`; hook `useAudiobook(): PlayerSnapshot` in `src/screens/audiobook/use-audiobook.ts` (subscribe/unsubscribe).

- [ ] **Step 1: Write failing test** in `services.test.ts`: `wires listening progress` (`await services.listening.listProgress()` → `[]`).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** the port on `createAudioPlayer`: `setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' })` on open, `setActiveForLockScreen(true, { title, artist: 'A história do budismo' })`, `playbackStatusUpdate` → tick; `release()` clears lock screen and restores `'mixWithOthers'`.
- [ ] **Step 4: Run** all checks: `pnpm typecheck && pnpm lint && pnpm check:modules && pnpm test` → all pass.
- [ ] **Step 5: Commit** `feat(audiobook): play chapters with expo-audio and lock-screen controls`.

### Task 7: Narration pipeline

**Files:**
- Create: `scripts/narrate/narrate.ts` (CLI), `scripts/narrate/assemble.ts`, `scripts/narrate/pronunciation.ts`, `scripts/narrate/voice.json` (`{ "languageCode": "pt-BR", "name": "", "speakingRate": 0.95, "pitch": 0 }`), `scripts/narrate/assemble.test.ts`
- Modify: `package.json` (devDeps `@google-cloud/text-to-speech@^7.2.0`, `tsx`; script `"narrate": "tsx scripts/narrate/narrate.ts"`), `.gitignore` (`.narration-cache/`)

**Interfaces:**
- Produces: `pronounce(text: string, dict: Record<string, string>): string`; `charCount(chapters: HistoryChapter[]): number`; `assemble(segments: { pcm: Int16Array; kind: 'paragraph' | 'quote' }[], rate: number): { pcm: Int16Array; startsMs: number[]; durationMs: number }` (pause 600 ms between paragraphs, 1200 ms before and after quote segments); CLI flags `--samples`, `--allow-over`, chapter ids.

- [ ] **Step 1: Write failing tests** `assemble.test.ts`: two 1 s paragraphs at 48 kHz → `startsMs [0, 1600]`, `durationMs 2600`; paragraph + quote + paragraph → `startsMs [0, 2200, 4400]`; `pronounce('dukkha e taṇhā', { dukkha: 'dúka', 'taṇhā': 'tânha' }) === 'dúka e tânha'` (whole-word, case-insensitive); `charCount` sums paragraph and quote text.
- [ ] **Step 2: Run** `pnpm exec jest scripts/narrate` → FAIL (add `scripts` to Jest roots if needed). **Step 3: Implement**; `narrate.ts` synthesizes `LINEAR16` 48 kHz per paragraph with ADC, caches by sha256 of text + voice config in `.narration-cache/`, writes WAV, normalizes loudness, encodes with `afconvert -f m4af -d aac -b 48000`, writes `startMs`/`durationMs`/`audio` into the chapter JSON, prints the character count and aborts over the ceiling without `--allow-over`. `--samples` renders the same sample paragraph with 4 pt-BR neural voices into `.narration-cache/samples/`.
- [ ] **Step 4: Run** tests → PASS; `pnpm lint` → clean.
- [ ] **Step 5: Commit** `feat(narration): add the Google TTS narration pipeline`.

### Task 8: Choose the voice (human gate)

**Files:** Modify: `scripts/narrate/voice.json` (`name` filled).

- [ ] **Step 1:** Daniel runs `! gcloud auth application-default login` and sets `GOOGLE_CLOUD_PROJECT`; run `pnpm narrate --samples`.
- [ ] **Step 2:** Send the 4 samples to Daniel; STOP until he picks one.
- [ ] **Step 3: Commit** `chore(narration): use the voice chosen by ear`.

### Task 9: Chapter 1 script and audio

**Files:**
- Modify: `content/history/01-india-antiga.json` (full script, 1,200–1,700 words, sources, `review: pending`), `scripts/narrate/pronunciation.ts` (terms used in the chapter)
- Create: `assets/audiobook/history-01.m4a`; Modify: `content/audio.ts`

- [ ] **Step 1:** Write the script: India of the 5th century BCE (Vedic religion, śramaṇa movements, renunciants, kamma and rebirth debates), dates presented as debated; any Buddha quote only from Sujato CC0 with reference; send the text to Daniel.
- [ ] **Step 2:** Run `pnpm narrate 01-india-antiga`; expected: character count printed under the ceiling, asset written, JSON has increasing `startMs` and `durationMs`.
- [ ] **Step 3:** Run `pnpm exec jest src/modules/content` → PASS (timings validated).
- [ ] **Step 4:** Send the m4a to Daniel; STOP until he approves the narration.
- [ ] **Step 5: Commit** `feat(content): add chapter 1 of the history with narration`.

### Task 10: História tab and chapter list

**Files:**
- Create: `src/app/(tabs)/historia.tsx`, `src/screens/audiobook/chapter-row.tsx`, `src/screens/audiobook/history-list.test.tsx`
- Modify: `src/app/(tabs)/_layout.tsx` (tab order Trilha, História, Meditar, Progresso), `src/screens/tab-bar.tsx` (icon + label "História"), `src/modules/ui/impl/icons.tsx` (`BookIcon` from the approved design)

**Interfaces:** Consumes `content.listHistoryParts/listChapters`, `listening.listProgress/lastInProgress`.

- [ ] **Step 1: Write failing test** `history-list.test.tsx`: renders 5 part titles; chapter 1 row shows its duration and state "não ouvido"; a chapter without `audio` shows "Em breve" and has `accessibilityState.disabled`; with progress saved on chapter 1, "Continuar ouvindo" appears.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** per the approved Figma screen (FocusIn entrance like other tabs; rows open `/historia/[id]`). **Step 4: Run** → PASS; lint, typecheck, modules pass.
- [ ] **Step 5: Commit** `feat: add the História tab with parts and chapters`.

### Task 11: Player screen with synced script

**Files:**
- Create: `src/app/historia/[id].tsx`, `src/screens/audiobook/transcript.tsx`, `src/screens/audiobook/controls.tsx`, `src/screens/audiobook/player-screen.test.tsx`

**Interfaces:** Consumes `useServices().audiobook`, `useAudiobook()`, `content.getChapter`.

- [ ] **Step 1: Write failing tests**: highlights the paragraph from `snapshot.paragraphIndex` (`testID="paragraph-1"` has `accessibilityState.selected`); tapping a paragraph calls `seekToParagraph(index)`; speed control cycles `1 → 1.25 → 1.5 → 0.8 → 1`; sleep control cycles `off → 15 → 30 → off`; shows "Narrado por voz de IA · roteiro com revisão pendente" and the sources; a chapter without audio renders "Em breve" and no controls.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** per Figma; transcript auto-scrolls to the current paragraph; quote paragraphs use `QuoteCard`. **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: add the chapter player with synced script`.

### Task 12: Mini-player, end of chapter and Progresso

**Files:**
- Create: `src/screens/audiobook/mini-player.tsx`, `src/screens/audiobook/mini-player.test.tsx`
- Modify: `src/screens/tab-bar.tsx` (render mini-player above the bar), `src/app/historia/[id].tsx` (ended state: `feel.complete()`, "Capítulo ouvido", "Próximo capítulo"), `src/app/(tabs)/progresso.tsx` ("capítulos ouvidos" stat)

- [ ] **Step 1: Write failing tests**: mini-player hidden when `status` is `idle` or `ended`; visible with title when `paused` mid-chapter; its button toggles play/pause; Progresso shows `stat-chapters` with the heard count.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** per Figma. **Step 4: Run** all checks → pass.
- [ ] **Step 5: Commit** `feat: add the mini-player and the end-of-chapter state`.

### Task 13: Black-box test, build and PR

**Files:**
- Create: `e2e/05-history.yaml`; Modify: `e2e/run.sh` (include it)

- [ ] **Step 1:** Prebuild + pod install (new native config: none expected), build Release for simulator and iPhone; install on Daniel's iPhone; tag `v0.3.0`.
- [ ] **Step 2:** Client agent (no source code) runs `e2e/run.sh v0.3.0` including: open História, play chapter 1, seek near the end, see "Capítulo ouvido" and the practice day, terminate + relaunch, resume at the saved position; screenshots to `e2e/screenshots/v0.3.0/`.
- [ ] **Step 3:** Fix any reported bug with a test first; send screenshots to Daniel.
- [ ] **Step 4:** Push `feat/audiobook`, open PR to `main` with the slice summary; CI green.
