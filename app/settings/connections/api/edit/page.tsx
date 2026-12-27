'use client'
// ตั้งค่า → เชื่อมต่อบริการอื่น → ZORT API — ผังจาก ZORT `/Integration/EditAPI` (ภาพอ่านอย่างเดียว 21 ธ.ค. 2569 · priv-c7/z21m_editapi.png 1440x1208 · ไม่ลงรีโป)
// 🔗 ทางเข้า: จอการเชื่อมต่อ `app/settings/connections/page.tsx` ตาราง API แถว "ZORT API" (ลงทะเบียนใน scripts/check-nav.mjs `เปิดจากจออื่น`)
// ผัง ZORT: ‹ กลับ · หัว "ตั้งค่า ZORT API" · การ์ดมีแท็บ (ทั่วไป · Webhook)
//   แท็บทั่วไป: หัว "ทั่วไป" · storename / apikey / apisecret (จุดปิด + ปุ่มคัดลอก) · Request Limit ต่อวัน · จุดสามจุด + ลิงก์ API Log
//   เส้นคั่น · "คลัง/สาขา" กล่องเลือก · "ช่องทางการขาย" กล่องเลือก · ปุ่มบันทึกกลม
// 🔒 ห้ามแสดงคีย์: ทั้งสามช่องเป็นจุดตายตัว ไม่อ่านค่าจากไหนเลย (ไม่มี fetch ในไฟล์นี้) · ปุ่มคัดลอกปิด
// 🔴 ZORT ไม่เปิดการตั้งค่าการเชื่อมต่อทาง API (Integration = 404 ทุกเส้น · ดูหน้า PEAK ข้างกัน)
//    ⇒ Request Limit / คลัง / ช่องทาง ไม่รู้ค่า = แสดง — (ไม่เดา) · ปุ่มบันทึก disabled สีเดิมแบบ ZORT (เหมือนหน้า EditPermissionMessenger) ไม่มี POST ไม่มี action เขียนข้อมูล
import { useState } from 'react'
import Link from 'next/link'

const เหตุ = 'ZORT ไม่เปิดข้อมูลการตั้งค่า ZORT API ทาง API — ดูที่ ZORT · จอนี้ไม่ส่งอะไรเข้า ZORT และไม่แสดงคีย์โดยตั้งใจ'
const แท็บ = ['ทั่วไป', 'Webhook'] as const

/** จุดปิดคีย์ — จำนวนจุดตามภาพ ZORT (storename 16 · apikey/apisecret 40) ไม่เกี่ยวกับความยาวคีย์จริง */
function จุดปิด({ n }: { n: number }) {
  return (
    <span className="ml-[2px] inline-flex items-center gap-[5.9px]" aria-label="ซ่อนไว้">
      {Array.from({ length: n }, (_, i) => <span key={i} className="block w-[3px] h-[3px] rounded-full bg-[#3e3e3e]" />)}
    </span>
  )
}

function ไอคอนคัดลอก() {
  return (
    <svg width="12" height="13" viewBox="0 0 12 13" fill="none" stroke="#868e96" strokeWidth="1.2" aria-hidden>
      <rect x="3.5" y="0.6" width="7.9" height="8.9" rx="1" />
      <path d="M2 3.5H1.2a.6.6 0 0 0-.6.6v7.7c0 .3.3.6.6.6h6.6c.3 0 .6-.3.6-.6V11" />
    </svg>
  )
}

function ช่องคีย์({ ป้าย, n, first }: { ป้าย: string; n: number; first?: boolean }) {
  return (
    <div className={first ? 'mt-[17px]' : 'mt-[26px]'}>
      <p className="text-[16px] leading-[20px] font-medium text-[#3e3e3e]">{ป้าย}</p>
      <div className="mt-[9px] h-[24px] flex items-center gap-[18px]">
        <จุดปิด n={n} />
        <button type="button" disabled title="ปิดไว้ — จอนี้ไม่แสดงและไม่คัดลอกคีย์" className="cursor-not-allowed opacity-80"><ไอคอนคัดลอก /></button>
      </div>
    </div>
  )
}

