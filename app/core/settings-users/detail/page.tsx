// ตั้งค่า → ผู้ใช้งาน → รายละเอียดผู้ใช้ — ผังจาก ZORT `/User/Details` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/ud.png)
// ผัง ZORT: ‹ ผู้ใช้งาน · หัว "ผู้ใช้งาน" · ปุ่มแคปซูลแดงจาง "ระงับการใช้งาน" มุมขวาบน
//   การ์ด: อีเมล · ชื่อผู้ใช้งาน · สิทธิ์การใช้งาน (select กว้าง 198) · สถานะ (ป้ายเขียว) · ปุ่มบันทึก (จาง)
//   เส้นคั่นครึ่งการ์ด · หัวมีไอคอน "คำนำหน้ารายการ แก้ไข" · คำนำหน้ารายการขาย/ซื้อ/ใบเสนอราคา/รายการโอน
// ?k= กุญแจแถวจาก lib/user-rows.ts (admin · env-<n> · web-<id>) — ชุดเดียวกับหน้ารายการ
// 🔴 ผู้ใช้ของเรามี 2 แหล่ง: env (แก้ที่ Netlify แล้ว deploy) · เว็บ (ปิดใช้งานได้ที่หน้าเพิ่มผู้ใช้งาน)
//    จอนี้ **ไม่แก้อะไร** — ช่อง/ปุ่มปิด + เตือนเห็นเสมอ · ระบบเราไม่มีอีเมล/คำนำหน้ารายการต่อผู้ใช้ = "—" ไม่เดา
import Link from 'next/link'
import { buildUserRows } from '@/lib/user-rows'

export const dynamic = 'force-dynamic'

const ป้าย = 'w-[170px] shrink-0 text-[14px] font-semibold text-[#3e3e3e]'
const ค่า = 'text-[14px] text-[#3e3e3e]'

export default async function UserDetail({ searchParams }: { searchParams?: { k?: string | string[] } }) {
  const k = (Array.isArray(searchParams?.k) ? searchParams?.k[0] : searchParams?.k) ?? ''
  const { envRows, webRows, webErr } = await buildUserRows()
  const r = [...envRows, ...webRows].find((x) => x.key === k)
  const เหตุ = r?.source === 'web'
    ? 'ผู้ใช้นี้เพิ่มจากหน้าเว็บ — ปิดใช้งาน/รีเซ็ตรหัสได้ที่หน้าผู้ใช้งาน · จอนี้แก้อะไรไม่ได้'
    : 'ผู้ใช้นี้ตั้งใน Netlify env — แก้ต้องแก้ env แล้ว deploy ใหม่ · จอนี้แก้อะไรไม่ได้'
  if (!r) return (
    <div className="pt-[22px] pl-[24px] pb-10 text-[14px]">
      <Link href="/core/settings-users" className="text-[#4165ed] hover:underline">‹ ผู้ใช้งาน</Link>
      <p className="mt-3 text-amber-800">⚠️ ไม่พบผู้ใช้ “{k || '—'}”{webErr ? ` — และอ่านผู้ใช้จากหน้าเว็บไม่ได้ (${webErr}) จึงยังสรุปไม่ได้ว่าไม่มีจริง` : ''}</p>
    </div>
  )
  return (
    <div className="pt-[22px] pl-[24px] pr-[22px] pb-10" title={เหตุ}>
      <Link href="/core/settings-users" className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ ผู้ใช้งาน</Link>
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-semibold text-[#3e3e3e] mt-[1px]">ผู้ใช้งาน</h1>
        {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
        <p className="text-[12px] text-amber-800">⚠️ {เหตุ}</p>
        {r.source === 'web' && r.active === false
          ? <span title="ผู้ใช้นี้ถูกปิดใช้งานแล้ว" className="ml-auto -mt-[38px] inline-flex items-center justify-center w-[158px] h-[42px] rounded-full bg-[#dee2e6] text-white text-[16px] cursor-not-allowed">ถูกระงับแล้ว</span>
          : r.source === 'web'
          ? <Link href="/core/settings-users/add" title="ปิดใช้งานผู้ใช้จากหน้าเว็บทำที่หน้าเพิ่มผู้ใช้งาน" className="ml-auto -mt-[38px] inline-flex items-center justify-center w-[158px] h-[42px] rounded-full bg-[#f8a5a5] text-white text-[16px] hover:bg-[#f28b8b]">ระงับการใช้งาน</Link>
          : <span title="ผู้ใช้จาก env ระงับได้ด้วยการลบค่าใน Netlify แล้ว deploy" className="ml-auto -mt-[38px] inline-flex items-center justify-center w-[158px] h-[42px] rounded-full bg-[#f8a5a5] text-white text-[16px] cursor-not-allowed">ระงับการใช้งาน</span>}
      </div>
      <div className="mt-[10px] bg-white rounded-[6px] pl-[20px] pr-6 pt-[22px] pb-[30px]">
        <div className="flex items-center h-[42px]"><span className={ป้าย}>อีเมล</span><span className={ค่า} title="ระบบเราไม่เก็บอีเมลของผู้ใช้หลังร้าน">—</span></div>
        <div className="flex items-center h-[42px]"><span className={ป้าย}>ชื่อผู้ใช้งาน</span><span className={ค่า}>{r.name}</span></div>
        <div className="flex items-start min-h-[56px] pt-[6px]"><span className={ป้าย}>สิทธิ์การใช้งาน</span>
          <select disabled title={เหตุ} className="w-[198px] h-[34px] border border-[#ced4da] rounded-[4px] bg-white px-2 text-[13px] text-[#3e3e3e] cursor-not-allowed appearance-auto"><option>{r.role}</option></select>
        </div>
        <div className="flex items-center h-[42px]"><span className={ป้าย}>สถานะ</span>
          {r.ok
            ? <span className="inline-block text-[12px] text-[#2f9e6f] bg-[#e6f6ee] rounded-full px-3 py-0.5">ใช้งานได้</span>
            : <span className="inline-block text-[12px] text-red-700 bg-red-50 rounded-full px-3 py-0.5">เข้าไม่ได้ — {r.passNote}</span>}
        </div>
        <div className="pl-[170px] mt-[10px]">
          <button type="button" disabled title={เหตุ} className="w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] opacity-40 cursor-not-allowed">บันทึก</button>
        </div>
        <div className="mt-[22px] max-w-[656px] border-t border-[#e9ecef]" />
        <p className="flex items-center gap-[10px] mt-[18px] text-[20px] font-semibold text-[#3e3e3e]">
          <span aria-hidden className="w-[30px] h-[30px] rounded-full bg-[#e0e7fd] text-[#4165ed] text-[13px] flex items-center justify-center">▤</span>
          คำนำหน้ารายการ <span className="text-[#4165ed] font-semibold cursor-not-allowed" title="ระบบเราไม่มีคำนำหน้ารายการแยกต่อผู้ใช้">แก้ไข</span>
        </p>
        {['คำนำหน้ารายการขาย', 'คำนำหน้ารายการซื้อ', 'คำนำหน้าใบเสนอราคา', 'คำนำหน้ารายการโอน'].map((t) => (
          <div key={t} className="flex items-center h-[46px]"><span className={ป้าย}>{t}</span><span className={ค่า} title="ระบบเราไม่มีคำนำหน้ารายการแยกต่อผู้ใช้">—</span></div>
        ))}
      </div>
    </div>
  )
}
