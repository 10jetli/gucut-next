'use client'
// ตั้งค่า → เชื่อมต่อบริการอื่น → รายละเอียดการเชื่อมต่อ — ผังจาก ZORT `/Integration/Detail` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/intd.png)
// ผัง ZORT: ‹ การเชื่อมต่อ · โลโก้แพลตฟอร์ม · ปุ่ม "ลบการเชื่อมต่อ" ขวา · แถบชื่อ (ชื่อร้าน) · แถบหมายเหตุสีส้ม
//   การ์ด 2×2: นำเข้าข้อมูลสินค้า · อัพเดทรูปภาพสินค้า · เชื่อมต่อข้อมูลสินค้า · นำเข้าข้อมูลรายการขายย้อนหลัง
//     (แต่ละใบ: ปุ่ม ซิงค์ · วันที่ดึงข้อมูล · ตั้งค่าตามเวลาที่กำหนดไว้ · หมายเหตุ)
//   "รายละเอียดการตั้งค่า" + แก้ไข · การ์ด: รายการสินค้าอัตโนมัติ · รายการขายอัตโนมัติ
// 🔴 CEO ใบ 1206-010625 (กวาด API ทางการแล้ว Integration/Channel/SalesChannel/Marketplace = 404 ทุกเส้น):
//    ZORT ไม่เปิดข้อมูลการ์ดสถานะ/การตั้งค่าทาง API ⇒ **ขึ้น "—" ทั้งหมด** · ห้ามเอาข้อมูลตัวซิงก์ของเราใส่แทน (ความหมายคนละอย่าง)
//    ของเราที่มีจริง (?connections=1 ยิงตรวจสด) วางหลัง ⓘ พร้อมป้าย "สถานะการเชื่อมต่อของระบบเรา ไม่ใช่ของ ZORT"
import ไอคอนZ from '@/components/zort/ZortIcon'
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

const เหตุ = 'ZORT ไม่เปิดข้อมูลการตั้งค่าการเชื่อมต่อทาง API — ดูที่ ZORT'
interface Conn { name: string; zortName?: string | null; connected: boolean | null; detail?: string; lastChecked?: string; retired?: boolean; tokenExpiresAtUtc?: string | null; tokenExpired?: boolean | null; timedOut?: boolean }
const การ์ด = ['นำเข้าข้อมูลสินค้า', 'อัพเดทรูปภาพสินค้า', 'เชื่อมต่อข้อมูลสินค้า', 'นำเข้าข้อมูลรายการขายย้อนหลัง'] as const

function หัว({ รูป, children }: { รูป: string; children: string }) {
  return (
    <p className="flex items-center gap-[10px] text-[20px] font-semibold text-[#3e3e3e]">
      <span aria-hidden className="w-[30px] h-[30px] rounded-full bg-[#e0e7fd] text-[#4165ed] text-[13px] flex items-center justify-center"><ไอคอนZ k={รูป} size={15} color="#4165ed" /></span>{children}{/* 9 ธ.ค.: อีโมจิดิบ ⇒ ไอคอนเส้นแบบ ZORT (ไม่มีลายตรง = ตัวอักษรเดิม) */}
    </p>
  )
}

