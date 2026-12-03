/**
 * Narrates history chapters locally with Chatterbox Multilingual (MIT), run by
 * scripts/narrate/local/synth.py in its own uv environment. Free and offline.
 *
 *   pnpm narrate --samples              render one paragraph with a few voice settings
 *   pnpm narrate 01-india-antiga [...]  narrate chapters into assets/audiobook
 *   --allow-over                        go past the character ceiling (time guard)
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { assemble, charCount, pronounce, type Segment } from './assemble';
import { pronunciation } from './pronunciation';

type Voice = {
  engine: 'chatterbox';
  language: string;
  exaggeration: number;
  cfgWeight: number;
  temperature: number;
  audioPrompt: string | null;
  chosen: boolean;
};
type Paragraph = { text: string; quote?: { text: string }; startMs?: number };
type ChapterFile = { id: string; paragraphs: Paragraph[]; durationMs?: number; audio?: string; [k: string]: unknown };

const ROOT = resolve(__dirname, '..', '..');
const HISTORY = join(ROOT, 'content', 'history');
const ASSETS = join(ROOT, 'assets', 'audiobook');
const CACHE = join(ROOT, '.narration-cache');
const REGISTRY = join(ROOT, 'content', 'audio.ts');
const LOCAL = join(ROOT, 'scripts', 'narrate', 'local');
const SAMPLE_RATE = 24_000; // Chatterbox output rate
// Local synthesis costs time, not money: keep one run to about a part of the book.
const CEILING = 120_000;

function pcmFromWav(buf: Buffer): Int16Array {
  let offset = 12;
  while (offset < buf.length - 8) {
    const id = buf.toString('ascii', offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    if (id === 'data') {
      const data = buf.subarray(offset + 8, offset + 8 + size);
      return new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
    }
    offset += 8 + size;
  }
  throw new Error('TTS response has no WAV data chunk');
}

function wavFromPcm(pcm: Int16Array): Buffer {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.byteLength, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.byteLength, 40);
  return Buffer.concat([header, Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength)]);
}

/** Brings speech to a steady loudness (RMS ≈ -20 dBFS) without clipping. */
function normalize(pcm: Int16Array): Int16Array {
  let sum = 0;
  let peak = 1;
  for (const s of pcm) {
    sum += s * s;
    peak = Math.max(peak, Math.abs(s));
  }
  const rms = Math.sqrt(sum / Math.max(1, pcm.length));
  const gain = Math.min((0.1 * 32767) / Math.max(1, rms), (0.95 * 32767) / peak);
  return Int16Array.from(pcm, (s) => Math.max(-32768, Math.min(32767, Math.round(s * gain))));
}

function cacheFile(text: string, voice: Voice): string {
  const spoken = pronounce(text, pronunciation);
  const settings = { ...voice, chosen: undefined };
  const key = createHash('sha256').update(JSON.stringify({ spoken, settings })).digest('hex');
  return join(CACHE, `${key}.wav`);
}

/** Synthesizes every text not cached yet in one model run, then returns PCM for all. */
function synthesizeAll(texts: string[], voice: Voice): Int16Array[] {
  mkdirSync(CACHE, { recursive: true });
  const missing = [...new Set(texts)].filter((t) => !existsSync(cacheFile(t, voice)));
  if (missing.length > 0) {
    const jobsFile = join(CACHE, 'jobs.json');
    const jobs = missing.map((t) => ({ text: pronounce(t, pronunciation), out: cacheFile(t, voice) }));
    writeFileSync(jobsFile, JSON.stringify({ voice, jobs }));
    console.log(`synthesizing ${missing.length} paragraph(s) locally...`);
    execFileSync('uv', ['run', '--project', LOCAL, 'python', join(LOCAL, 'synth.py'), jobsFile], {
      stdio: 'inherit',
      env: {
        ...process.env,
        HF_HOME: join(CACHE, 'hf'),
        UV_CACHE_DIR: join(CACHE, 'uv'),
        // Keep the Python environment inside the ignored cache (out of lint and type checks).
        UV_PROJECT_ENVIRONMENT: join(CACHE, 'venv'),
      },
    });
  }
  return texts.map((t) => pcmFromWav(readFileSync(cacheFile(t, voice))));
}

function encode(pcm: Int16Array, target: string): void {
  const wav = join(CACHE, 'last-render.wav');
  writeFileSync(wav, wavFromPcm(normalize(pcm)));
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '48000', wav, target]);
}

function chapterPath(id: string): string {
  const file = readdirSync(HISTORY).find((f) => f === `${id}.json`);
  if (!file) throw new Error(`No chapter file for "${id}" in content/history`);
  return join(HISTORY, file);
}

