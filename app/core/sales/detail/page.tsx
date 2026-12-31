'use client'
// รายละเอียดรายการขาย — ลอกผังจากจอจริงของ ZORT (~/claude-shared/zort-ui/04-รายละเอียดใบขาย.jpg)
//
// ผังที่ลอกมาตามลำดับบนลงล่าง:
//   ลิงก์ย้อนกลับ → ชื่อจอตัวใหญ่ → ขวาบนเลขหน้า N/ทั้งหมด + ลูกศรเลื่อนใบก่อน/ถัดไป
//   → การ์ดสถานะ 3 ใบเรียงกัน → การ์ดคู่ ข้อมูล/ลูกค้า
//   → การ์ดสินค้า (ตาราง + บล็อกยอดรวมชิดขวา แถวสุดท้ายพื้นเทาเน้น)
//   → การ์ดคู่ล่างสุด ที่อยู่ผู้รับ / การจัดส่ง
//
// ⚠️ **ลูกศรเลื่อนใบถัดไปคือรายละเอียดที่คนใช้ทุกวันจะรู้สึกทันทีถ้าไม่มี** (ฝั่งท่อหลังบ้านย้ำมา)
//    ทำได้โดยส่งลำดับใบ (i) กับตัวกรองเดิมมาทาง URL แล้วขอเพื่อนบ้านสามใบจากรายการเดียวกัน
// ⚠️ **ช่องที่คลังเงาไม่ได้เก็บ ต้องเขียนว่า "ไม่ได้เก็บไว้" ห้ามเว้นว่างเฉย ๆ**
//    เว้นว่าง = คนอ่านนึกว่าลูกค้าไม่ได้กรอก ซึ่งคนละเรื่องกับเราไม่ได้เก็บ (เจตนาเรื่องความเป็นส่วนตัว)
import ZortCardTitle from '@/components/zort/ZortCardTitle'
import { DETAIL_BTN_OFF, SHARE_LINK_Z } from '@/components/zort/headBtn'
import { IconShare } from '@/components/zort/ButtonIcons'
import { Suspense, useCallback, useEffect, useState } from 'react'
import { SALE_DETAIL_PAY_STATUS, SALE_DETAIL_TRANSFER_STATUS, zortWord } from '@/lib/zort-words'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { fmtMoney, ต้นเดือนย้อนหลังแบบZORT } from '@/lib/format'
import { เลื่อนวัน } from '@/lib/sale-link'
import { กำไรบรรทัด } from '@/lib/line-profit'
import { reconcileOrder } from '@/lib/order-money'
import SlipBox from '@/components/zort/SlipBox'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox from '@/components/ui/ErrorBox'
import { TH_NO, Pill, toneOfStatus, TH, THR, TD, TDR, TD_NO, ZORT_BLUE, thaiDate, RowMenu, PILL_ZORT_CLASS , ZORT_ICON_BG, ลูกศรลง, DETAIL_BTN } from '@/components/zort'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { useSkuImages, pickImage } from '@/lib/sku-images'
import { ชื่อคลังจากคำตอบ } from '@/lib/warehouse-names'
import ไอคอนZ from '@/components/zort/ZortIcon'

interface Order {
  id: string; source: string; number: string; channel: string
  status: string; amount: number; customer: string; order_date: string
  updated_at?: string
  /** ส่วนลดท้ายบิล (บาท) · ค่าส่ง (บาท) — ฝั่งท่อกำลังเพิ่มให้ (แจ้ง 14 ก.ย. 2569)
   *  📏 ฝั่งท่อยิงของจริง 14 ก.ย. 2569 17:38 น. แล้วพิสูจน์สูตรที่ coredb.mjs ใช้:
   *       ยอดหัวใบ = ผลรวมบรรทัด − bill_discount + ship_amount
   *     และพบว่าทั้ง 5 ใบที่มีส่วนต่าง มี bill_discount = 0 ทุกใบ
   *     ⇒ **ส่วนต่างที่เหลือคือค่าส่ง** (เช่น SO-202609022 ควรได้ ship_amount = 70)
   *  ⚠️ **จอยังไม่เขียนว่า "ค่าส่ง" จนกว่าตัวเลขจะลงตัวจริง** — ตอนนี้เป็นสมมติฐานที่ฝั่งท่อพิสูจน์
   *     จากสูตรในโค้ด ยังไม่ได้เห็นค่าจริงวิ่งผ่านจอ ⇒ เขียนจากสิ่งที่จอเห็นเท่านั้น
   *  🔴 `null` = แถวนั้นซิงก์ก่อนมีคอลัมน์ ⇒ "ไม่รู้" ห้ามตีเป็น 0 */
  bill_discount?: number | null
  ship_amount?: number | null
  /** voucheramount ของ ZORT (ท่อเพิ่ม 6 ธ.ค. · CEO ใบ 1206-004714) = ช่อง "รายได้จาก Platform" · มีเครื่องหมาย · null = ไม่รู้
   *  ⚠️ ไม่เข้าสูตรยอดหัวใบ (สุทธิ = บรรทัด − bill_discount + ship_amount) */
  voucher_amount?: number | null
  /** สถานะการชำระเงิน · ขนส่งที่ใช้ · เก็บเงินปลายทางไหม — ท่อ list=orders ส่งมาอยู่แล้ว */
  pay_status?: string | null
  ship_channel?: string | null
  ship_name?: string | null
  is_cod?: number | boolean | null
  /** 🔴 **สามช่องนี้ท่อส่งมาตลอด แต่จอเขียนว่า "คลังเงาไม่ได้เก็บไว้"** (เจอตอนกวาดของจริง 14 ก.ย. 2569)
   *  วัดจาก GET list=orders&limit=200&cancelled=1 เมื่อ 14 ก.ย. 2569 17:22 น. (เวลาไทย):
   *    tracking_no มีค่า 139/200 แถว · ship_name 151/200 · ship_date 146/200
   *  ⇒ จอบอกว่าไม่มีของที่มีอยู่จริง — คนตามพัสดุจะเชื่อว่าต้องไปหาที่ ZORT ทั้งที่อยู่ตรงหน้า
   *  ⚠️ วัดซ้ำได้ด้วยคำสั่งเดิม · เลขจะเปลี่ยนตามใบใหม่ที่ไหลเข้ามา ดูสัดส่วนไม่ใช่ตัวเลขเป๊ะ */
  tracking_no?: string | null
  ship_date?: string | null
  /** ผู้สร้างรายการ — ท่อส่ง `create_user` มาในใบอยู่แล้ว (ยิงดู 16 ต.ค. 2569: ใบ Lazada = `""`)
   *  `""` = ZORT ไม่มีชื่อผู้สร้าง (ZORT เองขึ้น `-`) · ไม่มีคีย์ = ท่อรุ่นเก่า ⇒ ไม่โชว์บรรทัด */
  create_user?: string | null
  /** ป้าย (Tag) ของใบ — ท่อ ?order= ส่งมา (ยิงดู 28 ธ.ค. 2569: ใบ Lazada ยกเลิก = "TaxInvoice") · ZORT โชว์เหนือหัว ข้อมูล/ลูกค้า */
  tag?: string | null
  /** คลังของใบ — ท่อส่งในเส้นรายใบ ?order= (เห็น NEW ในใบจริง 5 ธ.ค.) · ไม่มี = ไม่รู้ */
  warehouse_code?: string | null
}
interface Item {
  line: number; sku: string; name: string; qty: number; amount: number
  /** ส่วนลด **ต่อชิ้น** (บาท) — ฝั่งท่อกำลังเพิ่มให้ (แจ้ง 14 ก.ย. 2569)
   *  🔴 **ต่อชิ้น ไม่ใช่ต่อบรรทัด** ⇒ ต้องคูณ qty เองก่อนรวม (ฝั่งท่อกำชับ)
   *  🔴 `null` = แถวนั้นซิงก์มาก่อนมีคอลัมน์ ⇒ **"ไม่รู้" ห้ามตีเป็น 0**
   *     (0 คือคำกล่าวอ้างว่าไม่มีส่วนลด — ผิดคนละเรื่องกับยังไม่รู้)
   *  ⚠️ ไม่มีช่องนี้เลย = ท่อรุ่นก่อน ⇒ คนละเรื่องกับ null อีกที */
  discount?: number | null
  /** ต้นทุน **ต่อหน่วย** ที่ตรึงไว้ตอนขาย — ท่อเปิดให้อ่าน 5 ต.ค. 2569 (ใบ t_muu0gaih ข้อ 6)
   *  🔴 **ต่อหน่วย ไม่ใช่ต่อบรรทัด** ⇒ ต้นทุนบรรทัด = `unit_cost × qty`
   *     ลืมคูณ ⇒ กำไรเกินจริงทุกบรรทัดที่ qty > 1 **และดูเหมือนเลขปกติ**
   *  🔴 `null` = บรรทัดนี้ขายก่อนวันที่ระบบเริ่มตรึง ⇒ "ยังไม่รู้ต้นทุน" **ห้ามตีเป็น 0**
   *     (0 ⇒ กำไรกลายเป็น 100% ของราคาขาย และดูเหมือนตัวเลขจริงทุกประการ)
   *  ⚠️ ไม่มีช่องนี้เลย = ท่อรุ่นก่อน ⇒ คนละเรื่องกับ `null` อีกที
   *  ⇒ ตรรกะทั้งหมดอยู่ที่ `lib/line-profit.ts` (เทส 24 ข้อ · ปลูกบั๊กพิสูจน์แล้วสองข้อ) */
  unit_cost?: number | null
  /** ที่มาของเลขต้นทุน — `zort` | `ใบซื้อ` | `ตั้งไว้` | `null`
   *  🔴 **ห้ามโชว์ `unit_cost` โดยทิ้งช่องนี้** — เลขสองตัวหน้าตาเหมือนกันแต่เชื่อถือได้ไม่เท่ากัน */
  cost_source?: string | null
}

const VAT_RATE = 0.07

/** สถานะการชำระเงิน — คำมาจาก `lib/zort-words.ts` ที่เดียว
 *  🔴 **แผนที่เดิมของไฟล์นี้หลุดรอบกวาดแรก** (ฝั่งท่อจับได้ 15 ก.ย. 2569 · ใบ t_mu23dljn)
 *     เดิมเขียนเอง `{ Paid, Partial, Unpaid }` + `?? s` ⇒ ค่าที่ท่อส่งจริง
 *     **`Pending` · `Voided` · `Partial Payment` โชว์อังกฤษดิบในหน้ารายละเอียด**
 *     (รวมใบเงินค้าง z1/SO-202503029 ที่กำลังส่งถึงท่านประธาน — จอที่คนจะเปิดดูใบนั้นพอดี)
 *     และคำที่มีก็ผิดฝา: `Partial`/`Unpaid` ไม่ใช่ค่าที่ท่อส่งเลย · `ยังไม่ชำระ` ไม่ใช่คำของ ZORT
 *  📌 บทเรียน: กวาดรอบแรกผมหาจาก `STATUS_TH` (ชื่อที่ใช้ซ้ำ 5 ไฟล์) จึงไม่เจอไฟล์ที่ตั้งชื่อ `PAY_TH`
 *     ⇒ **กวาดคลาสนี้ต้องหาที่ "รูปแบบ" (`MAP[x] ?? x`) ไม่ใช่ที่ "ชื่อตัวแปร"** */
/* 🔴 **จอนี้ต้องใช้ชุดคำของ "จอรายละเอียด" ไม่ใช่ของตาราง** (อ่านจอ ZORT จริง 16 ก.ย. 2569)
   ตาราง `/Sell/list` เขียน "ยกเลิก" · จอรายละเอียด `/Sell/Details` เขียน **"ยกเลิกการชำระเงิน"**
   (กติกาของ ZORT: จอรายละเอียด/ตัวกรองใช้คำเต็ม · ตารางใช้คำย่อ) */
const payTh = (s?: string | null) =>
  !s ? 'ยังไม่ได้เก็บช่องนี้' : zortWord(SALE_DETAIL_PAY_STATUS, s).text
/** สถานะการโอนสินค้าของใบ — ช่อง `status` ของท่อ (คนละเรื่องกับสถานะการจัดส่งของขนส่ง) */
const transferTh = (s?: string | null) =>
  !s ? 'ยังไม่ได้เก็บช่องนี้' : zortWord(SALE_DETAIL_TRANSFER_STATUS, s).text

/* ไอคอนที่ใช้เฉพาะหน้านี้ — วาดเอง (ไม่ลอกลาย ZORT) · กุญแจที่ไม่อยู่ที่นี่ไปหา ZortIcon ตามเดิม
   31 ธ.ค. c4 แถว100 (ส้ม 8ec1f8fd · ภาพ s2340/z100): หัวการ์ดสินค้า ZORT เป็นกล่องลังมองตรง ของเราเป็นลูกบาศก์ */
const ไอคอนเฉพาะหน้า: Record<string, (size: number, color: string) => React.ReactNode> = {
  กล่องลัง: (size, color) => (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 9.5h15v10h-15zM6 4.5h12l1.5 5h-15zM12 4.5v5" />
    </svg>
  ),
}

function Card({ title, icon, children, className = '', หัวเยื้อง, หัวขึ้น, ชื่อขึ้น }: {
  title?: string; icon?: string; children: React.ReactNode; className?: string
  /** โหมดเหมือน ZORT: ระยะหัวการ์ดจากขอบซ้าย (px) — การ์ดข้อมูล/ลูกค้าของ ZORT หัวเยื้องเข้ามากกว่าการ์ดอื่น · ไม่ส่ง = 20 */
  หัวเยื้อง?: number
  /** โหมดเหมือน ZORT: ยกหัวการ์ดทั้งแถว / เฉพาะชื่อ ขึ้น (px) ไม่เปลี่ยนความสูงการ์ด — c11 30 ธ.ค. ภาพ ZORT v1610/z100 */
  หัวขึ้น?: number; ชื่อขึ้น?: number
}) {
  return (
    /* 📏 ZORT (วัด /Sell/Details 17 ต.ค. 2569): การ์ดพื้นขาว ไม่มีขอบ มุม 6 · หัวการ์ด Boon 14 น้ำหนัก 500 #868e96
       🔄 วัดซ้ำ 19 ต.ค. 2569 ทุกหัวการ์ด (ข้อมูล · ลูกค้า · สินค้า · ข้อมูลการจัดส่งสินค้า · การชำระเงิน): **Kanit 20 w500 #3e3e3e** ไม่มีเส้นใต้ เว้นล่าง 16
          ⇒ ค่าเดิมข้างบนผิด/เก่า · โหมดเหมือน ZORT ใช้ค่าที่วัดซ้ำ (นอกโหมดคงเดิม) */
    <div className={`bg-white rounded-md ${className}`}>
      {title && (เหมือนZORT ? (
        <div className="flex items-center gap-3 min-h-[52px] px-5 pt-5 mb-1" style={{ ...(หัวเยื้อง ? { paddingLeft: หัวเยื้อง } : {}), ...(หัวขึ้น ? { position: 'relative', top: -หัวขึ้น } : {}) }}>{/* 9 ธ.ค. ภาพคู่ 11:29: หัว→แถวแรก ZORT ชิดกว่า 12px */}
          {icon && <span aria-hidden className="w-[28px] h-[28px] rounded-full grid place-items-center text-[14px]" style={{ background: ZORT_ICON_BG }}>{/* 29 ธ.ค. t1 ภาพ z2812c/z100: วงหัวการ์ด ZORT 28 (เรา 32) */}{ไอคอนเฉพาะหน้า[icon]?.(17, '#4165ed') ?? <ไอคอนZ k={icon} size={17} color="#4165ed" />}</span>}
          <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0" style={ชื่อขึ้น ? { position: 'relative', top: -ชื่อขึ้น } : undefined}>{title}</h2>
        </div>
      ) : (
        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
          {icon && <span className="text-[14px]">{icon}</span>}
          <p className="text-[14px] font-medium text-[#868e96]">{title}</p>
        </div>
      ))}
      {children}
    </div>
  )
}