function เนื้อ() {
  const sp = useSearchParams()
  const ชื่อ = sp.get('name') ?? ''
  /** กลุ่มของแถว (ตรวจ 01:33 P3: ชื่อซ้ำข้ามกลุ่มได้ ⇒ หาในกลุ่มเดียวกันก่อน) */
  const กลุ่ม = sp.get('group') ?? ''
  const [c, setC] = useState<Conn | null | undefined>(undefined)
  const [ผิด, setผิด] = useState('')
  useEffect(() => {
    let dead = false
    setC(undefined); setผิด('') /* ตรวจ 01:33 P3: เปลี่ยนรายการแล้วล้างของเก่าก่อน */
    fetch('/api/web/core?connections=1').then((r) => r.json()).then((j) => {
      if (dead) return
      const gs = j?.groups && typeof j.groups === 'object' ? j.groups as Record<string, unknown> : null
      if (!gs) { setผิด('ท่อไม่ส่งรายการเชื่อมต่อ'); setC(null); return }
      const ใน = (v: unknown) => (Array.isArray(v) ? v as Conn[] : [])
      const ตรงกลุ่ม = กลุ่ม ? ใน(gs[กลุ่ม]).filter((x) => x?.name === ชื่อ) : []
      const ทุกกลุ่ม = Object.values(gs).flatMap(ใน).filter((x) => x?.name === ชื่อ)
      /* ตรวจ 02:09 P3: มี group ใน URL = ค้นในกลุ่มนั้นอย่างเดียว (ไม่ถอยไปกลุ่มอื่นเงียบ ๆ) */
      const พบ = กลุ่ม ? ตรงกลุ่ม : ทุกกลุ่ม
      if (พบ.length > 1) setผิด(`ชื่อ “${ชื่อ}” ซ้ำกัน ${พบ.length} รายการ — ท่อไม่ส่งรหัสประจำแถว จึงแยกไม่ได้ว่าเป็นรายการไหน (ดูสถานะรวมที่หน้ารายการ)`)
      setC(พบ.length === 1 ? พบ[0] : null)
    }).catch((e) => { if (!dead) { setผิด(String(e instanceof Error ? e.message : e)); setC(null) } })
    return () => { dead = true }
  }, [ชื่อ, กลุ่ม])
  const ป้ายชื่อ = (c?.zortName && c.zortName.trim()) || ชื่อ || '—'
  /* 9 ธ.ค.: การเชื่อมต่อบัญชี (PEAK) ZORT ใช้อีกหน้า — /Integration/DetailAccounting (ภาพ 20261206/ida.png)
     ผัง: ‹ กลับ · "ตั้งค่า PEAK" (+โลโก้ — เราไม่ใช้รูปโลโก้ ตาม CEO) · ปุ่ม ส่งข้อมูลรายการขาย▾ · ส่งข้อมูลรายการซื้อ▾ · แก้ไข · ลบ
     · แท็บ 5 แท็บ (ทั่วไป · ใบเสร็จรับเงินและรายจ่าย · ใบแจ้งหนี้และบันทึกรายจ่าย · รายการถูก Masking ข้อมูล · การส่งข้อมูล)
     · แท็บทั่วไป: การอัพเดทข้อมูลเอกสารอัตโนมัติ (4 ตัวเลือก) · กำหนดหมายเลขรายการโดย (ZORT/PEAK)
     ZORT ไม่เปิดค่าตั้งเหล่านี้ทาง API ⇒ **ไม่ติ๊กตัวเลือกไหน** (ไม่รู้ ≠ เลือก) + คำเตือนเห็นเสมอ · ปุ่มเขียนเข้า ZORT = เทาปิด */
  /* 9 ธ.ค.: กลุ่ม Social (LINE OA / เพจ Facebook) ZORT ใช้ /Integration/DetailPermissionMessenger (ภาพ 20261206/idm.png)
     ผัง: ‹ กลับ · ชื่อ (+โลโก้ — ไม่ใช้รูป) · ปุ่ม แก้ไข · ลบ · การ์ด: ตั้งค่าคลังสินค้า/สาขา (• ค่า) · กำหนดผู้ใช้งาน (ช่องติ๊กรายผู้ใช้)
     ZORT ไม่เปิดค่าทั้งสองทาง API ⇒ "—" + คำเตือนเห็นเสมอ · ปุ่มเขียนเข้า ZORT = เทาปิด */
  /* 9 ธ.ค.: /Integration/EditPermissionMessenger (ภาพ 20261206/iem.png) — "ตั้งค่า <ชื่อ>" · การ์ด: ตั้งค่าคลังสินค้า/สาขา (กล่องเลือก) · กำหนดผู้ใช้งาน (ช่องติ๊ก) · ปุ่มบันทึกนอกการ์ด
     ไม่รู้ค่าเดิม (ZORT ไม่เปิด API) ⇒ กล่องเลือก "—" ปิด · รายชื่อ "—" · บันทึกเทาปิด (เขียนเข้า ZORT ไม่ได้) */
  if (กลุ่ม === 'social' && sp.get('edit') === '1') {
    return (
      <div className="pt-[22px] pl-[24px] pr-[30px] pb-[32px]">
        <Link href={`/settings/connections/detail?group=social&name=${encodeURIComponent(ชื่อ)}`} className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ กลับ</Link>
        <div className="flex flex-wrap items-center gap-x-4 mt-[1px]">
          <h1 className="text-[30px] leading-[44px] font-semibold text-[#3e3e3e]">ตั้งค่า {ป้ายชื่อ}</h1>
          <p className="text-[12px] text-amber-800">⚠️ {เหตุ} — แก้ที่ ZORT</p>
        </div>
        <div className="mt-[25px] bg-white rounded-[6px] px-[40px] pt-[36px] pb-[44px] min-h-[317px]">
          <p className="text-[20px] font-semibold text-[#3e3e3e]">ตั้งค่าคลังสินค้า/สาขา</p>
          <select disabled title={เหตุ} className="mt-[17px] w-[200px] h-[40px] px-[12px] border border-[#ced4da] rounded-[4px] bg-white text-[14px] text-[#868e96] cursor-not-allowed"><option>—</option></select>
          <p className="mt-[25px] text-[20px] font-semibold text-[#3e3e3e]">กำหนดผู้ใช้งาน</p>
          <p className="mt-[14px] text-[14px] text-[#868e96]" title={เหตุ}>—</p>
        </div>
        <button type="button" disabled title={เหตุ} className="mt-[20px] block w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
      </div>
    )
  }
  if (กลุ่ม === 'social') {
    const ปุ่ม = "h-[38px] px-[12px] inline-flex items-center gap-[6px] border border-[#adb5bd] rounded-[4px] bg-white font-['Kanit',sans-serif] text-[15px] text-[#3e3e3e] cursor-not-allowed"
    return (
      <div className="pt-[22px] pl-[24px] pr-[30px] pb-[58px]">
        <Link href="/settings/connections" className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ กลับ</Link>
        <div className="flex flex-wrap items-center gap-x-4 mt-[1px]">
          <h1 className="text-[30px] leading-[44px] font-semibold text-[#3e3e3e]">{ป้ายชื่อ}</h1>
          <p className="text-[12px] text-amber-800">⚠️ {เหตุ}</p>
        </div>
        <div className="mt-[25px] flex flex-wrap items-center gap-[9px]">
          <Link href={`/settings/connections/detail?group=social&name=${encodeURIComponent(ชื่อ)}&edit=1`} className={ปุ่ม.replace('cursor-not-allowed', 'hover:bg-gray-50')}>✎ แก้ไข</Link>
          <span title="ลบการเชื่อมต่อต้องทำที่ ZORT" className={ปุ่ม}>🗑 ลบ</span>
        </div>
        <div className="mt-[25px] bg-white rounded-[6px] px-[40px] pt-[38px] pb-[44px] min-h-[319px]">{/* ภาพ ZORT: การ์ดสูง 319 (รายชื่อผู้ใช้ 3 แถว) · เราไม่รู้ว่าติ๊กใคร ⇒ "—" แต่คงความสูงเท่า ZORT */}
          <p className="text-[20px] font-semibold text-[#3e3e3e]">ตั้งค่าคลังสินค้า/สาขา</p>
          <p className="mt-[14px] text-[14px] text-[#868e96]" title={เหตุ}>• —</p>
          <p className="mt-[50px] text-[20px] font-semibold text-[#3e3e3e]">กำหนดผู้ใช้งาน</p>
          <p className="mt-[14px] text-[14px] text-[#868e96]" title={เหตุ}>—</p>
        </div>
        {c && (
          <div className="zort-note mt-[20px] bg-white rounded-[6px] px-[20px] py-[14px] text-[13px] text-[#3e3e3e]">
            <p className="font-semibold">ⓘ สถานะการเชื่อมต่อของระบบเรา ไม่ใช่ของ ZORT (ยิงตรวจสดจากท่อ connections=1)</p>
            <p className="mt-1">เชื่อมต่อ: {c.retired ? 'เลิกใช้แล้ว' : c.connected === true ? 'ใช้ได้' : c.connected === false ? 'ใช้ไม่ได้' : 'ยังไม่รู้'}{c.lastChecked ? ` · ตรวจล่าสุด ${c.lastChecked}` : ''}</p>
            {c.detail && <p className="mt-1 text-[#868e96]">{c.detail}</p>}
          </div>
        )}
        {c === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบการเชื่อมต่อ “{ชื่อ || '—'}” ในรายการ</p>}
        {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านสถานะการเชื่อมต่อของระบบเราไม่ได้ — {ผิด}</p>}
      </div>
    )
  }
  if (กลุ่ม === 'accounting' || (!กลุ่ม && ชื่อ === 'PEAK')) {
    const ปุ่ม = "h-[38px] px-[12px] inline-flex items-center gap-[6px] border border-[#adb5bd] rounded-[4px] bg-white font-['Kanit',sans-serif] text-[15px] text-[#3e3e3e]"
    const กลุ่มตัวเลือก = (หัวข้อ: string, ตัวเลือก: string[]) => (
      <fieldset disabled title={เหตุ}>
        <legend className="text-[20px] font-semibold text-[#3e3e3e] mb-[14px]">{หัวข้อ}</legend>
        {ตัวเลือก.map((t) => (
          <label key={t} className="flex items-center gap-[12px] h-[28px] text-[14px] font-medium text-[#3e3e3e]">
            <input type="radio" name={หัวข้อ} className="w-[13px] h-[13px]" />{t}
          </label>
        ))}
      </fieldset>
    )
    return (
      <div className="pt-[22px] pl-[24px] pr-[30px] pb-[58px]">
        <Link href="/settings/connections" className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ กลับ</Link>
        <div className="flex flex-wrap items-center gap-x-4 mt-[1px]">
          <h1 className="text-[30px] leading-[44px] font-semibold text-[#3e3e3e]">ตั้งค่า {ชื่อ || 'PEAK'}</h1>
          {/* เห็นเสมอ: เหตุที่ไม่มีตัวเลือกไหนถูกติ๊ก */}
          <p className="text-[12px] text-amber-800">⚠️ {เหตุ} — ตัวเลือกด้านล่างจึงไม่ติ๊ก (ไม่รู้ ≠ เลือก)</p>
        </div>
        <div className="mt-[25px] flex flex-wrap items-center gap-[9px]">
          <span title="ส่งข้อมูลเข้า PEAK ต้องสั่งที่ ZORT" className={`${ปุ่ม} cursor-not-allowed`}><ไอคอนZ k="🖨" size={15} color="#3e3e3e" />ส่งข้อมูลรายการขาย ▾</span>
          <span title="ส่งข้อมูลเข้า PEAK ต้องสั่งที่ ZORT" className={`${ปุ่ม} cursor-not-allowed`}><ไอคอนZ k="🖨" size={15} color="#3e3e3e" />ส่งข้อมูลรายการซื้อ ▾</span>
          <Link href="/settings/connections/peak" className={`${ปุ่ม} hover:bg-gray-50`}>✎ แก้ไข</Link>
          <span title="ลบการเชื่อมต่อต้องทำที่ ZORT" className={`${ปุ่ม} cursor-not-allowed`}>🗑 ลบ</span>
        </div>
        <div className="mt-[25px] bg-white rounded-[6px]">
          <div className="flex gap-[35px] px-[20px] border-b border-[#e9ecef] h-[46px] items-end font-[Kanit,sans-serif] text-[16px]">
            <span className="pb-[10px] border-b-[3px] border-[#4165ed] text-[#4165ed] -mb-px">ทั่วไป</span>
            {['ใบเสร็จรับเงินและรายจ่าย', 'ใบแจ้งหนี้และบันทึกรายจ่าย', 'รายการถูก Masking ข้อมูล', 'การส่งข้อมูล'].map((t) => (
              <span key={t} title={เหตุ} className="pb-[12px] text-[#adb5bd] cursor-not-allowed">{t}</span>
            ))}
          </div>
          <div className="px-[20px] pt-[16px] pb-[22px] space-y-[29px]">
            {กลุ่มตัวเลือก('การอัพเดทข้อมูลเอกสารอัตโนมัติ', ['ไม่มีการอัพเดท', `อัพเดทข้อมูลรายวันไป ${ชื่อ || 'PEAK'}`, `อัพเดทข้อมูลรายเดือนไป ${ชื่อ || 'PEAK'}`, `อัพเดทข้อมูลรายชั่วโมงไป ${ชื่อ || 'PEAK'}`])}
            {กลุ่มตัวเลือก('กำหนดหมายเลขรายการโดย', ['ZORT', ชื่อ || 'PEAK'])}
          </div>
        </div>
        {c && (
          <div className="zort-note mt-[20px] bg-white rounded-[6px] px-[20px] py-[14px] text-[13px] text-[#3e3e3e]">
            <p className="font-semibold">ⓘ สถานะการเชื่อมต่อของระบบเรา ไม่ใช่ของ ZORT (ยิงตรวจสดจากท่อ connections=1)</p>
            <p className="mt-1">เชื่อมต่อ: {c.retired ? 'เลิกใช้แล้ว' : c.connected === true ? 'ใช้ได้' : c.connected === false ? 'ใช้ไม่ได้' : 'ยังไม่รู้'}{c.lastChecked ? ` · ตรวจล่าสุด ${c.lastChecked}` : ''}</p>
            {c.detail && <p className="mt-1 text-[#868e96]">{c.detail}</p>}
          </div>
        )}
        {c === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบการเชื่อมต่อ “{ชื่อ || '—'}” ในรายการ</p>}
        {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านสถานะการเชื่อมต่อของระบบเราไม่ได้ — {ผิด}</p>}
      </div>
    )
  }
  return (
    <div className="pt-[22px] pl-[24px] pr-[30px] pb-10" title={เหตุ}>
      <Link href="/settings/connections" className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ การเชื่อมต่อ</Link>
      <div className="flex flex-wrap items-center gap-x-4 mt-[4px]">
        <h1 className="text-[24px] leading-[36px] font-semibold text-[#3e3e3e]">{ชื่อ || '—'}</h1>
        {/* เห็นเสมอ: เหตุที่ทุกช่องเป็น — */}
        <p className="text-[12px] text-amber-800">⚠️ {เหตุ}</p>
        <span title="ลบการเชื่อมต่อต้องทำที่ ZORT" className="ml-auto inline-flex items-center gap-1 text-[14px] text-[#868e96] cursor-not-allowed">🗑 ลบการเชื่อมต่อ</span>
      </div>
      {c === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบการเชื่อมต่อ “{ชื่อ || '—'}” ในรายการ</p>}
      <div className="mt-[14px] bg-white rounded-[6px] px-[20px] h-[46px] flex items-center text-[16px] font-semibold text-[#3e3e3e]">({ป้ายชื่อ})</div>
      <p className="mt-[14px] rounded-[6px] bg-[#fff4e5] px-[20px] py-[12px] text-[14px] text-[#e8590c]">หมายเหตุ : —</p>
      <div className="mt-[14px] grid lg:grid-cols-2 gap-[20px]">
        {การ์ด.map((t) => (
          <div key={t} className="bg-white rounded-[6px] px-[20px] pt-[18px] pb-[22px]">
            <div className="flex items-center justify-between mb-[14px]">
              <หัว รูป="⇄">{t}</หัว>
              <span title="ซิงค์ต้องสั่งที่ ZORT" className="h-[30px] px-3 inline-flex items-center gap-1 border border-[#adb5bd] rounded-[4px] text-[13px] text-[#3e3e3e] cursor-not-allowed">⟳ ซิงค์</span>
            </div>
            {['วันที่ดึงข้อมูล', 'ตั้งค่าตามเวลาที่กำหนดไว้', 'หมายเหตุ'].map((r) => (
              <div key={r} className="flex items-center min-h-[30px] text-[14px] text-[#3e3e3e]">
                <span className="w-[190px] shrink-0">{r}</span><span className="text-[#868e96]" title={เหตุ}>—</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-[34px] flex items-center justify-between">
        <p className="text-[20px] font-semibold text-[#3e3e3e]">รายละเอียดการตั้งค่า</p>
        {ชื่อ === 'PEAK'
          /* 6 ธ.ค.: PEAK มีหน้าตั้งค่าแบบ ZORT /Integration/EditAccounting (ทุกช่องไม่เลือก — ZORT ไม่เปิด API) */
          ? <Link href="/settings/connections/peak" className="inline-flex items-center gap-1 text-[14px] text-[#3e3e3e] hover:underline">✎ แก้ไข</Link>
          : <span title="แก้การตั้งค่าต้องทำที่ ZORT" className="inline-flex items-center gap-1 text-[14px] text-[#868e96] cursor-not-allowed">✎ แก้ไข</span>}
      </div>
      <div className="mt-[14px] bg-white rounded-[6px] px-[20px] pt-[20px] pb-[26px] space-y-[26px]">
        {['รายการสินค้าอัตโนมัติ', 'รายการขายอัตโนมัติ'].map((t) => (
          <div key={t}>
            <หัว รูป="▤">{t}</หัว>
            <p className="mt-[10px] pl-[40px] text-[14px] text-[#868e96]" title={เหตุ}>—</p>
          </div>
        ))}
      </div>
      {/* ⓘ ของเราเอง — คนละความหมายกับการ์ดของ ZORT ข้างบน */}
      {c && (
        <div className="zort-note mt-[20px] bg-white rounded-[6px] px-[20px] py-[14px] text-[13px] text-[#3e3e3e]">
          <p className="font-semibold">ⓘ สถานะการเชื่อมต่อของระบบเรา ไม่ใช่ของ ZORT (ยิงตรวจสดจากท่อ connections=1)</p>
          <p className="mt-1">เชื่อมต่อ: {c.retired ? 'เลิกใช้แล้ว' : c.connected === true ? 'ใช้ได้' : c.connected === false ? 'ใช้ไม่ได้' : c.timedOut ? 'ตรวจไม่ทันเวลา (ไม่ได้แปลว่าพัง)' : 'ยังไม่มีตัวตรวจ'}
            {c.tokenExpiresAtUtc ? ` · token หมดอายุ ${c.tokenExpiresAtUtc} (UTC)` : ''}{c.tokenExpired === true ? ' · หมดอายุแล้ว' : ''}{c.lastChecked ? ` · ตรวจล่าสุด ${c.lastChecked}` : ''}</p>
          {c.detail && <p className="mt-1 text-[#868e96]">{c.detail}</p>}
        </div>
      )}
      {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านสถานะการเชื่อมต่อของระบบเราไม่ได้ — {ผิด}</p>}
    </div>
  )
}

export default function ConnectionDetail() {
  return <Suspense fallback={null}><เนื้อ /></Suspense>
}
