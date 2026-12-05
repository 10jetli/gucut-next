// ย้ายมาจาก app/core/settings-users/page.tsx (6 ธ.ค. 2569) ให้หน้ารายการกับหน้ารายละเอียดผู้ใช้อ่านชุดเดียวกัน
// 🔴 ฝั่งเซิร์ฟเวอร์เท่านั้น (อ่าน process.env)
import { listStaffUsers } from '@/lib/staff-users'

export const env = (k: string) => (process.env[k] ?? '').trim()

/** ⚠️ คืนแค่ "ตั้งไว้ไหม" กับ "ยาวกี่ตัว" — **ห้ามคืนค่าจริง** */
export function passInfo(k: string) {
  const v = env(k)
  return { set: v.length > 0, len: v.length }
}

/** แถวในตาราง — มาจากสองแหล่ง และ **ต้องรู้ว่าแถวไหนมาจากไหน** */
export interface UserRow {
  /** กุญแจคงที่ของแถว — admin · env-<n> · web-<id> (ลิงก์ไปหน้ารายละเอียด) */
  key: string
  name: string
  role: string
  ok: boolean
  passNote: string
  /** 🔴 ป้ายแหล่งที่มา — ห้ามตัดทิ้ง ผู้ใช้สองแหล่งแก้คนละที่คนละวิธี
   *  env = ต้องแก้ที่ Netlify แล้ว deploy ใหม่ · เว็บ = แก้ได้จากจอนี้ทันที */
  source: 'env' | 'web'
  createdAt?: string
  active?: boolean
  /** รหัสผู้ใช้จากหน้าเว็บ (ใช้รีเซ็ตรหัส) — ผู้ใช้ env ไม่มี */
  id?: string
}

export async function buildUserRows() {
  const admin = passInfo('SITE_PASSWORD')
  const legacyStaff = passInfo('STAFF_PASSWORD')
  const named = Array.from({ length: 8 }, (_, i) => {
    const n = i + 1
    return { n, name: env(`STAFF_NAME_${n}`), pass: passInfo(`STAFF_PASS_${n}`) }
  }).filter((x) => x.name || x.pass.set)

  /* ⚠️ ชื่อมีแต่รหัสไม่มี = คนนั้นล็อกอินไม่ได้เลย · รหัสมีแต่ชื่อไม่มี = เข้าได้แต่ไม่รู้ว่าใคร */
  const broken = named.filter((x) => !x.name || !x.pass.set)

  /** แถวตามผัง ZORT — เจ้าของร้าน (แอดมิน) + พนักงานรายคน (จาก env) */
  const envRows = [
    { key: 'admin', name: 'เจ้าของร้าน', role: 'Admin', ok: admin.set, passNote: admin.set ? `ตั้งแล้ว · ${admin.len} ตัว` : 'ยังไม่ได้ตั้ง' },
    ...named.map((x) => ({
      key: `env-${x.n}`,
      name: x.name || '(ไม่ได้ตั้งชื่อ)',
      role: 'พนักงาน — เฉพาะโอนสินค้า',
      ok: x.pass.set,
      passNote: x.pass.set ? `ตั้งแล้ว · ${x.pass.len} ตัว` : 'ยังไม่ได้ตั้ง',
    })),
  ] as UserRow[]
  for (const r of envRows) r.source = 'env'

  /* ── ผู้ใช้ที่เพิ่มจากหน้าเว็บ (lib/staff-users.ts) ─────────────────────────
     🔴 **อ่านไม่ได้ ≠ ไม่มีผู้ใช้** — `readAll()` ตั้งใจโยน error ออกมาเมื่ออ่านที่เก็บไม่ได้
        ⇒ ถ้าเรา catch แล้วใส่ [] เงียบ ๆ จอจะขึ้นเหมือน "ยังไม่มีใครเพิ่มจากเว็บ"
           ทั้งที่ความจริงคือ **เราไม่รู้** ⇒ คนอาจเพิ่มซ้ำ หรือคิดว่าคนที่ปิดไปแล้วยังเข้าได้
        ⇒ เก็บเป็นสถานะ error แล้วประกาศบนจอ (กฎเดียวกับทั้งโปรเจกต์: ไม่รู้ ≠ ไม่มี) */
  let webRows: UserRow[] = []
  let webErr = ''
  try {
    const list = await listStaffUsers()
    webRows = list.map((u) => ({
      key: `web-${u.id}`,
      name: u.name,
      role: u.role === 'account' ? 'บัญชี — เห็นเฉพาะการเงิน (ดูอย่างเดียว)' : 'พนักงาน — เฉพาะโอนสินค้า',
      ok: u.active,
      /* ⚠️ ผู้ใช้จากเว็บเก็บรหัสเป็นค่าที่ย้อนกลับไม่ได้ ⇒ บอกได้แค่ว่า "ตั้งแล้ว"
         **ห้ามบอกความยาว** เหมือนฝั่ง env เพราะเราไม่รู้ และไม่ควรรู้ */
      /* ⚠️ ป้ายสถานะข้างนอกเติมคำว่า "เข้าไม่ได้ — " ให้อยู่แล้ว ⇒ ตรงนี้เขียนสั้น
         ไม่งั้นได้ "เข้าไม่ได้ — ถูกปิดใช้งาน — เข้าระบบไม่ได้" (เจอตอนเปิดดูด้วยตา) */
      passNote: u.active ? 'ตั้งรหัสแล้ว (เก็บแบบย้อนกลับไม่ได้)' : 'ถูกปิดใช้งาน',
      source: 'web' as const,
      id: u.id,
      createdAt: u.createdAt,
      active: u.active,
    }))
  } catch (e) {
    webErr = e instanceof Error ? e.message : String(e)
  }
  return { admin, legacyStaff, named, broken, envRows, webRows, webErr }
}