/** แถวป้ายชื่อฟิลด์ซ้าย–ค่าขวา แบบการ์ด "ข้อมูล"/"ลูกค้า" ของ ZORT */
/** โลโก้แพลตฟอร์มจากชื่อช่องทางที่ท่อส่งมา (เช่น "Lazada-gucut") · ไฟล์ชุดเดียวกับ MARKET_LOGO ใน components/zort · ไม่รู้จัก = null */
/** ช่องตัวเลขในตารางสินค้า — โหมด ZORT ใช้ Lato แบบตัวเลขในตาราง ZORT (เหมือนคอลัมน์มูลค่า /Quotation/list) */
const TDR_เลข = เหมือนZORT ? `${TDR} font-['Lato','Boon',sans-serif]` : TDR

function โลโก้ช่องทาง(ชื่อ: string): string | null {
  const n = ชื่อ.toLowerCase()
  if (n.includes('lazada')) return '/logos/lazada.png'
  if (n.includes('shopee')) return '/logos/shopee.png'
  if (n.includes('tiktok')) return '/logos/tiktok.png'
  return null
}

function Field({ label, value, muted }: { label: string; value: React.ReactNode; muted?: boolean }) {
  return (
    /* 📏 โหมดเหมือน ZORT: ป้าย 1/3 ค่า 2/3 ช่องในข้างละ 15 (DOM การ์ดข้อมูลของ ZORT 20 ต.ค. 2569 · ผังเดียวกับใบโอน) */
    /* 📏 แถวห่างกัน 31 แบบ ZORT (แถวสูง 23 · DOM ใบโอน + ภาพใบขาย 20 ต.ค. 2569) ⇒ py-1 */
    <div className={เหมือนZORT ? 'grid grid-cols-[1fr_2fr] py-1 pl-[15px] pr-[15px]' : 'flex gap-4 py-1.5'}>
      {/* 📏 ZORT ป้าย Boon 16 #868e96 · ค่า Boon 16 #3e3e3e */}
      <span className={เหมือนZORT ? "font-['Boon',sans-serif] text-[16px] leading-[23px] text-[#868e96] px-[15px]" : 'text-[16px] text-[#868e96] w-[150px] shrink-0'}>{label}</span>
      <span className={`text-[16px] ${เหมือนZORT ? "font-['Boon',sans-serif] leading-[23px] px-[15px]" : ''} ${muted ? 'text-gray-400 italic' : 'text-[#3e3e3e]'} break-words min-w-0`}>
        {value}
      </span>
    </div>
  )
}

/* 📐 โหมดเหมือน ZORT — วัด DOM /Sell/Details + /Buy/Details 19 ต.ค. 2569:
   กล่องขาว ขอบ 6 ช่องใน 20 · วงไอคอน 48 #d0daff ไอคอนน้ำเงิน #4165ed (ใช้สัญลักษณ์ของเราเอง ไม่ใช่ไอคอนของ ZORT)
   · ป้ายหัว Boon 14 w500 #868e96 · ค่าที่เป็นสถานะ = ป้ายใหญ่สูง 32 · ค่าที่ไม่ใช่สถานะ (ขนส่ง) = Kanit 20 #3e3e3e */
/* สัญลักษณ์ในวง: ไอคอนเส้นวาดเองจาก ZortIcon (รับกุญแจ 💳 📦 🚚 ตรง ๆ) */
function StatusCard({ icon, label, value, tone }: {
  icon: string; label: string; value: React.ReactNode; tone?: 'green' | 'orange' | 'red' | 'gray'
}) {
  const color = tone === 'green' ? 'text-emerald-600' : tone === 'orange' ? 'text-orange-500' : tone === 'red' ? 'text-red-600' : 'text-gray-800'
  if (เหมือนZORT) return (
    <div className="bg-white rounded-[6px] px-5 pt-[17px] pb-[19px] flex items-center gap-3">{/* 29 ธ.ค. t1 z2812c/z100: การ์ดสถานะ ZORT สูง 95 (เรา 96) */}{/* ภาพ ZORT 5 ธ.ค.: การ์ดสถานะสูง 93 */}
      <span aria-hidden className="w-12 h-12 ml-[7px] rounded-full grid place-items-center text-[22px] font-semibold shrink-0"
        style={{ background: ZORT_ICON_BG, color: ZORT_BLUE }}>{ไอคอนเฉพาะหน้า[icon]?.(24, 'currentColor') ?? <ไอคอนZ k={icon} size={24} />}</span>
      <div className="ml-auto text-right min-w-0">
        <p className="text-[14px] font-medium text-[#868e96]">{label}</p>
        <div className="mt-[5px]">{/* 31 ธ.ค. c14 แถว100 m2140/z100: ป้ายสถานะ ZORT ฟอนต์ Kanit (หมึกเท่ากันพอดี) ช่องใน 8 สูงกว่าเรา 1 */}{/* 29 ธ.ค. t1 z2812c/z100: วงไอคอน ZORT เยื้อง 27 (เรา 20) · ค่าสูงกว่าเรา 2 */}
          {tone && tone !== 'gray'
            ? <span className={`inline-block rounded-[24px] px-2 py-1 font-['Kanit',sans-serif] text-[16px] leading-6 ${PILL_ZORT_CLASS(tone)}`}>{value}</span>
            : <span className="font-['Kanit',sans-serif] text-[18px] text-[#3e3e3e] relative -top-[5px]">{value}</span>}{/* c11 30 ธ.ค. ภาพ ZORT v1610/z100: ชื่อขนส่งกว้าง 107 (เรา 118 ที่ 20px) ⇒ 18 · ตัวอักษร ZORT y307 (เรา 312) ⇒ ขึ้น 5 */}
        </div>
      </div>
    </div>
  )
  return (
    <div className="bg-white rounded-md p-5 flex items-center gap-3">
      <span className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center text-[16px] shrink-0">{icon}</span>
      <div className="ml-auto text-right min-w-0">
        <p className="text-[11.5px] text-gray-400">{label}</p>
        <p className={`text-[14px] font-bold truncate ${color}`}>{value}</p>
      </div>
    </div>
  )
}

