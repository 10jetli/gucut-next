// 🔐 รีเซ็ตรหัสผ่าน + เพิกถอนโทเคน (CEO อนุมัติแบบ 30 พ.ย. 2569 00:35) — เคสที่ CEO สั่งให้ต้องมี:
//   รีเซ็ตแล้วโทเคนเก่าถูกปฏิเสธใน ≤30 วิ · ปิดผู้ใช้แล้วถูกปฏิเสธ · โทเคนไม่มี v ยังผ่าน
//   (+ รหัสชั่วคราวหมดอายุ 24 ชม. · ต้องเปลี่ยนรหัสก่อน · เปลี่ยนแล้วโทเคนใหม่ผ่าน)
// "คนไม่ใช่เจ้าของรีเซ็ต = 403" อยู่ในเส้น API (ต้องมี Next) ⇒ ยิงจริงบน dev แทน (ดูรายงานส่ง CEO)
import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.STAFF_USERS_LOCAL_DIR = mkdtempSync(join(tmpdir(), 'staff-reset-'))
delete process.env.NETLIFY
const users = await import('../../lib/staff-users.ts')
const sm = await import('../../lib/session-map.ts')
const tk = await import('../../lib/staff-token.ts')

let u
before(async () => {
  const r = await users.addStaffUser('ทดสอบรีเซ็ต', 'pass-เดิม-123', new Date())
  assert.equal(r.ok, true)
  u = r.user
})

const แผนที่ตอน = async (now) => sm.getSessionMap(() => users.staffSessionMap(), now)

test('โทเคนเก่าที่ไม่มี v ยังผ่าน (tokenVersion ตั้งต้น 0) — deploy แล้วไม่มีใครหลุด', async () => {
  sm._resetSessionMapCache()
  const map = await แผนที่ตอน(Date.now())
  assert.equal(sm.ตัดสินโทเคน(map, { u: u.id }), 'ok')
  assert.equal(tk.versionOf({ u: u.id, n: 'x', exp: 0 }), 0)
})

test('รีเซ็ตแล้วโทเคนเก่าถูกปฏิเสธภายใน ≤30 วิ (แคชหมดอายุ) · ระหว่างแคชยังใช้แผนที่เดิม', async () => {
  sm._resetSessionMapCache()
  const t0 = Date.now()
  assert.equal(sm.ตัดสินโทเคน(await แผนที่ตอน(t0), { u: u.id }), 'ok')
  const r = await users.resetStaffUserPassword(u.id)
  assert.equal(r.ok, true)
  assert.match(r.temp, /^[A-Za-z0-9]{16}$/)
  // ภายในหน้าต่างแคช อาจยังผ่าน (ยอมรับได้) — แต่ครบ 30 วิแล้วต้องถูกปฏิเสธ
  const map30 = await แผนที่ตอน(t0 + sm.SESSION_MAP_TTL_MS)
  assert.equal(sm.ตัดสินโทเคน(map30, { u: u.id }), 'revoked')
  // โทเคนใหม่จากรหัสชั่วคราว (v ใหม่ + m) ⇒ ต้องเปลี่ยนรหัสก่อน
  const found = await users.findStaffUserByPassword(r.temp)
  assert.ok(found && found.mustChange === true)
  assert.equal(sm.ตัดสินโทเคน(map30, { u: u.id, v: found.tokenVersion, m: 1 }), 'must-change')
  // รหัสเดิมใช้ไม่ได้แล้ว
  assert.equal(await users.findStaffUserByPassword('pass-เดิม-123'), null)
})

