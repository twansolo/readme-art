import {test} from 'node:test';
import assert from 'node:assert/strict';
import {packageFiles,zip,icon} from '../browser-extension/scripts/package.mjs';
import {crc32} from 'node:zlib';
test('store packages have identical bounded code and distinct browser-only manifests',()=>{
 const chromium=packageFiles('chromium'),firefox=packageFiles('firefox');
 assert.equal(chromium.version,firefox.version);
 const cm=JSON.parse(chromium.files.get('manifest.json')),fm=JSON.parse(firefox.files.get('manifest.json'));
 assert.equal(cm.minimum_chrome_version,'120');assert.equal(cm.browser_specific_settings,undefined);
 assert.equal(fm.minimum_chrome_version,undefined);assert.equal(fm.browser_specific_settings.gecko.id,'art-everywhere@readme.art');
 assert.deepEqual(fm.browser_specific_settings.gecko.data_collection_permissions,{required:['none']});
 for(const m of [cm,fm]){
  assert.deepEqual(m.permissions,['storage']);
  assert.deepEqual(m.content_scripts[0].matches,['https://github.com/*','https://gitlab.com/*']);
  assert.equal(m.manifest_version,3);
 }
 assert.deepEqual([...chromium.files.keys()],[...firefox.files.keys()]);
 for(const [name,data] of chromium.files)if(name!=='manifest.json')assert.deepEqual(data,firefox.files.get(name),name);
 assert.equal(chromium.files.has('LICENSE'),true);
 assert.equal(chromium.files.has('icons/icon-128.png'),true);
 assert.ok(cm.content_scripts[0].js.every(n=>chromium.files.has(n)));
});
test('zip archive is deterministic, root-level, and all local records have correct CRC and exact contents',()=>{
 const {files}=packageFiles('chromium'),bytes=zip(files);assert.deepEqual(bytes,zip(packageFiles('chromium').files));
 let offset=0;const names=[];
 while(bytes.readUInt32LE(offset)===0x04034b50){
  const length=bytes.readUInt32LE(offset+18),n=bytes.readUInt16LE(offset+26),extra=bytes.readUInt16LE(offset+28);
  const name=bytes.subarray(offset+30,offset+30+n).toString(),start=offset+30+n+extra,data=bytes.subarray(start,start+length);
  assert.equal(bytes.readUInt32LE(offset+14),crc32(data));assert.deepEqual(data,files.get(name));names.push(name);offset=start+length;
 }
 assert.ok(names.includes('manifest.json'));assert.equal(names.length,files.size);
 assert.equal(bytes.readUInt32LE(offset),0x02014b50);assert.equal(bytes.readUInt32LE(bytes.length-22),0x06054b50);
 assert.equal(bytes.readUInt16LE(bytes.length-12),files.size);
 assert.ok(names.every(n=>!n.includes('..')&&!n.startsWith('/')&&!n.includes('node_modules')));
});
test('generated icon sizes are valid PNGs with stable dimensions',()=>{
 for(const size of [16,32,48,96,128]){
  const bytes=icon(size);assert.equal(bytes.subarray(1,4).toString(),'PNG');
  assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);assert.deepEqual(bytes,icon(size));
 }
});
