'use client'
// ตั้งค่า → เชื่อมต่อบริการอื่น → รายละเอียดการเชื่อมต่อ — ผังจาก ZORT `/Integration/Detail` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/intd.png)
// ผัง ZORT: ‹ การเชื่อมต่อ · โลโก้แพลตฟอร์ม · ปุ่ม "ลบการเชื่อมต่อ" ขวา · แถบชื่อ (ชื่อร้าน) · แถบหมายเหตุสีส้ม
//   การ์ด 2×2: นำเข้าข้อมูลสินค้า · อัพเดทรูปภาพสินค้า · เชื่อมต่อข้อมูลสินค้า · นำเข้าข้อมูลรายการขายย้อนหลัง
//     (แต่ละใบ: ปุ่ม อัพเดท · วันที่ดึงข้อมูล · ตั้งค่าสถานะรายการทั่วไป · หมายเหตุ)
//   "รายละเอียดการตั้งค่า" + แก้ไข · การ์ด: รายการสินค้าอัตโนมัติ · รายการขายอัตโนมัติ
// 🔴 CEO ใบ 1206-010625 (กวาด API ทางการแล้ว Integration/Channel/SalesChannel/Marketplace = 404 ทุกเส้น):
//    ZORT ไม่เปิดข้อมูลการ์ดสถานะ/การตั้งค่าทาง API ⇒ **ขึ้น "—" ทั้งหมด** · ห้ามเอาข้อมูลตัวซิงก์ของเราใส่แทน (ความหมายคนละอย่าง)
//    ของเราที่มีจริง (?connections=1 ยิงตรวจสด) วางหลัง ⓘ พร้อมป้าย "สถานะการเชื่อมต่อของระบบเรา ไม่ใช่ของ ZORT"
import PeakMark from "@/components/zort/PeakMark"
import ไอคอนZ from '@/components/zort/ZortIcon'
import type { ReactNode } from 'react'
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ชื่อคลังจากคำตอบ } from '@/lib/warehouse-names'

const เหตุ = 'ZORT ไม่เปิดข้อมูลการตั้งค่าการเชื่อมต่อทาง API — ดูที่ ZORT'
interface Conn { name: string; zortName?: string | null; connected: boolean | null; detail?: string; lastChecked?: string; retired?: boolean; tokenExpiresAtUtc?: string | null; tokenExpired?: boolean | null; timedOut?: boolean }
const การ์ด = ['นำเข้าข้อมูลสินค้า', 'อัพเดทรูปภาพสินค้า', 'เชื่อมต่อข้อมูลสินค้า', 'นำเข้าข้อมูลรายการขายย้อนหลัง'] as const

/* 31 ธ.ค. c12 แถว 80 (ภาพ v2015/z80): ไอคอนหัวการ์ดของ ZORT หน้านี้ไม่ใช่ ⇄/กล่องลูกบาศก์
   การ์ดบน 4 ใบ = กราฟเส้นบนแกน · รายการสินค้าอัตโนมัติ = กล่องร้าน · รายการขายอัตโนมัติ = คลิปบอร์ด
   วาดเองในไฟล์นี้ (ไม่แตะ ZortIcon ที่หลายหน้าใช้ร่วม) · กรอบ 15×15 กลางวง 27 เหมือนไอคอนเดิม */
const ไอคอนหน้า = (d: ReactNode) => (
  <svg aria-hidden width={15} height={15} viewBox="0 0 15 15" fill="none" stroke="#4165ed" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round">{d}</svg>
)
const ไอคอนกราฟ = ไอคอนหน้า(<><path d="M0.8 2.5V13.2H15" /><path d="M2.7 7.8L5.2 5.8L7.7 7.3L11.7 4.3" /><path d="M10.3 3.6H12.4V5.7" /></>)
const ไอคอนร้าน = ไอคอนหน้า(<><rect x={0.8} y={1.8} width={13.4} height={12.4} rx={1} /><path d="M0.8 6.5H14.2M7.9 1.8V6.5" /></>)
const ไอคอนคลิปบอร์ด = ไอคอนหน้า(<><rect x={2.5} y={3.4} width={10} height={11} rx={0.8} /><rect x={5.5} y={1.5} width={4} height={2.4} rx={0.5} /><path d="M4.6 7.6H6M7.2 7.6H10.4M4.6 10.6H10.4" /></>)
/* ปุ่ม อัพเดท: ZORT เป็นลูกศรวนสองเส้น สีเข้ม (เดิมเราใช้อักษร ⟳)
   31 ธ.ค. c12 v0958/z80: วงกว้าง 11 สูง 11 (x712-722 y340-350) หัวลูกศรทึบขวาบน/ซ้ายล่าง · กล่อง 11×12 ให้กึ่งกลางลงพิกเซลเต็ม · วาดเอง (เดิม 12×12 หัวเส้น) */
const ไอคอนซิงค์ = (
  <svg aria-hidden width={11} height={12} viewBox="0 0 11 12" fill="none" stroke="#3e3e3e" strokeWidth={1.4}>
    <path d="M.5 4.6A5.1 5.1 0 0 1 9.9 2.95M10.5 6.4A5.1 5.1 0 0 1 1.1 8.05" /><path d="M11 .6V4.6H7.4zM0 10.4V6.4h3.6z" fill="#3e3e3e" stroke="none" />
  </svg>
)
/* ลิงก์ แก้ไข หัว รายละเอียดการตั้งค่า: ZORT เป็นดินสอในกรอบ 16×14 (x1334-1349 y824-837) ตัวหนังสือ x1354-1380 · วาดเอง (เดิมอักษร ✎) */
const ไอคอนดินสอ = (
  <svg aria-hidden width={16} height={14} viewBox="0 0 16 14" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinejoin="round"><path d="M7 2.5H1.2v10.8H12V8" /><path d="M6 9.6l.8-2.9L13 .6l2.2 2.2L9 9z" /></svg>
)

