// ── ผู้ใช้งานที่เพิ่มจากหน้าเว็บ — ที่เก็บ + การตรวจรหัส ────────────────────────────
//
// ท่านประธานสั่ง 12 ก.ย. 2569: "ทำหน้านี้หน่อยจะใช้" (/core/settings-users/add)
// ของเดิมหน้านั้นเป็น **ใบสั่งงานให้คนอ่าน** — ไปตั้ง STAFF_NAME_n/STAFF_PASS_n ที่ Netlify
// แล้วรอ deploy 3 นาที ⇒ เพิ่มคนหนึ่งคนต้องออกจากระบบเราไปทำที่อื่น
//
// 🔴 **นโยบายเดิมในไฟล์หน้าเว็บเขียนห้ามทำฟอร์มตั้งรหัส — และนี่คือเหตุผลที่เปลี่ยนได้**
//    เหตุผลเดิมเต็มประโยคคือ "รหัสวิ่งผ่านเซิร์ฟเวอร์เรา **แล้วต้องเก็บไว้อ่านได้**"
//    วรรคท้ายคือหัวใจ: ที่ต้องเก็บอ่านได้ เพราะตอนล็อกอินเทียบ **ข้อความดิบ** กับ env
//    ⇒ ไฟล์นี้เก็บเป็น **ค่าที่ย้อนกลับไม่ได้ + ค่าสุ่มประจำคน** (PBKDF2-SHA256)
//       ⇒ เงื่อนไขที่ทำให้ข้อห้ามนั้นจำเป็น **ถูกเอาออกไปแล้ว** ไม่ใช่ฝืนข้อห้าม
//    (CEO อนุมัติ 12 ก.ย. 2569 พร้อมสั่งว่า **ห้ามลบข้อห้ามเฉย ๆ** ต้องเขียนทับให้คนอ่าน
//     รอบหน้าเห็นว่าเคยห้ามเพราะอะไร และอะไรเปลี่ยนไป)
//
// 🔴 กติกาของไฟล์นี้ — ห้ามถอดข้อไหนออก
//   ① **ห้ามเก็บรหัสเป็นข้อความดิบ ห้าม log ห้ามส่งกลับออกจาก API ทุกกรณี**
//      `publicView()` เป็นด่านเดียวที่ข้อมูลออกไปหาหน้าจอ — ถ้าจะเพิ่มช่อง ให้เพิ่มที่นั่น
//      และ **ต้องไม่มีทางที่ hash/salt หลุดออกไป** (ตรวจด้วยตาหลังบันทึกจริงแล้ว 12 ก.ย.)
//   ② เทียบแฮชแบบ **ใช้เวลาเท่ากันเสมอ** — ไม่ให้เวลาตอบบอกว่าเดาใกล้แล้วแค่ไหน
//   ③ **ปิดผู้ใช้ได้** (active:false) ไม่ใช่ลบทิ้งเท่านั้น — พนักงานลาออกต้องปิดได้
//      และ **เก็บบันทึกไว้** เพื่อรู้ว่าใครเคยมีสิทธิ์ (ลบจริงก็ทำได้ สำหรับบัญชีทดสอบ)
//   ④ จำนวนคนมีเพดาน เพราะตอนล็อกอินต้องไล่เทียบทุกคน (ดู MAX_USERS)
//
// ⚠️ ไฟล์นี้ใช้ได้เฉพาะฝั่ง **Node** (เส้น API) ห้าม import จาก middleware
//    — Blobs กับ edge runtime ยังไม่เคยพิสูจน์ว่าเข้ากันได้ และถ้าพลาดคือทั้งเว็บ 500
//    ฝั่ง middleware ใช้ lib/staff-token.ts ซึ่งตรวจลายเซ็นได้โดยไม่ต้องอ่านฐาน
import { getStore } from '@netlify/blobs'

const STORE = 'gucut-staff-users'
const KEY = (id: string) => `u/${id}`
export const MAX_USERS = 20
const ITER = 100_000          // PBKDF2 รอบ — ช้าพอให้เดายาก แต่ยังไล่เทียบ 20 คนจบใน ~1 วินาที
const HASH_BITS = 256

