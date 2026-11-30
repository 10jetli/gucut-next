/** 🔐 แผนที่สถานะโทเคนพนักงาน สำหรับ middleware (CEO อนุมัติแบบ 30 พ.ย. 00:35)
 *  middleware เป็น edge runtime อ่านที่เก็บผู้ใช้ตรง ๆ ไม่ได้ (ที่เก็บในเครื่องใช้ fs · Blobs อ่านช้า)
 *  ⇒ ถามเส้นภายใน /api/auth/session-map แล้วแคชในโมดูล 30 วิ — **ไม่เพิ่มเวลาทุกคำขอ** (ถามจริงไม่เกินครั้งละ 30 วิ)
 *  พังทางเปิด (fail-open): อ่านไม่ได้ = ใช้แผนที่ล่าสุด · ไม่เคยมีเลย = ปล่อยผ่านตามเดิม — แต่ log เตือนทุกครั้ง
 *  และแผนที่เก่าเกิน 10 นาที = เตือนดัง (console.error) ไม่ล็อกคนออก */
export type SessionEntry = { v: number; a: boolean; m: boolean }
export type SessionMap = Record<string, SessionEntry>

export const SESSION_MAP_TTL_MS = 30_000
export const SESSION_MAP_STALE_MS = 10 * 60_000

/** กุญแจเส้นภายใน = HMAC(SITE_PASSWORD, 'session-map-v1') — คนนอกที่ไม่รู้รหัสแอดมินเรียกไม่ได้ */
export async function sessionMapKey(secret: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode('session-map-v1'))
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

type Fetcher = () => Promise<SessionMap>
let แคช: { map: SessionMap; at: number } | null = null
let กำลังถาม: { p: Promise<void>; เริ่ม: number } | null = null
let ล้มล่าสุด: number | null = null
const บังคับล่าสุดรายคน = new Map<string, number>()
/** อ่านไม่ได้แล้วพัก 5 วิก่อนลองใหม่ — ไม่ให้ทุกคำขอรอเส้นที่ล่มซ้ำ ๆ (ผู้ตรวจ 01:09 P2) */
export const SESSION_MAP_BACKOFF_MS = 5_000
/** ถามใหม่แบบบังคับได้ไม่เกินครั้งละ 5 วิ — กันโทเคนของคนที่ถูกลบบังคับอ่านทุกคำขอ (ผู้ตรวจ P3) */
export const SESSION_MAP_FORCE_GAP_MS = 5_000

/** คืนแผนที่ (หรือ null = ไม่เคยมี) — ถามใหม่เมื่อเก่าเกิน 30 วิ · คำขอพร้อมกันใช้คำถามเดียว
 *  บังคับถามใหม่ = เริ่มคำถามใหม่เสมอ (ไม่เกาะคำถามเก่าที่เริ่มก่อน) · ผลที่เริ่มก่อนห้ามทับผลที่ใหม่กว่า
 *  ⚠️ ฝั่งเรียกต้องใส่ timeout ใน fetcher (middleware ใช้ AbortSignal.timeout) */
