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
let กำลังถาม: Promise<void> | null = null

/** คืนแผนที่ (หรือ null = ไม่เคยมี) — ถามใหม่เมื่อเก่าเกิน 30 วิ · ถามพร้อมกันหลายคำขอ = ถามครั้งเดียว */
export async function getSessionMap(fetcher: Fetcher, now = Date.now(), บังคับถามใหม่ = false): Promise<SessionMap | null> {
  if (!แคช || บังคับถามใหม่ || now - แคช.at >= SESSION_MAP_TTL_MS) {
    if (!กำลังถาม) {
      /* นับอายุแคชจาก 'ตอนเริ่มถาม' ไม่ใช่ตอนได้คำตอบ ⇒ เพิกถอนมีผล ≤30 วิ จริง (เทสจับได้ว่าเดิมเกินไปเท่าเวลาถาม) */
      const เริ่มถาม = now
      กำลังถาม = fetcher().then((map) => { แคช = { map, at: เริ่มถาม } }).catch((e) => {
        const อายุ = แคช ? Date.now() - แคช.at : null
        if (อายุ !== null && อายุ > SESSION_MAP_STALE_MS) console.error(`[session-map] 🔴 อ่านแผนที่ไม่ได้และแผนที่ล่าสุดเก่า ${Math.round(อายุ / 60000)} นาที — การรีเซ็ต/ปิดผู้ใช้ยังไม่มีผล: ${String(e?.message ?? e)}`)
        else console.warn(`[session-map] ⚠️ อ่านแผนที่ไม่ได้ ใช้${แคช ? 'แผนที่ล่าสุด' : 'ทางเดิม (ปล่อยผ่าน)'}: ${String(e?.message ?? e)}`)
      }).finally(() => { กำลังถาม = null })
    }
    await กำลังถาม
  }
  return แคช ? แคช.map : null
}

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
export function _resetSessionMapCache() { แคช = null; กำลังถาม = null }