export type StaffRole = 'staff' | 'account'

export interface StaffUser {
  id: string
  name: string
  active: boolean
  createdAt: string
  /** ชั้นสิทธิ์ · ไม่มีช่องนี้ = พนักงาน (ผู้ใช้ที่สร้างก่อน 14 ก.ย. 2569 ไม่มี) */
  role?: StaffRole
  /** ค่าที่ย้อนกลับไม่ได้ + ค่าสุ่มประจำคน — 🔴 ห้ามส่งออกจากเซิร์ฟเวอร์ */
  salt: string
  hash: string
  iter: number
  /** 🔐 รุ่นโทเคน — รีเซ็ตรหัส/เปลี่ยนรหัสแล้ว +1 ⇒ โทเคนรุ่นเก่าถูกปฏิเสธ (middleware ตรวจ · CEO 30 พ.ย. 00:35)
   *  ไม่มีช่อง = 0 · โทเคนเก่าที่ไม่มี v ก็ = 0 ⇒ deploy แล้วไม่มีใครหลุดเอง */
  tokenVersion?: number
  /** ต้องเปลี่ยนรหัสก่อนใช้งาน (ล็อกอินด้วยรหัสชั่วคราว) — กันทั้งหน้าและ API ใน middleware */
  mustChange?: boolean
  /** รหัสชั่วคราวหมดอายุเมื่อไหร่ (ISO) — เกินแล้วล็อกอินไม่ได้ ต้องรีเซ็ตใหม่ */
  tempExpires?: string
}
/** สิ่งเดียวที่หน้าจอได้เห็น — ไม่มี salt/hash และไม่มีเงาของรหัสเลย */
export interface StaffUserPublic {
  id: string; name: string; active: boolean; createdAt: string; role: StaffRole
}
/* ⚠️ แปลงค่าที่ไม่มี/ไม่รู้จักเป็น 'staff' ที่นี่ **จุดเดียว** — จอจะได้ไม่ต้องเดาเอง
   และไม่มีทางที่จอจะแสดงชั้นสิทธิ์ที่สูงกว่าของจริงเพราะข้อมูลเก่าไม่มีช่องนี้ */
export const publicView = (u: StaffUser): StaffUserPublic =>
  ({ id: u.id, name: u.name, active: u.active, createdAt: u.createdAt, role: u.role === 'account' ? 'account' : 'staff' })

/* ⚠️ ห้าม spread Uint8Array — TS2802 ของ target โปรเจกต์นี้ */
const b64 = (b: Uint8Array) => btoa(Array.from(b).map((x) => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0))

/** PBKDF2-SHA256 — Web Crypto (ใช้ได้ทั้ง Node 18+ และ edge ถ้าวันหนึ่งต้องย้าย) */
async function derive(password: string, salt: Uint8Array, iter: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  /* `as BufferSource` เพราะชนิดของ Uint8Array ในโปรเจกต์นี้เป็น ArrayBufferLike (ไม่ใช่ ArrayBuffer เป๊ะ)
     ค่าที่ส่งเป็นไบต์ชุดเดียวกันทุกตัว ไม่ได้แปลงอะไร */
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt as BufferSource, iterations: iter, hash: 'SHA-256' }, key, HASH_BITS)
  return b64(new Uint8Array(bits))
}