function DetailInner() {
  const sp = useSearchParams()
  const id = sp.get('id') ?? ''
  const idx = Number(sp.get('i') ?? '-1')
  const imgOf = useSkuImages()

  const [order, setOrder] = useState<Order | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [nav, setNav] = useState<{ prev?: Order; next?: Order; total: number | null } | null>(null)
  /* 🏬 ชื่อคลังแทนรหัสดิบ (`NEW` ⇒ `โกดัง`) — ภาพ ZORT sd_z การ์ดโอน "คลัง/สาขา โกดัง" · ตัวแปลงเดียวกับ /Buy/Details
     อ่านไม่ได้ ⇒ คงรหัสเดิม (title บอกว่าเป็นรหัส) */
  const [ชื่อคลัง, setชื่อคลัง] = useState<{ names: Record<string, string>; อ่านไม่ได้: boolean } | null>(null)
  useEffect(() => {
    fetch('/api/web/core?list=warehouses').then((r) => r.json()).catch(() => null)
      .then((j) => setชื่อคลัง(ชื่อคลังจากคำตอบ(j)))
  }, [])
  const คลังของใบ = (c?: string | null) => (c && ชื่อคลัง && !ชื่อคลัง.อ่านไม่ได้ && ชื่อคลัง.names[c]) ? ชื่อคลัง.names[c] : (c || '—')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  /* 31 ธ.ค. c4 แถว100 (ส้ม 8ec1f8fd · ภาพ s2340/z100): เปิดใบตรง (ไม่มี i ใน URL) ZORT ก็ยังขึ้น "539 จาก 2,533 ‹ ›"
     = ลำดับในรายการขายชุดตั้งต้น (ย้อนหลัง 3 เดือนแบบ ZORT · รวมใบยกเลิก · ร้านของใบ · เรียงวันใหม่→เก่า)
     📏 ยิงท่อจริงผ่าน dev 1 ม.ค. 2570 00:1x: ช่วง 1 ก.ย.–31 ธ.ค. ใบนี้ลำดับ 538 จาก 2,532 (ZORT 539 จาก 2,533 ต่างหนึ่งใบตามรอบซิงก์)
     ⇒ คิดจากรายการจริง: ลำดับ = จำนวนใบหลังวันของใบ + ตำแหน่งในวันเดียวกัน · แล้วยืนยันด้วยการขอแถวที่ลำดับนั้นต้องเป็นใบนี้ (loadNav)
     ไม่อยู่ในช่วง/หาไม่เจอ/ท่อไม่บอกจำนวน ⇒ ไม่โชว์เลข (ไม่เดา) */
  const [ชุดตั้งต้น, setชุดตั้งต้น] = useState<{ i: number; qs: Record<string, string> } | null>(null)
  const ลำดับ = idx >= 0 ? idx : (ชุดตั้งต้น?.i ?? -1)
  const ตัวกรอง = useCallback((k: string): string | null => (idx >= 0 ? sp.get(k) : (ชุดตั้งต้น?.qs[k] ?? null)), [idx, sp, ชุดตั้งต้น])
  // ตัวกรองเดิมของรายการที่กดเข้ามา — ต้องส่งต่อ ไม่งั้นใบถัดไปจะเป็นคนละชุด (รวม store: รายการขายส่งร้านมาด้วย ขาดแล้วชุดรวมสองร้าน)
  const listQs = useCallback((extra: Record<string, string>) => {
    const qs = new URLSearchParams({ list: 'orders' })
    for (const k of ['from', 'to', 'channel', 'status', 'q', 'cancelled', 'store']) {
      const v = ตัวกรอง(k)
      if (v) qs.set(k, v)
    }
    for (const [k, v] of Object.entries(extra)) qs.set(k, v)
    return qs
  }, [ตัวกรอง])

  const load = useCallback(async () => {
    if (!id) { setError('ไม่ได้ระบุเลขใบ'); setLoading(false); return }
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/web/core?order=${encodeURIComponent(id)}`)
      const d = await res.json()
      if (!res.ok || d?.error) throw new Error(d?.error ?? `HTTP ${res.status}`)
      setOrder(d.order ?? null)
      setItems(Array.isArray(d.items) ? d.items : [])
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }, [id])

  // เพื่อนบ้านสามใบ (ก่อนหน้า/ปัจจุบัน/ถัดไป) จากรายการชุดเดียวกัน
  const loadNav = useCallback(async () => {
    if (ลำดับ < 0) return
    try {
      const off = Math.max(0, ลำดับ - 1)
      const res = await fetch(`/api/web/core?${listQs({ limit: '3', offset: String(off) })}`)
      const d = await res.json()
      const rows: Order[] = Array.isArray(d?.rows) ? d.rows : []
      const at = rows.findIndex((r) => r.id === id)
      // ลำดับที่คิดเองต้องยืนยันได้ว่าแถวตรงนั้นคือใบนี้ ไม่งั้นไม่โชว์เลข
      if (idx < 0 && rows[ลำดับ - off]?.id !== id) { setNav(null); return }
      setNav({
        prev: at > 0 ? rows[at - 1] : undefined,
        next: at >= 0 && at + 1 < rows.length ? rows[at + 1] : undefined,
        /* null = ท่อไม่ได้บอกจำนวนใบทั้งชุด ⇒ แถบเลื่อนใบต้องไม่เขียนว่า "จาก 0 ใบ" */
        total: typeof d?.total === 'number' ? d.total : null,
      })
    } catch {
      setNav(null) // เลื่อนใบไม่ได้ไม่ควรทำให้ทั้งหน้าพัง
    }
  }, [ลำดับ, idx, id, listQs])

  useEffect(() => { load() }, [load])
  useEffect(() => { loadNav() }, [loadNav])

  useEffect(() => {
    setชุดตั้งต้น(null)
    if (idx >= 0 || !order?.id || order.id !== id) return
    const วัน = String(order.order_date || '').slice(0, 10)
    const from = ต้นเดือนย้อนหลังแบบZORT(3)
    const to = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10) // วันไทยวันนี้ (สูตรเดียวกับรายการขาย)
    if (!from || !/^\d{4}-\d{2}-\d{2}$/.test(วัน) || วัน < from || วัน > to) return
    const qs: Record<string, string> = { from, to, cancelled: '1' }
    if (order.source === 'z1' || order.source === 'z2') qs.store = order.source
    let ยกเลิก = false
    const ถาม = (x: Record<string, string>) => fetch(`/api/web/core?${new URLSearchParams({ list: 'orders', ...qs, ...x })}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    ;(async () => {
      const วันถัดไป = เลื่อนวัน(วัน, 1)
      const หลัง = วันถัดไป <= to ? await ถาม({ from: วันถัดไป, limit: '1' }) : { total: 0 }
      const ในวัน = await ถาม({ from: วัน, to: วัน, limit: '200' })
      const แถว: { id?: string }[] = Array.isArray(ในวัน?.rows) ? ในวัน.rows : []
      const at = แถว.findIndex((r) => r.id === order.id)
      if (typeof หลัง?.total !== 'number' || at < 0) return
      if (!ยกเลิก) setชุดตั้งต้น({ i: หลัง.total + at, qs })
    })().catch(() => {})
    return () => { ยกเลิก = true }
  }, [idx, id, order?.id, order?.order_date, order?.source])

  /* 31 ธ.ค. c14 แถว100 (ส้ม 6357f107 · ภาพ m2150/z100): ป้าย "canceled" เหนือหัว ข้อมูล ของ ZORT = สถานะดิบของช่องทาง
     ท่อ ?order= ไม่ส่ง แต่แถวในรายการ (list=orders) มี integrationStatus จริง (วัด 31 ธ.ค.: Lazada ยกเลิก 3 ใบ = "canceled" ทุกใบ · Shopee = "CANCELLED")
     ⇒ ค้นใบนี้ด้วยเลขรายการ + วันของใบ แล้วใช้ค่าจากแถวที่ id ตรงกันเท่านั้น · หาไม่เจอ/ค่าว่าง ⇒ ไม่โชว์ป้าย (ไม่เดา) */
  const [สถานะช่องทาง, setสถานะช่องทาง] = useState<string | null>(null)
  useEffect(() => {
    setสถานะช่องทาง(null)
    if (!order?.number || !order.id) return
    const qs = new URLSearchParams({ list: 'orders', q: order.number, cancelled: '1', limit: '5' })
    const วัน = String(order.order_date || '').slice(0, 10)
    if (/^\d{4}-\d{2}-\d{2}$/.test(วัน)) { qs.set('from', วัน); qs.set('to', วัน) }
    let ยกเลิก = false
    fetch(`/api/web/core?${qs}`).then((r) => r.json()).then((d) => {
      const แถว = (Array.isArray(d?.rows) ? d.rows : []).find((r: { id?: string }) => r.id === order.id) as { integrationStatus?: string | null } | undefined
      const v = typeof แถว?.integrationStatus === 'string' ? แถว.integrationStatus.trim() : ''
      if (!ยกเลิก) setสถานะช่องทาง(v || null)
    }).catch(() => {})
    return () => { ยกเลิก = true }
  }, [order?.id, order?.number, order?.order_date])

  const backHref = (() => {
    const qs = new URLSearchParams()
    for (const k of ['from', 'to', 'channel', 'status', 'q', 'cancelled']) {
      const v = sp.get(k)
      if (v) qs.set(k, v)
    }
    const s = qs.toString()
    return s ? `/core/sales?${s}` : '/core/sales'
  })()

  const hrefFor = (o: Order, i: number) => {
    const qs = new URLSearchParams({ id: o.id, i: String(i) })
    for (const k of ['from', 'to', 'channel', 'status', 'q', 'cancelled', 'store']) {
      const v = ตัวกรอง(k)
      if (v) qs.set(k, v)
    }
    return `/core/sales/detail?${qs}`
  }

  const qty = items.reduce((s, it) => s + (Number(it.qty) || 0), 0)
  const total = Number(order?.amount) || 0
  /* 🔴 **ยอดบรรทัดสินค้ากับยอดใบมาคนละช่อง และบางใบไม่เท่ากัน** (เจอกับของจริง 14 ก.ย. 2569)
     ⚠️ **รอบแรกผมเขียนว่า "แทบทุกใบ" ซึ่งผิด** — เพราะสุ่มดูแค่ 4 ใบที่บังเอิญเป็นช่องทางเดียวกัน
        พอวัดจริงทั้งชุดถึงรู้ว่าเป็นส่วนน้อย · **ตัวอย่างไม่กี่ใบไม่ใช่การวัด**
     📏 วัดจริง **14 ก.ย. 2569 17:32 น. (เวลาไทย)**: ยอดบรรทัด ≠ ยอดใบ **5 จาก 60 ใบ (8%)**
        วิธีวัดซ้ำ: GET `list=orders&limit=60&cancelled=1` แล้วยิง `?order=<id>` ทีละใบ
        เทียบ `amount` กับผลรวม `items[].amount`
        (เลขนี้ตายเร็ว — ใบใหม่ไหลเข้าตลอด ดูสัดส่วนไม่ใช่ตัวเลขเป๊ะ)
       SO-202609022 บรรทัด 80 · ยอดใบ 150 (ต่าง 70)
       SO-202609021 บรรทัด 1,092 · ยอดใบ 1,244 (ต่าง 152)
       SO-202609020 บรรทัด 30 · ยอดใบ 107 (ต่าง 77)
       SO-202609019 บรรทัด 240 · ยอดใบ 332 (ต่าง 92)
       SO-202609018 บรรทัด 620 · ยอดใบ 739 (ต่าง 119)
     ⚠️ ในห้าใบนั้นเป็น COD 4 ใบ **ไม่ใช่ COD 1 ใบ** ⇒ ส่วนต่างไม่ได้เกิดเฉพาะใบ COD
        ⇒ ยิ่งเดาว่าเป็น "ค่าส่ง" ไม่ได้
     ⚠️ **ก้อนที่ท่อส่งมาไม่มีช่องค่าส่งหรือส่วนลดท้ายบิลเลย** (ยิง GET ?order=z1/SO-202609021
        ดูช่องทั้งหมดแล้ว: id source number channel status amount customer order_date
        tracking_no ship_channel ship_name ship_date is_cod pay_status updated_at)
     ⇒ เราจึง **บอกไม่ได้ว่าส่วนต่างคืออะไร** — แต่ต้องบอกว่ามีส่วนต่างอยู่
        เดิมจอวางตารางสินค้าที่รวมได้ 1,092 ไว้เหนือยอดใบ 1,244 เฉย ๆ พร้อมแถว "ส่วนลด —"
        ⇒ คนอ่านเชื่อว่าตารางอธิบายยอดใบครบแล้ว ซึ่งเป็นกฎข้อ 4 ของโปรเจกต์ที่ห้ามทำ
     📌 ZORT **มีช่องพวกนี้อยู่จริง** ในเอกสารชนิดอื่น (ใบเสนอราคา/ใบคืน ส่ง discountamount กับ
        shippingamount มาครบ) ⇒ ถ้าคลังเงาเก็บสองช่องนี้เพิ่ม ส่วนต่างจะอธิบายได้ทันที
        — แจ้งฝั่งท่อไว้แล้ว 14 ก.ย. 2569 */
  /* 🔑 **ตรรกะเรื่องเงินอยู่ที่ lib/order-money.ts ที่เดียว** — จอแค่เอามาแสดง
     ย้ายออกจากไฟล์นี้ 14 ก.ย. 2569 หลังจากเขียนสูตรผิด (ลบส่วนลดรายบรรทัดซ้ำ) แล้วขึ้น production
     เพราะฟังก์ชันใน .tsx **เรียกจากเทสไม่ได้** ⇒ ไม่มีอะไรคุมสูตรเงินเลย
     เทส: scripts/tests/order-money.test.mjs (ยึดตัวเลขจากใบจริง · พิสูจน์แล้วว่าจับบั๊กเดิมได้) */
  const money = reconcileOrder({
    lines: items,
    amount: total,
    billDiscount: order?.bill_discount,
    shipAmount: order?.ship_amount,
  })
  const { linesTotal, gap, lineDiscount, hasDiscountField, lineDiscountUnknown, leftover } = money
  const hasGap = items.length > 0 && Math.abs(gap) > 0.009
  const billDiscount = order?.bill_discount
  const shipAmount = order?.ship_amount
  const canExplain = money.state === 'ok' || money.state === 'mismatch'
  const explained = money.state === 'ok'
  // ⚠️ ยอดก่อนภาษีกับภาษีเป็น **ค่าคำนวณ** จากยอดรวม ไม่ใช่ค่าที่เก็บไว้
  //    ใช้กติกา "ราคารวมภาษีแล้ว" ตามที่ ZORT แสดงให้ร้านนี้ · เขียนกำกับใต้บล็อกเสมอ
  const net = total / (1 + VAT_RATE)
  const vat = total - net

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? 'md:pr-[39px]' : ''}`}>{/* 📏 29 ธ.ค. t1 ภาพ z2812c/z100: การ์ดทุกใบจบขวา 1394 (ห่างขอบ 45 = มีแถบเลื่อน 15) · ของเราจบ 1410 ⇒ ขวา 39 แบบ /Buy/Details */}
      {/* หัวจอ */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <Link href={backHref} className={`${เหมือนZORT ? "font-['Kanit',sans-serif] text-[14px]" : 'text-[12.5px]'} text-[#337ab7] hover:underline`}>{เหมือนZORT ? <><span aria-hidden className="inline-block mr-[6px]">‹</span>รายการขาย</> : '‹ รายการขาย'}</Link>{/* 31 ธ.ค. c14 แถว100 ภาพ m2140/z100: ZORT ‹ เยื้องขวา 4 · ตัวหนังสือเริ่มหลัง ‹ ห่าง ~10 */}
          <h1 className={`text-[30px] leading-[30px] font-medium text-[#3e3e3e] ${เหมือนZORT ? '-mt-[2px]' : 'mt-0.5'}`}>{/* 31 ธ.ค. c14 แถว100 m2140/z100: ชื่อจอ ZORT สูงกว่าเรา 4 · แนบไฟล์ข้างล่างคงที่ (mt +4) */}
            รายละเอียดรายการขาย
          </h1>
          {/* 28 ธ.ค. t1 ภาพ z2812c/z100: ใต้ชื่อจอ ZORT มีแค่ แนบไฟล์ (x235) ไม่มีป้ายสาขา ⇒ โหมด ZORT ซ่อนป้าย (สาขายังอยู่หลัง ⓘ ในการ์ดข้อมูล) */}
          {order && !เหมือนZORT && (
            <span className="inline-block mt-1 text-[11.5px] text-gray-500 border border-gray-300 rounded px-1.5 py-0.5">
              {/* 31 ธ.ค. c8 ตรวจหน้าผ่าน (คุณ1 อนุมัติ): เดิมค่าอื่นทั้งหมดกลายเป็นสาขา 1 = เดา ⇒ z1/z2 เท่านั้น อื่น "—" */}{order.source === 'z1' ? 'สาขา 1' : order.source === 'z2' ? 'สาขา 2' : <span title={`ท่อส่งที่มาเป็น "${order.source ?? ''}" — ไม่รู้ว่าสาขาไหน`}>—</span>}
            </span>
          )}
          {/* ZORT มีลิงก์ "แนบไฟล์" ใต้ชื่อจอ (อ่าน HTML 16 ต.ค. 2569 · openUpload) — แนบไฟล์ = เขียนกลับ ZORT ⇒ สีเทาพร้อมเหตุ */}
          {order && (
            <span aria-disabled="true" title="ยังทำไม่ได้ — แนบไฟล์เข้าใบใน ZORT = เขียนกลับ (จอนี้อ่านอย่างเดียว) · สลิปที่ลูกค้าส่งมาดูได้ในกล่องสลิปข้างล่าง"
              className={เหมือนZORT ? "inline-block mt-[12px] ml-[4px] font-['Kanit',sans-serif] text-[12px] text-[#868e96] cursor-not-allowed" : 'inline-block mt-1 ml-2 text-[12.5px] text-gray-300 cursor-not-allowed'}>📎 แนบไฟล์</span>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          {nav && ลำดับ >= 0 && (เหมือนZORT ? (
            /* โหมด ZORT (ภาพ s2340/z100): "539 จาก 2,533" Kanit 12 สีเทา #868e96 · ลูกศรเส้นบาง ไม่มีกรอบ ห่างกัน ~27 */
            <div className="flex items-center h-[24px] relative top-[4px] mr-[6px] font-['Kanit',sans-serif] text-[12px] text-[#868e96]" title={idx < 0 ? 'ลำดับในรายการขายชุดตั้งต้น (ย้อนหลัง 3 เดือน · รวมใบยกเลิก · ร้านของใบนี้ · ใหม่→เก่า)' : undefined}>
              <span className="tabular-nums">{(ลำดับ + 1).toLocaleString('en-US')} จาก {nav.total === null ? '?' : nav.total.toLocaleString('en-US')}</span>
              {[nav.prev ? { o: nav.prev, i: ลำดับ - 1 } : null, nav.next ? { o: nav.next, i: ลำดับ + 1 } : null].map((ไป, n) => {
                const ลูกศร = <svg aria-hidden width="9" height="12" viewBox="0 0 9 12" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"><path d={n === 0 ? 'M7 1L1.5 6 7 11' : 'M2 1l5.5 5L2 11'} /></svg>
                const ชั้น = `${n === 0 ? 'ml-[10px]' : 'ml-[21px]'} w-[12px] h-[24px] grid place-items-center`
                return ไป
                  ? <Link key={n} href={hrefFor(ไป.o, ไป.i)} aria-label={n === 0 ? 'ใบก่อนหน้า' : 'ใบถัดไป'} className={`${ชั้น} hover:text-[#3e3e3e]`}>{ลูกศร}</Link>
                  : <span key={n} aria-disabled="true" title={n === 0 ? 'ไม่มีใบก่อนหน้าในชุดนี้' : 'ไม่มีใบถัดไปในชุดนี้'} className={`${ชั้น} opacity-40`}>{ลูกศร}</span>
              })}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[12.5px] text-gray-500">
              {/* ไม่รู้จำนวนทั้งชุด ⇒ เขียน "?" ไม่ใช่ 0 (0 แปลว่าไม่มีใบเลย ซึ่งขัดกับการที่เราเปิดใบอยู่) */}
              <span>{(ลำดับ + 1).toLocaleString('th-TH')}/{nav.total === null ? '?' : nav.total.toLocaleString('th-TH')}</span>
              {nav.prev
                ? <Link href={hrefFor(nav.prev, ลำดับ - 1)} className="w-7 h-7 rounded border border-gray-300 flex items-center justify-center hover:bg-gray-50">‹</Link>
                : <span className="w-7 h-7 rounded border border-gray-200 flex items-center justify-center text-gray-300">‹</span>}
              {nav.next
                ? <Link href={hrefFor(nav.next, ลำดับ + 1)} className="w-7 h-7 rounded border border-gray-300 flex items-center justify-center hover:bg-gray-50">›</Link>
                : <span className="w-7 h-7 rounded border border-gray-200 flex items-center justify-center text-gray-300">›</span>}
            </div>
          ))}
          {/* ZORT มี "Share Link" ใต้ตัวเลื่อนใบ (openPublicLink · ลิงก์สาธารณะของ ZORT) — ท่อยังไม่ส่ง sharelink ⇒ สีเทาพร้อมเหตุ */}
          {/* 31 ธ.ค. c14 แถว100 ภาพ m2140/z100: ZORT มีแถว "ลำดับ จาก ทั้งหมด ‹ ›" เหนือ Share Link เสมอ · ของเราไม่รู้ลำดับเมื่อเปิดใบตรง (ไม่มี i ใน URL) ⇒ ไม่ใส่เลข เว้นที่ไว้ให้ Share Link อยู่ตำแหน่งเดียวกับ ZORT */}
          {เหมือนZORT && order && !(nav && ลำดับ >= 0) && <div aria-hidden className="h-[24px]" />}
          {order && (เหมือนZORT
            /* โหมด ZORT: ลิงก์เทาแบบหน้ารายละเอียดสินค้า/ชุด (SHARE_LINK_Z) · ทำงานจริง = คัดลอกลิงก์หน้านี้ (ลิงก์สาธารณะของ ZORT ท่อยังไม่ส่ง sharelink) */
            ? <button type="button" onClick={() => { navigator.clipboard?.writeText(window.location.href).catch(() => {}) }}
                className={`${SHARE_LINK_Z} relative right-[6px]`} title="คัดลอกลิงก์หน้านี้ (ลิงก์สาธารณะแบบ ZORT ท่อยังไม่ส่ง sharelink)"><IconShare />Share Link</button>
            : <span aria-disabled="true" title="ยังทำไม่ได้ — ลิงก์สาธารณะของใบ (sharelink) ท่อยังไม่ส่งมา · ขอไว้ในรายชื่อช่องที่จอรอแล้ว"
                className="text-[12.5px] text-gray-300 cursor-not-allowed">🔗 Share Link</span>
          )}
        </div>
      </div>

      {/* 🧰 แถบปุ่มใต้ชื่อจอ — ลอกจาก ZORT /Sell/Details (อ่านปุ่ม+พิกัด+เมนูจาก HTML 16 ต.ค. 2569 · ไม่ได้กด)
          ลำดับ ZORT: คำสั่ง ▾ · พิมพ์เอกสาร ▾ · บริการส่งสินค้า · ส่ง SMS ให้ลูกค้า ▾ · ช่องทาง · Accounting ▾ · (ขวา) ดูกิจกรรมของรายการ
          🔑 ของที่เราทำได้จริงกดได้ · ของที่ต้องเขียนกลับ ZORT เป็นสีเทาพร้อมเหตุ (คนย้ายมาจาก ZORT จะมองหาคำเหล่านี้)
          ⚠️ เมนู "คำสั่ง" อ่านจากใบสถานะรอโอน — ใบสถานะอื่น ZORT อาจมีรายการต่างจากนี้ (ยังไม่ได้อ่านเทียบ) */}
      {order && (
        <div className={`flex flex-wrap items-center gap-2 mb-4 ${เหมือนZORT ? 'mt-[29px]' : ''}`} /* 📐 โหมดเหมือน ZORT: แถบปุ่มที่ y=194 เท่า ZORT (วัด DOM 19 ต.ค. 2569 · margin ยุบรวมกับ mb หัวจอ ⇒ ใส่ระยะเต็ม) */>
          <RowMenu label="คำสั่ง" items={[
            { label: 'แพ็คสินค้า', onClick: () => { window.location.href = `/core/packing/details?id=${encodeURIComponent(id)}` } }, /* ส่งเลขใบไปจอใบแพ็ค เหมือน ⋮ ในรายการขาย */
            ...([
              ['รับคืนสินค้าเข้า', 'ยังทำไม่ได้ — สร้างใบรับคืนต้องเขียนกลับ ZORT (จอนี้อ่านอย่างเดียว)'],
              ['คัดลอก', 'ยังทำไม่ได้ — สร้างใบขายใหม่ใน ZORT = เขียนกลับ (จอนี้อ่านอย่างเดียว)'],
              ['รอส่งสินค้า', 'ยังทำไม่ได้ — เปลี่ยนสถานะใบต้องเขียนกลับ ZORT'],
              ['เพิ่ม Tag', 'ยังทำไม่ได้ — ต้องเขียนกลับ ZORT (จอนี้อ่านอย่างเดียว)'],
              ['ซ่อน', 'ยังทำไม่ได้ — ซ่อนใบต้องเขียนกลับ ZORT · และกระจกไม่ได้เก็บธงซ่อนของ ZORT'],
              ['ยกเลิกรายการ', 'ยังทำไม่ได้ — ยกเลิกใบต้องทำใน ZORT (เลขที่ใบหายจากระบบบัญชี ย้อนไม่ได้)'],
              ['ยกเลิกรายการส่งสินค้า', 'ยังทำไม่ได้ — ต้องทำใน ZORT'],
              ['ลบรายการ', 'ยังทำไม่ได้ — ลบใบต้องทำใน ZORT (ย้อนไม่ได้)'],
            ] as const).map(([label, disabled]) => ({ label, disabled })),
          ].flatMap((it) => it.label === 'คัดลอก'
            /* แก้ไข (ลำดับตาม ZORT ต่อจาก คัดลอก) · 31 ธ.ค. ตรวจ1: ให้เหมือน ⋮ ในรายการขาย = เทาพร้อมเหตุ (หน้าแก้ไขล็อกทุกช่อง กดไปก็แก้ไม่ได้) */
            ? [it, { label: 'แก้ไข', disabled: 'ยังทำไม่ได้ — แก้ใบต้องเขียนกลับ ZORT (จอนี้อ่านอย่างเดียว)' }]
            : [it])} />
          {/* 🖨 ZORT: พิมพ์เอกสาร · พิมพ์ใบจ่าหน้าจดหมาย/กล่อง · พิมพ์ฉลากจัดส่ง · พิมพ์เอกสาร + จัดเก็บ
              ของเรา "พิมพ์เอกสาร" แตกเป็นเอกสารสามชนิดที่หน้าพิมพ์ทำได้จริง (หน้าเดียวกับเมนู ⋮ ของจอรายการ) */}
          <RowMenu label="🖨 พิมพ์เอกสาร" items={[
            ...([['pick', 'พิมพ์ใบจัดเตรียมสินค้า'], ['delivery', 'พิมพ์ใบส่งสินค้า'], ['shipconfirm', 'พิมพ์ใบยืนยันการจัดส่ง']] as const)
              .map(([doc, label]) => ({
                label,
                onClick: () => { window.open(`/core/sales/print?${doc === 'pick' ? '' : `doc=${doc}&`}ids=${encodeURIComponent(id)}`, '_blank', 'noopener') },
              })),
            ...([
              ['พิมพ์ใบจ่าหน้าจดหมาย/กล่อง', 'ยังทำไม่ได้ — ต้องใช้ที่อยู่เต็มของลูกค้า ซึ่งเราไม่ได้เก็บ (รอตัดสินเรื่องข้อมูลส่วนบุคคล)'],
              ['พิมพ์ฉลากจัดส่ง', 'ยังทำไม่ได้ — ต้องใช้ที่อยู่เต็มของลูกค้า ซึ่งเราไม่ได้เก็บ (รอตัดสินเรื่องข้อมูลส่วนบุคคล)'],
              ['พิมพ์เอกสาร + จัดเก็บ', 'ยังทำไม่ได้ — จัดเก็บไฟล์ไว้ในระบบไฟล์ของ ZORT = เขียนกลับ'],
            ] as const).map(([label, disabled]) => ({ label, disabled })),
          ]} />
          {/* 28 ธ.ค. t1 ภาพ z2812c/z100 (ใบ Lazada ถูกยกเลิก): แถวปุ่ม ZORT มี 4 ปุ่ม คำสั่ง · พิมพ์เอกสาร · ส่ง SMS ให้ลูกค้า · ดูกิจกรรมของรายการ
              ⇒ ใบที่ถูกยกเลิก โหมด ZORT ไม่โชว์ บริการส่งสินค้า · ปุ่มช่องทาง · Accounting (ใบสถานะอื่นคงเดิม) */}
          {!(เหมือนZORT && order.status === 'Voided') && <span aria-disabled="true" title="ยังทำไม่ได้ — ZORT เปิดหน้าจองขนส่ง (มีค่าใช้จ่ายจริง) · ของเราจองผ่าน L Shipping Point ของ ZORT"
            className={DETAIL_BTN_OFF}>บริการส่งสินค้า</span>}
          {/* 31 ธ.ค. c14 แถว100 (ส้ม f85a2dd3 แนวเดียวกับปุ่ม ลบ แถว 92): โหมด ZORT ปุ่มสีปกติแบบ ZORT แต่กดแล้วขึ้นแค่ข้อความบอกเหตุ
              ไม่ยิงอะไร ไม่ส่ง SMS ไม่เปิดหน้าใหม่ · โหมดเดิมคงปุ่มเทา */}
          {เหมือนZORT ? (
            <button type="button" title="ยังใช้ไม่ได้ในระบบเรา — SMS ส่งจากระบบของ ZORT (คิดเงินตามข้อความ)"
              onClick={() => window.alert('ส่ง SMS ให้ลูกค้า ยังใช้ไม่ได้ในระบบเรา\nSMS ส่งจากระบบของ ZORT (คิดเงินตามข้อความ) — ต้องทำใน ZORT')}
              className={DETAIL_BTN}>ส่ง SMS ให้ลูกค้า<ลูกศรลง /></button>
          ) : (
          <span aria-disabled="true" title="ยังทำไม่ได้ — SMS ส่งจากระบบของ ZORT (คิดเงินตามข้อความ) · จอนี้อ่านอย่างเดียว"
            className={DETAIL_BTN_OFF}>ส่ง SMS ให้ลูกค้า<ลูกศรลง /></span>
          )}
          {order.channel && !(เหมือนZORT && order.status === 'Voided') && (
            <span className="text-[12.5px] text-gray-700 bg-white border border-gray-300 rounded px-3 py-1.5">{order.channel}</span>
          )}
          {!(เหมือนZORT && order.status === 'Voided') && <span aria-disabled="true" title="ยังทำไม่ได้ — ส่งเอกสารเข้า PEAK รายใบ ของเรายังไม่มีทาง (รอตัดสินคู่กับแผนเลิกใช้ ZORT)"
            className={DETAIL_BTN_OFF}>Accounting<ลูกศรลง /></span>}
          {เหมือนZORT ? (/* 31 ธ.ค. c14 แถว100: แนวเดียวกับ ส่ง SMS ข้างบน · ZORT ติดกับปุ่มอื่น ไม่ชิดขวา (ภาพ 20 ต.ค. 2569) */
            <button type="button" title="ยังใช้ไม่ได้ในระบบเรา — ประวัติการแก้ใบเก็บอยู่ที่ ZORT (/User/activitylog) กระจกไม่ได้เก็บ"
              onClick={() => window.alert('ดูกิจกรรมของรายการ ยังใช้ไม่ได้ในระบบเรา\nประวัติการแก้ใบเก็บอยู่ที่ ZORT — ต้องดูใน ZORT')}
              className={DETAIL_BTN}>ดูกิจกรรมของรายการ</button>
          ) : (
          <span aria-disabled="true" title="ยังทำไม่ได้ — ประวัติการแก้ใบเก็บอยู่ที่ ZORT (/User/activitylog) กระจกไม่ได้เก็บ"
            className={`ml-auto ${DETAIL_BTN_OFF}`}>ดูกิจกรรมของรายการ</span>
          )}
        </div>
      )}

      {error && <ErrorBox title="เปิดใบนี้ไม่ได้">{error}</ErrorBox>}
      {loading && !order && <LoadingState />}

      {order && (
        <div className={เหมือนZORT ? "space-y-[30px]" : "space-y-4"}>{/* ภาพ ZORT /Sell/Details 5 ธ.ค.: การ์ดห่างกัน 30 */}
          {/* การ์ดสถานะ 3 ใบ — **ลอกจาก `zort-ui/04-รายละเอียดใบขาย.jpg`**
              ZORT ใช้สามใบนี้ตอบคำถามที่คนเปิดใบขายอยากรู้จริง ๆ:
                **เงินมาหรือยัง · ของออกหรือยัง · ส่งกับใคร**
              🔴 ของเดิมเป็น สถานะรายการ · ช่องทางการขาย · ที่มาของข้อมูล
                 ⇒ สองใบหลังซ้ำกับกล่อง "ข้อมูล" ที่อยู่ใต้ลงมาไม่ถึงจอ
                    และไม่มีใบไหนตอบว่า "เงินมาหรือยัง" ซึ่งเป็นคำถามแรกของคนเปิดใบขาย */}
          {/* 📏 โหมดเหมือน ZORT: การ์ดสถานะต่ำกว่าแถวปุ่ม 30 (ของเรา 20 · ภาพ 20 ต.ค. 2569) ⇒ ช่องบน 8 แบบ padding (margin ยุบ) */}
          <div className={`grid grid-cols-1 md:grid-cols-3 ${เหมือนZORT ? 'gap-[30px] pt-2' : 'gap-4'}`}>
            <StatusCard
              icon="💳" label="สถานะการชำระเงิน"
              value={payTh(order.pay_status)}
              tone={order.pay_status === 'Paid' ? 'green' : order.pay_status ? (toneOfStatus(payTh(order.pay_status)) === 'red' ? 'red' : 'orange') : 'gray'}
            />
            {/* 🔴 **แก้ทั้งป้ายและค่า 16 ก.ย. 2569 — เดิมทั้งสองอย่างไม่ตรงกับ ZORT**
                ① ป้าย: ไปกดอ่านจอ ZORT จริงแล้ว การ์ดใบกลางของเขาชื่อ **"สถานะการโอนสินค้า"**
                   (ไม่ใช่ "สถานะการจัดส่ง") และค่าที่เห็นจริงคือ **"รอโอนสินค้า" · "ถูกยกเลิก"**
                   ⇒ นี่คือช่อง `status` ของใบ **ซึ่งท่อส่งมาให้อยู่แล้ว** ⇒ โชว์ได้เลย
                ② เดิมการ์ดนี้เขียน "ยังไม่ได้เก็บช่องนี้" ตายตัว ทั้งที่
                   · ของที่ ZORT โชว์ตรงนี้ = สถานะการโอน ซึ่งเรามี
                   · และสถานะการจัดส่งของขนส่ง (`shipStatus`) **กระจกเก็บแล้ว** — เห็นในเส้น `list=orders`
                     (ยิงตรวจ 16 ก.ย. 2569: `shipStatus: "รอยืนยัน"` · `shipStatusGroup` · `shipStatusKnown`)
                     แต่ **เส้นรายใบ `?order=` ยังไม่ส่งมา** ⇒ ขอฝั่งท่อไว้แล้ว
                ⇒ คำเดิม "ยังไม่ได้เก็บช่องนี้" เป็นเท็จสองชั้น (ทั้งของที่ ZORT โชว์ และของที่เรามี) */}
            <StatusCard
              icon={เหมือนZORT ? 'กล่องลัง' : '📦'} label="สถานะการโอนสินค้า"
              value={transferTh(order.status)}
              tone={order.status === 'Success' ? 'green' : order.status ? (toneOfStatus(transferTh(order.status)) === 'red' ? 'red' : 'orange') : 'gray'}
            />
            <StatusCard
              icon="🚚" label="การจัดส่งสินค้า"
              /* 🔴 **ห้าม fallback ไป `ship_name`** — ช่องนั้นคือ **ชื่อผู้รับ** ไม่ใช่ชื่อขนส่ง
                 (พิสูจน์ 16 ก.ย. 2569: ยิง `list=orders` 8 ใบ — `ship_channel` ว่างทั้ง 8
                  และ `ship_name` ตรงกับชื่อลูกค้า · จอนี้บรรทัดล่างก็ใช้ ship_name เป็น "ชื่อผู้รับ")
                 ⇒ เดิมการ์ด "การจัดส่งสินค้า" โชว์ **ชื่อคน** ในช่องที่ควรเป็นชื่อขนส่ง
                    ZORT โชว์ "Flash Express(COD)" ⇒ ของเราต้องขึ้นชื่อขนส่งหรือบอกว่ายังไม่ระบุ
                 ⚠️ และเอาชื่อลูกค้าไปวางในช่องขนส่ง = ข้อมูลส่วนตัวไปโผล่ผิดที่ด้วย */
              value={[order.ship_channel || 'ยังไม่ระบุขนส่ง',
                (order.is_cod === 1 || order.is_cod === true) ? '(COD)' : ''].filter(Boolean).join(' ')}
            />
          </div>

          {/* การ์ดคู่: ข้อมูล / ลูกค้า
              📐 โหมดเหมือน ZORT (วัด 19 ต.ค. 2569): ZORT เป็น **การ์ดเดียว** กว้างเต็ม ข้อมูลซ้าย ลูกค้าขวา ⇒ พื้นขาวที่กล่องนอก · ไม่มีช่องคั่น */}
          <div className={`grid grid-cols-1 md:grid-cols-2 ${เหมือนZORT ? `gap-0 bg-white rounded-[6px] ${(order.tag || สถานะช่องทาง) ? 'pt-[28px] pb-[16px]' : 'pt-[33px] pb-2'} min-h-[246px] !mt-[32px]` : 'gap-4'}`}>
            {/* 28 ธ.ค. t1 ภาพ z2812c/z100: แถวป้าย (Tag) ของใบอยู่เหนือหัว ข้อมูล/ลูกค้า ตัวอักษร y412–424 · หัว y442 · การ์ดสูง 320
                โชว์เฉพาะป้ายที่ท่อส่งมาจริง (order.tag) · ป้ายสถานะช่องทางของ ZORT (เช่น canceled) ท่อเส้น ?order= ไม่ส่ง ⇒ 31 ธ.ค. c14 อ่านจาก integrationStatus ของแถวในรายการแทน (ดู สถานะช่องทาง) */}
            {เหมือนZORT && (order.tag || สถานะช่องทาง) && (
              <div className={`md:col-span-2 h-[13px] leading-[13px] flex gap-[24px] ${สถานะช่องทาง ? 'pl-[28px]' : 'pl-[120px]'} -mb-[7px] relative z-[1] text-[12px] text-[#4165ed]`}>{/* 31 ธ.ค. c14 m2150/z100: ป้าย canceled เริ่ม x259 ก่อน TaxInvoice x351 ห่าง 24 · ไม่มีกากบาท ⇒ มีสถานะช่องทาง เลื่อนแถวซ้าย 92 */}
                {สถานะช่องทาง && (
                  <span className="inline-flex items-center gap-[5px]" title="สถานะดิบจากช่องทาง (integrationStatus จากรายการขาย)"><svg aria-hidden width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1.5 8.5V2.5a1 1 0 0 1 1-1h6l6 6-7 7z" /><circle cx="5" cy="5" r="1.2" /></svg>{สถานะช่องทาง}</span>
                )}
                {order.tag && <>{/* 29 ธ.ค. c3 แถว100 ภาพ c3n/z100: ป้ายของ ZORT เริ่ม x258 (ป้าย canceled ของช่องทางมาก่อน — ท่อไม่ส่ง ไม่ใส่) ป้าย TaxInvoice x350 · ตัวอักษรต่ำกว่าเรา 4 หัว ข้อมูล สูงกว่าเรา 3 ⇒ pt+4 · -mb 7 · pb+3 ให้การ์ดสูงเท่าเดิม · กากบาทหลังป้าย = ปุ่มเอาป้ายออกของ ZORT (เขียนเข้า ZORT จอนี้ทำไม่ได้ ⇒ ปุ่มปิด) */}
                {String(order.tag).split(',').map((t) => t.trim()).filter(Boolean).map((t) => (
                  <span key={t} className="inline-flex items-center gap-[5px]"><svg aria-hidden width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1.5 8.5V2.5a1 1 0 0 1 1-1h6l6 6-7 7z" /><circle cx="5" cy="5" r="1.2" /></svg>{t}<button type="button" disabled aria-label={`เอาป้าย ${t} ออก`} title="เขียนเข้า ZORT — จอนี้ทำไม่ได้" className="ml-[3px] text-[13px] leading-[13px] cursor-not-allowed">×</button></span>
                ))}</>}
              </div>
            )}
            {/* 20 ธ.ค. c3 ผังก่อนข้อมูล: ZORT sd_z มีแถวป้ายเหนือหัว ข้อมูล/ลูกค้า (ป้ายของ ZORT ไม่ใช้) ⇒ หัวลง 25 (ZORT หัว y445 · เรา 420) · เว้นที่ว่างไว้ ไม่ใส่ป้ายเดา */}
            {/* 📏 หัว ข้อมูล/ลูกค้า: ZORT วงไอคอนห่างขอบการ์ด 54 / 553 · ของเรา 20 / 533 (DOM+ภาพ /Sell/Details 21 ต.ค. 2569) */}
            <Card title="ข้อมูล" icon={เหมือนZORT ? '📋' : '📄'} หัวเยื้อง={54}>
              <div className={เหมือนZORT ? 'px-5 pt-[11px] pb-3' : 'px-4 py-3'}>{/* 29 ธ.ค. t1 z2812c/z100: แถวแรก ZORT สูงกว่าเรา 5 ทั้งสองคอลัมน์ */}
                {/* 📏 ZORT /Sell/Details: เลขรายการเป็นตัวหนังสือปกติ #3e3e3e (ภาพ 21 ต.ค. 2569) — สีน้ำเงินหนาของเราดูเป็นลิงก์ทั้งที่กดไม่ได้ */}
                <Field label="รายการ" value={เหมือนZORT ? order.number : <span className="text-blue-600 font-medium">{order.number}</span>} />
                {/* 📐 คำของ ZORT `/Sell/Details` (อ่าน 16 ต.ค. 2569): ประเภทรายการ = **ขายสินค้าออก** (เดิมเราเขียน "รายการขาย") */}
                <Field label="ประเภทรายการ" value="ขายสินค้าออก" />
                {/* 🗓️ เดิมโชว์ค่าดิบปี ค.ศ. — ทั้งร้านอ่าน พ.ศ. · thaiDate จะแปลงโซนเวลาให้เฉพาะค่าที่บอกโซนมา
                    (ค่าที่เป็นวันที่เปล่า ๆ อ่านตรง ๆ ไม่คิดโซน ไม่งั้นวันเลื่อน) · เก็บค่าดิบใน tooltip */}
                <Field label="วันที่" value={order.order_date
                  ? <span title={`ค่าที่ท่อส่งมา: ${order.order_date}`}>{thaiDate(order.order_date, เหมือนZORT ? 'เต็ม' : 'ย่อ')}</span>
                  : '—'} />
                <Field label="ช่องทางการขาย" value={order.channel ? (เหมือนZORT && โลโก้ช่องทาง(order.channel)
                  ? <span className="inline-flex items-center gap-[8px] text-[14px] text-[#868e96]">{/* 29 ธ.ค. ส้ม แถว100 (ชื่อช่องทาง ZORT 14px สีเทา · การ์ดสินค้า วงหัว ZORT x277 เรา 274 ⇒ หัวเยื้อง 23) (ภาพ ZORT c3n/z100): หน้าชื่อช่องทางมีโลโก้แพลตฟอร์ม 15px · ใช้ไฟล์โลโก้เดิมใน /logos (ชุดเดียวกับคอลัมน์ Marketplace) เลือกจากชื่อช่องทางที่ท่อส่งมา ไม่มีโลโก้ = ตัวหนังสืออย่างเดียว */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={โลโก้ช่องทาง(order.channel) as string} alt="" aria-hidden className="w-[15px] h-[15px] rounded-full object-contain shrink-0" />{order.channel}</span>
                  : order.channel) : '—'} />
                {/* ZORT มีบรรทัด ผู้สร้างรายการ ต่อจากช่องทาง — ไม่มีชื่อ ZORT ขึ้น `-` เราขึ้นแบบเดียวกัน */}
                {'create_user' in order && !เหมือนZORT && (
                  <Field label="ผู้สร้างรายการ" value={order.create_user || '-'} />
                )}
                {/* 🔵 ZORT ไม่มีช่องนี้ — เราเพิ่มเอง เพราะร้านมี ZORT สองบัญชี ต้องรู้ว่าใบนี้มาจากร้านไหน
                    ย้ายลงมาจากการ์ดบนสุด เพื่อเอาที่ว่างให้การ์ดที่ ZORT ใช้จริง */}
                {/* โหมด ZORT: อยู่หลัง ⓘ (สาขามีป้ายใต้หัวจออยู่แล้ว) */}
                <div className={เหมือนZORT ? 'zort-note' : undefined}><Field label="ที่มาของข้อมูล +เรา"
                  value={order.source === 'z1' ? 'ZORT สาขา 1' : order.source === 'z2' ? 'ZORT สาขา 2' : <span title={`ท่อส่งที่มาเป็น "${order.source ?? ''}" — ไม่รู้ว่าสาขาไหน`}>—</span>} /></div>
              </div>
            </Card>
            <Card title="ลูกค้า" icon="👤" หัวเยื้อง={เหมือนZORT ? 48 : 40}>{/* 29 ธ.ค. t1 z2812c/z100: วงหัว ลูกค้า ZORT x861 (เรา 853) */}
              {/* 📏 ZORT /Sell/Details ป้ายคอลัมน์ขวาเริ่ม x529 ของการ์ด 998 · ของเรา x548 ⇒ ช่องในซ้ายลด 15 (DOM 21 ต.ค. 2569) */}
              <div className={เหมือนZORT ? 'pl-[15px] pr-[25px] pt-[11px] pb-[8px]' : 'px-4 py-3'}>{/* 29 ธ.ค. t1 z2812c/z100 (การ์ดกว้างเท่า ZORT แล้ว): ป้ายคอลัมน์ขวา ZORT x858 · ค่า x1032 */}
                {/* 📐 โหมดเหมือน ZORT: ผู้สร้างรายการ อยู่บรรทัดแรกของการ์ดลูกค้า (ภาพ /Sell/Details 20 ต.ค. 2569) */}
                {'create_user' in order && เหมือนZORT && (
                  <Field label="ผู้สร้างรายการ" value={order.create_user || '-'} />
                )}
                {เหมือนZORT ? <div className="pb-[9px]"><Field label="ชื่อลูกค้า" value={order.customer ? (!order.customer.includes('*') ? <Link href={`/core/customers/detail?name=${encodeURIComponent(order.customer)}`} className="text-[#337ab7] hover:underline">{order.customer}</Link> : order.customer) : '—'} /></div> : <Field label="ชื่อลูกค้า" value={order.customer || '—'} />}{/* 29 ธ.ค. t1 z2812c/z100: แถวชื่อลูกค้า ZORT สูงกว่าแถวอื่น 9 (แถวถัดไปห่าง 40 ไม่ใช่ 31) */}
                {/* คำของ ZORT /Sell/Details: เบอร์โทรศัพท์ลูกค้า */}
                <Field label={เหมือนZORT ? 'เบอร์โทรศัพท์ลูกค้า' : 'เบอร์โทรศัพท์'} value="คลังเงาไม่ได้เก็บไว้" muted />
                {/* 20 ธ.ค. c3 ผังก่อนข้อมูล: ZORT sd_z การ์ดลูกค้ามีแถว อีเมลลูกค้า (ใต้เบอร์) และ เลขประจำตัวผู้เสียภาษี (ใต้ที่อยู่) · คลังเงาไม่ได้เก็บ ⇒ เขียนว่าไม่ได้เก็บ ไม่เดา · การ์ด ZORT สูง 366 ของเรา 246 */}
                {เหมือนZORT && <Field label="อีเมลลูกค้า" value="คลังเงาไม่ได้เก็บไว้" muted />}
                <Field label="ที่อยู่ลูกค้า" value="คลังเงาไม่ได้เก็บไว้" muted />
                {เหมือนZORT && <Field label="เลขประจำตัวผู้เสียภาษี" value="คลังเงาไม่ได้เก็บไว้" muted />}
              </div>
            </Card>
          </div>

          {/* การ์ดสินค้า */}
          <Card title="สินค้า" icon={เหมือนZORT ? 'กล่องลัง' : '📦'} หัวเยื้อง={เหมือนZORT ? 23 : undefined} className=''>{/* ภาพ ZORT 5 ธ.ค.: การ์ดสินค้าสูง 491 (ใบ 4 บรรทัด) · 31 ธ.ค. c14 แถว100: เลิก min-h 491 — การ์ด ZORT สูงตามจำนวนบรรทัด (m2140/z100 กล่องยอด→ขอบล่าง 20 เท่ากันแล้ว) */}
            <div className={`overflow-x-auto ${เหมือนZORT ? 'mt-[11px] mx-5' : ''}`}>{/* 21 ธ.ค. t1 sd_z: ตาราง ZORT x250–1375 ในการ์ด 230–1394 = เยื้อง 20 ทั้งสองข้าง (ของเราชิดขอบการ์ด) */}{/* 20 ธ.ค. c3 พิกัดการ์ดสินค้า sd_z: หัวตารางเริ่ม 63 จากขอบการ์ด (ข้อความหัว 75) · ของเรา 56 (ข้อความ 68) ⇒ ลง 7 · mt ชน mb-1 (4) ของหัวการ์ด margin ยุบรวม ⇒ ต้อง 11 จึงลงจริง 7 (วัด1 round52 ได้แค่ 3) */}
              {/* 📐 โหมด ZORT (ภาพ /Sell/Details 5 ธ.ค.): ZORT มี 7 คอลัมน์ · ต้นทุนบรรทัด/กำไร เป็นของเรา ⇒ อยู่หลังปุ่ม ⓘ (ไม่ลบ) */}
              <table className={`w-full min-w-[720px] ${เหมือนZORT ? 'zort-note-cols8 !w-[1125px] [body.show-notes_&]:!w-full' : ''}`}>{/* 29 ธ.ค. t1 ภาพ z2812c/z100: ตาราง ZORT x250–1375 (กว้าง 1125) · ขอบขวาหัวคอลัมน์ จำนวน 931 · มูลค่าต่อหน่วย 1109 · ส่วนลด 1304 · รวม 1375 · # กว้าง 32 กลาง · รหัส 99 · รูปสินค้า 50 หน้าชื่อ ห่าง 9 · 29 ธ.ค. ภาพ zc1d/z100 (zmask-c1 ใบเดียวกัน tid 318949779): ZORT จัดคอลัมน์ใหม่ # 92 · รหัส 114 · ขอบขวา จำนวน 1023 · มูลค่า 1140 · ส่วนลด 1257 · รวม 1375 */}{/* 29 ธ.ค. 21:0x ส้ม แถว100 ภาพ ZORT ใหม่ c3n/z100 (zmask-c1 ล่าสุด · ตาราง ZORT จัดกว้างตามเนื้อหา ⇒ ผังขยับตามตัวปิด): # 32 · รหัส 99 (ตรงผังจริง z2812c) · ขอบขวา จำนวน 974 · มูลค่า 1150 · ส่วนลด 1303 · รวม 1375 · ช่อง # ZORT ตัดท้ายเป็น … · ตัวเลขในตาราง Lato */}
                <thead className={เหมือนZORT ? 'bg-[#e8ecef]' : 'border-b border-gray-200'}>{/* 20 ธ.ค. c3 sd_z: หัวตารางพื้นเทา #e8ecef แถบ 63–107 ไม่มีเส้นใต้ */}
                  <tr>
                    <th className={เหมือนZORT ? `${TH_NO} !text-center !px-0` : TH_NO} style={{ width: เหมือนZORT ? 72 : 44 }}>#</th>{/* 31 ธ.ค. c14 แถว100 ภาพ m2150/z100 (ตัวปิด c2c · # 32 จริงกว้าง ~40 ตาม ••••• + ช่องใน 5) : วัดหมึกหัวตาราง+แถวแรก # ของ ZORT อยู่ขวาเรา 13 · รหัส 28 · ชื่อ 18 · จำนวน ซ้าย 21 · มูลค่า/หน่วย ซ้าย 40 · ส่วนลด ซ้าย 20 ⇒ กว้าง # 32→72 · รหัส 99→89 · มูลค่า/หน่วย 176→157 · ส่วนลด 153→173 · รวม 72→92 */}
                    <th className={TH} style={เหมือนZORT ? { width: 89 } : undefined}>รหัส</th>
                    <th className={TH}>ชื่อสินค้า</th>
                    <th className={THR} style={เหมือนZORT ? { width: 85 } : undefined}>จำนวน</th>
                    <th className={THR} style={เหมือนZORT ? { width: 157 } : undefined}>มูลค่าต่อหน่วย</th>
                    <th className={THR} style={เหมือนZORT ? { width: 173 } : undefined}>ส่วนลดต่อหน่วย</th>
                    <th className={THR} style={เหมือนZORT ? { width: 92 } : undefined}>รวม</th>
                    {/* 🔴 **ต้นทุนกับที่มาอยู่คอลัมน์เดียวกันโดยตั้งใจ** — แยกคอลัมน์แล้วคนจะอ่านต้นทุน
                        โดยไม่เห็นที่มา ซึ่งเป็นข้อห้ามของสัญญา (เลขเท่ากันแต่เชื่อถือได้ไม่เท่ากัน) */}
                    <th className={THR}>ต้นทุนบรรทัด (ที่มา)</th>
                    <th className={THR}>กำไร</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 && (
                    <tr><td colSpan={9} className="px-3 py-6 text-[12.5px] text-gray-400 text-center">
                      ใบนี้ไม่มีรายการสินค้าในคลังเงา
                    </td></tr>
                  )}
                  {items.map((it, i) => (
                    <tr key={it.line} className={เหมือนZORT ? 'even:bg-[#f8f9fa]' : 'border-b border-gray-100 last:border-0'}>{/* 20 ธ.ค. c3 ผังก่อนข้อมูล: แถวสินค้า ZORT sd_z ห่างกัน 66 (ของเรา 37) · ไม่ใส่รูปสินค้า (d63a9714 แย่ลง)
                        31 ธ.ค. c14 แถว100 (ภาพ m2140/z100 ตัวปิด c2b ซ่อนรูปย่อ ⇒ แถว ZORT เหลือ 36): เลิกล็อกแถว 66 · ความสูงมาจากรูป/ที่ว่างรูป 50 + ช่องใน 8/8 = 66 เท่าเดิมตอนมีรูป */}
                      <td className={เหมือนZORT ? `${TD_NO} whitespace-nowrap` : TD_NO}>{i + 1}</td>{/* 31 ธ.ค. c14 แถว100: เลิกตัด (•…) ⇒ คอลัมน์ # ขยายตามเนื้อหาแบบ ZORT */}
                      <td className={`${TD} whitespace-nowrap`}>{เหมือนZORT && it.sku ? <Link href={`/core/stock/${encodeURIComponent(it.sku)}`} className="relative -top-px text-[#337ab7] hover:underline">{it.sku}</Link> : (it.sku || '—')}</td>{/* 21 ธ.ค. t1 sd_z: รหัสในตาราง ZORT เป็นลิงก์สีฟ้า */}
                      <td className={TD}>
                        {/* รายการในใบขายกดไปดูสินค้าได้ — ปลายทางมีจริงแล้ว */}
                        {/* 📐 โหมด ZORT (ภาพ z2812c/z100 · CEO อนุมัติรูป 20 ธ.ค.): รูปสินค้า 50px หน้าชื่อ แบบ /Buy/Details · รูปจากแผนที่ SKU→รูปของเรา (lib/sku-images) อ่านอย่างเดียว · ไม่มีรูป = ช่องว่างเท่ากันให้ชื่อตรงแนว ไม่ใส่รูปแทน */}
                        {เหมือนZORT ? (
                          <span className="flex items-start gap-[9px] -mt-px">
                            {it.sku && pickImage(imgOf(it.sku), null, 128, false)
                              /* eslint-disable-next-line @next/next/no-img-element */
                              ? <img src={pickImage(imgOf(it.sku), null, 128, false) as string} alt="" loading="lazy" className="w-[50px] h-[50px] object-cover bg-white shrink-0" />
                              : <span aria-hidden className="product-img-50 w-[50px] h-[50px] shrink-0" />}{/* ที่ว่างรูป = div.product-img--50 ของ ZORT (คลาสบอกว่าเป็นช่องรูป ⇒ ตัวปิดซ่อนเหมือนรูปจริง) */}
                            {it.sku
                              ? <Link href={`/core/stock/${encodeURIComponent(it.sku)}`} className="text-[#337ab7] hover:underline">{it.name || '—'}</Link>
                              : <span className="text-gray-700">{it.name || '—'}</span>}
                          </span>
                        ) : it.sku
                          ? (
                            <Link href={`/core/stock/${encodeURIComponent(it.sku)}`} className="text-[#337ab7] hover:underline">
                              {it.name || '—'}
                            </Link>
                          )
                          : <span className="text-gray-700">{it.name || '—'}</span>}
                      </td>
                      <td className={TDR_เลข}>{Number(it.qty).toLocaleString('th-TH')}</td>
                      <td className={TDR_เลข}>{it.qty ? fmtMoney(it.amount / it.qty) : '—'}</td>
                      {/* ⚠️ **ห้ามเขียน 0** เพราะ 0 คือคำกล่าวอ้างว่าไม่มีส่วนลด ส่วนขีดคือ "ไม่รู้"
                          — ต่างกันตอนมีใบที่ลดจริง
                          🔴 สามสถานะ (ฝั่งท่อกำลังเพิ่มช่องนี้ให้ · 14 ก.ย. 2569):
                             ไม่มีช่อง = ท่อยังไม่ส่ง · null = แถวนี้ซิงก์ก่อนมีช่อง · เลข = ใช้ได้
                          ⚠️ ค่านี้เป็น **ต่อชิ้น** ⇒ คอลัมน์นี้ชื่อ "ส่วนลดต่อหน่วย" อยู่แล้ว แสดงตรง ๆ ได้
                             แต่ตอนเอาไปรวมท้ายใบต้องคูณ qty ก่อน */}
                      <td className={TDR_เลข}>
                        {!('discount' in it)
                          ? <span className="text-gray-300" title="ท่อยังไม่ส่งช่องนี้มา">—</span>
                          : it.discount === null
                            ? <span className="text-gray-400" title="แถวนี้ซิงก์มาก่อนมีช่องนี้">ไม่รู้</span>
                            : เหมือนZORT && Number(it.discount) === 0 ? <span className="text-gray-800" title="ส่วนลด 0 — ZORT เขียนเป็น -">-</span> : <span className="text-gray-800">{fmtMoney(Number(it.discount))}</span>}
                      </td>
                      <td className={TDR_เลข}>{fmtMoney(it.amount)}</td>
                      {/* ── ต้นทุนบรรทัด + กำไร ── ตรรกะอยู่ที่ `lib/line-profit.ts` ทั้งหมด
                          🔑 จอทำหน้าที่ **แสดงสภาพที่ได้มา** ไม่ตัดสินเอง ⇒ สี่สภาพต้องอ่านแยกกันได้:
                             ท่อยังไม่ส่งช่อง · ยังไม่รู้ต้นทุน · อ่านตัวเลขไม่ได้ · คิดได้ */}
                      {(() => {
                        const ผล = กำไรบรรทัด(it)
                        if (ผล.ชนิด === 'ท่อยังไม่ส่งช่อง') return (
                          <>
                            <td className={TDR}><span className="text-gray-300" title="ท่อยังไม่ส่งช่อง unit_cost มา — คนละเรื่องกับบรรทัดที่ยังไม่ตรึงต้นทุน">—</span></td>
                            <td className={TDR}><span className="text-gray-300">—</span></td>
                          </>
                        )
                        if (ผล.ชนิด === 'ยังไม่รู้ต้นทุน') return (
                          <>
                            {/* 🔴 **ห้ามเขียน 0** — 0 คือคำกล่าวอ้างว่าของนี้ไม่มีต้นทุน
                                ⇒ กำไรจะกลายเป็น 100% ของราคาขาย และดูเหมือนตัวเลขจริงทุกประการ */}
                            <td className={TDR}><span className="text-gray-400" title="บรรทัดนี้ขายก่อนวันที่ระบบเริ่มตรึงต้นทุน ⇒ เติมย้อนหลังไม่ได้">ยังไม่รู้ต้นทุน</span></td>
                            <td className={TDR}><span className="text-gray-400" title="ไม่รู้ต้นทุน ⇒ คิดกำไรของบรรทัดนี้ไม่ได้ · ไม่ใช่กำไร 0 และไม่ใช่กำไรเต็มราคา">คิดไม่ได้</span></td>
                          </>
                        )
                        if (ผล.ชนิด === 'อ่านตัวเลขไม่ได้') return (
                          <>
                            <td className={TDR}><span className="text-amber-800" title={ผล.เหตุ}>อ่านไม่ได้</span></td>
                            <td className={TDR}><span className="text-amber-800" title={ผล.เหตุ}>อ่านไม่ได้</span></td>
                          </>
                        )
                        return (
                          <>
                            <td className={TDR}>
                              {fmtMoney(ผล.ต้นทุนบรรทัด)}
                              {/* ที่มาอยู่ติดกับเลขเสมอ — ท่อไม่บอกที่มา ⇒ เขียนว่าไม่บอก **ไม่ใช่เว้นว่าง** */}
                              <span className="text-gray-400 text-[11.5px]"> ({ผล.ที่มา ?? 'ท่อไม่บอกที่มา'})</span>
                            </td>
                            <td className={TDR}>
                              <span className={ผล.กำไร < 0 ? 'text-red-600 font-medium' : 'text-gray-800'}>
                                {fmtMoney(ผล.กำไร)}
                              </span>
                              {/* รายได้ 0 ⇒ หารไม่ได้ ⇒ ไม่โชว์ % (ของแจกฟรีไม่ใช่ "กำไร 0%") */}
                              {ผล.เปอร์เซ็นต์ !== null && (
                                <span className="text-gray-400 text-[11.5px]"> ({ผล.เปอร์เซ็นต์.toFixed(1)}%)</span>
                              )}
                            </td>
                          </>
                        )
                      })()}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 31 ธ.ค. c14 แถว100 ภาพ m2140/z100: ZORT มีเส้น #eee ใต้ตาราง ห่างแถวสุดท้าย 20 (x250–1374 = กว้างเท่าตาราง) · ช่องบนของบล็อกยอดรวมลดตาม (20+1+14 = 35 เท่าเดิม) */}
            {เหมือนZORT && <div aria-hidden className="mx-5 mt-[20px] border-t border-[#eeeeee]" />}
            {/* บล็อกยอดรวมชิดขวา — แถวสุดท้ายพื้นเทาเน้น เหมือน ZORT */}
            <div className={`flex flex-wrap gap-6 ${เหมือนZORT ? 'px-5 pt-[14px] pb-[20px]' : 'px-4 py-4'}`}>{/* 20 ธ.ค. c3 sd_z: กล่องมูลค่ารวม→ขอบล่างการ์ด 20 (เรา 16) · กล่องสูง 53 (เรา 52)
                28 ธ.ค. t1 ภาพ z2812c/z100: จากขอบบนการ์ดสินค้า ZORT จำนวนทั้งหมด y+347 · ส่วนลด y+403 · หมายเหตุ y+353 · การ์ดสูง 511 ⇒ บนเพิ่ม 19 ล่างลด 16 */}
              <div className={`min-w-[200px] flex-1 ${เหมือนZORT ? 'pt-[8px]' : ''}`}>
                <p className="text-[12.5px] text-gray-500">หมายเหตุ</p>
                {/* ท่อยังไม่ส่งหมายเหตุของใบ (ZORT มี) ⇒ ขีด = ไม่รู้ ไม่ใช่ไม่มี */}
                <p className="text-[12.5px] text-gray-400" title="คลังเงายังไม่ส่งหมายเหตุของใบ — ดูที่ ZORT">—</p>
              </div>
              <div className={`w-full ml-auto ${เหมือนZORT ? 'md:w-[550px] zort-totals' : 'md:w-[380px]'}`}>
                <div className="flex justify-between py-1.5 text-[12.5px]">
                  <span className="text-gray-500">จำนวนทั้งหมด</span>
                  <span className="text-gray-800">{qty.toLocaleString('th-TH')}</span>
                </div>
                {/* 🔴 เดิมเป็นขีดกลางตายตัว ⇒ อ่านว่า "ไม่มีส่วนลด" ทั้งที่แปลว่า "ไม่ได้เก็บช่องนี้" */}
                {/* 📐 โหมด ZORT: ZORT สรุปแค่ จำนวนทั้งหมด · ส่วนลด · ค่าส่ง · มูลค่ารวมสุทธิ ⇒ บรรทัดประกอบของเรา (รวมบรรทัด · ส่วนลดรายบรรทัด · ก่อนภาษี/ภาษีที่คิดเอง) อยู่หลัง ⓘ · คำเตือนยอดไม่ลงตัวยังเห็นเสมอ */}
                <div className={`flex justify-between py-1.5 text-[12.5px] ${เหมือนZORT ? 'zort-note' : ''}`}>
                  <span className="text-gray-500">รวมบรรทัดสินค้า</span>
                  <span className="text-gray-800">{fmtMoney(linesTotal)}</span>
                </div>
                {/* ── ส่วนลดรายบรรทัด ── */}
                {/* ⚠️ **แถวนี้เป็นข้อมูลประกอบ ไม่ได้เข้าสมการเทียบยอด**
                    ยอดในบรรทัดสินค้าหักส่วนลดนี้มาแล้ว ⇒ เอามาลบอีกคือลบซ้ำ (เคยพลาดมาแล้ว)
                    ⇒ เขียนกำกับให้ชัด ไม่งั้นคนอ่านจะบวกลบตามเองแล้วได้เลขไม่ตรง */}
                {hasDiscountField && (
                  <div className={`flex justify-between py-1.5 text-[12.5px] ${เหมือนZORT ? 'zort-note' : ''}`}>
                    <span className="text-gray-500">
                      ส่วนลดรายบรรทัด
                      <span className="text-gray-400"> (รวมในยอดบรรทัดแล้ว)</span>
                    </span>
                    {lineDiscountUnknown
                      ? <span className="text-gray-400">ไม่รู้ (บางบรรทัดซิงก์ก่อนมีช่องนี้)</span>
                      : <span className="text-gray-800">{fmtMoney(lineDiscount ?? 0)}</span>}
                  </div>
                )}
                {/* ── 📐 โหมด ZORT: "ส่วนลด" ตามจอ ZORT = bill_discount + voucher_amount (= platformdiscount ของ ZORT · CEO ยืนยัน ใบ 1206-005411
                       เทียบจอจริง 3 ใบ 6 ธ.ค.) — ⚠️ แสดงอย่างเดียว **ห้ามเอาไปลบยอดสุทธิ** · ตัวใดตัวหนึ่ง null = "—"
                       แถวส่วนลดท้ายบิล (ที่ใช้กระทบยอด) ย้ายไปหลัง ⓘ ในโหมดนี้ ── */}
                {เหมือนZORT && (
                  <div className="flex justify-between py-1.5 mt-[18px] text-[12.5px]">{/* 28 ธ.ค. t1 z100: จำนวนทั้งหมด→ส่วนลด ZORT ห่าง 56 (เรา 38) */}
                    <span className="text-gray-500">ส่วนลด</span>
                    {typeof billDiscount === 'number' && typeof order?.voucher_amount === 'number'
                      ? <span className="text-gray-800" title={`ส่วนลดท้ายบิล ${fmtMoney(billDiscount)} + รายได้จาก Platform ${fmtMoney(order.voucher_amount)} (ตามจอ ZORT · ไม่ใช้กระทบยอด)`}>{fmtMoney(billDiscount + order.voucher_amount)}{/* 29 ธ.ค. ส้มชี้ แถว100 ภาพ c3n/z100: ส่วนลด 0 จริง ZORT เขียน 0 (ภาพ 9 ธ.ค. ใช้ไม่ได้แล้ว) · ค่าว่าง/null ยังเป็นขีดตามแถวล่าง */}{/* 9 ธ.ค. ภาพคู่ 11:29: ZORT ขึ้น - เมื่อไม่มีส่วนลด */}</span>
                      : <span className="text-gray-400" title="ท่อยังไม่ส่งส่วนลดท้ายบิลหรือรายได้จาก Platform ของใบนี้ (ใบเก่ากว่า 60 วันยังไม่มี) — ไม่ใช่ 0">—</span>}
                  </div>
                )}
                {/* ── ส่วนลดท้ายบิล ── */}
                <div className={`flex justify-between py-1.5 text-[12.5px] ${เหมือนZORT ? 'zort-note' : ''}`}>
                  <span className="text-gray-500">ส่วนลดท้ายบิล</span>
                  {billDiscount === undefined
                    ? <span className="text-gray-300">คลังเงายังไม่ส่งช่องนี้มา</span>
                    : billDiscount === null
                      ? <span className="text-gray-400">ไม่รู้ (ใบนี้ซิงก์ก่อนมีช่องนี้)</span>
                      : <span className="text-gray-800">{billDiscount === 0 ? fmtMoney(0) : `−${fmtMoney(billDiscount)}`}</span>}
                </div>
                {/* ── ค่าส่ง ── 28 ธ.ค. t1 ภาพ z2812c/z100: ใบค่าส่ง 0 ZORT ไม่มีแถวนี้ (จำนวนทั้งหมด · ส่วนลด · มูลค่ารวม) ⇒ โหมด ZORT ซ่อนเฉพาะ 0 จริง */}
                <div className={`flex justify-between py-1.5 text-[12.5px] ${เหมือนZORT && shipAmount === 0 ? 'zort-note' : ''}`}>
                  <span className="text-gray-500">ค่าส่ง (ที่เรียกเก็บจากลูกค้า)</span>
                  {shipAmount === undefined
                    ? <span className="text-gray-300">คลังเงายังไม่ส่งช่องนี้มา</span>
                    : shipAmount === null
                      ? <span className="text-gray-400">ไม่รู้ (ใบนี้ซิงก์ก่อนมีช่องนี้)</span>
                      : <span className="text-gray-800">{shipAmount === 0 ? fmtMoney(0) : เหมือนZORT ? fmtMoney(shipAmount) : `+${fmtMoney(shipAmount)}`}</span>}{/* ZORT ไม่มีเครื่องหมาย + (ภาพคู่ 9 ธ.ค. 11:29) */}
                </div>
                {/* 📐 โหมด ZORT: "รายได้จาก Platform" = voucher_amount ค่าดิบ (ไม่เข้าสูตรยอดสุทธิ)
                    9 ธ.ค. ภาพคู่ 11:29 ใบ GUCUT.COM: ZORT ไม่ขึ้นแถวนี้เมื่อค่า = 0 ⇒ ซ่อนเฉพาะ 0 จริง (ไม่รู้ = ยังขึ้น —) */}
                {เหมือนZORT && order?.voucher_amount !== 0 && (
                  <div className="flex justify-between py-1.5 text-[12.5px]">
                    <span className="text-gray-500">รายได้จาก Platform</span>
                    {typeof order?.voucher_amount === 'number'
                      ? <span className="text-gray-800" title="voucheramount ของ ZORT — ไม่เข้าสูตรยอดสุทธิ">{order.voucher_amount.toLocaleString('th-TH', { maximumFractionDigits: 2 })}</span>
                      : <span className="text-gray-400" title="ไม่รู้ (ใบเก่ากว่า 60 วัน/ใบขอบช่วงยังไม่มีค่านี้) — ไม่ใช่ 0">—</span>}
                  </div>
                )}
                {/* 🔴 ส่วนที่ยัง**อธิบายไม่ได้** — ขึ้นเฉพาะตอนที่รู้ครบแล้วยังไม่ลงตัว
                    หรือตอนที่ยังไม่มีช่องให้อธิบายเลย · **ลงตัวแล้วต้องเงียบ** ไม่งั้นกลายเป็นเสียงเตือนปลอม */}
                {!canExplain && hasGap && (
                  <div className="flex justify-between py-1.5 text-[12.5px] text-amber-800">
                    <span>ส่วนต่างที่อธิบายไม่ได้</span>
                    <span className="font-semibold">{gap > 0 ? '+' : ''}{fmtMoney(gap)}</span>
                  </div>
                )}
                {canExplain && !explained && (
                  <div className="flex justify-between py-1.5 text-[12.5px] text-red-700">
                    <span>ยังเหลือที่อธิบายไม่ได้</span>
                    <span className="font-semibold">{(leftover ?? 0) > 0 ? '+' : ''}{fmtMoney(leftover ?? 0)}</span>
                  </div>
                )}
                <div className={`flex justify-between py-1.5 text-[12.5px] ${เหมือนZORT ? 'zort-note' : ''}`}>
                  <span className="text-gray-500">มูลค่ารวมก่อนภาษี</span>
                  <span className="text-gray-800">{fmtMoney(net)}</span>
                </div>
                <div className={`flex justify-between py-1.5 text-[12.5px] ${เหมือนZORT ? 'zort-note' : ''}`}>
                  <span className="text-gray-500">ภาษีมูลค่าเพิ่ม (7%)</span>
                  <span className="text-gray-800">{fmtMoney(vat)}</span>
                </div>
                <div className="flex justify-between py-2.5 px-3 mt-1 bg-gray-100 rounded">
                  <span className={`text-[12.5px] font-bold text-gray-800 ${เหมือนZORT ? "font-['Kanit',sans-serif] relative top-[2px] right-[11px]" : ''}`}>{เหมือนZORT && โลโก้ช่องทาง(order.channel || '') ? 'มูลค่ารวม (ผู้ซื้อจ่าย)' : 'มูลค่ารวมสุทธิ'}</span>{/* 31 ธ.ค. c14 แถว100 m2140/z100 (ตัวปิด c2b เปิดป้าย): ป้ายกล่องเทา ZORT เป็น Kanit หนา · ต่ำกว่าเรา 2 · จบขวาก่อนเรา 11 */}{/* 29 ธ.ค. c3 แถว100 ภาพ c3n/z100 (ใบ Lazada): ZORT เขียน มูลค่ารวม (ผู้ซื้อจ่าย) — เห็นในใบแพลตฟอร์มใบนี้ ใบหน้าร้านยังไม่มีภาพยืนยัน ⇒ คงคำเดิม */}
                  <span className="text-[12.5px] font-bold text-gray-900">{fmtMoney(total)}</span>
                </div>
                {!canExplain && hasGap && (
                  <p className="text-[11.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-2.5 py-2 mt-2 leading-relaxed">
                    ⚠️ <b>บรรทัดสินค้ารวมได้ {fmtMoney(linesTotal)} แต่ยอดใบคือ {fmtMoney(total)}</b>
                    {' '}— ต่างกัน {fmtMoney(Math.abs(gap))}
                    <br />
                    {billDiscount === undefined || shipAmount === undefined
                      ? <>คลังเงา<b>ยังไม่ส่งช่องส่วนลดท้ายบิลกับค่าส่งมาให้จอ</b> จึงบอกไม่ได้ว่าส่วนต่างนี้คืออะไร</>
                      : <><b>ใบนี้ซิงก์มาก่อนมีช่องพวกนั้น</b> ⇒ ยังบอกไม่ได้ว่าส่วนต่างคืออะไร</>}
                    {' '}⇒ <b>อย่าอ่านตารางสินค้าว่าอธิบายยอดใบครบแล้ว</b> · ต้องดูใบจริงที่ ZORT
                  </p>
                )}
                {canExplain && !explained && (
                  <p className="text-[11.5px] text-red-900 bg-red-50 border border-red-300 rounded px-2.5 py-2 mt-2 leading-relaxed">
                    🔴 <b>รู้ค่าส่งกับส่วนลดครบแล้ว แต่ยอดยังไม่ลงตัว</b> — เหลือ {fmtMoney(Math.abs(leftover ?? 0))}
                    <br />
                    สูตรที่ฝั่งท่อใช้คือ ผลรวมบรรทัด − ส่วนลด + ค่าส่ง ⇒ <b>ถ้ายังไม่ลงตัวแปลว่ามีช่องที่เรายังไม่รู้จัก</b>
                    {' '}· แจ้งฝั่งท่อ อย่าเดาเอง
                  </p>
                )}
                <p className={`text-[10px] text-gray-400 mt-2 leading-relaxed ${เหมือนZORT ? 'zort-note' : ''}`}>
                  ⚠️ ยอดก่อนภาษีกับภาษีเป็น<b>ค่าที่คำนวณจากยอดรวม</b> โดยถือว่าราคารวมภาษีแล้ว
                  ไม่ใช่ตัวเลขที่เก็บไว้ในระบบ — ใบกำกับภาษีตัวจริงออกจาก PEAK
                </p>
              </div>
            </div>
          </Card>

          {/* 📐 โหมด ZORT (ภาพ /Sell/Details 5 ธ.ค. 2569 zort-ui/20261205/sd.png): ใต้การ์ดสินค้า ZORT เรียง
                ข้อมูลการจัดส่งสินค้า (ช่องทางจัดส่ง · Tracking No.) → [การชำระเงิน | ค่าใช้จ่ายอื่น · รายได้อื่น] → การโอนสินค้า → พูดคุย
                ของที่ท่อยังไม่ส่ง (รายการค่าใช้จ่าย/รายได้อื่น · คอมเมนต์) = ขีด + เหตุใน title ไม่ใช่ "ไม่มี" · ปุ่มที่เขียนเข้า ZORT ปิด */}
          {เหมือนZORT && (<>
            {/* 📐 ภาพ ZORT /Sell/Details 9 ธ.ค.: การ์ดเดียวสองคอลัมน์ — ข้อมูลที่อยู่ผู้รับ (ชื่อ · เบอร์ · ที่อยู่) | ข้อมูลการจัดส่งสินค้า (วันส่ง · ช่องทาง · Tracking · ขนาด · น้ำหนัก)
                ผังเดียวกับการ์ด ข้อมูล/ลูกค้า ด้านบน · ช่องที่คลังเงาไม่เก็บ = ขึ้นว่าไม่ได้เก็บ (ไม่เดา) · คำเตือนที่อยู่/เบอร์ยังโชว์ */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-0 bg-white rounded-[6px] pb-2 min-h-[181px] overflow-hidden">{/* 28 ธ.ค. t1 ภาพ z2812c/z100: การ์ดนี้ ZORT สูง 181 · สามแถวต่อข้าง */}{/* 9 ธ.ค. ภาพคู่ 11:29: หัวการ์ดนี้ ZORT ห่างขอบบน 17 (ของเรา 29) ⇒ ไม่มี pt + การ์ดซ้าย/ขวาขึ้น 4 */}
              <Card title="ข้อมูลที่อยู่ผู้รับ" icon={เหมือนZORT ? '📋' : '📄'} หัวเยื้อง={54} className="-mt-1">
                <div className="px-5 py-3">
                  <Field label="ชื่อผู้รับ" value={order.ship_name || 'ใบนี้ไม่มีชื่อผู้รับในคลังเงา'} muted={!order.ship_name} />
                  <Field label="เบอร์โทรศัพท์ผู้รับ" value="คลังเงาไม่ได้เก็บไว้" muted />
                  <Field label="ที่อยู่/จัดส่ง" value="คลังเงาไม่ได้เก็บไว้" muted />{/* 30 ธ.ค. t1 ตรวจคำ: ป้าย ZORT c3n/z100 = "ที่อยู่/จัดส่ง" (มีขีด) */}
                  {/* 11 ธ.ค. ภาพคู่: คำเตือนนี้เคยเป็นแถวเต็มกว้างใต้สองคอลัมน์ ⇒ การ์ดสูง 278 (ZORT 242) · ย้ายมาใต้คอลัมน์ซ้ายที่สั้นกว่า — ยังโชว์ครบ */}
                  <p className="zort-note text-[12.5px] text-gray-400 italic mt-2">{/* 28 ธ.ค. t1: ZORT ไม่มีบรรทัดนี้ (z100) ⇒ ย้ายไปหลัง ⓘ ตามแบบโน้ตโหมด ZORT · 21 ธ.ค. t1: เดิมตัวหนา <b>ที่อยู่…</b> ⇒ ตัวปิดข้อมูลของภาพคู่จับคำนี้แล้วลบการ์ด ข้อมูลการจัดส่งสินค้า ข้าง ๆ ทั้งใบ · ข้อความเดิมครบ */}⚠️ คลังเงาไม่ได้เก็บที่อยู่และเบอร์ผู้รับไว้โดยตั้งใจ — ดูที่อยู่เต็มได้ที่ ZORT</p>
                </div>
              </Card>
              <Card title="ข้อมูลการจัดส่งสินค้า" icon={เหมือนZORT ? '📋' : '🚚'} หัวเยื้อง={เหมือนZORT ? 48 : 40} className="-mt-1">{/* 29 ธ.ค. c3 แถว100 ภาพ c3n/z100: ZORT ใช้ไอคอนคลิปบอร์ดทั้งสองการ์ด · ป้าย x637 ค่า x810 (เรา 627/803) ⇒ ช่องซ้าย 5→15 */}
                <div className={เหมือนZORT ? 'pl-[15px] pr-5 py-3' : 'pl-[5px] pr-5 py-3'}>
                  <Field label="วันส่งสินค้า" value={order.ship_date ? thaiDate(order.ship_date, 'เต็ม') : 'ใบนี้ยังไม่มีวันส่ง'} muted={!order.ship_date} />
                  <Field label="ช่องทางจัดส่ง" value={order.ship_channel || 'ยังไม่ระบุขนส่ง'} muted={!order.ship_channel} />
                  <Field label="Tracking No." value={order.tracking_no ? <span className="text-[#337ab7]">{order.tracking_no}</span> : เหมือนZORT ? <span title="ใบนี้ยังไม่มีเลขพัสดุ">&nbsp;</span> : 'ใบนี้ยังไม่มีเลขพัสดุ'} muted={!order.tracking_no} />{/* 29 ธ.ค. c3 แถว100 ภาพ c3n/z100: ใบที่ไม่มีเลขพัสดุ ZORT ปล่อยช่องว่าง ⇒ โหมด ZORT ว่าง + เหตุใน title */}
                  {/* 28 ธ.ค. t1 ภาพ z2812c/z100: ZORT มีแค่ วันส่งสินค้า · ช่องทางจัดส่ง · Tracking No. (เดิมมี ขนาดพัสดุ · น้ำหนักพัสดุ ที่คลังเงาไม่เก็บ ⇒ เอาออก) */}
                </div>
              </Card>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-0 bg-white rounded-[6px] min-h-[317px]">{/* 20 ธ.ค. c3 พิกัด sd_z: การ์ดชำระ ZORT สูง 318 · ของเรา 328 เพราะ min-h เดิม (เนื้อจริง ~320: คอลัมน์ขวากล่องล่างจบ 304 + py-4) ⇒ min-h 318 */}
              {/* 11 ธ.ค. zrows ZORT: เนื้อคอลัมน์ซ้าย x280–768 (เยื้อง 50) · ขวา x858–1346 · ป้าย 16px สูง 32 · แถว/กล่องห่างกัน 20 */}
              <div className="pl-[50px] pr-[45px] pt-4 pb-[13px]">
                <ZortCardTitle วงฟอร์ม รูป="฿">การชำระเงิน</ZortCardTitle>
                {order.pay_status === 'Voided' ? (<>
                  {/* 28 ธ.ค. t1 ภาพ z2812c/z100 (ใบยกเลิกการชำระ): ZORT เรียง รายได้จาก Platform · มูลค่ารวมก่อนภาษี · ภาษีมูลค่าเพิ่ม (7%) · มูลค่ารวมสุทธิ แล้วป้ายสถานะอยู่ล่าง · ไม่มีกรอบรายการชำระ
                      แถว y+72/+104/+134/+170 จากขอบการ์ด · ป้าย y+239
                      ก่อนภาษี/ภาษี = ค่าคำนวณจากยอดรวมแบบราคารวมภาษี 7% (สูตรเดียวกับกล่องยอดรวม) ไม่ใช่ค่าที่ท่อส่ง · รายได้จาก Platform = voucher_amount (null = —) */}
                  <div className="mt-[19px] text-[16px] leading-[23px] text-[#3e3e3e]">{/* 29 ธ.ค. t1 z2812c/z100: ป้าย/ค่า ZORT 16px (ความกว้างตัวอักษร 121 : 106 ของเรา 14px) */}
                    <div className="flex justify-between items-center"><span>รายได้จาก Platform</span>{/* 1 ม.ค. c4 (ส้ม b231f402 · วัด3 s0100/z100): ZORT ค่าเป็นตัวเลือก "0▾" ในกล่องพื้น #fafafa มุมมน สูง 25 · ท่อไม่ส่งรายละเอียดรายได้จาก Platform ⇒ วาด ▾ ให้เห็นว่ามีที่ ZORT แต่ไม่เปิดอะไร เหตุอยู่ใน title */}
                      <span className="inline-flex items-center h-[25px] -my-[1px] pl-[3px] pr-[1px] rounded-[3px] bg-[#fafafa]" title="ที่ ZORT กด ▾ ดูรายละเอียดรายได้จาก Platform ได้ — ท่อยังไม่ส่งรายละเอียด จอนี้เลยเปิดไม่ได้">
                        <span className="tabular-nums" title="voucheramount ของ ZORT">{typeof order.voucher_amount === 'number' ? order.voucher_amount.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : '—'}</span>
                        <svg aria-hidden="true" width="8" height="4" viewBox="0 0 8 4" className="ml-[2px] shrink-0"><path d="M0 0h8L4 4z" fill="#3e3e3e" /></svg>
                      </span></div>
                    <div className="flex justify-between mt-[9px]"><span>มูลค่ารวมก่อนภาษี</span><span className="tabular-nums" title="ค่าคำนวณ: ยอดรวม ÷ 1.07 (ราคารวมภาษี) — ไม่ใช่ค่าที่ท่อส่ง">{fmtMoney(net)}</span></div>
                    <div className="flex justify-between mt-[7px]"><span>ภาษีมูลค่าเพิ่ม (7%)</span><span className="tabular-nums" title="ค่าคำนวณ: ยอดรวม − ยอดก่อนภาษี — ไม่ใช่ค่าที่ท่อส่ง">{fmtMoney(vat)}</span></div>
                    <div className="flex justify-between mt-[11px]"><span className="font-semibold">มูลค่ารวมสุทธิ</span><span className="tabular-nums">{/* 29 ธ.ค. c3 แถว100 ภาพ c3n/z100: ZORT ป้ายหนา ค่าตัวปกติ · แถวสูงกว่าเรา 2 */}{fmtMoney(total)}</span></div>
                  </div>
                  <div className="mt-[50px]"><span className={`inline-block h-[32px] leading-[32px] px-[8px] rounded-full text-[16px] ${toneOfStatus(payTh(order.pay_status)) === 'red' ? PILL_ZORT_CLASS('red') : 'bg-amber-50 text-amber-800'}`}>{payTh(order.pay_status)}</span></div>
                  <div className="zort-note mt-[13px] border border-[#21dea8] border-l-[4px] rounded-[4px] px-3 py-[6px]"><SlipBox docno={order.number} /></div>
                </>) : (<>
                <span className={`inline-block mt-[18px] h-[32px] leading-[32px] px-[8px] rounded-full text-[16px] ${order.pay_status === 'Paid' ? 'bg-[#cefff1] text-[#1f9070]' : toneOfStatus(payTh(order.pay_status)) === 'red' ? PILL_ZORT_CLASS('red') : 'bg-amber-50 text-amber-800'}`}>{payTh(order.pay_status)}</span>
                {/* ภาพ ZORT 9 ธ.ค.: ป้าย "จำนวนเงินที่ชำระ" — รู้แน่เฉพาะใบที่ชำระครบ (= ยอดสุทธิ) · ใบอื่นท่อไม่ส่งยอดที่ชำระแล้ว ⇒ "—" (ไม่รู้ ≠ 0) */}
                <div className="flex justify-between mt-[20px] leading-[23px] text-[16px] text-[#3e3e3e]"><span>จำนวนเงินที่ชำระ</span><span className="tabular-nums" title={order.pay_status === 'Paid' ? 'ชำระครบ = ยอดสุทธิของใบ' : 'ท่อไม่ส่งยอดที่ชำระแล้วของใบที่ยังชำระไม่ครบ'}>{order.pay_status === 'Paid' ? fmtMoney(order.amount) : '—'}</span></div>
                {/* สลิปที่เราเก็บไว้ = ข้อมูลการชำระที่เรามี (ZORT โชว์รายการชำระในกรอบเขียว) */}
                <div className="mt-[13px] border border-[#21dea8] border-l-[4px] rounded-[4px] px-3 py-[6px]"><SlipBox docno={order.number} /></div>
                </>)}
              </div>
              <div className="pl-[45px] pr-[50px] pt-4 pb-[13px] space-y-[20px]">
                {[['ค่าใช้จ่ายอื่น', 'รายการค่าใช้จ่าย', '+ เพิ่มค่าใช้จ่ายอื่น'], ['รายได้อื่น', 'รายการรายได้', '+ เพิ่มรายได้อื่น']].map(([หัว, ป้าย, ปุ่ม]) => (
                  <div key={หัว}>
                    <ZortCardTitle วงฟอร์ม รูป="ธนบัตร">{หัว}</ZortCardTitle>{/* 1 ม.ค. c4 (ส้ม bad404d2): ZORT เป็นธนบัตร ⇒ ลายธนบัตรวาดเองใน ZortIcon */}{/* 29 ธ.ค. c3 แถว100 ภาพ c3n/z100: ไอคอนหัว ค่าใช้จ่ายอื่น/รายได้อื่น ของ ZORT เป็นใบเสร็จ (เดิมกล่อง) */}
                    <div className="flex items-center justify-between mt-[16px] text-[16px] text-[#3e3e3e]">
                      <span>{ป้าย}</span>
                      {order.pay_status !== 'Voided' && <button type="button" disabled title="เขียนเข้า ZORT — จอนี้ทำไม่ได้" className="h-[28px] w-[150px] border border-[#adb5bd] rounded-[4px] bg-white text-[12px] text-[#3e3e3e] cursor-not-allowed">{ปุ่ม}</button>}{/* 29 ธ.ค. t1 ภาพ z2812c/z100 (ใบยกเลิกการชำระ): ZORT ไม่มีปุ่มเพิ่มค่าใช้จ่าย/รายได้อื่น */}
                    </div>
                    <p className="mt-[18px] h-[38px] grid place-items-center bg-white border border-[#dee2e6] rounded text-[14px] text-[#868e96]" title={`ท่อยังไม่ส่ง${หัว}ของใบ — ขีด = ไม่รู้ ไม่ใช่ไม่มี (ดูที่ ZORT)`}>—</p>
                  </div>
                ))}
              </div>
            </div>
            <Card title="การโอนสินค้า" icon="⇄" หัวเยื้อง={เหมือนZORT ? 53 : 50} หัวขึ้น={2} ชื่อขึ้น={2} className="min-h-[132px] pb-[19px]">{/* 11 ธ.ค. ภาพคู่: เนื้อการ์ดโอน ZORT เยื้อง 50 ทั้งซ้ายขวา · ป้ายสถานะสูง 30 */}
              <div className="flex flex-wrap items-center gap-4 px-[50px] pt-[13px] pb-[11px] text-[14px] text-[#3e3e3e]">
                <span className={`h-[30px] leading-[30px] px-[10px] rounded-full text-[14px] ${order.status === 'Success' ? 'bg-[#cefff1] text-[#13af82]' : toneOfStatus(transferTh(order.status)) === 'red' ? PILL_ZORT_CLASS('red') : 'bg-amber-50 text-amber-800'}`}>{transferTh(order.status)}</span>
                <span>{order.status === 'Success' ? 'โอนออกจาก' : 'คลัง/สาขา'} <span className="text-[#337ab7]" title={order.warehouse_code ? `รหัสคลัง ${order.warehouse_code}${ชื่อคลัง?.อ่านไม่ได้ ? ' (อ่านชื่อคลังไม่ได้ — ที่เห็นคือรหัส)' : ''}` : 'ท่อไม่ส่งคลังของใบนี้ — ไม่รู้ ไม่ใช่ไม่มีคลัง'}>{คลังของใบ(order.warehouse_code)}</span></span>
                {order.status !== 'Success' && order.status !== 'Voided' && <span className="ml-auto flex gap-2">{/* ภาพ ZORT sd_z (ใบ Lazada ถูกยกเลิก): ใบที่ถูกยกเลิกไม่มีปุ่มโอน */}
                  {['⇄ โอนสินค้าบางส่วน', '⇄ โอนสินค้าออกจากคลัง'].map((t, i) => (
                    <button key={t} type="button" disabled title="เขียนเข้า ZORT — จอนี้ทำไม่ได้" className={`h-[28px] px-3 rounded-[4px] text-[12px] cursor-not-allowed ${i ? 'bg-[#4165ed] text-white' : 'border border-[#3e3e3e] bg-white'}`}>{t}</button>
                  ))}
                </span>}{/* ภาพ ZORT 9 ธ.ค.: ใบที่โอนสำเร็จแล้วไม่มีปุ่มโอน */}
              </div>
              {/* 📐 ภาพ ZORT 11 ธ.ค.: ใบที่โอนสำเร็จมีกรอบเขียว "โอนสินค้าแล้ว" สูง 106 (ขอบซ้ายหนา) + แถบเทา 52 "โอนออกจาก : คลัง (วันที่)" + ปุ่มพิมพ์
                    วันที่โอนท่อไม่ส่ง ⇒ ไม่ใส่ (ไม่เดา) · ปุ่มพิมพ์เป็นของ ZORT ⇒ ปิด */}
              {order.status === 'Success' && (
                <div className="mx-[50px] mt-[3px] h-[106px] border border-[#21dea8] border-l-[4px] rounded-[4px] px-[13px] pt-[11px]">
                  <h3 className="text-[14px] font-medium text-[#3e3e3e] leading-[17px]">โอนสินค้าแล้ว</h3>
                  <div className="mt-[12px] h-[52px] bg-[#e8ecef] flex items-center justify-between pl-[8px] pr-[8px] text-[14px] font-medium text-[#3e3e3e]">
                    <span title="วันที่โอนท่อไม่ส่งมา — ดูที่ ZORT">โอนออกจาก : {คลังของใบ(order.warehouse_code)}</span>
                    <button type="button" disabled title="ใบโอนพิมพ์ที่ ZORT — จอนี้ทำไม่ได้" className="h-[28px] px-[10px] border border-[#adb5bd] rounded-[4px] bg-white text-[12px] cursor-not-allowed">🖨 พิมพ์</button>
                  </div>
                </div>
              )}
            </Card>
            <Card title="พูดคุย" icon="💬" หัวเยื้อง={286} หัวขึ้น={2} ชื่อขึ้น={2} className="min-h-[240px] !mt-[90px] !mb-[34px]">{/* 29 ธ.ค. t1 ภาพ z2812c/z100: หัว/ปุ่ม/เส้น/กล่องข้อความ ZORT อยู่ซ้ายกว่าเรา 7 · ปุ่มลง 14 (mt ‑4→14) · รูปผู้ใช้ 50×50 ชิดซ้าย ห่างกล่องข้อความ 12 · เส้นคั่น #eee · ข้อความท้ายหน้าห่างการ์ด 95 (เรา 61) */}{/* ภาพ ZORT: การ์ดพูดคุยห่างการ์ดโอน 90 สูง 239 · 9 ธ.ค.: เนื้อเยื้องเข้า 290 (ปุ่มเพิ่มคน · เส้นคั่น 600 · รูปผู้ใช้ + กล่องข้อความ 538×52) */}
              <div className="pl-[283px] pr-5 pb-5 mt-[14px]">
                <button type="button" disabled title="เขียนเข้า ZORT — จอนี้ทำไม่ได้" aria-label="เพิ่มผู้ร่วมพูดคุย (ทำที่ ZORT)" className="w-[41px] h-[27px] grid place-items-center border border-[#adb5bd] rounded-[4px] bg-white text-[#6c757d] cursor-not-allowed">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden><circle cx="6" cy="5" r="3" /><path d="M1 14c0-3 2.2-5 5-5s5 2 5 5" /><path d="M13 9v4M11 11h4" /></svg>
                </button>
                <div className="w-[600px] max-w-full border-b border-[#eee] mt-[25px] mb-[20px]" />
                <div className="flex items-start gap-[12px]">
                  <span aria-hidden className="w-[50px] h-[50px] shrink-0 grid place-items-center bg-[#e9ecef] text-[#4165ed]"><svg width="50" height="50" viewBox="-6 -6 28 28" fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="8" cy="5" r="3" /><path d="M2 15c0-3.3 2.7-6 6-6s6 2.7 6 6" /></svg></span>
                  <textarea disabled placeholder="เขียนข้อความที่นี่...." title="คอมเมนต์ของใบอยู่ที่ ZORT — API ไม่ส่งมา · เขียนเข้า ZORT จอนี้ทำไม่ได้" className="w-[538px] max-w-full h-[52px] border border-[#767676] rounded-[2px] bg-white px-[3px] py-[2px] text-[14px] placeholder:text-[#757575] resize-none cursor-not-allowed" />
                </div>
                <p className="zort-note text-[13px] text-gray-400 mt-2">— (คอมเมนต์ของใบอยู่ที่ ZORT · API ไม่ส่งมา)</p>
              </div>
            </Card>
          </>)}

          {/* การ์ดคู่ล่างสุด */}
          {!เหมือนZORT && (<>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card title="ข้อมูลที่อยู่ผู้รับ" icon="📍">
              <div className="px-4 py-3">
                {/* 🔴 เดิมเขียนว่า "ไม่ได้เก็บชื่อ ที่อยู่ และเบอร์ผู้รับ" — **ชื่อผู้รับเก็บไว้จริง**
                    (ท่อส่ง ship_name มา 151/200 แถว · วัด 14 ก.ย. 2569 17:22 น.)
                    ⇒ พูดเกินไปหนึ่งช่อง แล้วช่องที่มีอยู่จริงก็เลยไม่ถูกแสดง */}
                {order.ship_name
                  ? <Field label="ชื่อผู้รับ" value={order.ship_name} />
                  : <Field label="ชื่อผู้รับ" value="ใบนี้ไม่มีชื่อผู้รับในคลังเงา" muted />}
                <p className="text-[12.5px] text-gray-400 italic mt-2">
                  ⚠️ <b>ที่อยู่และเบอร์ผู้รับ</b> คลังเงาไม่ได้เก็บไว้โดยตั้งใจ —
                  เก็บเท่าที่จำเป็นต่อการเทียบยอดเท่านั้น ดูที่อยู่เต็มได้ที่ระบบต้นทาง
                </p>
              </div>
            </Card>
            <Card title="ข้อมูลการจัดส่งสินค้า" icon="🚚">
              <div className="px-4 py-3">
                <Field label="ช่องทางการขาย" value={order.channel || '—'} />
                {/* 🔴 เดิมเขียนตายตัวว่า "คลังเงาไม่ได้เก็บไว้" ทั้งที่ท่อส่ง tracking_no มา 139/200 แถว
                    ⇒ คนตามพัสดุจะเชื่อว่าต้องไปหาที่ ZORT ทั้งที่เลขอยู่ตรงหน้า
                    ⚠️ **ใบที่ไม่มีเลขจริง ๆ ก็มี** ⇒ ต้องแยก "ใบนี้ยังไม่มีเลข" ออกจาก
                       "ระบบไม่เก็บเลข" — สองอันนี้พาไปคนละการกระทำ */}
                <Field label="ขนส่ง" value={order.ship_channel || 'ยังไม่ได้เก็บช่องนี้'} muted={!order.ship_channel} />
                <Field
                  label="เลขพัสดุ"
                  value={order.tracking_no || 'ใบนี้ยังไม่มีเลขพัสดุ (ไม่ใช่ว่าระบบไม่เก็บ)'}
                  muted={!order.tracking_no}
                />
                <Field label="วันส่งสินค้า"
                  value={order.ship_date ? thaiDate(order.ship_date) : 'ใบนี้ยังไม่มีวันส่ง'}
                  muted={!order.ship_date} />
              </div>
            </Card>
          </div>

          {/* ── การชำระเงิน · สลิป ────────────────────────────────────────────
              📍 **ตำแหน่งลอกจากจอจริงของ ZORT** — ใน `/Sell/Details` ลิงก์ "ดูสลิป" อยู่ใน
                 ตารางใต้หัวข้อ **การชำระเงิน** ซึ่งอยู่**ถัดจากที่อยู่ผู้รับ/การจัดส่ง**
                 ⇒ วางไว้ที่เดียวกัน คนที่ใช้ ZORT อยู่จะหาเจอโดยไม่ต้องเรียนใหม่
              ⚠️ จอนี้แสดง**เฉพาะสลิปที่เราเก็บไว้แล้ว** ไม่อัปโหลดและไม่แก้ของใน ZORT */}
          {/* ⚠️ การ์ดนี้มี **เฉพาะสลิป** — สถานะการชำระเงินอยู่ที่การ์ดสถานะด้านบนแล้ว
                 ห้ามเอามาแสดงซ้ำสองที่ (เลขเดียวกันสองทางคือที่มาของความสับสนในจอนี้มาก่อน) */}
          <Card title="การชำระเงิน — สลิปที่เก็บไว้" icon="🧾">
            <SlipBox docno={order.number} />
          </Card>
          </>)}

          {/* 🔬 **เทียบกับ `/Sell/Details` ของ ZORT ทีละหัวข้อ 16 ก.ย. 2569** (อ่านอย่างเดียว)
              ของเขามี 13 หัวข้อ — ที่จอนี้มีครบแล้ว: สถานะ 3 ใบ · ข้อมูล · ลูกค้า ·
              ข้อมูลการจัดส่ง (ชื่อผู้รับ · เลขพัสดุ · วันส่ง) · สินค้า (คอลัมน์ตรงกันทั้ง 7 รวมส่วนลดต่อหน่วย) ·
              การชำระเงิน/สลิป
              ⇒ เหลือ 4 หัวข้อที่ยังไม่มี + ปุ่มคำสั่งของเขา ⇒ เขียนบอกตรงนี้ ไม่ปล่อยให้คนเทียบเอง

              🔄 **เพิ่ม 4 ต.ค. 2569 — ปุ่มที่รายการเดิมตกไป: `Accounting`**
              อ่าน DOM สดของ `/Sell/Details` รอบนี้เจอปุ่มชุดนี้: คำสั่ง · พิมพ์เอกสาร ·
              บริการส่งสินค้า · ส่ง SMS ให้ลูกค้า · **Accounting**
              ⇒ `Accounting` **ส่งเอกสารใบนี้เข้า PEAK ได้ทันทีเป็นรายใบ**
                 (ยืนยันจากอีกทาง: จอ `/Log/accountinglog` ของ ZORT มี 1,133 แถว/90 วัน
                  ปลายทาง PEAK ทั้งหมด · ส่งเป็นรอบ ~03:04 ทุกคืน)
              🔑 **แปลว่าสะพาน PEAK ของ ZORT มีสองทาง: รอบกลางคืน + สั่งรายใบจากจอนี้**
                 ⇒ มีผลกับแผนสับสวิตช์ตัด ZORT โดยตรง (สับกลางวันแล้วสองระบบอาจส่งใบชุดเดียวกัน)
              ⚠️ **ไม่ได้กดปุ่มนั้น** — เป็นการเขียนเข้าสมุดบัญชีจริง (กฎ `zort-readonly`) */}
          <p className={`text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2 ${เหมือนZORT ? 'zort-note' : ''}`}>
            ⚠️ <b>ที่จอ ZORT มีแต่จอนี้ยังไม่มี</b> — กล่อง <b>ค่าใช้จ่ายอื่น</b> · <b>รายได้อื่น</b> ·
            <b> ประวัติการโอนสินค้า</b> · ช่อง <b>พูดคุย</b> · ปุ่ม <b>โอนสินค้าออกจากคลัง</b>
            {' '}· ส่วนปุ่มแถบบน (บริการส่งสินค้า · ส่ง SMS · Accounting · ดูกิจกรรม) <b>มีแล้วแต่เป็นสีเทา</b> — ชี้ค้างดูเหตุ
            <span className="block mt-0.5 text-gray-600">
              เหตุ: ค่าใช้จ่ายอื่น/รายได้อื่นยัง<b>ไม่มีช่องในคำตอบของท่อ</b> (ท่อส่งแต่ส่วนลดท้ายบิลกับค่าส่ง) ·
              ส่วนที่เหลือเป็นการ<b>เขียนกลับไปที่ ZORT</b> ซึ่งระบบเราทำไม่ได้ตามกติกา
              {' '}· พิมพ์เอกสารทำได้แล้ว <b>3 แบบ</b> จากปุ่ม &ldquo;พิมพ์เอกสาร&rdquo; ข้างบน (ใบจัดเตรียมสินค้า · ใบส่งสินค้า · ใบยืนยันการจัดส่ง)
              {' '}· ปุ่ม <b>Accounting</b> คือทางส่งเข้า PEAK <b>รายใบ</b> ของ ZORT ซึ่งคู่กับรอบกลางคืน
              {' '}(จอ Accounting Log ของเขา 1,133 แถว/90 วัน · ส่ง ~03:04) ⇒ <b>มีผลกับแผนตัด ZORT</b>
              {' '}เพราะสับสวิตช์กลางวันแล้วสองระบบอาจส่งใบชุดเดียวกัน
            </span>
          </p>

          {/* 11 ธ.ค. ภาพคู่: ZORT ไม่มีแถวปุ่มใต้การ์ดพูดคุย (ใต้การ์ดว่าง 220 ถึงท้ายจอ) ⇒ โหมด ZORT ให้ปุ่มกลับลอยในช่องว่างนั้น ไม่ดันจอให้ยาวขึ้น */}
          {/* 28 ธ.ค. t1 ภาพ z2812c/z100: ZORT ไม่มีปุ่มกลับใต้การ์ดพูดคุย ⇒ โหมด ZORT ใช้ลิงก์ ‹ รายการขาย บนหัวจอแทน */}
          {!เหมือนZORT && <div className="pt-1">
            <Link
              href={backHref}
              className="inline-block text-[12.5px] font-semibold text-white rounded-full px-5 py-2"
              style={{ background: ZORT_BLUE }}
            >
              ‹ กลับไปรายการขาย
            </Link>
          </div>}
        </div>
      )}
    </div>
  )
}

export default function SaleDetailPage() {
  // useSearchParams ต้องอยู่ใน Suspense ไม่งั้น build ของ Next ตก
  return (
    <Suspense fallback={<div className="p-6"><LoadingState /></div>}>
      <DetailInner />
    </Suspense>
  )
}