function หัวในการ์ด({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <p className={`font-[Kanit,sans-serif] text-[20px] leading-[30px] font-medium text-[#3e3e3e] ${className}`}>{children}</p>
}

function กล่องเลือกปิด({ ป้าย, className = '' }: { ป้าย: string; className?: string }) {
  return (
    <div className={className}>
      <p className="text-[15px] leading-[20px] font-medium text-[#3e3e3e]">{ป้าย}</p>
      <select disabled title={เหตุ} className="mt-[6px] block w-[200px] h-[40px] px-[12px] rounded-[4px] border border-[#ced4da] bg-white text-[14px] text-[#3e3e3e] cursor-not-allowed">
        <option>—</option>
      </select>
    </div>
  )
}

export default function ZortApiSettings() {
  const [เปิด, setเปิด] = useState<(typeof แท็บ)[number]>('ทั่วไป')
  return (
    <div className="pt-[22px] pl-[24px] pr-[24px] pb-[55px]">{/* ระยะหัวจอเดียวกับหน้า PEAK (/Integration/EditAccounting) ซึ่งวัดผ่านแล้ว */}
      <Link href="/settings/connections" className="relative top-[3px] inline-flex items-center gap-1 font-['Kanit',sans-serif] text-[14px] leading-[20px] text-[#337ab7] hover:underline"><svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true" className="mr-[3px]"><path d="M6.5 1 1.5 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>กลับ</Link>{/* 28 ธ.ค. t5: ลูกศรเส้น + Kanit แบบหน้า 85 (ภาพ z21m_editapi x230-268) */}
      <h1 className="mt-[2px] -mb-[1px] text-[30px] leading-[44px] font-medium text-[#3e3e3e]">ตั้งค่า ZORT API</h1>
      <div className="mt-[22px] bg-white rounded-[6px]">
        <div className="flex gap-[4px] border-b border-[#e9ecef] h-[46px] items-end font-[Kanit,sans-serif] text-[16px]">
          {แท็บ.map((t) => (
            <button key={t} type="button" onClick={() => setเปิด(t)}
              className={เปิด === t ? 'px-[16px] pb-[10px] border-b-[3px] border-[#4165ed] text-[#4165ed] -mb-px' : 'px-[16px] pb-[12px] text-[#adb5bd]'}>{t}</button>
          ))}
        </div>
        {เปิด !== 'ทั่วไป' ? (
          <p className="px-[20px] py-10 text-[13px] text-[#868e96]">ยังไม่มีข้อมูล — Webhook ของ ZORT ดูที่ ZORT ({เหตุ})</p>
        ) : (
          <div className="px-[20px] pt-[15px] pb-[40px]">
            <หัวในการ์ด>ทั่วไป</หัวในการ์ด>
            <ช่องคีย์ ป้าย="storename" n={16} first />
            <ช่องคีย์ ป้าย="apikey" n={40} />
            <ช่องคีย์ ป้าย="apisecret" n={40} />
            <div className="mt-[26px]">
              <p className="text-[16px] leading-[20px] font-medium text-[#3e3e3e]">Request Limit ต่อวัน</p>
              <p className="mt-[7px] text-[14px] leading-[20px] text-[#868e96]" title={เหตุ}>—</p>
            </div>
            <div className="relative mt-[26px] h-[20px] flex items-center justify-end">
              <span className="absolute left-[452px] flex gap-[5px]" aria-hidden>{/* 28 ธ.ค. t5: ภาพ ZORT จุด 6px ที่ x702/713/724 y597 (ไม่ใช่กึ่งกลางการ์ด) */}
                <span className="w-[6px] h-[6px] rounded-full bg-[#4667e1]" /><span className="w-[6px] h-[6px] rounded-full bg-[#a3adce]" /><span className="w-[6px] h-[6px] rounded-full bg-[#d0d9fb]" />
              </span>
              <span className="relative -top-[2px] text-[16px] text-[#337ab7] underline cursor-not-allowed" title={เหตุ}>API Log</span>
            </div>
            <div className="mt-[19px] border-t border-[#e9ecef]" />
            <หัวในการ์ด className="mt-[16px]">คลัง/สาขา</หัวในการ์ด>
            <กล่องเลือกปิด ป้าย="คลัง/สาขา" className="mt-[16px]" />
            <หัวในการ์ด className="mt-[16px]">ช่องทางการขาย</หัวในการ์ด>
            <กล่องเลือกปิด ป้าย="ช่องทางการขาย" className="mt-[16px]" />
            <button type="button" disabled title={เหตุ} className="mt-[20px] block w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
          </div>
        )}
      </div>
      <p className="zort-note mt-3 text-[12px] text-amber-800">⚠️ {เหตุ} · ช่องที่ขึ้น — = ไม่รู้ค่าที่ตั้งไว้ (ไม่ใช่ว่าไม่ได้ตั้ง) · คีย์ทั้งหมดอยู่ในตัวแปรลับเท่านั้น</p>
    </div>
  )
}
