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

/* 1 ม.ค. c19 แถว 84 (ส้ม 723125e7 · กฎ 84/85 ไม่รู้≠ค่า): ZORT แสดง ไม่จำกัด / ANJ / ไม่ระบุ แต่ท่อเราไม่ส่งค่าเหล่านี้ (ไม่มีเส้นไหนในรีโปให้ Request Limit/คลัง/ช่องทางของ ZORT API)
   ⇒ ไม่เติมเอง คง — แต่ต้องมี ⓘ ให้เห็นบนจอบอกเหตุ */
function ไอเหตุ({ className = '' }: { className?: string }) {
  return <span title={`ไม่รู้ค่า — ${เหตุ}`} aria-label={`ไม่รู้ค่า: ${เหตุ}`} className={`inline-block text-[12px] leading-[14px] text-[#868e96] cursor-help select-none ${className}`}>ⓘ</span>
}

/** จุดปิดคีย์ — จำนวนจุดตามภาพ ZORT (storename 16 · apikey/apisecret 40) ไม่เกี่ยวกับความยาวคีย์จริง */
function จุดปิด({ n }: { n: number }) {
  return (
    <span className="ml-[2px] inline-flex items-center gap-[4.8px]" aria-label="ซ่อนไว้">
      {Array.from({ length: n }, (_, i) => <span key={i} className="block w-[4px] h-[3px] rounded-full bg-[#3e3e3e]" />)}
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

function ช่องคีย์({ ป้าย, n, first, mt = 'mt-[26px]' }: { ป้าย: string; n: number; first?: boolean; mt?: string }) {
  return (
    <div className={first ? 'mt-[17px]' : mt}>
      <p className="text-[16px] leading-[20px] font-medium text-[#3e3e3e]">{ป้าย}</p>
      <div className="mt-[9px] h-[24px] flex items-center gap-[20px]">
        <จุดปิด n={n} />
        <button type="button" disabled title="ปิดไว้ — จอนี้ไม่แสดงและไม่คัดลอกคีย์" className="relative -top-[2px] cursor-not-allowed opacity-80"><ไอคอนคัดลอก /></button>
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
      <p className="text-[16px] leading-[20px] font-medium text-[#3e3e3e]">{ป้าย}</p>
      <div className="relative w-[200px]"><ไอเหตุ className="absolute left-[208px] top-[19px]" />
      <select disabled title={เหตุ} className="mt-[6px] block w-[200px] h-[40px] px-[12px] rounded-[4px] border border-[#adb5bd] bg-white opacity-100 text-[14px] text-[#3e3e3e] cursor-not-allowed">
        <option>—</option>
      </select></div>
    </div>
  )
}

export default function ZortApiSettings() {
  const [เปิด, setเปิด] = useState<(typeof แท็บ)[number]>('ทั่วไป')
  return (
    <div className="pt-[22px] pl-[24px] pr-[39px] pb-[55px]">{/* 29 ธ.ค. t5: ภาพ z2812c/z84 ขอบขวาการ์ด x1395 (ของเดิม 1410) */}{/* ระยะหัวจอเดียวกับหน้า PEAK (/Integration/EditAccounting) ซึ่งวัดผ่านแล้ว */}
      <Link href="/settings/connections" className="relative top-[3px] inline-flex items-center gap-1 font-['Kanit',sans-serif] text-[14px] leading-[20px] text-[#337ab7] hover:underline"><svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true" className="mr-[3px]"><path d="M6.5 1 1.5 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>กลับ</Link>{/* 28 ธ.ค. t5: ลูกศรเส้น + Kanit แบบหน้า 85 (ภาพ z21m_editapi x230-268) */}
      <div className="flex flex-wrap items-center gap-x-4 mt-[2px] -mb-[1px]">
        <h1 className="text-[30px] leading-[44px] font-medium text-[#3e3e3e]">ตั้งค่า ZORT API</h1>
        {/* 31 ธ.ค. คุณ1-ZORT อนุมัติ (audit-c5 ข้อ 3): ป้ายสั้นเห็นเสมอแบบหน้า 85 · ข้อความเต็มใน title และหมายเหตุ ⓘ ท้ายหน้า */}
        <p className="text-[12px] text-amber-800" title={`${เหตุ} · ช่องที่ขึ้น — = ไม่รู้ค่าที่ตั้งไว้ (ไม่ใช่ว่าไม่ได้ตั้ง)`}>⚠️ ค่าอยู่ที่ ZORT</p>
      </div>
      <div className="mt-[23px] bg-white rounded-[6px]">
        <div className="flex gap-[4px] border-b border-[#e9ecef] h-[46px] items-end font-[Kanit,sans-serif] text-[16px]">
          {แท็บ.map((t) => (
            <button key={t} type="button" onClick={() => setเปิด(t)}
              className={เปิด === t ? 'px-[16px] pb-[9px] border-b-[3px] border-[#4165ed] text-[#4165ed] -mb-px' : 'px-[16px] pb-[10px] text-[#adb5bd]'}>{t}</button>
          ))}
        </div>
        {เปิด !== 'ทั่วไป' ? (
          <p className="px-[20px] py-10 text-[13px] text-[#868e96]">ยังไม่มีข้อมูล — Webhook ของ ZORT ดูที่ ZORT ({เหตุ})</p>
        ) : (
          <div className="px-[20px] pt-[15px] pb-[40px]">
            <หัวในการ์ด>ทั่วไป</หัวในการ์ด>
            <ช่องคีย์ ป้าย="storename" n={16} first />
            <ช่องคีย์ ป้าย="apikey" n={40} />
            <ช่องคีย์ ป้าย="apisecret" n={40} mt="mt-[25px]" />
            <div className="mt-[26px]">
              <p className="text-[16px] leading-[20px] font-medium text-[#3e3e3e]">Request Limit ต่อวัน</p>
              <p className="mt-[7px] text-[14px] leading-[20px] text-[#868e96]" title={เหตุ}>—<ไอเหตุ className="ml-[6px] relative -top-[1px]" /></p>
            </div>
            <div className="relative mt-[26px] h-[20px] flex items-center justify-end">
              {/* 29 ธ.ค. t5: ภาพ ZORT ใหม่ z2812c/z84 ไม่มีจุดสามจุดแล้ว (ภาพเก่า z21m มี) ⇒ เอาออก */}
              <span role="link" aria-disabled="true" className="relative -top-[3px] text-[16px] text-[#337ab7] underline cursor-not-allowed" title={เหตุ}>API Log</span>
            </div>
            <div className="mt-[19px] border-t border-[#e9ecef]" />
            <หัวในการ์ด className="mt-[16px]">คลัง/สาขา</หัวในการ์ด>
            <กล่องเลือกปิด ป้าย="คลัง/สาขา" className="mt-[17px]" />
            <หัวในการ์ด className="mt-[16px]">ช่องทางการขาย</หัวในการ์ด>
            <กล่องเลือกปิด ป้าย="ช่องทางการขาย" className="mt-[17px]" />
            <button type="button" disabled title={เหตุ} className="mt-[19px] block w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
          </div>
        )}
      </div>
      <p className="zort-note mt-3 text-[12px] text-amber-800">⚠️ {เหตุ} · ช่องที่ขึ้น — = ไม่รู้ค่าที่ตั้งไว้ (ไม่ใช่ว่าไม่ได้ตั้ง) · คีย์ทั้งหมดอยู่ในตัวแปรลับเท่านั้น</p>
    </div>
  )
}