/** เทียบแบบใช้เวลาเท่ากัน — ห้าม return กลางทาง (return เร็ว = บอกว่าตรงไปกี่ตัว) */
function sameHash(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/* ── ที่เก็บ ──────────────────────────────────────────────────────────────
   ⚠️ **ทางเก็บในเครื่องมีไว้ทดสอบบนเครื่องตัวเองเท่านั้น** (Blobs ใช้ในเครื่องไม่ได้
      ถ้าไม่มีคีย์ Netlify) และ **ต้องใช้บน Netlify ไม่ได้เด็ดขาด** — ถ้าเผลอไปทำงานบนของจริง
      ผู้ใช้จะหายทุกครั้งที่ฟังก์ชันถูกปั้นใหม่ แล้วคนที่เพิ่งเพิ่มจะเข้าไม่ได้แบบอธิบายไม่ถูก
      ⇒ มีด่านกันซ้อนสองชั้น: ต้องตั้ง env เอง **และ** ต้องไม่ได้รันบน Netlify */
const localDir = () => {
  const dir = (process.env.STAFF_USERS_LOCAL_DIR ?? '').trim()
  if (!dir) return null
  if (process.env.NETLIFY === 'true' || process.env.NETLIFY === '1') {
    throw new Error('STAFF_USERS_LOCAL_DIR ใช้บน Netlify ไม่ได้ — ที่เก็บในเครื่องมีไว้ทดสอบเท่านั้น')
  }
  return dir
}

async function readAll(): Promise<StaffUser[]> {
  const dir = localDir()
  if (dir) {
    const { readdir, readFile } = await import('node:fs/promises')
    /* 🔴 **อ่านที่เก็บไม่ได้ ≠ ไม่มีผู้ใช้** — ต้องโยนออกไปให้เส้นล็อกอินประกาศว่าใช้ทางถอย
       ยกเว้นกรณีเดียว: โฟลเดอร์ยังไม่ถูกสร้าง (ยังไม่เคยเพิ่มใครเลย) = ว่างจริง
       เดิมเขียน .catch(() => []) ซึ่งกลืนทุกความผิดพลาด ⇒ ที่เก็บล่มจะหน้าตาเหมือน
       "ยังไม่มีใคร" แล้วทางถอยจะถูกใช้เงียบ ๆ โดยไม่มีใครรู้ ([[fallbacks-must-announce]]) */
    let names: string[]
    try {
      names = await readdir(dir)
    } catch (e: any) {
      if (e?.code === 'ENOENT') return []
      throw e
    }
    const out: StaffUser[] = []
    for (const f of names.filter((n) => n.endsWith('.json'))) {
      /* ไฟล์เสียก็โยนออกไปเหมือนกัน — บันทึกที่อ่านไม่ออกหนึ่งใบ แปลว่าเรายังไม่รู้ว่า
         รายชื่อครบหรือไม่ครบ ⇒ ห้ามข้ามเงียบแล้วตอบเหมือนรายชื่อสมบูรณ์ */
      out.push(JSON.parse(await readFile(`${dir}/${f}`, 'utf8')))
    }
    return out
  }
  const store = getStore({ name: STORE, consistency: 'strong' })
  const { blobs } = await store.list({ prefix: 'u/' })
  const out: StaffUser[] = []
  for (const b of blobs ?? []) {
    const v = (await store.get(b.key, { type: 'json' })) as StaffUser | null
    if (v?.id) out.push(v)
  }
  return out
}

async function writeOne(u: StaffUser): Promise<void> {
  const dir = localDir()
  if (dir) {
    const { mkdir, writeFile } = await import('node:fs/promises')
    await mkdir(dir, { recursive: true })
    await writeFile(`${dir}/${u.id}.json`, JSON.stringify(u), 'utf8')
    return
  }
  await getStore({ name: STORE, consistency: 'strong' }).setJSON(KEY(u.id), u)
}

async function deleteOne(id: string): Promise<void> {
  const dir = localDir()
  if (dir) {
    const { unlink } = await import('node:fs/promises')
    await unlink(`${dir}/${id}.json`).catch(() => {})
    return
  }
  await getStore({ name: STORE, consistency: 'strong' }).delete(KEY(id))
}

/* ── งานที่เส้น API เรียกใช้ ──────────────────────────────────────────── */

export async function listStaffUsers(): Promise<StaffUserPublic[]> {
  const all = await readAll()
  return all.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))).map(publicView)
}

/* ⚠️ `role` เป็นพารามิเตอร์ท้ายสุดและมีค่าเริ่มต้น ⇒ **คนเรียกเดิมไม่ต้องแก้**
   และค่าที่ไม่รู้จักตกเป็น 'staff' เสมอ — ห้ามให้ค่าจากภายนอกยกระดับสิทธิ์ตัวเองได้ */