test('เปลี่ยนรหัสแล้ว: โทเคนชั่วคราวถูกปฏิเสธ · โทเคนรุ่นใหม่ผ่าน', async () => {
  sm._resetSessionMapCache()
  const vNow = (await users.staffSessionMap())[u.id].v
  const c = await users.changeOwnStaffPassword(u.id, 'รหัสใหม่-ยาวพอ-1', { expectVersion: vNow })
  assert.equal(c.ok, true)
  const map = await แผนที่ตอน(Date.now())
  assert.equal(sm.ตัดสินโทเคน(map, { u: u.id, v: c.version - 1, m: 1 }), 'revoked')
  assert.equal(sm.ตัดสินโทเคน(map, { u: u.id, v: c.version }), 'ok')
  const s = await tk.signStaffToken({ u: u.id, n: 'x', v: c.version }, 'secret-test')
  assert.equal(tk.versionOf(await tk.verifyStaffToken(s, 'secret-test')), c.version)
})

test('ปิดผู้ใช้แล้วถูกปฏิเสธ (หลังแคชหมด)', async () => {
  sm._resetSessionMapCache()
  const map0 = await แผนที่ตอน(Date.now())
  const v = map0[u.id].v
  assert.equal(await users.setStaffUserActive(u.id, false), true)
  const map = await แผนที่ตอน(Date.now() + sm.SESSION_MAP_TTL_MS)
  assert.equal(sm.ตัดสินโทเคน(map, { u: u.id, v }), 'revoked')
  await users.setStaffUserActive(u.id, true)
})

test('รหัสชั่วคราวหมดอายุ 24 ชม. ⇒ ล็อกอินไม่ได้', async () => {
  const r = await users.resetStaffUserPassword(u.id, new Date(Date.now() - users.TEMP_PASS_TTL_MS - 1000))
  assert.equal(r.ok, true)
  assert.equal(await users.findStaffUserByPassword(r.temp), null)
})

test('อ่านแผนที่ไม่ได้ ⇒ พังทางเปิด (ใช้แผนที่ล่าสุด / ไม่เคยมี = ผ่าน) ไม่ล็อกคนออก', async () => {
  sm._resetSessionMapCache()
  const พัง = () => Promise.reject(new Error('ทดสอบ'))
  const map = await sm.getSessionMap(พัง, Date.now())
  assert.equal(map, null)
  assert.equal(sm.ตัดสินโทเคน(map, { u: 'ใครก็ได้' }), 'ok')
})

test('เพิ่งเปลี่ยนรหัส (โทเคนใหม่กว่าแคช) ⇒ ต้องถามใหม่ทันที ไม่โดนเตะ 30 วิ · โทเคนเก่ากว่าไม่ต้องถาม', async () => {
  const map = { a: { v: 2, a: true, m: false } }
  assert.equal(sm.ต้องถามใหม่(map, { u: 'a', v: 3 }), true)
  assert.equal(sm.ต้องถามใหม่(map, { u: 'a', v: 1 }), false)
  assert.equal(sm.ต้องถามใหม่(map, { u: 'ใหม่', v: 0 }), true)
  assert.equal(sm.ต้องถามใหม่(null, { u: 'a', v: 3 }), false)
})

test('โทเคนที่ถูกเพิกถอนเรียกเปลี่ยนรหัส = ปฏิเสธ (ทั้งด่านตัดสินแบบเดียวกับ middleware และในฟังก์ชันเปลี่ยนรหัส)', async () => {
  const vเก่า = (await users.staffSessionMap())[u.id].v
  const r = await users.resetStaffUserPassword(u.id)
  assert.equal(r.ok, true)
  // ด่านที่เส้น /api/auth/change-password ใช้: ตัดสินโทเคน(staffSessionMap() สด, claims)
  assert.equal(sm.ตัดสินโทเคน(await users.staffSessionMap(), { u: u.id, v: vเก่า }), 'revoked')
  const c = await users.changeOwnStaffPassword(u.id, 'ยึดบัญชีคืน-9999', { expectVersion: vเก่า })
  assert.equal(c.ok, false)
  assert.equal(c.status, 401)
  // รหัสชั่วคราวยังใช้ได้ (ไม่ถูกเปลี่ยนโดยโทเคนเก่า)
  assert.ok(await users.findStaffUserByPassword(r.temp))
})

