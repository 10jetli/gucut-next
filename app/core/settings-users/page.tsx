// ตั้งค่า → ผู้ใช้งาน (ปิดแถว 39) — **ลอกผังจาก `zort-ui/81-zort-ผู้ใช้งาน-User-list.jpg`**
//
// ผัง ZORT (ได้ภาพ 7 ก.ย. 2569 — ก่อนหน้านี้เขียนจากคำถามที่จอควรตอบเพราะไม่มีภาพ):
//   หัวจอ "ผู้ใช้งาน" + "จำนวน N รายการ" · ปุ่มน้ำเงิน "เพิ่มผู้ใช้งาน" มุมขวา
//   ช่องค้นหา + ลิงก์ค้นหาขั้นสูง
//   คอลัมน์: ชื่อผู้ใช้งาน · วันที่สมัคร · เข้าใช้งานล่าสุด · สิทธิ์การใช้งาน · สถานะ (ป้ายเขียว "ใช้งานได้")
//   แถบล่าง: เลขหน้า + "จำนวน N รายการ | จำนวนต่อหน้า 20"
//
// ⚠️ **สองคอลัมน์ที่ ZORT มีแต่เราไม่มีข้อมูล** (วันที่สมัคร · เข้าใช้งานล่าสุด) — ขีดไว้ ไม่ใช่ลบทิ้ง
//    (กติกาเดียวกับจอวางแผนสั่งซื้อ: คอลัมน์ตามผัง แต่บอกตรง ๆ ว่าไม่มีค่า เพราะอะไร)
//
// ✅ **ตารางรวมผู้ใช้สองแหล่งแล้ว** (ใบ t_mu1ybgb1 · 15 ก.ย. 2569)
//    ① Netlify env (STAFF_NAME_1..8 · SITE_PASSWORD) — แก้ต้องไปตั้งที่ Netlify แล้ว deploy ใหม่
//    ② ทะเบียนผู้ใช้ `lib/staff-users.ts` ที่ฟอร์ม `/core/settings-users/add` บันทึกไว้ — แก้ได้จากจอ
//    🔴 **ที่มาของใบนี้**: เดิมจอนี้อ่าน env อย่างเดียว ⇒ เพิ่มผู้ใช้จากหน้าเว็บแล้วกลับมาไม่เห็นชื่อ
//       ⇒ นึกว่าไม่สำเร็จ แล้วเพิ่มซ้ำ · และ "จำนวน N รายการ" นับไม่ครบ
//
// 🔴 **สี่ข้อที่ห้ามถอด** (ข้อระวังในใบ — ทุกข้อมีเหตุผลที่แลกมาด้วยของจริง)
//    ① **ชื่อซ้ำห้ามยุบเป็นแถวเดียว** — คนละบัญชี รหัสคนละตัว ปิดคนละทาง
//       ยุบเมื่อไหร่ = มีบัญชีที่ไม่มีใครเห็นและไม่มีใครปิด
//    ② **ห้ามตัดแหล่งไหนออก** แม้จะดูซ้ำซ้อน — ทั้งสองแหล่งล็อกอินได้จริงทั้งคู่
//    ③ **อ่านแหล่งไหนไม่ได้ ต้องประกาศ** ไม่ใช่แสดงตารางที่ขาดคนไปเงียบ ๆ
//       (`readAll()` ตั้งใจโยน error ⇒ ห้าม catch เป็น [] · ไม่รู้ ≠ ไม่มี)
//    ④ **ห้ามโชว์รหัส** — ฝั่ง env บอกได้แค่ "ตั้งแล้ว/ยาวกี่ตัว" · ฝั่งเว็บเก็บแบบย้อนกลับไม่ได้
//       ⇒ บอกได้แค่ "ตั้งรหัสแล้ว" **ห้ามบอกความยาว** เพราะเราไม่รู้และไม่ควรรู้
//
// 🔴 **จอนี้เป็นเซิร์ฟเวอร์คอมโพเนนต์โดยตั้งใจ — ห้ามทำเป็นจอฝั่งเบราว์เซอร์**
//    เพราะอ่านชื่อพนักงานจาก env (STAFF_NAME_1..8) ซึ่งอยู่ฝั่งเซิร์ฟเวอร์เท่านั้น
//    ช่องค้นหาจึงเป็นฟอร์ม GET (?q=) ให้เซิร์ฟเวอร์กรอง — ค้นได้จริง ไม่ใช่ช่องหลอก
//    ⚠️ **ห้ามส่งค่ารหัสผ่านออกไปไม่ว่ากรณีใด** — บอกแค่ "ตั้งแล้วหรือยัง ยาวกี่ตัว"
import { HEAD_BTN } from '@/components/zort/headBtn'
import Link from 'next/link'
import ResetPasswordButton from '@/components/zort/ResetPasswordButton'
/* หัวตาราง/ช่อง: ZORT /User/list กับ /Setting/UserRolelist ใช้ Kanit 14 #3e3e3e / เซลล์ 14 #3e3e3e (วัด 17 ต.ค. 2569)
   ⇒ ใช้ชิ้นกลาง ไม่ประกาศสำเนาในไฟล์ */