export async function addStaffUser(name: string, password: string, now = new Date(), role: StaffRole = 'staff', envPws: string[] = []): Promise<{ ok: true; user: StaffUserPublic } | { ok: false; error: string }> {
  const n = String(name ?? '').trim()
  const p = String(password ?? '')
  if (n.length < 2 || n.length > 40) return { ok: false, error: 'ชื่อต้องยาว 2–40 ตัวอักษร' }
  if (p.length < 6) return { ok: false, error: 'รหัสผ่านต้องยาวอย่างน้อย 6 ตัวอักษร' }
  const all = await readAll()
  if (all.length >= MAX_USERS) return { ok: false, error: `เพิ่มได้ไม่เกิน ${MAX_USERS} คน (ตอนล็อกอินต้องไล่เทียบทุกคน)` }
  if (all.some((u) => u.name.trim().toLowerCase() === n.toLowerCase())) return { ok: false, error: 'มีชื่อนี้อยู่แล้ว' }
  /* รหัสห้ามซ้ำกับคนอื่น (ล็อกอินจับคู่ด้วยรหัสอย่างเดียว · ผู้ตรวจ 01:09) */
  if (await รหัสชนคนอื่น(p, null, envPws)) return { ok: false, error: 'รหัสนี้ใช้ไม่ได้ — เลือกรหัสอื่น' }

  const salt = crypto.getRandomValues(new Uint8Array(16))
  const id = b64(crypto.getRandomValues(new Uint8Array(8)))
  const user: StaffUser = {
    id, name: n, active: true, createdAt: now.toISOString(),
    role: role === 'account' ? 'account' : 'staff',
    salt: b64(salt), hash: await derive(p, salt, ITER), iter: ITER,
  }
  await writeOne(user)
  // 🔴 คืนแค่ publicView — ห้ามคืน hash/salt และห้าม log รหัสที่รับมา
  return { ok: true, user: publicView(user) }
}

export async function setStaffUserActive(id: string, active: boolean): Promise<boolean> {
  const all = await readAll()
  const u = all.find((x) => x.id === id)
  if (!u) return false
  u.active = !!active
  await writeOne(u)
  return true
}

export async function removeStaffUser(id: string): Promise<boolean> {
  const all = await readAll()
  if (!all.some((x) => x.id === id)) return false
  await deleteOne(id)
  return true
}

/** หาคนที่รหัสตรง — **เฉพาะคนที่ยังเปิดใช้งาน**
 *  ⚠️ ไล่เทียบทุกคนแบบไม่ลัดวงจร เพื่อไม่ให้เวลาตอบบอกว่ามีชื่อนี้อยู่จริงไหม
 *  ⚠️ คนที่ถูกปิด **ไม่ผ่าน** และต้องไม่มีข้อความต่างจากรหัสผิด (ด่านอยู่ที่เส้นล็อกอิน) */
/** รหัสนี้ชนกับรหัสของคนอื่นไหม (ผู้ใช้เว็บทุกคนยกเว้น exceptId + รายการรหัส env ที่ส่งมา)
 *  ⚠️ ล็อกอินจับคู่ด้วยรหัสอย่างเดียว ⇒ ซ้ำ = เข้าเป็นอีกคน (ผู้ตรวจ 01:09 P1) · เทียบทุกคนไม่ลัดวงจร */
export async function รหัสชนคนอื่น(password: string, exceptId: string | null, env: string[] = []): Promise<boolean> {
  const p = String(password ?? '')
  let ชน = false
  for (const e of env) if (e && e === p) ชน = true
  for (const u of await readAll()) {
    if (u.id === exceptId) continue
    try { if (sameHash(await derive(p, unb64(u.salt), Number(u.iter) || ITER), u.hash)) ชน = true } catch { /* บันทึกเสียข้ามได้ */ }
  }
  return ชน
}