test('เปลี่ยนเป็นรหัสที่ซ้ำ = ปฏิเสธ (ซ้ำพนักงานอื่น · ซ้ำ env · รหัสชั่วคราวเดิม) ด้วยข้อความกลาง', async () => {
  const b = await users.addStaffUser('คนที่สอง', 'รหัสของบี-1234', new Date())
  assert.equal(b.ok, true)
  const r = await users.resetStaffUserPassword(u.id)
  const v = (await users.staffSessionMap())[u.id].v
  const ซ้ำคน = await users.changeOwnStaffPassword(u.id, 'รหัสของบี-1234', { expectVersion: v })
  assert.equal(ซ้ำคน.ok, false); assert.equal(ซ้ำคน.error, 'รหัสนี้ใช้ไม่ได้ — เลือกรหัสอื่น')
  const ซ้ำenv = await users.changeOwnStaffPassword(u.id, 'รหัสแอดมิน-xyz', { expectVersion: v, envPasswords: ['รหัสแอดมิน-xyz'] })
  assert.equal(ซ้ำenv.ok, false); assert.equal(ซ้ำenv.error, 'รหัสนี้ใช้ไม่ได้ — เลือกรหัสอื่น')
  const ซ้ำชั่วคราว = await users.changeOwnStaffPassword(u.id, r.temp, { expectVersion: v })
  assert.equal(ซ้ำชั่วคราว.ok, false)
  // ข้อความไม่บอกว่าซ้ำกับใคร
  assert.doesNotMatch(String(ซ้ำคน.error), /บี|คนที่สอง|แอดมิน/)
  // เพิ่มผู้ใช้ใหม่ด้วยรหัสซ้ำก็ไม่ได้
  const c = await users.addStaffUser('คนที่สาม', 'รหัสของบี-1234', new Date())
  assert.equal(c.ok, false)
})

test('แคช: อ่านไม่ได้แล้วพัก 5 วิ (ไม่ถามซ้ำทุกคำขอ) · บังคับถามใหม่ไม่เกาะคำถามเก่า · ผลเก่าไม่ทับผลใหม่', async () => {
  sm._resetSessionMapCache()
  let ครั้ง = 0
  const พัง = () => { ครั้ง++; return Promise.reject(new Error('ล่ม')) }
  const t = 1_000_000
  await sm.getSessionMap(พัง, t)
  await sm.getSessionMap(พัง, t + 1000)
  assert.equal(ครั้ง, 1, 'ในช่วงพักต้องไม่ถามซ้ำ')
  assert.equal(sm.ถามล่าสุดล้ม(), true)
  await sm.getSessionMap(พัง, t + sm.SESSION_MAP_BACKOFF_MS + 1)
  assert.equal(ครั้ง, 2)
  // บังคับถามใหม่ขณะคำถามเก่าค้าง ⇒ เริ่มใหม่ และผลเก่าที่มาทีหลังไม่ทับ
  sm._resetSessionMapCache()
  let ปล่อยเก่า
  const เก่า = () => new Promise((res) => { ปล่อยเก่า = () => res({ x: { v: 1, a: true, m: false } }) })
  const pเก่า = sm.getSessionMap(เก่า, t)
  const ใหม่ = await sm.getSessionMap(() => Promise.resolve({ x: { v: 2, a: true, m: false } }), t + 10, true)
  assert.equal(ใหม่.x.v, 2)
  ปล่อยเก่า(); await pเก่า
  assert.equal((await sm.getSessionMap(() => Promise.reject(new Error('ไม่ควรถาม')), t + 20)).x.v, 2)
})

test('โทเคนใหม่กว่าแคชแต่ถามใหม่ไม่ได้ ⇒ พังทางเปิด (ไม่เตะ) แต่ยังเคารพธงต้องเปลี่ยนรหัส', async () => {
  // ตรรกะเดียวกับ middleware: ต้องถามใหม่ && ถามล่าสุดล้ม ⇒ ตัดสินโทเคน(null, claims)
  const map = { a: { v: 1, a: true, m: false } }
  assert.equal(sm.ต้องถามใหม่(map, { u: 'a', v: 2 }), true)
  assert.equal(sm.ตัดสินโทเคน(null, { u: 'a', v: 2 }), 'ok')
  assert.equal(sm.ตัดสินโทเคน(null, { u: 'a', v: 2, m: 1 }), 'must-change')
})