import { PageHead, TH_KANIT as TH, TD, FORM_INPUT, Pill, ZORT_TABLE_BOX, ZORT_TABLE_SHADOW } from '@/components/zort'
import { เหมือนZORT, กว้างZ, แถบเลขหน้านิ่ง, ปุ่มเลขหน้านิ่ง } from '@/lib/โหมดเหมือนzort'
import { listStaffUsers } from '@/lib/staff-users'
import { thaiDate } from '@/lib/format'

const env = (k: string) => (process.env[k] ?? '').trim()

/** วันที่สมัครแบบ ZORT `30 มิ.ย. 2565 09:36` (อ่าน /User/list 16 ต.ค. 2569) — เดิมเราเขียน `14/09/2569`
 *  ส่วนวันใช้ตัวแปลงกลาง (thaiDate · อ่านโซนเวลาถูก) · เวลาบวก 7 ชม. จาก UTC */
function thaiDay(iso: string) {
  const t = new Date(iso)
  if (Number.isNaN(t.getTime())) return '—'
  const th = new Date(t.getTime() + 7 * 3600_000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${thaiDate(iso)} ${p(th.getUTCHours())}:${p(th.getUTCMinutes())}`
}

/** ⚠️ คืนแค่ "ตั้งไว้ไหม" กับ "ยาวกี่ตัว" — **ห้ามคืนค่าจริง** */
function passInfo(k: string) {
  const v = env(k)
  return { set: v.length > 0, len: v.length }
}


/** แถวในตาราง — มาจากสองแหล่ง และ **ต้องรู้ว่าแถวไหนมาจากไหน** */
interface UserRow {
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

export default async function SettingsUsersPage({ searchParams }: { searchParams?: { q?: string | string[]; qname?: string | string[] } }) {
  /* ช่องค้นหลัก (q) กับช่อง "ชื่อ" ในแผงค้นหาขั้นสูง (qname) — ค่าที่ส่งซ้ำมาเป็นอาเรย์ได้ ⇒ หยิบตัวแรกที่ไม่ว่าง ห้ามเรียก .toLowerCase() บนอาเรย์ */
  const ค่าแรก = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
  const q = (ค่าแรก(searchParams?.qname).trim() || ค่าแรก(searchParams?.q)).trim().toLowerCase()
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
    { name: 'เจ้าของร้าน', role: 'Admin', ok: admin.set, passNote: admin.set ? `ตั้งแล้ว · ${admin.len} ตัว` : 'ยังไม่ได้ตั้ง' },
    ...named.map((x) => ({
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

  /* 🔴 **ชื่อซ้ำกันสองแหล่ง ห้ามยุบเป็นแถวเดียว** — เป็นคนละบัญชีจริง ๆ
     รหัสคนละตัว แก้คนละที่ ปิดคนละทาง ⇒ ยุบแล้วจะมีบัญชีหนึ่งที่ไม่มีใครเห็นและไม่มีใครปิด
     ⇒ แสดงครบทุกแถว แล้ว **ติดป้ายเตือนว่าชื่อนี้ซ้ำ** ให้คนไปดูว่าตั้งใจหรือพลาด */
  const allRows = [...envRows, ...webRows]
  const nameCount = new Map<string, number>()
  for (const r of allRows) nameCount.set(r.name, (nameCount.get(r.name) ?? 0) + 1)
  const dupNames = Array.from(nameCount.entries()).filter(([, n]) => n > 1).map(([k]) => k)

  const rows = allRows.filter((r) => !q || r.name.toLowerCase().includes(q))

  return (
    <div className="p-4 md:p-6">
      <PageHead
        title="ผู้ใช้งาน"
        /* 🔴 ตัวนับต้องบอกด้วยว่า **นับจากกี่แหล่ง และครบไหม**
           อ่านแหล่งเว็บไม่ได้ ⇒ เลขนี้ไม่ใช่จำนวนผู้ใช้ทั้งหมด ⇒ ห้ามปล่อยให้อ่านเหมือนครบ */
        summary={<>จำนวน {rows.length} รายการ{' | '}
          {webErr
            ? <span className="text-red-700">⚠️ <b>ยังไม่ครบ</b> — อ่านผู้ใช้ที่เพิ่มจากหน้าเว็บไม่ได้รอบนี้</span>
            /* 📐 โหมดเหมือน ZORT: หัวจอ ZORT มีแค่ "จำนวน N รายการ" ⇒ ที่มาย้ายเข้า ⓘ (อ่านไม่ครบยังขึ้นแดงเสมอ) */
            : เหมือนZORT
              ? <span data-zone="ส่วนเสริมหัวจอ: บัญชีหลังร้านของเรา (ยังโชว์ — CEO อนุมัติโซน 00:33)" data-zone-ink="1"><span className="text-gray-500">บัญชีหลังร้านของเรา (ไม่ใช่รายชื่อผู้ใช้ใน ZORT)</span>{' '}<span className="zort-note-inline text-gray-400 cursor-help" title="รวมทั้งผู้ใช้จาก Netlify env และผู้ใช้ที่เพิ่มจากหน้าเว็บ">ⓘ</span></span>
              : <span className="text-gray-400">รวมทั้งผู้ใช้จาก Netlify env และผู้ใช้ที่เพิ่มจากหน้าเว็บ</span>}</>}
        actions={
          /* ผัง ZORT: ปุ่มน้ำเงิน "เพิ่มผู้ใช้งาน" — ของเราพาไปหน้าที่บอกวิธีเพิ่มจริง (Netlify env)
             ไม่ทำฟอร์มบนเว็บ เพราะฟอร์มที่ตั้งรหัสได้ต้องส่งรหัสผ่านหน้าเว็บ
             8 ก.ย. 2569: เลิกพาไป /core/soon/user-add (หน้า "ยังไม่ได้ทำ" กลาง ๆ)
             ไปหน้าจริงที่บอกช่องว่างถัดไป + ลิงก์ตรง + ข้อ "ต้อง deploy ใหม่" ที่พิสูจน์แล้ว */
          <Link href="/core/settings-users/add"
            className={HEAD_BTN}
            style={{ background: '#4165ed' }}>
            เพิ่มผู้ใช้งาน
          </Link>
        }
      />

      {/* ช่องค้นหาตามผัง — ฟอร์ม GET ให้เซิร์ฟเวอร์กรอง (จอนี้เป็น server component) */}
      <form method="get" className={`flex items-center gap-3 ${เหมือนZORT ? 'pt-1 mb-5' : 'mb-4'}`}>
        {/* ช่องค้นหา ZORT กว้าง 400 (เหมือนช่องค้นหาร่วมทุกจอ) */}
        <div className={`flex items-center gap-2 h-10 bg-white border border-[#adb5bd] rounded-[24px] px-3.5 ${เหมือนZORT ? 'w-[400px] max-w-full' : 'w-[280px]'}`}>
          {/* 📐 โหมดเหมือน ZORT: แว่นเส้น 16px สี #868e96 + คำในช่อง "พิมพ์คำค้นหา" ตามจอ ZORT /User/list (ภาพ 20 ต.ค. 2569)
              วาด SVG ในไฟล์นี้เอง — จอนี้เป็น server component ห้ามดึงค่าคลาส/สไตล์จากไฟล์ 'use client' */}
          {เหมือนZORT
            ? <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#868e96" strokeWidth="1.4"><circle cx="7" cy="7" r="5.5" /><path d="M11 11l4 4" strokeLinecap="round" /></svg>
            : <span className="text-gray-400 text-[12.5px]">🔍</span>}
          <input name="q" defaultValue={ค่าแรก(searchParams?.q)} placeholder={เหมือนZORT ? 'พิมพ์คำค้นหา' : 'ค้นหาผู้ใช้งาน'} aria-label="ค้นหาผู้ใช้งาน"
            className="flex-1 text-[14px] text-[#3e3e3e] outline-none bg-transparent" />
        </div>
        {/* ผัง ZORT /User/list: ข้างช่องค้นมีแค่ลิงก์ "ค้นหาขั้นสูง" (แผง #searchAdvance = อีเมล · ชื่อ · อ่านจอ 16 ต.ค. 2569)
            ปุ่ม "ค้นหา" ของเราเดิมเอาออกจากสายตา — กด Enter ในช่องค้นแทน (ยังเป็นปุ่ม submit ให้โปรแกรมอ่านจอใช้ได้) */}
        <button type="submit" className="sr-only">ค้นหา</button>
        {/* <details> ใช้ได้โดยไม่ต้องมี JS — จอนี้เป็น server component */}
        <details className="relative">
          <summary className="list-none cursor-pointer text-[12.5px] text-blue-600 hover:underline">ค้นหาขั้นสูง</summary>
          <div className="absolute z-10 mt-2 right-0 w-[320px] max-w-[calc(100vw-32px)] bg-white border border-gray-200 rounded-md shadow-lg p-3 space-y-2">
            {/* 📐 ลำดับตาม DOM ZORT: อีเมล ก่อน ชื่อ (อ่านแผง #searchAdvance 20 ต.ค. 2569) · เหตุที่ปิดต้องเห็นบนจอ ไม่ใช่แค่ title (CEO 19 ต.ค.) */}
            <label className="block text-[12.5px] text-gray-300" title="ผู้ใช้ของเราไม่มีอีเมล — เข้าระบบด้วยรหัสผ่านที่ตั้งใน Netlify/หน้าเว็บ ⇒ ไม่มีอะไรให้ค้น">อีเมล
              <input disabled placeholder="ผู้ใช้ของเราไม่มีอีเมล"
                className="mt-1 block w-full text-[12.5px] border border-gray-200 rounded px-2.5 py-1.5 bg-gray-50 cursor-not-allowed" />
              <span className="block mt-1 text-[11.5px] text-gray-400">ปิดไว้: ผู้ใช้ของเราไม่มีอีเมล — เข้าระบบด้วยรหัสผ่านที่ตั้งใน Netlify/หน้าเว็บ ⇒ ไม่มีอะไรให้ค้น</span>
            </label>
            <label className="block text-[12.5px] text-gray-600"><span className="block mb-1">ชื่อ</span>
              <input name="qname" defaultValue={ค่าแรก(searchParams?.qname)} placeholder="ชื่อ"
                className={FORM_INPUT} /* ⚠️ server component: ห้ามต่อสตริงกับค่าจากไฟล์ 'use client' (ได้ [object Object]) */ />
            </label>
            <button type="submit" className={HEAD_BTN} style={{ background: '#4165ed' }}>ค้นหา</button>
          </div>
        </details>
        {q && <Link href="/core/settings-users" className="text-[12.5px] text-gray-500 hover:underline">ล้างคำค้น</Link>}
      </form>

      {/* 🔴 อ่านแหล่งใดแหล่งหนึ่งไม่ได้ **ต้องประกาศ** ไม่ใช่แสดงตารางที่ขาดคนไปเงียบ ๆ */}
      {webErr && (
        <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mb-4 leading-relaxed">
          🔴 <b>อ่านรายชื่อผู้ใช้ที่เพิ่มจากหน้าเว็บไม่ได้รอบนี้</b> ({webErr})
          <br />
          ⇒ ตารางข้างล่าง<b>มีเฉพาะผู้ใช้จาก Netlify env</b> · <b>อย่าเพิ่งสรุปว่าไม่มีใครถูกเพิ่มจากเว็บ</b>
          {' '}และอย่าเพิ่งเพิ่มซ้ำ — ลองโหลดใหม่อีกครั้ง
        </div>
      )}

      {/* 🔴 ชื่อซ้ำข้ามแหล่ง — บอกให้เห็น ไม่ยุบแถว (ดูเหตุผลตรงที่คำนวณ dupNames) */}
      {dupNames.length > 0 && (
        <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2.5 mb-4 leading-relaxed">
          ⚠️ <b>มีชื่อซ้ำกัน {dupNames.length} ชื่อ</b> ({dupNames.join(' · ')}) —
          {' '}เป็น<b>คนละบัญชี</b> รหัสคนละตัว แก้คนละที่ · จอนี้แสดงครบทุกแถวโดยตั้งใจ
          {' '}⇒ ถ้าไม่ได้ตั้งใจให้ซ้ำ ควรปิดอันใดอันหนึ่ง ไม่งั้นจะมีบัญชีที่ไม่มีใครดูแล
        </div>
      )}

      {broken.length > 0 && (
        <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mb-4 leading-relaxed">
          🔴 <b>ตั้งค่าไม่ครบ {broken.length} คน</b> —{' '}
          {broken.map((x) => (
            <span key={x.n} className="block">
              · ช่อง {x.n}: {x.name ? `มีชื่อ "${x.name}" แต่ยังไม่ได้ตั้งรหัส ⇒ คนนี้เข้าระบบไม่ได้เลย`
                : 'มีรหัสแต่ไม่มีชื่อ ⇒ ล็อกอินได้แต่ไม่รู้ว่าใคร'}
            </span>
          ))}
        </div>
      )}

      {!admin.set && (
        <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mb-4">
          🔴 <b>ยังไม่ได้ตั้ง SITE_PASSWORD — ตอนนี้หลังร้านเปิดโล่ง ใครก็เข้าได้</b>
        </div>
      )}

      {/* ── ตารางตามผังภาพ 81: 5 คอลัมน์ ── */}
      {/* 📐 โหมดเหมือน ZORT: กล่องตารางแบบเดียวกับ TableWrap ร่วม (.zort-table หัวเทา #e8ecef · ไม่มีขอบ · เงาน้ำเงินจาง · แถวสูง 41.3) */}
      {/* 📐 โหมดเหมือน ZORT: กล่องตารางค่าเดียวกับ TableWrap ร่วม (หัวเทา #e8ecef · ไม่มีขอบ · เงาน้ำเงินจาง · แถวสูง 41.3) */}
      <div className={เหมือนZORT ? ZORT_TABLE_BOX : 'border rounded-md overflow-hidden'}
        style={เหมือนZORT ? { boxShadow: ZORT_TABLE_SHADOW } : { background: '#f8f9fa', borderColor: '#e3e8f4' }}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="bg-white border-b border-gray-200">
              <tr>
                {/* 📏 ความกว้างตาม DOM ZORT /User/list ที่ 1280 (21 ต.ค. 2569): 271 · 217 · 217 · 108 · 108 (+ ปุ่มรีเซ็ตรหัสผ่าน 100 — ของเราไม่มีคำสั่งนี้ ไม่วาดช่องว่าง) */}
                <th className={TH} style={กว้างZ(318)}>ชื่อผู้ใช้งาน</th>{/* 📏 วัดซ้ำ DOM ZORT /User/list ที่ 1440 (30 พ.ย. 23:55): 318 · 254 · 254 · 127 · 127 · 100 */}
                {/* 🔴 คอลัมน์แหล่งที่มา — ไม่ใช่ของประดับ: แก้/ปิดผู้ใช้สองแหล่งทำคนละวิธี */}
                {/* 📐 โหมดเหมือน ZORT: ZORT ไม่มีคอลัมน์นี้ ⇒ ซ่อน · แหล่งที่มาย้ายไปอยู่ใน title ของชื่อ (ยังอ่านได้ ไม่ลบ) */}
                {!เหมือนZORT && <th className={TH}>เพิ่มจากไหน</th>}
                {/* ⚠️ สองคอลัมน์นี้ ZORT มีข้อมูล เราไม่มี — ระบบเก็บผู้ใช้ใน env ไม่มีใครบันทึกเวลา */}
                <th className={TH} style={กว้างZ(254)} title="ผู้ใช้ที่ตั้งใน env ไม่มีการบันทึกวันสมัคร (ผู้ใช้ที่เพิ่มจากหน้าเว็บมี createdAt แต่ตารางนี้ยังไม่ได้อ่านมาแสดง)">วันที่สมัคร</th>
                <th className={TH} style={กว้างZ(254)} title="ระบบเรายังไม่บันทึกเวลาล็อกอิน">เข้าใช้งานล่าสุด</th>
                {/* 📏 30 พ.ย. 2569 ล็อก 127 ตาม DOM ZORT ที่ 1440 — ค่ายาว (พนักงาน — เฉพาะโอนสินค้า) ตัด 2 บรรทัดได้ · วัดโครงแล้ว 1.9% ผ่าน (เดิม 108 ที่ 1280 ทำแถวสูง) */}
                <th className={TH} style={กว้างZ(127)}>สิทธิ์การใช้งาน</th>
                <th className={TH} style={กว้างZ(127)}>สถานะ</th>
                {เหมือนZORT && <th className={TH} style={กว้างZ(100)} aria-hidden />}{/* ZORT: คอลัมน์ปุ่มรีเซ็ตรหัสผ่าน — ของเราไม่มีปุ่มนี้ เว้นคอลัมน์ให้ผังตรง */}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-[#e8ecf8] last:border-0">
                  <td className={TD} title={เหมือนZORT
                    ? (r.source === 'web' ? 'เพิ่มจากหน้าเว็บ — ปิด/ลบได้จากหน้าเพิ่มผู้ใช้งาน' : 'ตั้งที่ Netlify env — แก้แล้วต้อง deploy ใหม่')
                    : undefined}>
                    {เหมือนZORT ? <Link href="/core/settings-users/add" className="text-[#337ab7] hover:underline">{r.name}</Link> : r.name}{/* ZORT: ชื่อเป็นลิงก์ไปจัดการผู้ใช้ · ของเราไปหน้าเพิ่ม/ปิดผู้ใช้ (ผู้ใช้จาก env แก้ที่นั่นไม่ได้ — หน้านั้นบอกเหตุเอง) */}
                    {dupNames.includes(r.name) && (
                      <span className="ml-1.5 text-[11.5px] text-amber-700" title="ชื่อนี้มีมากกว่าหนึ่งบัญชี — คนละบัญชีจริง ๆ">⚠️ ชื่อซ้ำ</span>
                    )}
                  </td>
                  {!เหมือนZORT && <td className={TD}>
                    {r.source === 'web'
                      ? <span className="text-[11.5px] text-blue-800 bg-blue-50 border border-blue-200 rounded px-2 py-0.5" title="เพิ่มจากจอนี้ — ปิด/ลบได้จากหน้าเพิ่มผู้ใช้งาน">หน้าเว็บ</span>
                      : <span className="text-[11.5px] text-gray-700 bg-gray-100 border border-gray-200 rounded px-2 py-0.5" title="ตั้งที่ Netlify env — แก้แล้วต้อง deploy ใหม่">Netlify env</span>}
                  </td>}
                  {/* ✅ ผู้ใช้จากเว็บมี createdAt จริง ⇒ เลิกขีดทั้งคอลัมน์
                      (คอลัมน์นี้เคยขีดทุกแถวพร้อมคำอธิบายว่า "ไม่มีฐานข้อมูลผู้ใช้" ซึ่งเลิกจริงไปแล้ว) */}
                  {/* ⚠️ จอนี้เป็น server component — ค่าคลาสที่ import จาก @/components/zort (ไฟล์ 'use client') ห้ามต่อสตริง ⇒ ได้ [object Object] (เจอ 20 ต.ค. 2569) · สีใส่ที่ span ข้างใน */}
                  <td className={TD}
                    title={r.createdAt ? '' : 'ผู้ใช้แถวนี้ตั้งใน env จึงไม่มีวันสมัครบันทึกไว้'}>
                    <span className={เหมือนZORT ? 'text-[#3e3e3e]' : r.createdAt ? 'text-gray-700' : 'text-gray-300'}>{r.createdAt ? thaiDay(r.createdAt) : '—'}</span>
                  </td>
                  <td className={TD} title="ระบบเรายังไม่บันทึกเวลาล็อกอิน — ทั้งสองแหล่ง"><span className={เหมือนZORT ? 'text-[#3e3e3e]' : 'text-gray-300'}>—</span></td>
                  <td className={TD}><span className={เหมือนZORT ? 'text-[#3e3e3e]' : 'text-gray-700'}>{r.role}</span></td>
                  <td className={TD}>
                    {/* ป้ายสถานะแบบ ZORT — ของเรา "ใช้งานได้" = ตั้งรหัสครบ · ไม่ครบ = เข้าไม่ได้จริง */}
                    {r.ok
                      ? (เหมือนZORT
                        ? <Pill tone="green">ใช้งานได้</Pill>
                        : <span className="inline-block text-[11.5px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5">ใช้งานได้</span>)
                      : <span className="inline-block text-[11.5px] text-red-700 bg-red-50 border border-red-200 rounded px-2 py-0.5" title={r.passNote}>เข้าไม่ได้ — {r.passNote}</span>}
                  </td>
                  {เหมือนZORT && <td className="px-2 py-2 text-[14px] leading-5 text-right align-top"><ResetPasswordButton id={r.source === 'web' ? r.id : undefined} name={r.name} /></td>}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={เหมือนZORT ? 6 : 6} className="px-3 py-6 text-center text-[12.5px] text-gray-400">
                  {q ? `ไม่พบผู้ใช้ที่ชื่อตรงกับ "${q}"` : 'ยังไม่ได้ตั้งผู้ใช้'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* แถบล่างตามผัง — เลขหน้าล็อกไว้เพราะผู้ใช้มีไม่ถึงหน้าเดียว (โชว์ตามผัง ไม่แกล้งกดได้) */}
      <div className={แถบเลขหน้านิ่ง}>
        <span className={ปุ่มเลขหน้านิ่ง}>1</span>
        <span>จำนวน {rows.length} รายการ | จำนวนต่อหน้า 20</span>
      </div>

      {legacyStaff.set && (
        <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mt-3 leading-relaxed">
          ⚠️ <b>รหัสรวมรุ่นเก่า (STAFF_PASSWORD) ยังเปิดอยู่</b> — ใครรู้รหัสนี้ก็เข้าได้
          และแยกไม่ออกว่าเป็นใคร · ตั้งรหัสรายคนครบแล้วควรถอดออก
        </p>
      )}

      <p className="text-[11.5px] text-gray-400 mt-3 leading-relaxed">
        สิทธิ์ของแต่ละคนดูที่{' '}
        <Link href="/core/settings-roles" className="text-[#337ab7] hover:underline">สิทธิ์การใช้งาน</Link> ·
        <b> คนละระบบกับ &ldquo;ลงเวลาพนักงาน&rdquo;</b> — จอนี้คือสิทธิ์เข้าหลังร้าน
        การลงเวลาใช้ PIN คนละชุด (<Link href="/site/attendance" className="text-[#337ab7] hover:underline">ลงเวลาพนักงาน</Link>)
      </p>
    </div>
  )
}