/** Adds the chapter audio to content/audio.ts (Metro needs a static require per file). */
function register(key: string): void {
  const source = readFileSync(REGISTRY, 'utf8');
  if (source.includes(`'${key}'`)) return;
  const line = `  '${key}': require('../assets/audiobook/${key}.m4a'),`;
  const updated = source.includes('= {};')
    ? source.replace('= {};', `= {\n${line}\n};`)
    : source.replace(/\n};\s*$/, `\n${line}\n};\n`);
  writeFileSync(REGISTRY, updated);
}

/** Same paragraph with a few reference voices and settings, to choose by ear. */
function samples(voice: Voice): void {
  const chapter = JSON.parse(readFileSync(chapterPath('01-india-antiga'), 'utf8')) as ChapterFile;
  const text = chapter.paragraphs[0].text;
  // Synthetic pt-BR male references (Kokoro, Apache 2.0): Brazilian accent, no real person cloned.
  const alex = 'scripts/narrate/voices/kokoro-pm_alex.wav';
  const santa = 'scripts/narrate/voices/kokoro-pm_santa.wav';
  const variants: Record<string, Partial<Voice>> = {
    'alex-serena': { audioPrompt: alex, exaggeration: 0.5, cfgWeight: 0.3 },
    'alex-viva': { audioPrompt: alex, exaggeration: 0.6, cfgWeight: 0.4 },
    'santa-serena': { audioPrompt: santa, exaggeration: 0.5, cfgWeight: 0.3 },
    'santa-viva': { audioPrompt: santa, exaggeration: 0.6, cfgWeight: 0.4 },
  };
  const out = join(CACHE, 'samples');
  mkdirSync(out, { recursive: true });
  for (const [name, change] of Object.entries(variants)) {
    const [pcm] = synthesizeAll([text], { ...voice, ...change });
    const target = join(out, `chatterbox-${name}.m4a`);
    encode(pcm, target);
    console.log(`sample: ${target}`);
  }
}

function narrate(ids: string[], voice: Voice, allowOver: boolean): void {
  if (!voice.chosen) throw new Error('Choose the voice first (pnpm narrate --samples), then set "chosen": true in voice.json');
  const files = ids.map((id) => ({ id, path: chapterPath(id) }));
  const chapters = files.map((f) => JSON.parse(readFileSync(f.path, 'utf8')) as ChapterFile);
  const chars = charCount(chapters as never);
  console.log(`characters to send: ${chars} (ceiling ${CEILING})`);
  if (chars > CEILING && !allowOver) throw new Error('Over the character ceiling; pass --allow-over to continue');
  mkdirSync(ASSETS, { recursive: true });
  for (const [i, chapter] of chapters.entries()) {
    const plan: { text: string; kind: Segment['kind'] }[] = [];
    const firstSegment: number[] = [];
    for (const p of chapter.paragraphs) {
      firstSegment.push(plan.length);
      plan.push({ text: p.text, kind: 'paragraph' });
      if (p.quote) plan.push({ text: p.quote.text, kind: 'quote' });
    }
    const pcms = synthesizeAll(plan.map((x) => x.text), voice);
    const segments: Segment[] = plan.map((x, j) => ({ pcm: pcms[j], kind: x.kind }));
    const { pcm, startsMs, durationMs } = assemble(segments, SAMPLE_RATE);
    const key = `history-${chapter.id.slice(0, 2)}`;
    encode(pcm, join(ASSETS, `${key}.m4a`));
    chapter.paragraphs = chapter.paragraphs.map((p, j) => ({ ...p, startMs: startsMs[firstSegment[j]] }));
    chapter.durationMs = durationMs;
    chapter.audio = key;
    writeFileSync(files[i].path, JSON.stringify(chapter, null, 2) + '\n');
    register(key);
    console.log(`narrated ${chapter.id}: ${(durationMs / 60000).toFixed(1)} min -> assets/audiobook/${key}.m4a`);
  }
}

function main(): void {
  const args = process.argv.slice(2);
  const voice = JSON.parse(readFileSync(join(__dirname, 'voice.json'), 'utf8')) as Voice;
  if (args.includes('--samples')) return samples(voice);
  const ids = args.filter((a) => !a.startsWith('--'));
  if (ids.length === 0) throw new Error('Pass chapter ids, e.g. pnpm narrate 01-india-antiga');
  return narrate(ids, voice, args.includes('--allow-over'));
}

try {
  main();
} catch (e: unknown) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}