const TTL = 8 * 60 * 60
const ออกตอน = (ms) => Math.floor(ms / 1000) + TTL  // exp ของโทเคนที่ออกเวลา ms

test('ผู้ตรวจ 01:35 P1: โทเคนรุ่นใหม่กว่าแคชไม่โดนเตะ — ถามใหม่ล้ม/ถูกจำกัดก็ตาม · คำขอพร้อมกันหลายตัวผ่านหมด', async () => {
  sm._resetSessionMapCache()
  const t = 2_000_000
  const เก่า = { a: { v: 1, a: true, m: false } }
  await sm.getSessionMap(() => Promise.resolve(เก่า), t)
  const ช้าแล้วล้ม = () => new Promise((_, rej) => setTimeout(() => rej(new Error('ล่ม')), 20))
  const claims = { u: 'a', v: 2, exp: ออกตอน(t + 100) }
  const ผล = await Promise.all([1, 2, 3, 4].map(() => sm.ตัดสินพร้อมแคช(claims, ช้าแล้วล้ม, TTL, t + 200)))
  assert.deepEqual(ผล, ['ok', 'ok', 'ok', 'ok'])
  // ถามใหม่ได้และรุ่นยังเก่ากว่า (ฐานอ่านช้ากว่า) ก็ไม่เตะ — โทเคนเซ็นโดยเซิร์ฟเวอร์รุ่นใหม่กว่า
  sm._resetSessionMapCache()
  await sm.getSessionMap(() => Promise.resolve(เก่า), t)
  assert.equal(await sm.ตัดสินพร้อมแคช(claims, () => Promise.resolve(เก่า), TTL, t + 300), 'ok')
  // รุ่นเก่ากว่า = เพิกถอน
  assert.equal(await sm.ตัดสินพร้อมแคช({ u: 'a', v: 0, exp: ออกตอน(t) }, () => Promise.resolve(เก่า), TTL, t + 400), 'revoked')
})

test('ผู้ตรวจ 01:35 P2: คนที่ถูกลบไม่กลับเข้าได้ตอนเส้นล่ม · ผู้ใช้ใหม่ (โทเคนออกหลังแคช) พังทางเปิด', async () => {
  sm._resetSessionMapCache()
  const t = 3_000_000
  await sm.getSessionMap(() => Promise.resolve({ b: { v: 0, a: true, m: false } }), t)
  const ล่ม = () => Promise.reject(new Error('ล่ม'))
  // โทเคนของ 'x' ออกก่อนแคช แต่ไม่มีชื่อ = ถูกลบ ⇒ เพิกถอน แม้ถามใหม่ไม่ได้
  assert.equal(await sm.ตัดสินพร้อมแคช({ u: 'x', exp: ออกตอน(t - 60_000) }, ล่ม, TTL, t + 1000), 'revoked')
  // โทเคนของ 'ใหม่' ออกหลังแคช ⇒ ถามใหม่ · ล่ม = พังทางเปิด
  assert.equal(await sm.ตัดสินพร้อมแคช({ u: 'ใหม่', exp: ออกตอน(t + 5000) }, ล่ม, TTL, t + 6000), 'ok')
  // ถามได้แล้วยังไม่มีชื่อ ⇒ เพิกถอน
  sm._resetSessionMapCache()
  await sm.getSessionMap(() => Promise.resolve({ b: { v: 0, a: true, m: false } }), t)
  assert.equal(await sm.ตัดสินพร้อมแคช({ u: 'ใหม่2', exp: ออกตอน(t + 5000) }, () => Promise.resolve({ b: { v: 0, a: true, m: false } }), TTL, t + 6000), 'revoked')
})

