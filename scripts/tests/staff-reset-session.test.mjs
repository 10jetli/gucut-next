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
  const c = await users.changeOwnStaffPassword(u.id, 'รหัสใหม่-ยาวพอ-1')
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
