import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import worker from '../dist/worker.js';
test('study pages use a reusable image asset instead of megabytes of inline image data',async()=>{
 for(const path of ['/','/account']){
  const response=await worker.fetch(new Request('https://physics.example'+path),{});
  const html=await response.text();assert.equal(response.status,200);
  assert.ok(Buffer.byteLength(html)<700000,'Page must stay below the 700 KB uncompressed document budget');
  assert.doesNotMatch(html,/data:image\/png;base64/);
  const asset=html.match(/\/assets\/lecture-atlas-[a-f0-9]{12}\.png/);assert.ok(asset);
  assert.ok(existsSync(new URL('../public'+asset[0],import.meta.url)));
 }
 const headers=readFileSync(new URL('../public/_headers',import.meta.url),'utf8');assert.match(headers,/max-age=31536000, immutable/);
});