/* ── 🔐 แก้บันทึกผู้ใช้แบบอะตอมมิก (CEO 02:03) ─────────────────────────────────────
   อ่านพร้อม etag → แก้ → เขียน onlyIfMatch (pg-blobs บนโปรดักชันทำใน UPDATE ... WHERE etag=… เดียว · @netlify/blobs API เดียวกัน)
   ได้ modified:false = มีคนแก้แทรก ⇒ อ่านใหม่ ตรวจเงื่อนไขใหม่ ลองซ้ำ ≤3 ครั้ง แล้วค่อยตอบ error
   ที่เก็บไฟล์ (dev เท่านั้น) ไม่มี etag ⇒ เขียนธรรมดา + log เตือน */
type ที่เก็บอะตอมมิก = {
  getWithMetadata(key: string, opts: { type: 'json' }): Promise<{ data: any; etag?: string } | null>
  setJSON(key: string, value: unknown, opts?: { onlyIfMatch?: string }): Promise<{ modified: boolean; etag?: string } | void>
}
let ที่เก็บทดสอบ: ที่เก็บอะตอมมิก | null = null
/** สำหรับเทสเท่านั้น: ใส่ที่เก็บปลอม (เช่นคืน modified:false รอบแรก) */
export function _ตั้งที่เก็บทดสอบ(s: ที่เก็บอะตอมมิก | null) { ที่เก็บทดสอบ = s }

export async function แก้ผู้ใช้อะตอมมิก<R>(id: string, แก้: (u: StaffUser) => { ok: true; u: StaffUser; ผล: R } | { ok: false; error: string; status?: number }): Promise<{ ok: true; ผล: R } | { ok: false; error: string; status?: number }> {
  const dir = ที่เก็บทดสอบ ? null : localDir()
  if (dir) {
    console.warn('[staff-users] ที่เก็บไฟล์ (dev) ไม่มี etag — เขียนแบบไม่มีเงื่อนไข')
    const u = (await readAll()).find((x) => x.id === id)
    if (!u) return { ok: false, error: 'ไม่พบผู้ใช้นี้', status: 404 }
    const r = แก้(u)
    if (!r.ok) return r
    await writeOne(r.u)
    return { ok: true, ผล: r.ผล }
  }
  const store: ที่เก็บอะตอมมิก = ที่เก็บทดสอบ ?? (getStore({ name: STORE, consistency: 'strong' }) as unknown as ที่เก็บอะตอมมิก)
  for (let รอบ = 0; รอบ < 3; รอบ++) {
    const got = await store.getWithMetadata(KEY(id), { type: 'json' })
    if (!got?.data?.id) return { ok: false, error: 'ไม่พบผู้ใช้นี้', status: 404 }
    const r = แก้(got.data as StaffUser)
    if (!r.ok) return r
    /* ไม่มี etag หรือที่เก็บไม่ตอบผลการเขียน = เขียนแบบมีเงื่อนไขไม่ได้จริง ⇒ ปฏิเสธ ไม่สำเร็จเงียบ ๆ (ผู้ตรวจ 02:25 P3) */
    if (!got.etag) { console.error('[staff-users] ที่เก็บไม่คืน etag — ปฏิเสธการเขียน'); return { ok: false, error: 'ที่เก็บไม่รองรับการเขียนแบบปลอดภัย — แจ้งผู้ดูแลระบบ', status: 500 } }
    const w = await store.setJSON(KEY(id), r.u, { onlyIfMatch: got.etag })
    if (!w || typeof w.modified !== 'boolean') { console.error('[staff-users] ที่เก็บไม่ตอบผลการเขียนแบบมีเงื่อนไข — ปฏิเสธ'); return { ok: false, error: 'ที่เก็บไม่รองรับการเขียนแบบปลอดภัย — แจ้งผู้ดูแลระบบ', status: 500 } }
    if (w.modified) return { ok: true, ผล: r.ผล }
  }
  return { ok: false, error: 'มีการแก้บัญชีนี้พร้อมกัน — ลองใหม่อีกครั้ง', status: 409 }
}

/* ── 🔐 รีเซ็ตรหัสผ่าน (CEO อนุมัติแบบ 30 พ.ย. 00:35) ───────────────────────────
   รหัสชั่วคราวสุ่มด้วย crypto · เก็บแค่ hash · คืนรหัสเปล่าให้คนเรียกครั้งเดียว (ห้าม log/เก็บ) */