export async function getSessionMap(fetcher: Fetcher, now = Date.now(), บังคับถามใหม่ = false, ของใคร = ''): Promise<SessionMap | null> {
  let บังคับ = บังคับถามใหม่
  /* จำกัดการบังคับถามใหม่ 'รายคน' (คนหนึ่งยิงถี่ไม่แย่งสิทธิ์คนอื่น · ผู้ตรวจ 01:35 P1) */
  if (บังคับ) { const ล่าสุด = บังคับล่าสุดรายคน.get(ของใคร) ?? -Infinity; if (now - ล่าสุด < SESSION_MAP_FORCE_GAP_MS) บังคับ = false; else บังคับล่าสุดรายคน.set(ของใคร, now) }
  const หมดอายุ = !แคช || now - แคช.at >= SESSION_MAP_TTL_MS
  const พักอยู่ = !บังคับ && ล้มล่าสุด !== null && now - ล้มล่าสุด < SESSION_MAP_BACKOFF_MS
  /* โดนจำกัดแต่มีคำถามค้างอยู่ ⇒ รอคำถามนั้น (ไม่คืนแคชเก่าทันที · ผู้ตรวจ 01:35 P1) */
  if (บังคับถามใหม่ && !บังคับ && กำลังถาม) await กำลังถาม.p
  if ((บังคับ || หมดอายุ) && !พักอยู่) {
    if (!กำลังถาม || บังคับ) {
      /* นับอายุแคชจาก 'ตอนเริ่มถาม' ไม่ใช่ตอนได้คำตอบ ⇒ เพิกถอนมีผล ≤30 วิ จริง */
      const เริ่มถาม = now
      const p = fetcher().then((map) => {
        if (!แคช || เริ่มถาม >= แคช.at) แคช = { map, at: เริ่มถาม }
        if (ล้มล่าสุด !== null && ล้มล่าสุด <= เริ่มถาม) ล้มล่าสุด = null
      }).catch((e) => {
        ล้มล่าสุด = เริ่มถาม
        const อายุ = แคช ? เริ่มถาม - แคช.at : null
        if (อายุ !== null && อายุ > SESSION_MAP_STALE_MS) console.error(`[session-map] 🔴 อ่านแผนที่ไม่ได้และแผนที่ล่าสุดเก่า ${Math.round(อายุ / 60000)} นาที — การรีเซ็ต/ปิดผู้ใช้ยังไม่มีผล: ${String(e?.message ?? e)}`)
        else console.warn(`[session-map] ⚠️ อ่านแผนที่ไม่ได้ ใช้${แคช ? 'แผนที่ล่าสุด' : 'ทางเดิม (ปล่อยผ่าน)'}: ${String(e?.message ?? e)}`)
      })
      const คำถาม = { p, เริ่ม: เริ่มถาม }
      กำลังถาม = คำถาม
      p.finally(() => { if (กำลังถาม === คำถาม) กำลังถาม = null })
    }
    await กำลังถาม!.p
  }
  return แคช ? แคช.map : null
}

/** คำถามล่าสุดล้มและยังไม่มีผลที่ใหม่กว่า — ใช้ให้ middleware พังทางเปิดกับโทเคนที่ใหม่กว่าแคช (ผู้ตรวจ 01:09 P2) */
export const ถามล่าสุดล้ม = (): boolean => ล้มล่าสุด !== null && (!แคช || ล้มล่าสุด >= แคช.at)

/** ตัดสินโทเคนพนักงานกับแผนที่ — 'ok' ผ่าน · 'revoked' รุ่นไม่ตรง/ถูกปิด/ถูกลบ · 'must-change' ต้องเปลี่ยนรหัสก่อน
 *  ไม่มีแผนที่ (null) = 'ok' (fail-open ตามที่ตกลง) · ไม่มีชื่อในแผนที่ = ถูกลบแล้ว ⇒ revoked */
export function ตัดสินโทเคน(map: SessionMap | null, claims: { u: string; v?: number; m?: 1 }): 'ok' | 'revoked' | 'must-change' {
  if (!map) return claims.m ? 'must-change' : 'ok'
  const e = map[claims.u]
  if (!e || !e.a) return 'revoked'
  const v = typeof claims.v === 'number' && Number.isFinite(claims.v) ? claims.v : 0
  if (v !== e.v) return 'revoked'
  if (e.m || claims.m) return 'must-change'
  return 'ok'
}

/** โทเคนใหม่กว่าแผนที่ในแคช (เพิ่งเปลี่ยนรหัส/ล็อกอินหลังรีเซ็ต) ⇒ ต้องถามใหม่ก่อนตัดสิน ไม่งั้นคนที่เพิ่งเปลี่ยนรหัสถูกเตะออกนานถึง 30 วิ
 *  (เจอจากยิงจริงบน dev 1 ธ.ค. 01:0x: เปลี่ยนรหัสสำเร็จแล้วได้ 401) · โทเคนเก่ากว่าไม่ต้องถาม (= ถูกเพิกถอน) */