test('ผู้ตรวจ 01:35: จำกัดการบังคับถามใหม่รายคน — คนหนึ่งไม่แย่งสิทธิ์คนอื่น · โดนจำกัดแล้วรอคำถามที่ค้าง', async () => {
  sm._resetSessionMapCache()
  const t = 4_000_000
  let ครั้ง = 0
  const นับ = () => { ครั้ง++; return Promise.resolve({ p: { v: ครั้ง, a: true, m: false } }) }
  await sm.getSessionMap(นับ, t)
  await sm.getSessionMap(นับ, t + 10, true, 'คนหนึ่ง')
  await sm.getSessionMap(นับ, t + 20, true, 'คนสอง')
  assert.equal(ครั้ง, 3, 'คนละคนต้องถามใหม่ได้ทั้งคู่')
  await sm.getSessionMap(นับ, t + 30, true, 'คนหนึ่ง')
  assert.equal(ครั้ง, 3, 'คนเดิมภายใน 5 วิถูกจำกัด')
})

test('ผู้ตรวจ 02:01: บัญชีที่ปิดใช้ถูกเพิกถอนแม้โทเคนรุ่นใหม่กว่าแคช · ผู้ใช้ใหม่ที่ล็อกอินหลังแคชไม่ถึงวินาทีไม่ถูกเพิกถอนทันที', async () => {
  sm._resetSessionMapCache()
  const t = 5_000_000
  await sm.getSessionMap(() => Promise.resolve({ c: { v: 1, a: false, m: false } }), t)
  assert.equal(await sm.ตัดสินพร้อมแคช({ u: 'c', v: 2, exp: ออกตอน(t + 100) }, () => Promise.reject(new Error('ล่ม')), TTL, t + 200), 'revoked')
  // ผู้ใช้ใหม่: แคชเริ่ม t+200 (ms) · โทเคนออก t+700 แต่ exp ปัดเป็นวินาที ⇒ ต้องถามใหม่ ไม่ใช่เพิกถอนทันที
  sm._resetSessionMapCache()
  await sm.getSessionMap(() => Promise.resolve({}), t + 200)
  let ถาม = 0
  const ผล = await sm.ตัดสินพร้อมแคช({ u: 'ใหม่', exp: Math.floor((t + 700) / 1000) + TTL }, () => { ถาม++; return Promise.resolve({ 'ใหม่': { v: 0, a: true, m: false } }) }, TTL, t + 800)
  assert.equal(ผล, 'ok'); assert.equal(ถาม, 1)
})

