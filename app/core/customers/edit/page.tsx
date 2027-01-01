'use client'
// ลูกค้า/คู่ค้า → ผู้ติดต่อ → แก้ไข — ผังจาก ZORT `/Contact/Edit` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/ced.png)
// ผัง ZORT: ‹ ผู้ติดต่อ · หัว "แก้ไขผู้ติดต่อ" · แผงแท็บซ้ายกว้าง 200 (ข้อมูล · การติดต่อ · ข้อมูลที่อยู่ผู้รับ · ธนาคาร · สื่อออนไลน์ ห่าง 44)
//   การ์ดขวา: แถบชื่อแท็บ · หัวมีไอคอน "ข้อมูล" · รูปภาพ (วงกลม 100) · กลุ่มลูกค้า/ประเภท (select 198) · รหัส* · ชื่อ* (198)
//   · เลขประจำตัวผู้เสียภาษี · ชื่อสาขา · เลขที่สาขา (382) · คำอธิบาย (กล่อง 90) · Tag (312 + คำอธิบาย) · เบอร์โทร · มือถือ · โทรสาร · อีเมล (382)
//   · ที่อยู่ (กล่อง 90) · เพศ (select) · วันเกิด (ช่องวันที่ + ✖ + ปฏิทิน) · ปุ่มบันทึกแคปซูล
// ค่า: /api/web/core?customer= (ชุดเดียวกับหน้ารายละเอียด) — ช่องที่ท่อไม่ส่ง = ว่าง ไม่เดา
// 🔴 ผู้ติดต่อเป็นของ ZORT — แก้ต้องเขียนกลับ ZORT (ดูอย่างเดียว) ⇒ ทุกช่องปิด + เตือนเห็นเสมอ
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { Suspense, useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import ไอคอนZ from '@/components/zort/ZortIcon'

const เหตุ = 'ผู้ติดต่อเป็นของ ZORT — แก้จากจอนี้ไม่ได้ (ต้องแก้ที่ ZORT) · จอนี้ไม่ส่งอะไรเข้า ZORT'
/* 1 ม.ค. c8 แถว 71 (วัด3 · ภาพ s0700/z71): ช่องวันเกิด ZORT ขอบบน 1386 ล่าง 1419 (สูง 34) · ของเราเคย 40 (ล่าง 1425) · ขอบช่อง/✖ ZORT x716-717 ⇒ โหมด ZORT: สูง 34 กว้าง 121 · แถวยังสูง 60 ไม่ดันปุ่มบันทึก */
const วันเกิดZ = '!h-[34px] w-[121px]'
const ช่อง = 'h-[40px] border border-[#adb5bd] rounded-[4px] bg-white px-3 text-[14px] text-[#3e3e3e] disabled:text-[#3e3e3e] disabled:opacity-100 placeholder:text-[#adb5bd] cursor-not-allowed' /* 6 ธ.ค. ภาพ ZORT: ตัวหนังสือในช่อง 14 เข้ม */
const แท็บ = ['ข้อมูล', 'การติดต่อ', 'ข้อมูลที่อยู่ผู้รับ', 'ธนาคาร', 'สื่อออนไลน์'] as const

function แถว({ ป้าย, ต้องมี, children, สูง = 60, ป้ายบน = 8 }: { ป้าย: string; ต้องมี?: boolean; children: ReactNode; สูง?: number; ป้ายบน?: number }) {
  return (
    <div className="flex items-start" style={{ minHeight: สูง }}>
      <label className="w-[151px] shrink-0 pl-[15px] pr-[30px] text-[16px] font-medium text-[#3e3e3e] leading-[23px]" style={{ paddingTop: ป้ายบน }}>{ป้าย}{ต้องมี && <span className="text-red-500"> *</span>}</label>{/* 21 ธ.ค.: ป้ายเป็น <label> แบบ ZORT */}
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}

function เนื้อ() {
  const sp = useSearchParams()
  const key = sp.get('name') ?? sp.get('id') ?? ''
  const [c, setC] = useState<Record<string, unknown> | null | undefined>(undefined)
  const [ผิด, setผิด] = useState('')
  const [แท็บที่เปิด, setแท็บ] = useState<(typeof แท็บ)[number]>('ข้อมูล')
  useEffect(() => {
    if (!key) { setC(null); return }
    let dead = false
    fetch(`/api/web/core?customer=${encodeURIComponent(key)}`).then((r) => r.json()).then((j) => {
      if (dead) return
      if (j?.error || j?.skip) { setผิด(String(j.error ?? j.skip)); setC(null); return }
      setC(j?.contact && typeof j.contact === 'object' ? j.contact : null)
    }).catch((e) => { if (!dead) { setผิด(String(e instanceof Error ? e.message : e)); setC(null) } })
    return () => { dead = true }
  }, [key])
  const v = (k: string) => (c && c[k] != null ? String(c[k]) : '')
  const กลับ = `/core/customers/detail?${sp.get('id') ? `id=${encodeURIComponent(sp.get('id')!)}` : `name=${encodeURIComponent(key)}`}`
  return (
    <div className="pt-[22px] pl-[24px] pr-[39px] pb-[28px]" title={เหตุ}>{/* ภาพ ZORT: การ์ด→ท้ายเว็บ 64 · 29 ธ.ค. zc1b/z71: การ์ดจบ x1395 (ขวา 45) · ช่อง x596 */}
      <Link href={กลับ} className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ ผู้ติดต่อ</Link>
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[1px]">แก้ไขผู้ติดต่อ</h1>
        {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
        <p data-zone="บรรทัดเตือนแก้จากจอนี้ไม่ได้ (คลาสคำเตือนอนุมัติล่วงหน้า CEO · 7 ธ.ค.)" className="text-[12px] text-amber-800">⚠️ {เหตุ} · <span className="text-gray-600">“—”/ว่าง = ท่อยังไม่ส่งค่านั้น (ไม่ใช่ว่าไม่มี)</span></p>
      </div>
      {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านข้อมูลผู้ติดต่อไม่ได้ — {ผิด} (ช่องว่าง ≠ ค่าว่างจริง)</p>}
      {c === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบผู้ติดต่อ “{key || '—'}” — ช่องว่างทั้งหมดไม่ได้แปลว่าค่าว่าง</p>}
      <div className="mt-[24px] flex flex-wrap lg:flex-nowrap items-stretch bg-white rounded-[6px] shadow-[0_3px_6px_#4165ed1a]">{/* DOM ZORT 6 ธ.ค.: แท็บ y163 · ป้าย x445 16px · ช่อง x596 (200/379 สูง 40) · แถวห่าง 60 */}
        <nav className="w-full lg:w-[200px] shrink-0 bg-white rounded-l-[6px] pt-[4px] border-r border-[#e9ecef]">
          {แท็บ.map((t) => (
            <button key={t} type="button" onClick={() => setแท็บ(t)}
              className={`block w-full text-left h-[44px] pl-[20px] text-[16px] border-l-[4px] ${แท็บที่เปิด === t ? 'border-[#4165ed] text-[#4165ed] bg-white' : 'border-transparent text-[#868e96]'}`}>{t}</button>
          ))}
        </nav>
        <div className="flex-1 min-w-0 bg-white rounded-r-[6px]">
          <p className="h-[40px] mt-[3px] px-[30px] flex items-center text-[16px] text-[#3e3e3e] border-b border-[#e9ecef]">{แท็บที่เปิด}</p>
          {แท็บที่เปิด !== 'ข้อมูล' ? (
            <p className="px-[30px] py-10 text-[13px] text-[#868e96]">แท็บ{แท็บที่เปิด}ของ ZORT — ท่อยังไม่ส่งข้อมูลส่วนนี้ · {เหตุ}</p>
          ) : (
          <div className="pl-[15px] pr-[30px] pt-[11px] pb-[40px]">
            <p className="flex items-center gap-[10px] ml-[18px] mt-[9px] text-[20px] font-semibold text-[#3e3e3e] mb-[5px]">{/* 6 ธ.ค. ภาพ ZORT: หัวการ์ดขวา 18 ลง 9 · ไอคอนอาคาร */}
              <span aria-hidden className="w-[30px] h-[30px] rounded-full bg-[#e0e7fd] flex items-center justify-center"><ไอคอนZ k="🏢" size={17} color="#4165ed" /></span>ข้อมูล
            </p>
            <แถว ป้าย="รูปภาพ" สูง={137} ป้ายบน={18}>{/* ภาพคู่ 07:19: ป้ายรูปภาพ ZORT ต่ำกว่า 13 · ป้ายกลุ่มลูกค้าสูงกว่า 7 */}<img alt="ไม่มีรูป" width={100} height={100} src="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><circle cx='50' cy='50' r='50' fill='%23d1d2d4'/><circle cx='50' cy='32.5' r='18.5' fill='white'/><ellipse cx='50' cy='75' rx='28' ry='20' fill='white'/></svg>" className="block w-[100px] h-[100px] mt-[16px] -ml-[15px]" />{/* 21 ธ.ค.: ZORT วาดรูปเป็น <img> ⇒ ของเราเป็น <img> ด้วย (ลายเดิม: วง #d1d2d4 หัว 37 ตัวรี 56×40) */}</แถว>
            <แถว ป้าย="กลุ่มลูกค้า" ป้ายบน={-2}><select disabled title="ท่อไม่ส่งกลุ่มลูกค้า" className={`${ช่อง} w-[200px] appearance-auto`}><option>—</option></select></แถว>
            <แถว ป้าย="ประเภท"><select disabled title={เหตุ} className={`${ช่อง} w-[200px] appearance-auto`}><option>{c === undefined ? 'กำลังโหลด…' : v('type') === 'Undefined' ? 'ไม่ระบุ' : v('type') || '—'}</option>{/* ZORT แสดงค่า Undefined เป็น ไม่ระบุ (ภาพ ced.png) — แปลงเฉพาะค่านี้ */}</select></แถว>
            <แถว ป้าย="รหัส" ต้องมี><input disabled readOnly value={v('code')} title={เหตุ} className={`${ช่อง} w-[200px]`} /></แถว>
            <แถว ป้าย="ชื่อ" ต้องมี><input disabled readOnly value={v('name') || (c ? sp.get('name') ?? '' : '')} /* ตรวจ 00:43 P3: ไม่เอา id มาโชว์เป็นชื่อ */ title={เหตุ} className={`${ช่อง} w-[200px]`} /></แถว>
            <แถว ป้าย="เลขประจำตัวผู้เสียภาษี" สูง={77}><input disabled readOnly value={v('tax_id')} title={เหตุ} className={`${ช่อง} w-full max-w-[379px]`} /></แถว>
            <แถว ป้าย="ชื่อสาขา"><input disabled readOnly value={v('branch_name')} title={เหตุ} className={`${ช่อง} w-full max-w-[379px]`} /></แถว>
            <แถว ป้าย="เลขที่สาขา"><input disabled readOnly value={v('branch_no')} title={เหตุ} className={`${ช่อง} w-full max-w-[379px]`} /></แถว>
            <แถว ป้าย="คำอธิบาย" ป้ายบน={0} สูง={110}><textarea disabled readOnly value="" title="ท่อไม่ส่งคำอธิบาย" className="w-full max-w-[379px] h-[90px] border border-[#adb5bd] rounded-[4px] bg-white px-3 pt-[14px] pb-2 text-[13px] cursor-not-allowed" /></แถว>
            <แถว ป้าย="Tag ผู้ติดต่อ" ป้ายบน={0} สูง={88}>
              <input disabled readOnly value="" title="ท่อไม่ส่ง Tag" className={`${ช่อง} w-full max-w-[312px]`} />
              <p className="mt-[6px] text-[13px] text-[#868e96]">ใช้แบ่งประเภทของผู้ติดต่อ เพื่อเพิ่มประสิทธิภาพในการค้นหาอย่างรวดเร็ว</p>
            </แถว>
            <แถว ป้าย="เบอร์โทรศัพท์"><input disabled readOnly value={v('phone')} title={เหตุ} className={`${ช่อง} w-full max-w-[379px]`} /></แถว>
            <แถว ป้าย="เบอร์โทรศัพท์มือถือ" ป้ายบน={0} สูง={70}><input disabled readOnly value="" placeholder="0819213443" title="ท่อไม่ส่งเบอร์มือถือแยก" className={`${ช่อง} w-full max-w-[379px]`} /></แถว>
            <แถว ป้าย="เบอร์โทรสาร"><input disabled readOnly value="" placeholder="025451133" title="ท่อไม่ส่งเบอร์โทรสาร" className={`${ช่อง} w-full max-w-[379px]`} /></แถว>
            <แถว ป้าย="อีเมล"><input disabled readOnly value={v('email')} placeholder="you@email.com" title={เหตุ} className={`${ช่อง} w-full max-w-[379px]`} /></แถว>
            <แถว ป้าย="ที่อยู่" ป้ายบน={0} สูง={47}>{/* 29 ธ.ค. zc1b/z71: แถวที่อยู่ของ ZORT สูงตามเนื้อ (ไม่ล็อก 60) — ปกติกล่อง 90+20 เท่าเดิม */}<textarea key={v('address')} disabled readOnly defaultValue={v('address')} title={เหตุ} className="block mb-[20px] w-full max-w-[379px] h-[90px] border border-[#adb5bd] rounded-[4px] bg-white px-3 pt-[14px] pb-2 text-[14px] cursor-not-allowed" />{/* 21 ธ.ค.: แถวสูงตามกล่อง (90+20) ไม่ล็อก 110 */}</แถว>
            <แถว ป้าย="เพศ"><select disabled title="ท่อไม่ส่งเพศ" className={`${ช่อง} w-[200px] appearance-auto`}><option>—</option></select></แถว>
            <แถว ป้าย="วันเกิด">
              <span className="inline-flex">
                <input disabled readOnly value="" title="ท่อไม่ส่งวันเกิด" className={`${ช่อง} ${เหมือนZORT ? วันเกิดZ : 'w-[120px]'} !rounded-r-none !bg-[#eeeeee]`} />{/* ภาพ ZORT 9 ธ.ค.: ช่องวันเกิด+ปุ่ม พื้น #eee */}
                <span className={`w-[40px] ${เหมือนZORT ? 'h-[34px]' : 'h-[40px]'} border border-l-0 border-[#adb5bd] bg-[#eeeeee] flex items-center justify-center text-[#3e3e3e] text-[15px] font-bold`} aria-hidden>✖</span>
                <span className={`${เหมือนZORT ? 'w-[39px] h-[34px]' : 'w-[40px] h-[40px]'} border border-l-0 border-[#adb5bd] rounded-r-[4px] bg-[#eeeeee] flex items-center justify-center text-[#3e3e3e]`} aria-hidden><svg width="13" height="14" viewBox="0 0 13 14" fill="currentColor"><rect x="0" y="1.5" width="13" height="3" rx="1"/><rect x="3" y="0" width="1.6" height="3" /><rect x="8.4" y="0" width="1.6" height="3" /><path d="M0 5.5h13V13a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1zM2 7v2h2V7zm3.5 0v2h2V7zM9 7v2h2V7zM2 10.5v2h2v-2zm3.5 0v2h2v-2zm3.5 0v2h2v-2z" fillRule="evenodd"/></svg></span>
              </span>
            </แถว>
            <button type="button" disabled title={เหตุ} className="mt-[25px] ml-[15px] w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
          </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function EditContact() {
  return <Suspense fallback={null}><เนื้อ /></Suspense>
}
