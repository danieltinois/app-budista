/**
 * Narrates history chapters with Google Cloud Text-to-Speech.
 *
 *   pnpm narrate --samples              render one paragraph with several pt-BR voices
 *   pnpm narrate 01-india-antiga [...]  narrate chapters into assets/audiobook
 *   --allow-over                        go past the character ceiling
 *
 * Auth: Application Default Credentials (`gcloud auth application-default login`);
 * project from GOOGLE_CLOUD_PROJECT. No key file is read or written here.
 */
import { TextToSpeechClient } from '@google-cloud/text-to-speech';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { assemble, charCount, pronounce, type Segment } from './assemble';
import { pronunciation } from './pronunciation';

type Voice = { languageCode: string; name: string; speakingRate: number; pitch: number };
type Paragraph = { text: string; quote?: { text: string }; startMs?: number };
type ChapterFile = { id: string; paragraphs: Paragraph[]; durationMs?: number; audio?: string; [k: string]: unknown };

const ROOT = resolve(__dirname, '..', '..');
const HISTORY = join(ROOT, 'content', 'history');
const ASSETS = join(ROOT, 'assets', 'audiobook');
const CACHE = join(ROOT, '.narration-cache');
const REGISTRY = join(ROOT, 'content', 'audio.ts');
const SAMPLE_RATE = 48_000;
const CEILING = 900_000;

const client = new TextToSpeechClient(process.env.GOOGLE_CLOUD_PROJECT ? { projectId: process.env.GOOGLE_CLOUD_PROJECT } : {});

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

async function synthesize(text: string, voice: Voice): Promise<Int16Array> {
  const spoken = pronounce(text, pronunciation);
  const key = createHash('sha256').update(JSON.stringify({ spoken, voice })).digest('hex');
  const file = join(CACHE, `${key}.wav`);
  if (existsSync(file)) return pcmFromWav(readFileSync(file));
  const isChirp = voice.name.includes('Chirp');
  const [response] = await client.synthesizeSpeech({
    input: { text: spoken },
    voice: { languageCode: voice.languageCode, name: voice.name },
    audioConfig: {
      audioEncoding: 'LINEAR16',
      sampleRateHertz: SAMPLE_RATE,
      speakingRate: voice.speakingRate,
      ...(isChirp ? {} : { pitch: voice.pitch }),
    },
  });
  const audio = Buffer.from(response.audioContent as Uint8Array);
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, audio);
  return pcmFromWav(audio);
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

async function samples(voice: Voice): Promise<void> {
  const [list] = await client.listVoices({ languageCode: voice.languageCode });
  const names = (list.voices ?? []).map((v) => v.name ?? '').filter(Boolean);
  const pick = ['Chirp3-HD', 'Neural2', 'Studio', 'Wavenet']
    .flatMap((family) => names.filter((n) => n.includes(family)).slice(0, 2))
    .slice(0, 4);
  const chapter = JSON.parse(readFileSync(chapterPath('01-india-antiga'), 'utf8')) as ChapterFile;
  const text = chapter.paragraphs[0].text;
  const out = join(CACHE, 'samples');
  mkdirSync(out, { recursive: true });
  for (const name of pick) {
    const pcm = await synthesize(text, { ...voice, name });
    const target = join(out, `${name}.m4a`);
    encode(pcm, target);
    console.log(`sample: ${target}`);
  }
}

async function narrate(ids: string[], voice: Voice, allowOver: boolean): Promise<void> {
  if (!voice.name) throw new Error('Choose a voice first: set "name" in scripts/narrate/voice.json');
  const files = ids.map((id) => ({ id, path: chapterPath(id) }));
  const chapters = files.map((f) => JSON.parse(readFileSync(f.path, 'utf8')) as ChapterFile);
  const chars = charCount(chapters as never);
  console.log(`characters to send: ${chars} (ceiling ${CEILING})`);
  if (chars > CEILING && !allowOver) throw new Error('Over the character ceiling; pass --allow-over to continue');
  mkdirSync(ASSETS, { recursive: true });
  for (const [i, chapter] of chapters.entries()) {
    const segments: Segment[] = [];
    const firstSegment: number[] = [];
    for (const p of chapter.paragraphs) {
      firstSegment.push(segments.length);
      segments.push({ pcm: await synthesize(p.text, voice), kind: 'paragraph' });
      if (p.quote) segments.push({ pcm: await synthesize(p.quote.text, voice), kind: 'quote' });
    }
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

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const voice = JSON.parse(readFileSync(join(__dirname, 'voice.json'), 'utf8')) as Voice;
  if (args.includes('--samples')) return samples(voice);
  const ids = args.filter((a) => !a.startsWith('--'));
  if (ids.length === 0) throw new Error('Pass chapter ids, e.g. pnpm narrate 01-india-antiga');
  return narrate(ids, voice, args.includes('--allow-over'));
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