test('CEO 02:03: เขียนแบบอะตอมมิก — มีคนรีเซ็ตแทรกระหว่างเปลี่ยนรหัส ⇒ ปฏิเสธ (ไม่ย้อนการรีเซ็ต) · แทรกแต่ไม่เปลี่ยนรุ่น ⇒ ลองซ้ำแล้วสำเร็จ · แทรกตลอด ⇒ 409', async () => {
  const ทำที่เก็บ = (บันทึก, เมื่อเขียนครั้งแรก) => {
    let etag = 'e1', เขียน = 0
    return {
      async getWithMetadata() { return { data: structuredClone(บันทึก.u), etag } },
      async setJSON(_k, v, o) {
        เขียน++
        if (เขียน === 1 && เมื่อเขียนครั้งแรก) { เมื่อเขียนครั้งแรก(บันทึก); etag = 'e2'; return { modified: false } }
        if (o?.onlyIfMatch && o.onlyIfMatch !== etag) return { modified: false }
        บันทึก.u = v; etag = 'e' + (เขียน + 2); return { modified: true, etag }
      },
      get ครั้ง() { return เขียน },
    }
  }
  const ฐาน = { id: 'z1', name: 'ซ', active: true, createdAt: 'x', salt: 'AAAAAAAAAAAAAAAAAAAAAA', hash: 'h', iter: 1000, tokenVersion: 3, mustChange: true, tempExpires: new Date(Date.now() + 1e6).toISOString() }
  // ตรวจล่วงหน้าของฟังก์ชันอ่านจากที่เก็บปกติ (ไฟล์ทดสอบ) ⇒ วางบันทึก z1 ไว้ที่นั่นด้วย · ขั้นเขียนจริงใช้ที่เก็บปลอม
  const { writeFileSync } = await import('node:fs')
  writeFileSync(join(process.env.STAFF_USERS_LOCAL_DIR, 'z1.json'), JSON.stringify(ฐาน))
  // 1) รีเซ็ตแทรก (รุ่น 3 → 4) ⇒ เปลี่ยนรหัสด้วยรุ่น 3 ต้องถูกปฏิเสธ และบันทึกคงเป็นของการรีเซ็ต
  const b1 = { u: structuredClone(ฐาน) }
  users._ตั้งที่เก็บทดสอบ(ทำที่เก็บ(b1, (b) => { b.u = { ...b.u, tokenVersion: 4, hash: 'ของการรีเซ็ต' } }))
  const r1 = await users.changeOwnStaffPassword('z1', 'ใหม่-ยาวพอ-11', { expectVersion: 3 })
  assert.equal(r1.ok, false); assert.equal(r1.status, 401)
  assert.equal(b1.u.hash, 'ของการรีเซ็ต'); assert.equal(b1.u.tokenVersion, 4)
  // 2) แทรกแต่รุ่นเท่าเดิม (เช่นแก้ชื่อ) ⇒ ลองซ้ำแล้วสำเร็จ รุ่น +1
  const b2 = { u: structuredClone(ฐาน) }
  users._ตั้งที่เก็บทดสอบ(ทำที่เก็บ(b2, (b) => { b.u = { ...b.u, name: 'ซ2' } }))
  const r2 = await users.changeOwnStaffPassword('z1', 'ใหม่-ยาวพอ-22', { expectVersion: 3 })
  assert.equal(r2.ok, true); assert.equal(b2.u.tokenVersion, 4); assert.equal(b2.u.mustChange, false)
  // 3) แทรกตลอด ⇒ 409 หลังลอง 3 ครั้ง
  const ตลอด = { async getWithMetadata() { return { data: structuredClone(ฐาน), etag: 'x' } }, async setJSON() { return { modified: false } } }
  users._ตั้งที่เก็บทดสอบ(ตลอด)
  const r3 = await users.changeOwnStaffPassword('z1', 'ใหม่-ยาวพอ-33', { expectVersion: 3 })
  assert.equal(r3.ok, false); assert.equal(r3.status, 409)
  users._ตั้งที่เก็บทดสอบ(null)
})

test('ผู้ตรวจ 02:25: แคชจำว่าปิดใช้ แต่ถูกรีเซ็ต+เปิดใช้แล้ว (โทเคนรุ่นใหม่) ⇒ ถามใหม่ก่อน ไม่เตะทันที · ที่เก็บไม่คืน etag ⇒ ปฏิเสธ ไม่สำเร็จเงียบ', async () => {
  sm._resetSessionMapCache()
  const t = 6_000_000
  await sm.getSessionMap(() => Promise.resolve({ d: { v: 1, a: false, m: false } }), t)
  assert.equal(await sm.ตัดสินพร้อมแคช({ u: 'd', v: 2, exp: ออกตอน(t + 100) }, () => Promise.resolve({ d: { v: 2, a: true, m: false } }), TTL, t + 200), 'ok')
  const ไม่มีetag = { async getWithMetadata() { return { data: { id: 'z1', name: 'ซ', active: true, createdAt: 'x', salt: 'AAAAAAAAAAAAAAAAAAAAAA', hash: 'h', iter: 1000, tokenVersion: 3 } } }, async setJSON() { return { modified: true } } }
  users._ตั้งที่เก็บทดสอบ(ไม่มีetag)
  const r = await users.changeOwnStaffPassword('z1', 'ใหม่-ยาวพอ-44', { expectVersion: 3 })
  assert.equal(r.ok, false); assert.equal(r.status, 500)
  users._ตั้งที่เก็บทดสอบ(null)
})