export function ต้องถามใหม่(map: SessionMap | null, claims: { u: string; v?: number }): boolean {
  if (!map) return false
  const e = map[claims.u]
  const v = typeof claims.v === 'number' && Number.isFinite(claims.v) ? claims.v : 0
  return !e || v > e.v
}

/** สำหรับเทส: ล้างแคช */
export function _resetSessionMapCache() { แคช = null; กำลังถาม = null; ล้มล่าสุด = null; บังคับล่าสุดรายคน.clear() }

/** อายุแคชปัจจุบัน (ms epoch ของตอนเริ่มถาม) — null = ไม่เคยมี */
export const แคชเมื่อ = (): number | null => (แคช ? แคช.at : null)

/** 🔐 ตัดสินโทเคนพนักงานทั้งกระบวน (middleware เรียกตัวเดียว · ทดสอบได้ · ผู้ตรวจ 01:35)
 *  • มีชื่อในแผนที่: v < รุ่นในแผนที่ = เพิกถอน · v = รุ่น = ตามสถานะ · v > รุ่น = แคชเก่า ⇒ ถามใหม่ ถ้ายังเก่า/ถามไม่ได้ ⇒ ยอมรับ
 *    (โทเคนรุ่นใหม่กว่ามีลายเซ็นเซิร์ฟเวอร์ = ออกหลังเปลี่ยน/รีเซ็ตรหัสจริง ไม่ใช่ของที่ถูกเพิกถอน)
 *  • ไม่มีชื่อในแผนที่: โทเคนออก 'ก่อน' แคชนี้ = ถูกลบไปแล้ว ⇒ เพิกถอน (แม้ถามใหม่ไม่ได้ — ไม่ให้คนที่ถูกลบกลับเข้าได้ตอนเส้นล่ม)
 *    ออก 'หลัง' แคช = อาจเป็นผู้ใช้ใหม่ ⇒ ถามใหม่ · ถามได้แล้วยังไม่มี = เพิกถอน · ถามไม่ได้ = พังทางเปิด
 *  • ไม่เคยมีแผนที่เลย = พังทางเปิด (ตามที่ตกลง) */
export async function ตัดสินพร้อมแคช(claims: { u: string; v?: number; m?: 1; exp: number }, fetcher: Fetcher, ttlSec: number, now = Date.now()): Promise<'ok' | 'revoked' | 'must-change'> {
  const v = typeof claims.v === 'number' && Number.isFinite(claims.v) ? claims.v : 0
  /* exp เป็นวินาที (ปัดลง ≤1 วิ) + นาฬิกาคนละเครื่อง ⇒ เผื่อ 2 วิ ไม่ให้ผู้ใช้ใหม่ถูกมองเป็นคนที่ถูกลบ (ผู้ตรวจ 02:01 P3) */
  const ออกเมื่อ = (claims.exp - ttlSec) * 1000 + 2000
  const เริ่ม = Date.now()
  let map = await getSessionMap(fetcher, now)
  if (!map) return ตัดสินโทเคน(null, claims)
  let e: SessionEntry | undefined = map[claims.u]
  if (!e && ออกเมื่อ < (แคชเมื่อ() ?? 0)) return 'revoked'
  if (!e || v > e.v) {
    map = await getSessionMap(fetcher, now + (Date.now() - เริ่ม), true, claims.u)  // เวลาปัจจุบันจริง ไม่ใช่ now ก่อน await (P3)
    e = map ? map[claims.u] : undefined
    if (!e) return ถามล่าสุดล้ม() || !map ? ตัดสินโทเคน(null, claims) : 'revoked'
    /* ถามใหม่แล้วยังเก่ากว่าโทเคน (ล้ม/ถูกจำกัด) — แคชบอกว่าปิดใช้ ⇒ เพิกถอน · ไม่งั้นยอมรับโทเคนรุ่นใหม่ (ผู้ตรวจ 02:01 P3 · 02:25 P2: ถามใหม่ก่อน ไม่ตัดสินด้วยแคชเก่าทันที) */
    if (v > e.v) return e.a ? ตัดสินโทเคน(null, claims) : 'revoked'
  }
  return ตัดสินโทเคน(map, claims)
}
