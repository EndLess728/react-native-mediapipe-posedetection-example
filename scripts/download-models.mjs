#!/usr/bin/env node
// Downloads the MediaPipe pose landmarker models into assets/models/.
// The config plugin copies everything in that folder into the native apps at
// prebuild. Runs on postinstall; existing files are left alone. A failed
// download only warns, so an offline `yarn install` still works.
import { createWriteStream, existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'assets', 'models');
const BASE = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker';
const MODELS = ['pose_landmarker_lite', 'pose_landmarker_full'];

mkdirSync(dir, { recursive: true });
let failed = false;

for (const name of MODELS) {
  const file = join(dir, `${name}.task`);
  if (existsSync(file) && statSync(file).size > 0) continue;
  const url = `${BASE}/${name}/float16/latest/${name}.task`;
  try {
    const res = await fetch(url);
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
    await pipeline(Readable.fromWeb(res.body), createWriteStream(`${file}.part`));
    renameSync(`${file}.part`, file);
    console.log(`✅ Downloaded ${name}.task`);
  } catch (e) {
    failed = true;
    console.warn(`⚠️  Could not download ${name}.task (${e.message}). Run \`yarn models\` later.`);
  }
}

if (failed && process.argv.includes('--strict')) process.exit(1);
