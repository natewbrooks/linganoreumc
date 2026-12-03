import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildImagePathCacheOnce, getAllImages, getAllHeaderImages } from '../api/mediaAPI.js';
import pool from '../database.js';

test('image libraries list newer uploads first after reloading from disk', async () => {
 const dir = fileURLToPath(new URL('../media/images/header/', import.meta.url));
 const names = ['old', 'new'].map(label => 'order-test-' + label + '-' + randomUUID() + '.png');
 fs.mkdirSync(dir, {recursive:true});
 try {
  await pool.query('SELECT 1');
  names.forEach((name, i) => {
   const file = path.join(dir, name);
   fs.writeFileSync(file, 'test fixture', {flag:'wx'});
   const date = new Date(4102444800000 + i * 1000);
   fs.utimesSync(file, date, date);
  });
  buildImagePathCacheOnce();
  for (const handler of [getAllHeaderImages, getAllImages]) {
   let result;
   handler({}, {json(data) {result=data}, status(code) {throw new Error('HTTP '+code)}});
   const relevant = result.map(url => url.split('/').pop()).filter(name => names.includes(name));
   assert.deepEqual(relevant, [...names].reverse());
  }
 } finally {
  for (const name of names) fs.rmSync(path.join(dir,name), {force:true});
  await pool.end();
 }
});