export const TEMP_PASS_TTL_MS = 24 * 60 * 60 * 1000
const ตัวอักษรรหัส = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'  // ตัดตัวที่สับสน 0 O 1 l I
export function สุ่มรหัสชั่วคราว(ยาว = 16): string {
  const out: string[] = []
  const n = ตัวอักษรรหัส.length
  const lim = 256 - (256 % n)  // กันเอนเอียงจากการหารเหลือเศษ
  while (out.length < ยาว) {
    for (const b of Array.from(crypto.getRandomValues(new Uint8Array(32)))) {
      if (b < lim && out.length < ยาว) out.push(ตัวอักษรรหัส[b % n])
    }
  }
  return out.join('')
}

export async function resetStaffUserPassword(id: string, now = new Date()): Promise<{ ok: true; temp: string; user: StaffUserPublic } | { ok: false; error: string; status: number }> {
  const temp = สุ่มรหัสชั่วคราว()
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(temp, salt, ITER)   // แฮชก่อน แล้วค่อยแก้แบบอะตอมมิก
  const r = await แก้ผู้ใช้อะตอมมิก(id, (u) => {
    const v = { ...u, salt: b64(salt), hash, iter: ITER, tokenVersion: (Number(u.tokenVersion) || 0) + 1, mustChange: true, tempExpires: new Date(now.getTime() + TEMP_PASS_TTL_MS).toISOString() }
    return { ok: true, u: v, ผล: publicView(v) }
  })
  /* `'error' in r` ไม่ใช่ `!r.ok` — เทส staff-users คอมไพล์ไฟล์นี้เดี่ยว ๆ แบบไม่ strict ซึ่งไม่แคบ union ด้วย boolean (ด่านรอบ 31 ตก) */
  if ('error' in r) return { ok: false, error: r.error, status: r.status ?? 500 }
  return { ok: true, temp, user: r.ผล }
}

/** เปลี่ยนรหัสของตัวเอง (หลังล็อกอินด้วยรหัสชั่วคราว) — ล้าง mustChange · รุ่นโทเคน +1 (โทเคนชั่วคราวใช้ต่อไม่ได้) */
export async function changeOwnStaffPassword(id: string, newPassword: string, opts: { expectVersion: number; envPasswords?: string[] }): Promise<{ ok: true; version: number; user: StaffUserPublic } | { ok: false; error: string; status?: number; ชน?: boolean }> {
  const p = String(newPassword ?? '')
  if (p.length < 8) return { ok: false, error: 'รหัสใหม่ต้องยาวอย่างน้อย 8 ตัวอักษร' }
  const all = await readAll()
  const u = all.find((x) => x.id === id)
  if (!u || !u.active) return { ok: false, error: 'ไม่พบผู้ใช้หรือถูกปิดใช้งาน', status: 401 }
  /* 🔴 โทเคนต้องเป็นรุ่นปัจจุบัน — โทเคนที่ถูกเพิกถอน (เครื่องหาย/ถูกรีเซ็ต) ห้ามตั้งรหัสใหม่ยึดบัญชีคืน (ผู้ตรวจ 01:09 P1) */
  if ((Number(u.tokenVersion) || 0) !== opts.expectVersion) return { ok: false, error: 'เซสชันนี้ถูกยกเลิกแล้ว — ล็อกอินใหม่', status: 401 }
  /* ห้ามใช้รหัสเดิม (รวมรหัสชั่วคราวที่เจ้าของร้านเห็น) เป็นรหัสถาวร */
  try { if (sameHash(await derive(p, unb64(u.salt), Number(u.iter) || ITER), u.hash)) return { ok: false, error: 'ห้ามใช้รหัสเดิม/รหัสชั่วคราว — ตั้งรหัสใหม่' } } catch { /* ข้าม */ }
  /* ห้ามซ้ำกับคนอื่น — ข้อความกลาง ไม่บอกว่าซ้ำกับใคร */
  if (await รหัสชนคนอื่น(p, u.id, opts.envPasswords ?? [])) return { ok: false, error: 'รหัสนี้ใช้ไม่ได้ — เลือกรหัสอื่น', ชน: true }
  /* แฮชรหัสใหม่ให้เสร็จก่อน แล้วเขียนแบบอะตอมมิก (etag) — เงื่อนไขรุ่น/active ตรวจซ้ำบนบันทึกล่าสุดทุกรอบ
     มีคนแก้แทรก (รีเซ็ต/ปิดใช้) ⇒ รอบถัดไปเห็นรุ่นใหม่แล้วปฏิเสธเอง ไม่มีทางเขียนทับ (ผู้ตรวจ 02:01 P1 · CEO 02:03) */
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hashใหม่ = await derive(p, salt, ITER)
  const r = await แก้ผู้ใช้อะตอมมิก(id, (สด) => {
    if (!สด.active || (Number(สด.tokenVersion) || 0) !== opts.expectVersion) return { ok: false, error: 'เซสชันนี้ถูกยกเลิกแล้ว — ล็อกอินใหม่', status: 401 }
    const v: StaffUser = { ...สด, salt: b64(salt), hash: hashใหม่, iter: ITER, tokenVersion: (Number(สด.tokenVersion) || 0) + 1, mustChange: false }
    delete v.tempExpires
    return { ok: true, u: v, ผล: { version: v.tokenVersion as number, user: publicView(v) } }
  })
  if ('error' in r) return { ok: false, error: r.error, status: r.status }  /* `in` แทน `!r.ok` — เหตุเดียวกับข้างบน */
  return { ok: true, version: r.ผล.version, user: r.ผล.user }
}