function หัว({ รูป, ภาพ, children, ช่อง = 12 }: { รูป: string; ภาพ?: ReactNode; children: string; ช่อง?: number }) {
  return (
    <p style={{ columnGap: ช่อง }} className="flex items-center font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e]">{/* 30 ธ.ค. c12 แถว 80 id_z: ตัวหนังสือหัวต่ำกว่าวงกลม 1 · ช่องการ์ดบน 12 (ZORT x294) การ์ดตั้งค่า 17 (ZORT x298) */}{/* 11 ธ.ค. สไตล์สด ZORT /Integration/Detail: หัวการ์ด Kanit 20/500 */}
      <span aria-hidden className="ml-[4px] w-[27px] h-[27px] shrink-0 rounded-full bg-[#d2dbfd] text-[#4165ed] text-[13px] flex items-center justify-center">{ภาพ ?? <ไอคอนZ k={รูป} size={15} color="#4165ed" />}</span><span className="relative -top-[1px]">{children}</span>{/* 9 ธ.ค.: อีโมจิดิบ ⇒ ไอคอนเส้นแบบ ZORT (ไม่มีลายตรง = ตัวอักษรเดิม) */}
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
  const [แท็บบัญชี, setแท็บบัญชี] = useState('ทั่วไป')
  useEffect(() => {
    let dead = false
    setC(undefined); setผิด('') /* ตรวจ 01:33 P3: เปลี่ยนรายการแล้วล้างของเก่าก่อน */
    /* 30 ธ.ค. c2 (ดูแลโปรแกรม Z 2daa4d1f): เช็ก res.ok ก่อนอ่าน JSON — ท่อล่มตอบ 500 ตัวว่าง เดิมขึ้น "Unexpected end of JSON input" */
    fetch('/api/web/core?connections=1').then(async (r) => {
      const j = await r.json().catch(() => null)
      if (!r.ok || !j) throw new Error(j?.error || `เซิร์ฟเวอร์ตอบ ${r.status}${j ? '' : ' โดยไม่มีรายละเอียด'} — ลองโหลดหน้าใหม่อีกครั้ง`)
      return j
    }).then((j) => {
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
  /* 31 ธ.ค. c17 แถว 86: กล่องคลังของหน้าแก้ไข Social ใช้รายชื่อคลังจริงจากท่อ (list=warehouses) เป็นตัวเลือกแบบ ZORT
     · คลังที่ผูกอยู่ ZORT ไม่เปิด API ⇒ ค่าที่เลือกยังเป็น "—" (ไม่เดา "ไม่ระบุ") · อ่านไม่ได้ ⇒ บอกใน title */
  const โหมดแก้Social = กลุ่ม === 'social' && sp.get('edit') === '1'
  const [คลัง, setคลัง] = useState<{ names: Record<string, string>; อ่านไม่ได้: boolean } | null>(null)
  useEffect(() => {
    if (!โหมดแก้Social) return
    let dead = false
    fetch('/api/web/core?list=warehouses').then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((j) => { if (!dead) setคลัง(ชื่อคลังจากคำตอบ(j)) })
    return () => { dead = true }
  }, [โหมดแก้Social])
  const รายชื่อคลัง = Object.entries(คลัง?.names ?? {})
  const เหตุคลัง = `${เหตุ} (คลังที่ผูกกับการเชื่อมต่อนี้)${คลัง === null ? '' : คลัง.อ่านไม่ได้ ? ' · อ่านรายชื่อคลังจากท่อไม่ได้' : ` · ตัวเลือก = คลังจริง ${รายชื่อคลัง.length} แห่งจากท่อ`}`
  /* 9 ธ.ค.: การเชื่อมต่อบัญชี (PEAK) ZORT ใช้อีกหน้า — /Integration/DetailAccounting (ภาพ 20261206/ida.png)
     ผัง: ‹ กลับ · "ตั้งค่า PEAK" (+โลโก้ — เราไม่ใช้รูปโลโก้ ตาม CEO) · ปุ่ม ส่งข้อมูลรายการขาย▾ · ส่งข้อมูลรายการซื้อ▾ · แก้ไข · ลบ
     · แท็บ 5 แท็บ (ทั่วไป · ใบเสร็จรับเงินและรายจ่าย · ใบแจ้งหนี้และบันทึกรายจ่าย · รายการถูก Masking ข้อมูล · การส่งข้อมูล)
     · แท็บทั่วไป: การอัพเดทข้อมูลเอกสารอัตโนมัติ (4 ตัวเลือก) · กำหนดหมายเลขรายการโดย (ZORT/PEAK)
     ZORT ไม่เปิดค่าตั้งเหล่านี้ทาง API ⇒ **ไม่ติ๊กตัวเลือกไหน** (ไม่รู้ ≠ เลือก) + คำเตือนเห็นเสมอ · ปุ่มเขียนเข้า ZORT = เทาปิด */
  /* 9 ธ.ค.: กลุ่ม Social (LINE OA / เพจ Facebook) ZORT ใช้ /Integration/DetailPermissionMessenger (ภาพ 20261206/idm.png)
     ผัง: ‹ กลับ · ชื่อ (+โลโก้ — ไม่ใช้รูป) · ปุ่ม แก้ไข · ลบ · การ์ด: ตั้งค่าคลังสินค้า/สาขา (• ค่า) · กำหนดผู้ใช้งาน (ช่องติ๊กรายผู้ใช้)
     ZORT ไม่เปิดค่าทั้งสองทาง API ⇒ "—" + คำเตือนเห็นเสมอ · ปุ่มเขียนเข้า ZORT = เทาปิด */
  /* 9 ธ.ค.: /Integration/Edit (ภาพ 20261206/ie.png · TIKTOK cid=34241) — หน้าแก้ไขการเชื่อมต่อมาร์เก็ตเพลส/เว็บไซต์
     ผัง: ชื่อแพลตฟอร์ม · แถบ (ชื่อใน ZORT) · แถบหมายเหตุ · "รายละเอียดการตั้งค่า" · การ์ด รายการสินค้าอัตโนมัติ · การ์ด รายการขายอัตโนมัติ (ยาว) · แถบว่าง · บันทึก
     ZORT ไม่เปิดค่าตั้งเหล่านี้ทาง API ⇒ **ไม่ติ๊ก/ไม่เลือกอะไรเลย** (ไม่รู้ ≠ ไม่ได้ตั้ง) · กล่องเลือก "—" · ปุ่มบันทึกเทาปิด · คำเตือนเห็นเสมอ
     ⚠️ ข้อความตัวเลือกคัดจากจอ TIKTOK — ข้อ "ตัวแทนขอสินค้าตัวอย่าง" เห็นเฉพาะ TikTok (แพลตฟอร์มอื่นยังไม่ได้ถ่ายจอเทียบ) */
  if ((กลุ่ม === 'marketplace' || กลุ่ม === 'website') && sp.get('edit') === '1') {
    const แพลต = ชื่อ === 'TikTok Shop' ? 'Tiktok Shop' : ชื่อ || '—'
    const Zn = ป้ายชื่อ
    /* 11 ธ.ค. (ส้ม-ZORT/OpenBot): ระยะ/เยื้องวัดจากจอ ZORT สด (ตำแหน่งบนของแต่ละแถว) · [ชนิด, เยื้องpx, ข้อความ, ป้ายขวา, ระยะบนpx]
       ความสูงแถว: ป้าย 23 · หัวข้อ h3 18 · กล่องเลือก 40 · ข้อความเล็ก 20 */
    type แถว = [ชนิด: 'ck' | 'rd' | 'sel' | 'in' | 'h' | 'txt' | 'sub' | 'note', เยื้อง: number, ข้อความ?: string, ป้ายขวา?: string, บน?: number]
    const ป้ายอ้างอิง = `อ้างอิงสถานะรายการจาก ${Zn}`
    const การ์ดสินค้า: แถว[] = [
      ['ck', 0, `อัพเดทข้อมูลสินค้าไปยัง (${Zn})`, '', 19], ['ck', 0, `อัพเดทจำนวนสินค้าไปยัง (${Zn})`, '', 4],
      ['txt', 30, `คลังสินค้า/สาขา (${แพลต})`, '', 12], ['txt', 30, '• —', '', 0],
      ['sub', 30, 'เลือกประเภทจำนวนที่ต้องการอัพเดท', '', 19], ['sel', 30, '', '', 4],
      ['sub', 30, 'เลือกคลัง/สาขาที่ต้องการอัพเดทจำนวนสินค้าคงเหลือ', '', 20], ['sel', 30, '', '', 0],
    ]
    const การ์ดขาย: แถว[] = [
      ['ck', 0, `นำเข้ารายการขายจาก ${Zn} ไป ZORT`, '', 19], ['rd', 30, 'นำเข้ารายการทั้งหมด', '', 4], ['rd', 30, 'นำเข้ารายการที่ชำระเงินและรายการ COD', '', 4],
      ['h', 30, 'ประเภทภาษี', '', 11], ['sel', 30, '', '', 12], ['ck', 30, 'ค่าส่งรวมภาษีมูลค่าเพิ่ม', 'เฉพาะรายการที่มีภาษีมูลค่าเพิ่ม', 9],
      ['h', 30, 'ชื่อสินค้า', '', 22], ['sel', 30, '', '', 12],
      ['h', 0, 'ตั้งค่าสถานะรายการทั่วไป (รายการขายที่ร้านค้าจัดส่งสินค้าเอง)', ป้ายอ้างอิง, 30],
      ['rd', 0, 'ตั้งค่าเป็น รอโอนสินค้า', '', 13], ['rd', 0, 'ตั้งค่าเป็น โอนทันทีจากคลังสินค้า', '', 3], ['rd', 0, 'ตั้งค่าเป็น อัตโนมัติ', '', 4], ['sel', 25, '', '', 4],
      ['h', 25, 'ตั้งค่าคลัง/สาขาของรายการถูกยกเลิก', '', 20], ['note', 25, '(เฉพาะรายการที่ตั้งค่าสถานะอัตโนมัติเท่านั้น)', '', 5],
      ['rd', 25, 'ตั้งค่าเป็น ยกเลิกรายการ', '', 10], ['rd', 25, 'ตั้งค่าให้ สร้างรายการรับคืนสินค้า', '', 4],
      ['rd', 50, 'กำหนดให้สถานะหลังจากสร้างรายการ “รอโอนสินค้า”', '', 4], ['rd', 50, 'กำหนดให้สถานะหลังจากสร้างรายการ “สำเร็จ” (โอนสินค้าเข้าคลังทันที)', '', 5], ['sel', 50, '', '', 4],
      ['h', 0, 'ตั้งค่าสถานะการชำระเงิน', ป้ายอ้างอิง, 50],
      ['rd', 0, 'ตั้งค่าเป็น รอชำระ', '', 10], ['rd', 0, 'ตั้งค่าเป็น ชำระครบ', '', 3], ['rd', 0, 'ตั้งค่าเป็น อัตโนมัติ', '', 4],
      ['rd', 25, `ดึงข้อมูลช่องทางการชำระเงินจาก ${แพลต}`, '', 4], ['rd', 25, 'กำหนดช่องทางการชำระเงิน', '', 4], ['in', 50, '', '', 4],
      ['h', 0, 'ตั้งค่าสถานะการเงิน', '', 42], ['ck', 0, 'อัพเดทคอมมิชชั่น และค่าใช้จ่ายต่างๆ', '', 11],
      /* ตรวจ 07:06 P3: หัวข้อโอนเงินจาก Marketplace ไม่ขึ้นกับเว็บไซต์ (จอ ZORT ของกลุ่มเว็บไซต์ยังไม่ได้ถ่ายเทียบ) */
      ...(กลุ่ม === 'marketplace' ? [['h', 0, 'ตั้งค่าข้อมูลการโอนเงินจาก Marketplace', '', 34], ['ck', 0, 'นำเข้าข้อมูลการโอนเงินอัตโนมัติ', '', 12]] as แถว[] : []),
      ['h', 0, 'ตั้งค่าข้อมูลลูกค้า', '', 34], ['rd', 0, `ดึงข้อมูลลูกค้าจาก ${แพลต}`, '', 11], ['rd', 0, 'กำหนดข้อมูลลูกค้าเอง', '', 4],
      ...(ชื่อ === 'TikTok Shop' ? [['h', 0, 'ตั้งค่าการนำเข้ารายการขาย', '', 34], ['ck', 0, 'อนุญาตให้นำเข้ารายการขายจากตัวแทนที่ทำการขอสินค้าตัวอย่าง', '', 12]] as แถว[] : []),
    ]
    const วาด = (rows: แถว[], key: string) => rows.map(([ชนิด, เยื้อง, ข้อความ, ขวา, บน = 0], i) => {
      const st = { paddingLeft: เยื้อง, marginTop: บน }
      if (ชนิด === 'h') return (
        <div key={`${key}${i}`} style={st} className="relative h-[18px] leading-[18px] text-[16px] font-semibold text-[#3e3e3e]">{/* 11 ธ.ค. สไตล์สด ZORT: h3 Boon 16/600 สูง 18 */}
          <span>{ข้อความ}</span>{ขวา && <span className="absolute left-[563px] top-[30px] px-[12px] h-[39px] inline-flex items-center rounded-[6px] bg-[#ecebff] text-[#6561e2] text-[16px] font-normal">{ขวา}</span>}
        </div>)
      if (ชนิด === 'sel') return <div key={`${key}${i}`} style={st} className="h-[40px]"><select disabled title={เหตุ} className="w-[200px] h-[40px] px-[12px] border border-[#adb5bd] rounded-[4px] bg-white text-[14px] text-[#868e96] cursor-not-allowed disabled:opacity-100"><option>—</option></select></div>
      if (ชนิด === 'in') return <div key={`${key}${i}`} style={st} className="h-[40px]"><input disabled title={เหตุ} value="—" readOnly className="w-[186px] h-[40px] px-[12px] border border-[#adb5bd] rounded-[4px] bg-white text-[14px] text-[#868e96] cursor-not-allowed disabled:opacity-100" /></div>
      if (ชนิด === 'note') return <p key={`${key}${i}`} style={st} className="h-[20px] leading-[20px] text-[14px] text-[#737373]">{ข้อความ}</p>
      if (ชนิด === 'txt' || ชนิด === 'sub') return <p key={`${key}${i}`} style={st} className={`h-[23px] leading-[23px] text-[16px] text-[#3e3e3e] ${ชนิด === 'sub' ? 'font-medium' : ''}`}>{ข้อความ}</p>
      return (
        <label key={`${key}${i}`} style={st} className={`flex items-center ${เยื้อง === 50 ? 'gap-[4px]' : 'gap-[12px]'} h-[23px] leading-[23px] text-[16px] font-medium text-[#3e3e3e] cursor-not-allowed`} title={เหตุ}>{/* ZORT: วิทยุชั้นที่ 2 ป้ายห่างวง 4px */}
          <input type={ชนิด === 'ck' ? 'checkbox' : 'radio'} disabled className={`w-[13px] h-[13px] relative -top-[1px] shrink-0 appearance-none border border-[#767676] bg-white ${ชนิด === 'ck' ? 'rounded-[3px]' : 'rounded-full'}`} />{/* 30 ธ.ค. c7 แถว 83 v2245/z83: กล่อง ZORT ขอบ #767676 พื้นขาว (Chrome วาดช่อง disabled ของเราเป็นขอบ #d1d1d1 พื้น #f8f8f8 แทบมองไม่เห็น) · ยังปิดอยู่ ไม่ติ๊ก */}<span>{ข้อความ}{ขวา && <span className="ml-[5px] text-[14px] font-medium text-[#868e96]">{ขวา}</span>}</span>
        </label>)
    })
    const หัวการ์ด = (t: string) => (
      <div className="-ml-[7px] flex items-center gap-[12px] h-[30px]">{/* 20 ธ.ค. c3 z20_ie: วง ZORT x254–280 สูง 27 · หัวข้อเริ่ม x294 บน y353 (เรา วง 261–290 สูง 30 · หัวข้อ 302/355) */}
        <span aria-hidden className="relative -top-[1px] w-[27px] h-[27px] rounded-full bg-[#d0daff] grid place-items-center">{ไอคอนร้าน}</span>{/* 31 ธ.ค. c6 แถว 83 ภาพ s2200/z83: ZORT วง #d0daff y350–376 ลายกล่องมีฝาแบ่ง (เดิมลูกบาศก์ วง #e0e7fd ต่ำ 1) */}
        <span className="relative -top-[2px] font-['Kanit',sans-serif] text-[20px] font-medium text-[#333]">{t}</span>
      </div>)
    return (
      <div className="pt-[22px] pl-[24px] pr-[39px] pb-[33px]">{/* ท้าย 33: ปุ่มบันทึก→Copyright ห่างเท่า ZORT (วัด 20 ธ.ค. dev: Copyright เรา 2344 ZORT 2350 · หน้าสั้นกว่า 7) */}
        <div className="flex flex-wrap items-center gap-x-4 min-h-[36px]">
          <Link href={`/settings/connections/detail?group=${encodeURIComponent(กลุ่ม)}&name=${encodeURIComponent(ชื่อ)}`} className="text-[16px] font-semibold text-[#3e3e3e] hover:underline">{ชื่อ === 'TikTok Shop'
            ? <span aria-label="TikTok Shop" className="relative top-[1px] flex items-center">{/* 29 ธ.ค. c12 v2245/z83: ป้ายแพลตฟอร์มวาดเองรวมเป็นรูปเดียว 120×27 แบบ ZORT ที่เป็นรูปเดียว (x230–349 y82–108) · ยังเป็นลิงก์กลับหน้ารายละเอียด */}
                <svg width="120" height="27" viewBox="0 0 120 27" aria-hidden="true"><path d="M17 5h3c.2 2 1.4 3.3 3 3.5v3c-1.2 0-2.2-.4-3-1v6.3A5 5 0 1 1 14.5 12v3.1A2 2 0 1 0 17 17z" fill="#111" /><text x="27" y="19" fontSize="16" fontWeight="700" letterSpacing="-0.4" fill="#000">TikTok</text><text x="77" y="19" fontSize="16" fill="#000">Shop</text></svg>
              </span>
            : <>‹ {แพลต}</>}</Link>
          <p className="text-[12px] text-amber-800" title={เหตุ}>⚠️ ค่าอยู่ที่ ZORT — ตัวเลือกไม่ติ๊ก (ไม่รู้ ≠ ไม่ได้ตั้ง)</p>{/* 29 ธ.ค. c12: ย่อแบบหน้า 80/82 · ข้อความเต็มใน title */}
        </div>
        {/* ตรวจ 07:06 P3: คำเตือนไม่พบ/อ่านไม่ได้อยู่บนสุด (หน้ายาวเกือบ 2,500px ใต้ปุ่มบันทึกไม่มีใครเห็น) */}
        {c === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบการเชื่อมต่อ “{ชื่อ || '—'}” ในรายการ</p>}
        {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านสถานะการเชื่อมต่อของระบบเราไม่ได้ — {ผิด}</p>}
        <div className="mt-[13px] bg-white rounded-[6px] pl-[12px] pr-[20px] h-[46px] flex items-center font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e]">({Zn})</div>{/* 11 ธ.ค. สไตล์สด ZORT /Integration/Edit: แถบชื่อ Kanit 20/500 · หมายเหตุ Boon 16/400 #ff8181 · หัวข้อ Kanit 30/500 */}
        {/* 20 ธ.ค. พิกัดภาพ ZORT 20261206/ie.png ↔ ของจริง obot/live/ie.png: แถบชื่อ ZORT 129–175 (เรา 127) · หมายเหตุ ZORT 196–249 สูง 53 (เรา 195–251 สูง 56) · หัวข้อคงที่ */}
        <p className="mt-[21px] rounded-[6px] bg-[#fff4e5] px-[20px] pt-[15px] pb-[14px] leading-[24px] text-[16px] text-[#ff8181]">{/* t5 21 ธ.ค.: ข้อความคงที่ของ ZORT z20_ie (กฎจับคู่ SKU ไม่ใช่ค่าที่ตั้ง) · เจ้าอื่นยังไม่มีภาพ ⇒ — */}{ชื่อ === 'TikTok Shop' ? '*SKU ของสินค้าที่ Tiktok Shop ต้องเหมือนรหัสสินค้าใน ZORT' : 'หมายเหตุ : —'}</p>
        <p className="mt-[21px] font-['Kanit',sans-serif] text-[30px] leading-[30px] font-medium text-[#3e3e3e]">รายละเอียดการตั้งค่า</p>
        <div className="relative mt-[28px] bg-white rounded-[6px] px-[31px] pt-[21px] pb-[22px] min-h-[363px]">{/* ช่องภาพประกอบด้านขวาแบบ ZORT (400×250 ฟ้าอ่อน · ภาพวาดเอง ไม่ใช้ไฟล์ภาพของ ZORT) */}<div aria-hidden className="hidden xl:block absolute left-[598px] top-[21px] w-[400px] h-[250px] bg-[#ebf6ff]">{/* 29 ธ.ค. c12 z20_ie: ภาพประกอบวาดเอง (ส่งข้อมูลจาก ZORT ไปร้านค้า) ตามตำแหน่ง/สีที่วัดจากภาพ · วงกลม x994–1062 · แฟ้มซ้าย 894–993 · แฟ้มขวา 1060–1160 · เส้นฐาน y552–555 */}
          <svg width="400" height="250" viewBox="0 0 400 250"><circle cx="199.5" cy="72.5" r="35" fill="#d0daff" /><path d="M184 57h27l6 6v27h-33z" fill="#4165ed" /><rect x="190" y="74" width="9" height="9" fill="#fff" /><rect x="192" y="76" width="5" height="5" fill="#4165ed" />
            <path d="M72 140l3-6h40l3 3h42l2 3z" fill="#4165ed" /><path d="M66 138h99l-2 64H68z" fill="#224289" /><g fill="#fff"><path d="M79 163h13l-6 9h6l-11 12 4-9h-6z" /><text x="100" y="183" fontSize="20" fontFamily="Kanit, sans-serif" letterSpacing="1">ZORT</text></g>
            <path d="M236 139l3-6h40l3 3h43l2 3z" fill="#4165ed" /><rect x="232.5" y="138.5" width="99" height="64" fill="#f1f3f5" stroke="#4165ed" /><circle cx="282" cy="173" r="17" fill="#004cbc" /><ellipse cx="282" cy="173" rx="7" ry="17" fill="none" stroke="#2fb4ff" strokeWidth="1.5" /><rect x="266" y="167" width="32" height="12" rx="6" fill="#fff" /><text x="282" y="177" textAnchor="middle" fontSize="9" fontWeight="700" fill="#004cbc">www</text>
            <path d="M185 135c9-8 20-10 30-8" fill="none" stroke="#ffd0c9" strokeWidth="3" strokeLinecap="round" /><path d="M212 122l8 5-8 6z" fill="#ffd0c9" /><rect x="38" y="204" width="324" height="4" fill="#ffd0c9" /></svg>
        </div>{หัวการ์ด('รายการสินค้าอัตโนมัติ')}<div className="pl-[31px]">{วาด(การ์ดสินค้า, 'p')}</div></div>
        <div className="mt-[20px] bg-white rounded-[6px] px-[31px] pt-[22px] pb-[34px] min-h-[1441px]">{หัวการ์ด('รายการขายอัตโนมัติ')}<div className="pl-[31px]">{วาด(การ์ดขาย, 's')}</div></div>
        <div className="mt-[20px] bg-white rounded-[6px] h-[41px]" />
        <button type="button" disabled title={เหตุ} className="mt-[20px] block w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
      </div>
    )
  }
  /* 9 ธ.ค.: /Integration/EditPermissionMessenger (ภาพ 20261206/iem.png) — "ตั้งค่า <ชื่อ>" · การ์ด: ตั้งค่าคลังสินค้า/สาขา (กล่องเลือก) · กำหนดผู้ใช้งาน (ช่องติ๊ก) · ปุ่มบันทึกนอกการ์ด
     ไม่รู้ค่าเดิม (ZORT ไม่เปิด API) ⇒ กล่องเลือก "—" ปิด · รายชื่อ "—" · บันทึก = ปุ่ม disabled สีเดิมแบบ ZORT (ลองหรี่แล้วต่างจาก ZORT +3 จุด — ตรวจ 06:34 P3 ข้อ 4: ปุ่มลบ/ส่งข้อมูลใช้ตัวอักษรเทาแทน) */
  if (กลุ่ม === 'social' && sp.get('edit') === '1') {
    return (
      <div className="pt-[22px] pl-[24px] pr-[24px] pb-[30px]">{/* 29 ธ.ค. c12: ท้าย 30 (เดิม 32 · z2812c/z86 Copyright y621 เรา 623) */}
        <Link href={`/settings/connections/detail?group=social&name=${encodeURIComponent(ชื่อ)}`} className="relative top-[3px] inline-flex items-center gap-1 font-['Kanit',sans-serif] text-[14px] leading-[20px] text-[#337ab7] hover:underline"><svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true" className="mr-[3px]"><path d="M6.5 1 1.5 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>กลับ</Link>
        <div className="flex flex-wrap items-center gap-x-4 mt-[2px]">
          <h1 className="text-[30px] leading-[44px] font-medium text-[#3e3e3e]">ตั้งค่า {ป้ายชื่อ}</h1>
          {/* 11 ธ.ค.: ZORT วางป้าย LINE Official Account ข้างหัว (ภาพ iem.png x108 y57) · คำเตือนย้ายไปอยู่ในการ์ดตรงช่องที่ไม่รู้ค่า */}
          {/line/i.test(ชื่อ) && (
            <span className="relative top-[3px] inline-flex items-center ml-[4px]" aria-label="LINE Official Account">{/* 27 ธ.ค. t5: โล่วาดเองแบบหน้า 82 ตามภาพ epm_z (x435 y116 สูง 30) · 📏 29 ธ.ค. t3: รวมโล่+ตัวอักษรเป็นภาพเดียว 68×30 แบบ ZORT ที่เป็นรูปเดียว (z2812c/z86 x435–502 y116–145) */}
              <svg width="68" height="30" viewBox="0 0 68 30" aria-hidden="true"><path d="M13 0C20 0 26 1.5 26 3.5V17C26 23.5 19.5 27.5 13 30 6.5 27.5 0 23.5 0 17V3.5C0 1.5 6 0 13 0Z" fill="#23af14" /><path d="M9 7h3.5v10H18v3H9z" fill="#fff" /><g fill="#23af14" fontSize="9" fontWeight="700"><text x="34" y="9">LINE</text><text x="34" y="18">Official</text><text x="34" y="27">Account</text></g></svg>
            </span>
          )}
          <p className="text-[12px] text-amber-800" title={`${เหตุ} — แก้ที่ ZORT`}>⚠️ ค่าอยู่ที่ ZORT</p>{/* 31 ธ.ค. c17 แถว 86: ย้ายจากในการ์ดมาข้างป้ายแบบหน้า DetailPermissionMessenger (แถว 82) — ช่องรายชื่อผู้ใช้ในการ์ดเป็นข้อมูลที่ตัวปิดแถว 86 ปิดทั้งช่อง ป้ายต้องอยู่นอกช่องเพื่อยังเห็นและยังวัด · ข้อความเต็มใน title */}
        </div>
        <div className="mt-[24px] bg-white rounded-[6px] px-[40px] pt-[36px] pb-[44px] min-h-[317px]">
          <p className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e]">ตั้งค่าคลังสินค้า/สาขา</p>
          <select disabled title={เหตุคลัง} defaultValue="" className="mt-[16px] w-[200px] h-[40px] px-[12px] border border-[#adb5bd] rounded-[4px] bg-white text-[14px] text-[#868e96] cursor-not-allowed disabled:opacity-100"><option value="">—</option>{รายชื่อคลัง.map(([code, n]) => <option key={code} value={code}>{n}</option>)}</select>{/* 📏 29 ธ.ค. t3: ภาพ epm_z กล่อง y256–295 ขอบ #adb5bd เต็มสี (เดิม disabled จางเหลือ #c5cad0) · ลิงก์กลับ y87 (เดิม 84) */}
          <p className="mt-[26px] font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e]">กำหนดผู้ใช้งาน</p>
          <p className="mt-[14px] text-[14px] text-[#868e96]" title={เหตุ}>—</p>
        </div>
        <button type="button" disabled title={เหตุ} className="mt-[20px] block w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
        {c === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบการเชื่อมต่อ “{ชื่อ || '—'}” ในรายการ</p>}
        {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านสถานะการเชื่อมต่อของระบบเราไม่ได้ — {ผิด}</p>}
      </div>
    )
  }
  if (กลุ่ม === 'social') {
    const ปุ่ม = "h-[38px] px-[12px] inline-flex items-center gap-[7px] border border-[#adb5bd] rounded-[4px] bg-white font-['Kanit',sans-serif] text-[14px] text-[#3e3e3e] cursor-not-allowed" /* 29 ธ.ค. c12 zc1i/z82: ไอคอนห่างข้อความ 7 (เดิม 6) · ตัวอักษร Kanit 14 แบบปุ่มหน้าบัญชี (เดิม 15 · กล่อง ZORT 72/69 เรา 75/71) */
    /* 29 ธ.ค. c12 zc1i/z82: ไอคอนขนาดเท่า ZORT — ดินสอในกรอบ 16×14 (x243 y186) · ถังขยะ 12×15 (x324 y185) · วาดเอง ไม่ใช้รูปของ ZORT (เดิม ไอคอนZ 11×11) */
    const ไอคอนแก้ = <svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"><path d="M7 2.5H1.2v10.8H12V8" /><path d="M6 9.6l.8-2.9L13 .6l2.2 2.2L9 9z" /></svg>
    const ไอคอนลบ = <svg width="12" height="15" viewBox="0 0 12 15" aria-hidden="true" className="relative -top-[1px]" fill="none" stroke="currentColor" strokeWidth="1"><path d="M0 2.5h12M3.5 2.5V1.5h4v1M5.5 1.5V0M1.5 3v11.5h9V3M3.5 5v7M8.5 5v7" /></svg> /* 31 ธ.ค. c12 p0045/zmj82: ถังขยะเส้นตรง ข้างตั้ง ไส้ 2 เส้น ฝาเส้นเดียว y185-199 ตามภาพ (เดิมฝาหนา ข้างสอบ ไส้ 3 เส้นติดกัน y186-200) */
    return (
      <div className="pt-[22px] pl-[24px] pr-[24px] pb-[56px]">{/* 29 ธ.ค. c12 z2812c/z82: ท้าย 56 (เดิม 58 · Copyright ZORT y651 เรา 652) · ลิงก์กลับลง 3 (ZORT y87 เรา 84) · หัวลง 1 (ZORT 125 เรา 124) */}
        <Link href="/settings/connections" className="relative top-[3px] inline-flex items-center gap-1 font-['Kanit',sans-serif] text-[14px] leading-[20px] text-[#337ab7] hover:underline"><svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true" className="mr-[3px]"><path d="M6.5 1 1.5 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>กลับ</Link>
        <div className="flex flex-wrap items-center gap-x-4 mt-[1px]">
          <h1 className="relative top-[1px] text-[30px] leading-[44px] font-medium text-[#3e3e3e]">{ป้ายชื่อ}</h1>
          {/* 20 ธ.ค. c1: ZORT วางป้าย LINE Official Account ข้างหัว (dpm_z2 x360 y115) แบบเดียวกับหน้าแก้ไข · คำเตือนย้ายลงการ์ดใต้ช่องที่ไม่รู้ค่า (ก้อนต่าง 1.38%) */}
          {/line/i.test(ชื่อ) && (
            <span className="relative top-[4px] inline-flex items-center ml-[4px]" aria-label="LINE Official Account">{/* 20 ธ.ค. c1: รูปโล่วาดเอง 26×30 ที่ x360 y116 สี #23af14 · ข้อความเริ่ม x394 ระยะบรรทัด 9 ตามภาพ dpm_z2 (ไม่ใช้รูปของ ZORT) */}
              <svg width="68" height="30" viewBox="0 0 68 30" aria-hidden="true"><path d="M13 0C20 0 26 1.5 26 3.5V17C26 23.5 19.5 27.5 13 30 6.5 27.5 0 23.5 0 17V3.5C0 1.5 6 0 13 0Z" fill="#23af14" /><path d="M9 7h3.5v10H18v3H9z" fill="#fff" /><g fill="#23af14" fontSize="9" fontWeight="700"><text x="34" y="9">LINE</text><text x="34" y="18">Official</text><text x="34" y="27">Account</text></g></svg>{/* 29 ธ.ค. c12: รวมโล่+ตัวอักษรเป็นภาพเดียว 68×30 แบบหน้า 86 (ZORT เป็นรูปเดียว · z2812c/z82 x360–427) */}
            </span>
          )}
          {/* 20 ธ.ค. c1: คำเตือนในการ์ดเป็นก้อนต่าง 2.37% (วัด-ZORT รอบ 14) ⇒ สั้นข้างป้าย · ข้อความเต็มอยู่ใน title */}
          <p className="text-[12px] text-amber-800" title={เหตุ}>⚠️ ค่าอยู่ที่ ZORT</p>{/* 20 ธ.ค. c1: สั้นลงอีก (คำเตือนยังเป็นจุดต่างใหญ่สุดที่เหลือ ~0.9) · ข้อความเต็มใน title */}
        </div>
        <div className="mt-[25px] flex flex-wrap items-center gap-[9px]">
          <Link href={`/settings/connections/detail?group=social&name=${encodeURIComponent(ชื่อ)}&edit=1`} className={ปุ่ม.replace('cursor-not-allowed', 'hover:bg-gray-50')}>{ไอคอนแก้}แก้ไข</Link>
          <span aria-disabled="true" title="ลบการเชื่อมต่อต้องทำที่ ZORT" className={ปุ่ม}>{ไอคอนลบ}ลบ</span>{/* 27 ธ.ค. t5: ไอคอนเส้นแบบหน้า 81 ตามภาพ dpm_z2 · ยังกดไม่ได้ (span ไม่มีคำสั่ง) */}
        </div>
        <div className="mt-[25px] bg-white rounded-[6px] px-[40px] pt-[36px] pb-[44px] min-h-[320px]">{/* 29 ธ.ค. c12 z2812c/z82: หัวข้อในการ์ดขึ้น 2 (ZORT 275/394 เรา 277/396) · การ์ดสูง 320 (ZORT y238–556 เรา –555) */}{/* ภาพ ZORT: การ์ดสูง 319 (รายชื่อผู้ใช้ 3 แถว) · เราไม่รู้ว่าติ๊กใคร ⇒ "—" แต่คงความสูงเท่า ZORT */}
          <p className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e]">ตั้งค่าคลังสินค้า/สาขา</p>
          <p className="mt-[14px] text-[14px] text-[#868e96]" title={เหตุ}>• —</p>
          <p className="mt-[50px] font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e]">กำหนดผู้ใช้งาน</p>
          <p className="mt-[14px] text-[14px] text-[#868e96]" title={เหตุ}>—</p>
        </div>
        {c && (
          <div className="zort-note mt-[20px] bg-white rounded-[6px] px-[20px] py-[14px] text-[13px] text-[#3e3e3e]">
            <p className="font-semibold">ⓘ สถานะการเชื่อมต่อของระบบเรา ไม่ใช่ของ ZORT (ยิงตรวจสดจากท่อ connections=1)</p>
            <p className="mt-1">เชื่อมต่อ: {c.retired ? 'เลิกใช้แล้ว' : c.connected === true ? 'ใช้ได้' : c.connected === false ? 'ใช้ไม่ได้' : c.timedOut ? 'ตรวจไม่ทันเวลา (ไม่ได้แปลว่าพัง)' : 'ยังไม่รู้'}{c.lastChecked ? ` · ตรวจล่าสุด ${c.lastChecked}` : ''}</p>
            {c.detail && <p className="mt-1 text-[#868e96]">{c.detail}</p>}
          </div>
        )}
        {c === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบการเชื่อมต่อ “{ชื่อ || '—'}” ในรายการ</p>}
        {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านสถานะการเชื่อมต่อของระบบเราไม่ได้ — {ผิด}</p>}
      </div>
    )
  }
  if (กลุ่ม === 'accounting' || (!กลุ่ม && ชื่อ === 'PEAK')) {
    const ปุ่ม = "h-[38px] px-[12px] inline-flex items-center gap-[5px] border border-[#adb5bd] rounded-[4px] bg-white font-['Kanit',sans-serif] text-[14px] text-[#3e3e3e]" /* 20 ธ.ค. ภาพ ZORT ida.png ปุ่มแรก 172: ไอคอน/ข้อความ/ลูกศร เว้น 5 ลูกศร 8 ไม่มีเว้นวรรค (เดิม 180) · 19 ธ.ค. DOM ZORT: ปุ่ม Kanit 14 (สูง 38 คงไว้ ผังล่างตรง) · ลูกศรเป็นเส้น ⌄ */
    const ลูกศรลง = <svg width="8" height="5" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
    const กลุ่มตัวเลือก = (หัวข้อ: string, ตัวเลือก: string[]) => (
      <fieldset disabled title={เหตุ}>
        <legend className="font-[Kanit,sans-serif] text-[20px] leading-[30px] font-medium !text-[#3e3e3e] mb-[13px]">{หัวข้อ}</legend>
        {ตัวเลือก.map((t) => (
          <label key={t} className="flex items-center gap-[12px] h-[27.5px] text-[16px] font-medium !text-[#3e3e3e] !opacity-100">{/* 9 ธ.ค. ภาพคู่ 11:19: ป้ายตัวเลือก ZORT ใหญ่/เข้มกว่า */}
            <input type="radio" name={หัวข้อ} className="w-[13px] h-[13px]" />{t}
          </label>
        ))}
      </fieldset>
    )
    return (
      <div className="pt-[22px] pl-[24px] pr-[24px] pb-[58px]">
        <Link href="/settings/connections" className="inline-flex items-center gap-1 font-['Kanit',sans-serif] text-[14px] leading-[20px] text-[#337ab7] hover:underline"><svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true" className="mr-[3px]"><path d="M6.5 1 1.5 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>กลับ</Link>
        <div className="flex flex-wrap items-center gap-x-4 mt-[1px]">
          <h1 className="text-[30px] leading-[44px] font-medium text-[#3e3e3e]">ตั้งค่า {ป้ายชื่อ}</h1>
          {/PEAK/i.test(ป้ายชื่อ) && <PeakMark className="relative top-[4px] -ml-[10px]" />}
          {/* เห็นเสมอ: เหตุที่ไม่มีตัวเลือกไหนถูกติ๊ก */}
          <p className="text-[12px] text-amber-800" title={`${เหตุ} — ตัวเลือกด้านล่างจึงไม่ติ๊ก (ไม่รู้ ≠ เลือก)`}>⚠️ ค่าอยู่ที่ ZORT</p>{/* 27 ธ.ค. t5: ป้ายยาวเป็นก้อนต่าง 2.21% ⇒ สั้นแบบ 869efaf9 · ข้อความเต็มใน title */}
          {ผิด && <p className="text-[12.5px] text-amber-800">⚠️ อ่านสถานะการเชื่อมต่อของระบบเราไม่ได้ — {ผิด}</p>}{/* 18 ธ.ค. ย้ายขึ้นแถวหัว: เห็นเสมอเหมือนเดิม แต่ไม่ดันผังหน้าลง */}
        </div>
        <div className="mt-[25px] flex flex-wrap items-center gap-[9px]">
          <span aria-disabled="true" title="ส่งข้อมูลเข้า PEAK ต้องสั่งที่ ZORT" className={`${ปุ่ม} cursor-not-allowed !px-[11px]`}><ไอคอนZ k="🖨" size={15} color="#3e3e3e" />ส่งข้อมูลรายการขาย{ลูกศรลง}</span>
          <span aria-disabled="true" title="ส่งข้อมูลเข้า PEAK ต้องสั่งที่ ZORT" className={`${ปุ่ม} cursor-not-allowed !px-[10.5px]`}><ไอคอนZ k="🖨" size={15} color="#3e3e3e" />ส่งข้อมูลรายการซื้อ{ลูกศรลง}</span>
          {/* ตรวจ 06:34 P2: หน้าแก้ไขมีเฉพาะ PEAK (หน้านั้นเขียน PEAK ตายตัว) ⇒ บัญชีอื่นกดไม่ได้ */}
          {(ชื่อ || 'PEAK') === 'PEAK'
            ? <Link href="/settings/connections/peak" className={`${ปุ่ม} hover:bg-gray-50`}><ไอคอนZ k="✎" size={16} color="#3e3e3e" />แก้ไข</Link>
            : <span aria-disabled="true" title="หน้าแก้ไขของการเชื่อมต่อนี้ยังไม่มี — แก้ที่ ZORT" className={`${ปุ่ม} cursor-not-allowed text-[#868e96]`}><ไอคอนZ k="✎" size={16} color="#3e3e3e" />แก้ไข</span>}
          <span aria-disabled="true" title="ลบการเชื่อมต่อต้องทำที่ ZORT" className={`${ปุ่ม} cursor-not-allowed`}><ไอคอนZ k="🗑" size={16} color="#3e3e3e" />ลบ</span>
        </div>
        <div className="mt-[25px] bg-white rounded-[6px]">
          <div className="flex gap-[2px] h-[47px] items-end font-[Kanit,sans-serif] text-[16px]">{/* 27 ธ.ค. t5: แบบหน้า 85 (ZORT ไม่มีเส้นเทาใต้แถบ · ตัวอักษรต่ำลง 2) */}
            {/* ตรวจ5: แท็บสลับได้แบบหน้าแก้ไข PEAK (85) — แท็บอื่นแสดงข้อความว่าง ไม่เขียนอะไร */}
            {['ทั่วไป', 'ใบเสร็จรับเงินและรายจ่าย', 'ใบแจ้งหนี้และบันทึกรายจ่าย', 'รายการถูก Masking ข้อมูล', 'การส่งข้อมูล'].map((t) => (
              <button key={t} type="button" onClick={() => setแท็บบัญชี(t)}
                className={แท็บบัญชี === t ? 'px-[16px] pb-[9px] border-b-[3px] border-[#4165ed] text-[#4165ed]' : 'px-[16px] pb-[11px] text-[#adb5bd] hover:text-[#495057]'}>{t}</button>
            ))}
          </div>
          {แท็บบัญชี !== 'ทั่วไป' ? <p className="px-[20px] py-10 text-[13px] text-[#868e96]">แท็บ{แท็บบัญชี}ของ ZORT — — ({เหตุ})</p> :
          <div className="px-[20px] pt-[15px] pb-[22px] space-y-[32px]">
            {กลุ่มตัวเลือก('การอัพเดทข้อมูลเอกสารอัตโนมัติ', ['ไม่มีการอัพเดท', `อัพเดทข้อมูลรายวันไป ${ป้ายชื่อ}`, `อัพเดทข้อมูลรายเดือนไป ${ป้ายชื่อ}`, `อัพเดทข้อมูลรายชั่วโมงไป ${ป้ายชื่อ}`])}
            {กลุ่มตัวเลือก('กำหนดหมายเลขรายการโดย', ['ZORT', ป้ายชื่อ])}
          </div>}
        </div>
        {c && (
          <div className="zort-note mt-[20px] bg-white rounded-[6px] px-[20px] py-[14px] text-[13px] text-[#3e3e3e]">
            <p className="font-semibold">ⓘ สถานะการเชื่อมต่อของระบบเรา ไม่ใช่ของ ZORT (ยิงตรวจสดจากท่อ connections=1)</p>
            <p className="mt-1">เชื่อมต่อ: {c.retired ? 'เลิกใช้แล้ว' : c.connected === true ? 'ใช้ได้' : c.connected === false ? 'ใช้ไม่ได้' : 'ยังไม่รู้'}{c.lastChecked ? ` · ตรวจล่าสุด ${c.lastChecked}` : ''}</p>
            {c.detail && <p className="mt-1 text-[#868e96]">{c.detail}</p>}
          </div>
        )}
        {c === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบการเชื่อมต่อ “{ชื่อ || '—'}” ในรายการ</p>}
      </div>
    )
  }
  return (
    <div className="pt-[22px] pl-[24px] pr-[39px] pb-[24px]" title={เหตุ}>{/* 31 ธ.ค. c7 แถว 80 (ตาส้ม s2200/z80): แถบว่าง→Copyright ZORT 59 เรา 64 ⇒ ท้าย 29→24 */}
      <Link href="/settings/connections" className="relative top-[3px] inline-flex items-center gap-1 font-['Kanit',sans-serif] text-[14px] leading-[20px] text-[#337ab7] hover:underline"><svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true" className="mr-[3px]"><path d="M6.5 1 1.5 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>การเชื่อมต่อ</Link>
      <div className="flex flex-wrap items-center gap-x-4 mt-[4px]">
        {ชื่อ === 'TikTok Shop'
          ? <h1 aria-label="TikTok Shop" className="relative -top-[6px] ml-[9px] h-[36px] flex items-center whitespace-nowrap text-black">{/* 28 ธ.ค. t5: ป้ายแพลตฟอร์มวาดเอง (โน้ตดนตรี + ตัวหนังสือ) ตามภาพ id_z x239-341 y109-128 · ไม่ใช้รูปของ ZORT/TikTok */}
              <svg width="14" height="17" viewBox="0 0 14 17" aria-hidden="true" className="relative -top-[1px]"><path d="M8 0h3c.2 2 1.4 3.3 3 3.5v3c-1.2 0-2.2-.4-3-1v6.3A5 5 0 1 1 5.5 7v3.1A2 2 0 1 0 8 12z" fill="#111" /></svg>
              <span className="relative top-[1px] ml-[3px] text-[16px] leading-[20px] font-bold tracking-[-0.4px]">TikTok</span><span className="relative top-[1px] ml-[4px] text-[16px] leading-[20px] font-normal">Shop</span>
            </h1>
          : <h1 className="text-[24px] leading-[36px] font-semibold text-[#3e3e3e]" title={ป้ายชื่อ !== ชื่อ ? ชื่อ : undefined}>{ป้ายชื่อ}</h1>}{/* ZORT id_z: ป้ายแพลตฟอร์ม x239-341 y111-127 · ของเราเป็นตัวหนังสือ ไม่ลอกโลโก้ · 31 ธ.ค. c12 (ตรวจ5): ใช้ชื่อร้านจากข้อมูลจริง zortName แบบหน้ารายการ (เช่น Shopee-gucut) ไม่มีค่อยใช้ชื่อเดิม */}
        {/* เห็นเสมอ: เหตุที่ทุกช่องเป็น — */}
        <p className="text-[12px] text-amber-800" title={เหตุ}>⚠️ ค่าอยู่ที่ ZORT</p>{/* 28 ธ.ค. t5: ย่อป้ายแบบหน้า 81/82 · ข้อความเต็มใน title */}
        <span aria-disabled="true" title="ลบการเชื่อมต่อต้องทำที่ ZORT" className="ml-auto mr-[31px] inline-flex items-center gap-[8px] font-['Kanit',sans-serif] text-[16px] leading-[20px] text-[#868e96] cursor-not-allowed"><svg width="15" height="16" viewBox="0 0 15 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M0 2.6h15M5.5 2.6V.6h4v2M1.8 3v12.4h11.4V3M5 5.2v8.3M7.5 5.2v8.3M10 5.2v8.3" /></svg>ลบการเชื่อมต่อ</span>{/* ภาพ id_z: x1245-1363 · ไอคอนเส้นเทา · ยังกดไม่ได้ · 31 ธ.ค. c12: ถังขยะ 15×16 สามเส้นตามภาพ v2015/z80 (x1245-1259 y118-133 · เดิม ไอคอนZ 12×12) วาดเอง */}
      </div>
      {c === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบการเชื่อมต่อ “{ชื่อ || '—'}” ในรายการ</p>}
      {/* 9 ธ.ค. ภาพคู่ 12:42: แถบชื่อ ZORT ลงกว่า 11 ตัว 18 · แถบหมายเหตุสูง 54 ตัว 15 · ระยะห่างการ์ด 21 */}
      <div className="mt-[27px] bg-white rounded-[6px] px-[12px] h-[46px] flex items-center font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e]">({ป้ายชื่อ})</div>
      {/* t5 21 ธ.ค.: ZORT id_z แถบหมายเหตุ = ข้อความคงที่ "*หมายเหตุ : SKU ของสินค้าที่ Tiktok Shop ต้องเหมือนรหัสสินค้าใน ZORT" สีชมพูเดียวกับจอแก้ไข · เจ้าอื่นยังไม่มีภาพ ⇒ — */}
      <p className="mt-[20px] rounded-[4px] border border-[#faebcc] bg-[#fcf8e3] px-[19px] py-[15px] text-[16px] leading-[23px] text-[#ff8181]">{ชื่อ === 'TikTok Shop' ? '*หมายเหตุ : SKU ของสินค้าที่ Tiktok Shop ต้องเหมือนรหัสสินค้าใน ZORT' : 'หมายเหตุ : —'}</p>
      <div className="mt-[20px] grid lg:grid-cols-2 gap-x-[30px] gap-y-[30px]">
        {การ์ด.map((t) => (
          <div key={t} className={`bg-white rounded-[6px] px-[20px] pt-[18px] ${t === 'นำเข้าข้อมูลรายการขายย้อนหลัง' ? 'pb-[43px]' : 'pb-[54px]'}`}>{/* ZORT การ์ดสูง 210 · 30 ธ.ค. c12 แถว 80: ป้ายแถวขึ้น 2 (ZORT y388/415 เรา 390/417) ⇒ หัว mb15 pb54 · การ์ดย้อนหลังมีบรรทัดวันที่ 26 ⇒ pb43 สูงเท่าเดิม */}
            <div className={`flex items-center justify-between ${t === 'นำเข้าข้อมูลรายการขายย้อนหลัง' ? 'mb-0' : 'mb-[15px]'}`}>
              <หัว รูป="⇄" ภาพ={ไอคอนกราฟ}>{t}</หัว>
              <span aria-disabled="true" title="ซิงค์ต้องสั่งที่ ZORT" className="relative top-[1px] mr-[4px] h-[28px] pl-[9px] pr-[7px] inline-flex items-center gap-[7px] border border-[#adb5bd] rounded-[4px] text-[14px] text-[#3e3e3e] cursor-not-allowed">{ไอคอนซิงค์}อัพเดท</span>{/* ป้ายปุ่มตาม ZORT (ภาพ 9 ธ.ค.) · 30 ธ.ค. c12 id_z: กรอบ x702-773 y332-359 ตัวกว้าง 33 ⇒ ตัว 14 ขึ้น 1 · ไอคอน x712 ตัวหนังสือ x731 ⇒ ช่อง 7 ขอบใน 8/7 */}
            </div>
            {/* 30 ธ.ค. c12 แถว 80: ZORT id_z มีบรรทัดวันที่ในวงเล็บใต้หัวการ์ดนี้ (x848 y602-612 แถวล่างเลื่อนลง 11) · เราไม่รู้วันที่ ⇒ (—) */}
            {t === 'นำเข้าข้อมูลรายการขายย้อนหลัง' && <p className="h-[26px] pt-[2px] text-[14px] leading-[18px] text-[#868e96]" title={เหตุ}>(—)</p>}
            {['วันที่ดึงข้อมูล', 'ตั้งค่าสถานะรายการทั่วไป', 'หมายเหตุ'].map((r) => ( // ป้ายแถวที่ 2 ตาม ZORT ภาพ 9 ธ.ค. (เดิมเขียน ตั้งค่าตามเวลาที่กำหนดไว้)
              <div key={r} className="flex items-center min-h-[31px] text-[16px] text-[#3e3e3e]">
                <span className="w-[187px] shrink-0">{r}</span><span className="text-[#868e96]" title={เหตุ}>—</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-[58px] h-[22px] flex items-center justify-between">{/* ZORT: หัวข้อ y820 (ใต้การ์ด 58) · การ์ดตั้งค่าเริ่ม 875 สูง 556 · แถบว่าง 41 */}
        <p className="font-['Kanit',sans-serif] text-[20px] leading-[22px] font-medium text-[#3e3e3e]">รายละเอียดการตั้งค่า</p>
        {ชื่อ === 'PEAK'
          /* 6 ธ.ค.: PEAK มีหน้าตั้งค่าแบบ ZORT /Integration/EditAccounting (ทุกช่องไม่เลือก — ZORT ไม่เปิด API) */
          ? <Link href="/settings/connections/peak" className="mr-[13px] inline-flex items-center gap-[3px] font-['Kanit',sans-serif] text-[14px] text-[#868e96] hover:underline">{ไอคอนดินสอ}แก้ไข</Link>
          : (กลุ่ม === 'marketplace' || กลุ่ม === 'website')
            ? <Link href={`/settings/connections/detail?group=${encodeURIComponent(กลุ่ม)}&name=${encodeURIComponent(ชื่อ)}&edit=1`} className="mr-[13px] inline-flex items-center gap-[3px] font-['Kanit',sans-serif] text-[14px] text-[#868e96] hover:underline">{ไอคอนดินสอ}แก้ไข</Link>
            : <span aria-disabled="true" title="แก้การตั้งค่าต้องทำที่ ZORT" className="mr-[13px] inline-flex items-center gap-[3px] text-[14px] text-[#868e96] cursor-not-allowed">{ไอคอนดินสอ}แก้ไข</span>}
      </div>
      <div className="mt-[33px] bg-white rounded-[6px] px-[20px] pt-[38px] pb-[22px] min-h-[523px]">{/* 31 ธ.ค. c7 แถว 80 (s2200/z80): การ์ด ZORT 875–1398 สูง 523 ใต้กล่องรายการขายเหลือ 20 (เดิมเรา 556 · ใต้กล่อง 50) */}{/* 30 ธ.ค. c12 id_z: วงกลมหัว ZORT y913 เรา 915 ⇒ pt38 */}
        {['รายการสินค้าอัตโนมัติ', 'รายการขายอัตโนมัติ'].map((t, i) => (
          <div key={t} className={i === 0 ? 'min-h-[163px]' : ''}>{/* 31 ธ.ค. c7 s2200/z80: หัวกลุ่มสอง ZORT y1081 เรา 1086 ⇒ 168→163 */}{/* 31 ธ.ค. c12 v2015/z80: หัวกลุ่มสอง ZORT ต่ำกว่าเรา 4 (164 → 168) */}
            <หัว รูป="▤" ภาพ={i === 0 ? ไอคอนร้าน : ไอคอนคลิปบอร์ด} ช่อง={17}>{t}</หัว>
            <p className="mt-[10px] pl-[40px] text-[14px] text-[#868e96]" title={เหตุ}>—</p>
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-[30px] h-[41px] bg-white rounded-[6px]" />{/* 31 ธ.ค. c12 แถว 80: ZORT มีแถบขาวว่าง 41 ใต้การ์ดตั้งค่า ห่าง 30 (z80 v0958 y1477-1518 · ภาพ 9 ธ.ค. ก็มี) เป็นโครงหน้า ไม่มีข้อมูล ไม่มีปุ่ม */}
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
