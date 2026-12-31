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
import { buildUserRows } from '@/lib/user-rows'
import { thaiDate } from '@/lib/format'

/** วันที่สมัครแบบ ZORT `30 มิ.ย. 2565 09:36` (อ่าน /User/list 16 ต.ค. 2569) — เดิมเราเขียน `14/09/2569`
 *  ส่วนวันใช้ตัวแปลงกลาง (thaiDate · อ่านโซนเวลาถูก) · เวลาบวก 7 ชม. จาก UTC */
function thaiDay(iso: string) {
  const t = new Date(iso)
  if (Number.isNaN(t.getTime())) return '—'
  const th = new Date(t.getTime() + 7 * 3600_000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${thaiDate(iso)} ${p(th.getUTCHours())}:${p(th.getUTCMinutes())}`
}



const ที่มาผู้ใช้ = 'บัญชีหลังร้านของเรา (ไม่ใช่รายชื่อผู้ใช้ใน ZORT) · รวมทั้งผู้ใช้จาก Netlify env และผู้ใช้ที่เพิ่มจากหน้าเว็บ'
const หมายเหตุสิทธิ์ = 'สิทธิ์ของแต่ละคนดูที่หน้า สิทธิ์การใช้งาน · คนละระบบกับ "ลงเวลาพนักงาน" — จอนี้คือสิทธิ์เข้าหลังร้าน การลงเวลาใช้ PIN คนละชุด (หน้า ลงเวลาพนักงาน)'
const เตือนรหัสรวม = 'รหัสรวมรุ่นเก่า (STAFF_PASSWORD) ยังเปิดอยู่ — ใครรู้รหัสนี้ก็เข้าได้และแยกไม่ออกว่าเป็นใคร · ตั้งรหัสรายคนครบแล้วควรถอดออก'

export default async function SettingsUsersPage({ searchParams }: { searchParams?: { q?: string | string[]; qname?: string | string[]; sort?: string | string[] } }) {
  /* ช่องค้นหลัก (q) กับช่อง "ชื่อ" ในแผงค้นหาขั้นสูง (qname) — ค่าที่ส่งซ้ำมาเป็นอาเรย์ได้ ⇒ หยิบตัวแรกที่ไม่ว่าง ห้ามเรียก .toLowerCase() บนอาเรย์ */
  const ค่าแรก = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
  const q = (ค่าแรก(searchParams?.qname).trim() || ค่าแรก(searchParams?.q)).trim().toLowerCase()
  const { admin, legacyStaff, broken, envRows, webRows, webErr } = await buildUserRows()

  /* 🔴 **ชื่อซ้ำกันสองแหล่ง ห้ามยุบเป็นแถวเดียว** — เป็นคนละบัญชีจริง ๆ
     รหัสคนละตัว แก้คนละที่ ปิดคนละทาง ⇒ ยุบแล้วจะมีบัญชีหนึ่งที่ไม่มีใครเห็นและไม่มีใครปิด
     ⇒ แสดงครบทุกแถว แล้ว **ติดป้ายเตือนว่าชื่อนี้ซ้ำ** ให้คนไปดูว่าตั้งใจหรือพลาด */
  const allRows = [...envRows, ...webRows]
  const nameCount = new Map<string, number>()
  for (const r of allRows) nameCount.set(r.name, (nameCount.get(r.name) ?? 0) + 1)
  const dupNames = Array.from(nameCount.entries()).filter(([, n]) => n > 1).map(([k]) => k)

  const rows = allRows.filter((r) => !q || r.name.toLowerCase().includes(q))
  /* 30 ธ.ค. c14: โหมดเหมือน ZORT เรียงแบบ ZORT /User/list (ภาพ z57: วันที่สมัครใหม่สุดขึ้นก่อน) · แถวที่ไม่มีวันสมัคร (ผู้ใช้จาก env) ไปท้าย
     เรียงอย่างเดียว ไม่ยุบ ไม่ตัดแถว · sort ของ JS คงลำดับเดิมเมื่อค่าเท่ากัน */
  if (เหมือนZORT) {
    const เวลา = (r: { createdAt?: string | null }) => { const t = r.createdAt ? new Date(r.createdAt).getTime() : NaN; return Number.isNaN(t) ? -Infinity : t }
    rows.sort((x, y) => เวลา(y) - เวลา(x) || 0)
  }
  /* 31 ธ.ค. c10 (คุณ1 ตรวจใช้งานได้เหมือน ZORT): หัว "ชื่อผู้ใช้งาน" ของ ZORT /User/list เป็นลิงก์สีน้ำเงิน (ภาพ 81 / z57) = กดเรียงตามชื่อ
     ⇒ ?sort=name (ก→ฮ / A→Z) · ?sort=name_desc (กลับด้าน) · ไม่ส่ง = เรียงตามเดิม · เรียงอย่างเดียว ไม่ตัด ไม่ยุบแถว */
  const เรียง = ค่าแรก(searchParams?.sort)
  if (เรียง === 'name' || เรียง === 'name_desc') {
    rows.sort((x, y) => x.name.localeCompare(y.name, 'th') * (เรียง === 'name' ? 1 : -1))
  }
  const ลิงก์เรียงชื่อ = (() => {
    const u = new URLSearchParams()
    const qq = ค่าแรก(searchParams?.q); const qn = ค่าแรก(searchParams?.qname)
    if (qq) u.set('q', qq)
    if (qn) u.set('qname', qn)
    u.set('sort', เรียง === 'name' ? 'name_desc' : 'name')
    return `/core/settings-users?${u.toString()}`
  })()

  return (
    <div className="p-4 md:p-6">
      <PageHead
        title="ผู้ใช้งาน"
        /* 🔴 ตัวนับต้องบอกด้วยว่า **นับจากกี่แหล่ง และครบไหม**
           อ่านแหล่งเว็บไม่ได้ ⇒ เลขนี้ไม่ใช่จำนวนผู้ใช้ทั้งหมด ⇒ ห้ามปล่อยให้อ่านเหมือนครบ */
        summary={<>จำนวน {rows.length} รายการ
          {webErr
            ? <>{' | '}<span className="text-red-700">⚠️ <b>ยังไม่ครบ</b> — อ่านผู้ใช้ที่เพิ่มจากหน้าเว็บไม่ได้รอบนี้</span></>
            /* 📐 โหมดเหมือน ZORT: หัวจอ ZORT มีแค่ "จำนวน N รายการ" ⇒ ที่มาย้ายเข้า ⓘ (อ่านไม่ครบยังขึ้นแดงเสมอ)
               31 ธ.ค. c14 (คุณ1/ส้ม k0955 บรรทัดรอง): เดิมคำ "บัญชีหลังร้านของเรา…" ยังโชว์บนบรรทัด ⇒ ย้ายเข้า title ของ ⓘ ที่เห็นเสมอ (ไม่ใช้ zort-note-inline ซึ่งซ่อนไว้)
               คำเตือน STAFF_PASSWORD (เดิมกล่องเหลืองใต้ตาราง) ⇒ ⚠️ เห็นเสมอข้าง ⓘ คำเตือนเต็มอยู่ใน title · ไม่แสดงค่ารหัสใด ๆ */
            : เหมือนZORT
              ? <span data-zone="ส่วนเสริมหัวจอ: ⓘ ที่มาผู้ใช้ + ⚠️ รหัสรวมรุ่นเก่า" data-zone-ink="1">{' '}<span className="text-gray-400 cursor-help" title={ที่มาผู้ใช้} aria-label="บัญชีหลังร้านของเรา (ไม่ใช่รายชื่อผู้ใช้ใน ZORT)">ⓘ</span>
                  {legacyStaff.set && <span className="ml-1 text-amber-700 cursor-help" role="img" title={เตือนรหัสรวม} aria-label={เตือนรหัสรวม}>⚠️</span>}</span>
              : <>{' | '}<span className="text-gray-400">รวมทั้งผู้ใช้จาก Netlify env และผู้ใช้ที่เพิ่มจากหน้าเว็บ</span></>}</>}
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
          <summary className={`list-none cursor-pointer hover:underline ${เหมือนZORT ? "ml-[5px] font-['Kanit',sans-serif] text-[13px] text-[#337ab7]" : 'text-[12.5px] text-blue-600'}`}>ค้นหาขั้นสูง</summary>{/* 28 ธ.ค. t5: ภาพ z57 x647-703 Kanit 13 #337ab7 */}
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
          <table className={เหมือนZORT ? "w-full min-w-[760px] table-fixed" : "w-full min-w-[760px]"}>{/* 30 ธ.ค. c14: table-fixed ให้คอลัมน์ล็อกกว้างตามหัว (ช่องสิทธิ์ตัดคำได้) */}
            <thead className="bg-white border-b border-gray-200">
              <tr>
                {/* 📏 ความกว้างตาม DOM ZORT /User/list ที่ 1280 (21 ต.ค. 2569): 271 · 217 · 217 · 108 · 108 (+ ปุ่มรีเซ็ตรหัสผ่าน 100 — ของเราไม่มีคำสั่งนี้ ไม่วาดช่องว่าง) */}
                <th className={TH} style={กว้างZ(317)} aria-sort={เรียง === 'name' ? 'ascending' : เรียง === 'name_desc' ? 'descending' : undefined}>{เหมือนZORT
                  ? <Link href={ลิงก์เรียงชื่อ} className="text-[#337ab7] hover:underline" title={เรียง === 'name' ? 'เรียงชื่อ ฮ→ก' : 'เรียงชื่อ ก→ฮ'}>ชื่อผู้ใช้งาน</Link>
                  : 'ชื่อผู้ใช้งาน'}</th>{/* 31 ธ.ค. c14 (คุณ1): ภาพ ZORT v0958/p0955 หัวคอลัมน์เริ่ม x239·569·834·1099·1231 (ของเรา 557·811·1065·1192) ⇒ 330·265·265·132·88·100 (รวม 1180 เท่าเดิม) · จำลองบนภาพ v0958 19.7→13.5 · p0955 24.5→19.5 */}{/* 📏 วัดซ้ำ DOM ZORT /User/list ที่ 1440 (30 พ.ย. 23:55): 318 · 254 · 254 · 127 · 127 · 100 */}
                {/* 🔴 คอลัมน์แหล่งที่มา — ไม่ใช่ของประดับ: แก้/ปิดผู้ใช้สองแหล่งทำคนละวิธี */}
                {/* 📐 โหมดเหมือน ZORT: ZORT ไม่มีคอลัมน์นี้ ⇒ ซ่อน · แหล่งที่มาย้ายไปอยู่ใน title ของชื่อ (ยังอ่านได้ ไม่ลบ) */}
                {!เหมือนZORT && <th className={TH}>เพิ่มจากไหน</th>}
                {/* ⚠️ สองคอลัมน์นี้ ZORT มีข้อมูล เราไม่มี — ระบบเก็บผู้ใช้ใน env ไม่มีใครบันทึกเวลา */}
                <th className={TH} style={กว้างZ(254)} title="ผู้ใช้ที่ตั้งใน env ไม่มีการบันทึกวันสมัคร (ผู้ใช้ที่เพิ่มจากหน้าเว็บมี createdAt แต่ตารางนี้ยังไม่ได้อ่านมาแสดง)">วันที่สมัคร</th>
                <th className={TH} style={กว้างZ(254)} title="ระบบเรายังไม่บันทึกเวลาล็อกอิน">เข้าใช้งานล่าสุด</th>
                {/* 📏 30 พ.ย. 2569 ล็อก 127 ตาม DOM ZORT ที่ 1440 — ค่ายาว (พนักงาน — เฉพาะโอนสินค้า) ตัด 2 บรรทัดได้ · วัดโครงแล้ว 1.9% ผ่าน (เดิม 108 ที่ 1280 ทำแถวสูง) */}
                <th className={TH} style={กว้างZ(127)}>สิทธิ์การใช้งาน</th>
                <th className={TH} style={กว้างZ(127)}>สถานะ</th>{/* 31 ธ.ค. c3 (ส้ม · ตัวปิด c2c ภาพ s2200/z57): หัวคอลัมน์ ZORT เริ่ม x239·556·810·1064·1191 ⇒ 317·254·254·127·127·101 (รวม 1180 · = DOM 1280 ชุด 271·217·217·108·108 ×1.17) */}
                {เหมือนZORT && <th className={TH} style={กว้างZ(101)} aria-hidden />}{/* ZORT: คอลัมน์ปุ่มรีเซ็ตรหัสผ่าน — ของเราไม่มีปุ่มนี้ เว้นคอลัมน์ให้ผังตรง */}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className={`border-b border-[#e8ecf8] last:border-0${เหมือนZORT && r.key === 'admin' ? ' !h-[38px]' : ''}`}>{/* 31 ธ.ค. c20 (c16 วัด): แถว Admin ZORT สูง 38 · กล่องตารางกลางล็อกทุกแถว 41.3 ⇒ ทับเฉพาะแถวนี้ในไฟล์นี้ (ป้ายสถานะ 22 + ช่อง 8/8 = 38 พอดี) */}
                  <td className={TD} title={เหมือนZORT
                    ? (r.source === 'web' ? 'เพิ่มจากหน้าเว็บ — ปิด/ลบได้จากหน้าเพิ่มผู้ใช้งาน' : 'ตั้งที่ Netlify env — แก้แล้วต้อง deploy ใหม่')
                    : undefined}>
                    {เหมือนZORT ? <Link href={`/core/settings-users/detail?k=${encodeURIComponent(r.key)}`} className="text-[#337ab7] hover:underline">{r.name}</Link> : r.name}{/* ZORT: ชื่อเป็นลิงก์ไปจัดการผู้ใช้ · ของเราไปหน้าเพิ่ม/ปิดผู้ใช้ (ผู้ใช้จาก env แก้ที่นั่นไม่ได้ — หน้านั้นบอกเหตุเอง) */}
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
                  <td className={TD} title={เหมือนZORT ? r.role : undefined}><span className={เหมือนZORT ? 'block truncate text-[#3e3e3e]' : 'text-gray-700'}>{เหมือนZORT ? r.role.split(' — ')[0] : r.role}</span></td>{/* 31 ธ.ค. c14 (คุณ1/ส้ม v0958): ZORT ป้ายสั้น พนักงาน/บัญชี/Admin ⇒ โชว์คำก่อน ' — ' คำเต็ม (ขอบเขตสิทธิ์) อยู่ใน title ไม่ลบความหมาย · 30 ธ.ค. c14: ภาพ z57 แถวบรรทัดเดียว — สิทธิ์ยาว (พนักงาน — เฉพาะโอนสินค้า) เดิมขึ้น 2 บรรทัดดันแถวสูง ⇒ บรรทัดเดียวตัด … ชื่อเต็มอยู่ใน title (ไม่ลบข้อความ) */}
                  <td className={TD}>
                    {/* ป้ายสถานะแบบ ZORT — ของเรา "ใช้งานได้" = ตั้งรหัสครบ · ไม่ครบ = เข้าไม่ได้จริง */}
                    {r.ok
                      ? (เหมือนZORT
                        ? <Pill tone="green">ใช้งานได้</Pill>
                        : <span className="inline-block text-[11.5px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5">ใช้งานได้</span>)
                      : <span className="inline-block text-[11.5px] text-red-700 bg-red-50 border border-red-200 rounded px-2 py-0.5" title={r.passNote}>เข้าไม่ได้ — {r.passNote}</span>}
                  </td>
                  {เหมือนZORT && <td className={r.key === 'admin' ? 'px-2' /* 31 ธ.ค. c20 (c16 วัด): แถวไม่มีปุ่ม ZORT สูง 38 ⇒ ไม่ใส่ pt-2/pb-12 ของปุ่ม */ : "px-2 pt-2 pb-[12px] text-[14px] leading-5 text-right align-top [&_button]:!h-[28px] [&_button]:!px-[8px]"}>{/* 30 ธ.ค. c4 dep0720/z57: ปุ่ม ZORT 83×28 ห่างบน 8 ล่าง 12 ⇒ แถวมีปุ่มสูง 48 (เดิม 87×29 แถว 45) · จำลองบนเว็บจริง 5 แถว 23.4→22.6 · ตัดเส้นใต้หัวตารางแย่ลง ไม่ทำ */}{r.key === 'admin' ? null /* 31 ธ.ค. c20: ภาพ ZORT v0958/z57 แถว Admin ไม่มีปุ่มรีเซ็ต (เจ้าของร้านเปลี่ยนรหัสที่ข้อมูลส่วนตัว) · ของเรารหัสเจ้าของร้านอยู่ใน env รีเซ็ตจากจอไม่ได้อยู่แล้ว */ : <ResetPasswordButton id={r.source === 'web' ? r.id : undefined} name={r.name} />}</td>}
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
      {เหมือนZORT ? (
        /* 28 ธ.ค. t5: ภาพ z57 — ปุ่ม 1 กว้าง 25 สูง 27 พื้น #dee2e6 · ขวา "จำนวน N รายการ | จำนวนต่อหน้า" + กล่องเลือก 20 (60×28) · ผู้ใช้ไม่ถึงหน้าเดียว ⇒ กล่องเลือกปิดไว้ */
        <div className="relative mt-5 mb-[28px] flex items-center justify-between">{/* 31 ธ.ค. c20 (คุณ1 วัดจริง 5.5): ⓘ ลอย absolute แล้วท้ายเว็บขึ้นสูงกว่า ZORT 28px (เลขหน้า→ท้ายเว็บ ZORT 89 เรา 61) ⇒ คืนช่องว่าง 28 ใต้แถบ · ⓘ ยังอยู่ในช่องนี้ · c16 จำลอง 0.7 */}
          <span className="w-[25px] h-[27px] inline-flex items-center justify-center rounded-[3px] border border-[#adb5bd] bg-[#dee2e6] text-[12px] text-[#3e3e3e]">1</span>
          <span className="inline-flex items-center gap-[10px] text-[14px] text-[#868e96]">{`จำนวน ${rows.length} รายการ | จำนวนต่อหน้า`}{/* 1 ม.ค. c11: ข้อความก้อนเดียว (ZORT เป็นโหนดเดียว) ⇒ ตัวปิด c2c ปิดเลขแบบเดียวกันสองฝั่ง */}
            <select disabled aria-label="จำนวนต่อหน้า" title="ผู้ใช้มีไม่ถึงหน้าเดียว" className="w-[60px] h-[28px] pl-[14px] rounded-[4px] border border-[#ced4da] bg-white text-[12px] text-[#3e3e3e] cursor-not-allowed disabled:opacity-100"><option>20</option></select>
          </span>
          {/* 31 ธ.ค. c20 (คุณ1/c16): ⓘ หมายเหตุสิทธิ์ เดิมเป็นบรรทัด <p> ใต้เลขหน้าดันท้ายเว็บลง 3px ⇒ ลอย absolute ใต้ปุ่มเลขหน้า แบบแถว 92 (เห็นเสมอ คำเต็มใน title) */}
          <span className="absolute left-0 top-full mt-3 text-[11.5px] leading-none text-gray-400 cursor-help" title={หมายเหตุสิทธิ์} aria-label={หมายเหตุสิทธิ์}>ⓘ</span>
        </div>
      ) : (
      <div className={แถบเลขหน้านิ่ง}>
        <span className={ปุ่มเลขหน้านิ่ง}>1</span>
        <span>จำนวน {rows.length} รายการ | จำนวนต่อหน้า 20</span>
      </div>
      )}

      {legacyStaff.set && !เหมือนZORT && (/* โหมดเหมือน ZORT: คำเตือนนี้อยู่ที่ ⚠️ ข้างจำนวนบนหัวจอ (31 ธ.ค. c14) */
        <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mt-3 leading-relaxed">
          ⚠️ <b>รหัสรวมรุ่นเก่า (STAFF_PASSWORD) ยังเปิดอยู่</b> — ใครรู้รหัสนี้ก็เข้าได้
          และแยกไม่ออกว่าเป็นใคร · ตั้งรหัสรายคนครบแล้วควรถอดออก
        </p>
      )}

      {/* โหมดเหมือน ZORT (31 ธ.ค. c14 · คุณ1): หมายเหตุนี้ย้ายเข้า ⓘ ที่เห็นเสมอ ตรงที่เดิม คำเต็มอยู่ใน title (ไม่ลบ) · ลิงก์ สิทธิ์การใช้งาน อยู่ในเมนูตั้งค่า */}

      {!เหมือนZORT && <p className="text-[11.5px] text-gray-400 mt-3 leading-relaxed">
        สิทธิ์ของแต่ละคนดูที่{' '}
        <Link href="/core/settings-roles" className="text-[#337ab7] hover:underline">สิทธิ์การใช้งาน</Link> ·
        <b> คนละระบบกับ &ldquo;ลงเวลาพนักงาน&rdquo;</b> — จอนี้คือสิทธิ์เข้าหลังร้าน
        การลงเวลาใช้ PIN คนละชุด (<Link href="/site/attendance" className="text-[#337ab7] hover:underline">ลงเวลาพนักงาน</Link>)
      </p>}
    </div>
  )
}