/** 📝 บันทึกการรีเซ็ตรหัส (ใคร รีเซ็ตใคร เมื่อไร) — **ไม่มีรหัส** · แยกที่เก็บจากผู้ใช้ */
export interface ResetAudit { at: string; by: string; targetId: string; targetName: string }
export async function appendResetAudit(rec: ResetAudit): Promise<void> {
  const key = `a/${rec.at}-${b64(crypto.getRandomValues(new Uint8Array(4)))}`
  const dir = localDir()
  if (dir) {
    const { mkdir, writeFile } = await import('node:fs/promises')
    await mkdir(`${dir}/_audit`, { recursive: true })
    await writeFile(`${dir}/_audit/${key.replace(/[/:]/g, '_')}.json`, JSON.stringify(rec), 'utf8')
    return
  }
  await getStore({ name: 'gucut-staff-audit', consistency: 'strong' }).setJSON(key, rec)
}

/** แผนที่สถานะโทเคนสำหรับ middleware — ไม่มีชื่อ ไม่มีรหัส: id → { v รุ่น · a เปิดใช้ · m ต้องเปลี่ยนรหัส } */
export async function staffSessionMap(): Promise<Record<string, { v: number; a: boolean; m: boolean }>> {
  const out: Record<string, { v: number; a: boolean; m: boolean }> = {}
  for (const u of await readAll()) out[u.id] = { v: Number(u.tokenVersion) || 0, a: !!u.active, m: !!u.mustChange }
  return out
}

export async function findStaffUserByPassword(password: string): Promise<(StaffUserPublic & { tokenVersion?: number; mustChange?: boolean }) | null> {
  const p = String(password ?? '')
  if (!p) return null
  const all = await readAll()
  let found: StaffUser | null = null
  for (const u of all) {
    let ok = false
    try {
      ok = sameHash(await derive(p, unb64(u.salt), Number(u.iter) || ITER), u.hash)
    } catch { ok = false }
    /* รหัสชั่วคราวหมดอายุ = ไม่ผ่าน (ข้อความเดียวกับรหัสผิด) */
    const หมดอายุ = !!u.mustChange && (!u.tempExpires || Date.parse(u.tempExpires) <= Date.now())
    if (ok && u.active && !หมดอายุ && !found) found = u
  }
  return found ? { ...publicView(found), tokenVersion: Number(found.tokenVersion) || 0, mustChange: !!found.mustChange } as StaffUserPublic & { tokenVersion: number; mustChange: boolean } : null
}
