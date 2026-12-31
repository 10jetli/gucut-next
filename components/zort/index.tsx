'use client'
// ชิ้นส่วนหน้าจอแบบ ZORT — ลอกจากภาพจอจริง (~/claude-shared/zort-ui/ ถ่าย 2 ก.ย. 2569)
//
// เจ้าของร้านสั่ง "UI ก็ต้องเหมือน ZORT 100%" · คนที่ใช้ ZORT ทุกวันต้องย้ายมาแล้วใช้เป็นทันที
// ⚠️ ห้ามเดาหน้าตาจากความทรงจำ — ทุกอย่างในไฟล์นี้อ้างจากภาพจอที่ถ่ายไว้
// ⚠️ แก้ที่ไฟล์นี้ที่เดียว แล้วมีผลทุกจอ — อย่าไปเขียนคลาสซ้ำในหน้า
//
// โครงที่เห็นซ้ำทุกจอของ ZORT:
//   ชื่อจอตัวใหญ่หนา → บรรทัดสรุป "จำนวน N รายการ, มูลค่าทั้งหมด X บาท" → ปุ่มขวาบน
//   → แถวค้นหา (ช่องกลม + ลิงก์ค้นหาขั้นสูง · ขวาเป็นตัวกรอง) → แท็บสถานะมีจำนวนในวงเล็บ
//   → ตารางหัวเทาตัวเล็ก คอลัมน์แรกเป็นเลขลำดับ ลิงก์สีน้ำเงิน สถานะเป็นป้ายกลม เลขลบสีแดง
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react'
import { PAY_STATUS, zortWord } from '@/lib/zort-words'
import Link from 'next/link'
import { thaiDate, เลขหรือไม่รู้ } from '@/lib/format'
import { pipeText } from '@/components/ui/PipeNote'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/* ── จานสี ZORT — **วัดจากพิกเซลของภาพจอจริง ไม่ใช่เดาด้วยตา** ────────────
   ที่มา: `zort-ui/` ภาพความละเอียด 3108×1482 (เจ้าของร้านส่งมา 4 ก.ย. 2569)
   วิธีวัด: นับสีที่พบมากที่สุดในแต่ละบริเวณด้วย PIL — ไม่ได้กะจากสายตา

   🔴 **ของเดิม ZORT_BLUE = '#4669e5' ผิด** — นั่นคือน้ำเงินกรมท่าเข้ม
      ของจริงเป็นน้ำเงินสดกว่ามาก **#4669e5** (พบ 90% ในแถบเมนูที่เลือก
      และ 58% ในโซนปุ่มหลัก) ⇒ ปุ่มหลักทุกจอของเราเข้มกว่า ZORT มาตลอด
   ⚠️ จะแก้สีต้องวัดจากภาพใหม่เท่านั้น **ห้ามปรับด้วยสายตา** */
/* 17 ต.ค. 2569: วัด getComputedStyle ปุ่ม สร้าง บนจอ ZORT ได้ rgb(65,101,237) = #4165ed (ค่าเดิมมาจากพิกเซลภาพ เพี้ยนเล็กน้อย) */
export const ZORT_BLUE = '#4165ed'        // ปุ่มหลัก · เมนูที่เลือก · ขีดใต้แท็บ
/** วงไอคอนในการ์ดสถานะ/หัวการ์ดของจอรายละเอียด (วัด DOM /Sell/Details · /Buy/Details 19 ต.ค. 2569) — ไอคอนในวงใช้ ZORT_BLUE */
export const ZORT_ICON_BG = '#d0daff'
export const ZORT_SIDEBAR = '#222a57'     // พื้นแถบเมนูซ้าย
export const ZORT_PAGE_BG = '#f0f2f9'     // พื้นหลังหน้า (แบน ไม่มีไล่สี)
export const ZORT_ROW_BG = '#f8f9fa'      // พื้นแถวในตาราง
export const ZORT_LINE = '#e8ecf8'        // เส้นคั่นแถว
export const ZORT_LINK = '#457ab2'        // ลิงก์ในตาราง (ฟ้าอมเทา ไม่ใช่ blue-600)

/* ── หัวจอ ────────────────────────────────────────────────────────────── */
export function PageHead({
  title, summary, actions, ปุ่มใต้หัวจอ = false,
}: {
  /** ข้อความหรือชิ้นส่วน (เช่น ชื่อ + รหัสตัวเล็กสีเทาแบบ ZORT) — วาดใน <h1> อย่างเดียว */
  title: ReactNode
  /** บรรทัดใต้ชื่อจอ เช่น "จำนวน 1,534 รายการ, มูลค่าทั้งหมด 1,804,130.3 บาท" */
  summary?: ReactNode
  actions?: ReactNode
  /** วางแถวปุ่ม **ใต้หัวจอ ชิดซ้าย** แทนบรรทัดเดียวกับหัวจอ (ค่าตั้งต้น = แบบเดิม)
   *
   *  🔴 **ทำไมเป็นตัวเลือก ไม่ใช่เปลี่ยนให้ทุกจอ** — วัดตำแหน่งปุ่ม `นำเข้าไฟล์ (Excel)`
   *     บนจอ ZORT 5 จอ ที่วิวพอร์ตเดียวกัน (15 ต.ค. 2569):
   *       Product x=777 y=82 · Contact x=763 y=82 · Buy x=699 y=82 · Bundle x=733 y=82
   *       **Sell x=230 y=164** ← จอเดียวที่ปุ่มอยู่ใต้หัวจอ
   *     ⇒ ผังเดิมของเรา (ชิดขวาบรรทัดหัวจอ) **ตรงกับ ZORT 4 ใน 5 จอ**
   *     ⇒ ⇒ ถ้าย้ายทุกจอตาม Sell เราจะตรงกับ **ข้อยกเว้นของเขา** และหลุดจากแบบที่เขาใช้ทั้งระบบ
   *  🔑 เสียงข้างมากคือกฎ · เสียงข้างน้อยคือค่าเฉพาะจอ ⇒ เปิดเฉพาะจอที่วัดแล้วว่าเขาทำแบบนี้
   *  📌 เหตุที่จอขายต้องลอกข้อยกเว้น: คนที่เปิด `/Sell/list` ทุกวันเห็นปุ่มอยู่ใต้หัวจอ
   *     ⇒ ย้ายให้ตรงกันบนจอนั้น = ไม่ต้องเรียนใหม่ (เหตุผลของเจ้าของร้าน ไม่ใช่ตัวอักษรของคำสั่ง)
   *
   *  🔄 **วัดซ้ำ 17 ต.ค. 2569 — ไม่มีจอ ZORT ไหนเป็นข้อยกเว้นแล้ว** (ใบสั่งท่านประธาน · ภาพ ZORT ยืนยัน)
   *     Sell x=794 y=82 · Quotation x=958 y=82 · Product · Buy · Contact · Bundle ล้วน y=82
   *     ⇒ ZORT ย้ายปุ่มจอขายขึ้นแถวบนภายใน 2 วันหลังที่เราวัด ⇒ ค่า "Sell x=230 y=164" ข้างบน **ไม่จริงแล้ว**
   *     ⇒ เอาออกจากจอขายและจอใบเสนอราคาแล้ว · **ตอนนี้ไม่มีจอไหนส่ง prop นี้**
   *  🔑 ทำไมยังเก็บ prop ไว้ ไม่ลบ: ZORT เปลี่ยนผังได้ภายในไม่กี่วัน (เพิ่งเห็นกับตา) ⇒ ถ้าวันหน้าวัดเจออีก
   *     จะได้เปิดรายจอได้ทันทีโดยไม่ต้องแก้ตัวประกอบร่วม · ตารางจับคู่ + เทสยังบังคับว่าจอที่ส่ง prop นี้ต้องมีหลักฐานวัด */
  ปุ่มใต้หัวจอ?: boolean
}) {
  if (ปุ่มใต้หัวจอ) {
    return (
      <div className="mb-4">
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e]">{title}</h1>
        {/* 📏 ZORT (วัด /Product/list 17 ต.ค. 2569): บรรทัดสรุปใต้หัวจอ Kanit 16 #3e3e3e ห่างหัวจอ 8 */}
        {summary && <div className="font-['Kanit','Boon',sans-serif] text-[16px] text-[#3e3e3e] mt-2">{summary}</div>}
        {actions && <div className="flex flex-wrap items-center gap-2 mt-3">{actions}</div>}
      </div>
    )
  }
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
      {/* 🔴 **บรรทัดสรุปยาวดันปุ่มตกลงไปใต้หัวจอ** (วัดเว็บจริง 17 ต.ค. 2569 จอรายการขาย 1280px):
             กล่องหัวจอกว้างตามบรรทัดสรุป 872px ⇒ ปุ่ม 315px ไม่พอที่ ⇒ flex-wrap ห่อปุ่มลงบรรทัดใหม่ y=179 (หัวจอ y=112)
             ZORT: ปุ่มอยู่บรรทัดหัวจอเสมอ บรรทัดสรุปห่อใต้ชื่อ ⇒ ให้กล่องหัวจอ **หดได้และห่อข้อความเอง** (flex-1 · ฐาน 18rem)
             จอแคบ (มือถือ) ฐาน 18rem + ปุ่ม ยังเกินความกว้าง ⇒ ปุ่มห่อลงใต้หัวจอเหมือนเดิม (ไม่ล้นจอ) */}
      <div className="min-w-0 flex-1 basis-[18rem]">
        {/* ⚠️ ZORT ใช้ฟอนต์ Prompt เหมือนเรา (ตรวจจาก zortout.com แล้ว) แต่หัวจอเขาน้ำหนัก 600
            ไม่ใช่ 700 และไม่บีบตัวอักษร — ของเดิมหนาและแน่นกว่าต้นแบบ */}
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e]">{title}</h1>
        {/* 📏 ZORT (วัด /Product/list 17 ต.ค. 2569): บรรทัดสรุปใต้หัวจอ Kanit 16 #3e3e3e ห่างหัวจอ 8 */}
        {summary && <div className="font-['Kanit','Boon',sans-serif] text-[16px] text-[#3e3e3e] mt-2">{summary}</div>}
      </div>
      {/* 🔴 **`shrink-0` ทำให้แถวปุ่มล้นจอบนมือถือ/แท็บเล็ต** (วัดจริง 16 ก.ย. 2569)
          flex-wrap ห่อได้ก็จริง แต่ `shrink-0` ห้ามกล่องหดลงต่ำกว่าความกว้างของเนื้อใน
          ⇒ จอสินค้าที่ 390px **ล้นออกไป 479px** · จอรายการขายล้น 199px · ที่ 820px ก็ยังล้น 107px
             อาการ: เลื่อนจอไปทางขวาแล้วเจอที่ว่าง · ปุ่มบางตัวโผล่นอกจอ (ร้านใช้แท็บเล็ตหน้าเคาน์เตอร์)
          ⇒ เปลี่ยนเป็น `min-w-0` ให้หดแล้วห่อบรรทัดได้จริง · จอกว้างยังเหมือนเดิมเพราะ justify-between */}
      {actions && <div className="flex flex-wrap items-center gap-2 min-w-0">{actions}</div>}
    </div>
  )
}

/* ── ช่องติ๊กเลือกแถว ──────────────────────────────────────────────────
   🔴 **วัดของจริง 16 ก.ย. 2569 บนความกว้างแท็บเล็ต (820px)**: ช่องติ๊กมาตรฐานของเบราว์เซอร์
      มีขนาดกดได้แค่ **13×13 px** ทั้งที่ช่องตารางกว้าง 37×100 px
      ⇒ ร้านใช้แท็บเล็ตที่หน้าเคาน์เตอร์ · นิ้วคนกดพลาดบ่อยและไปโดนแถว (ทั้งแถวเปิดรายละเอียด)
      ⇒ ใช้ `label` ครอบให้ **ทั้งช่องเป็นเป้ากด** และขยายตัวช่องเป็น 16px
   ⚠️ ทั้งแถวของบางจอกดแล้วเปิดใบ ⇒ ต้อง `stopPropagation` ที่ตัวป้าย ไม่งั้นติ๊กแล้วจอเด้ง */
export function RowCheck({ checked, onChange, label, disabled, title, indeterminate }: {
  checked: boolean
  onChange: (v: boolean) => void
  /** ข้อความสำหรับเครื่องอ่านหน้าจอ เช่น `เลือก ${sku}` */
  label: string
  disabled?: boolean
  title?: string
  /** ติ๊กบางส่วน (ใช้กับช่องติ๊กหัวตาราง) */
  indeterminate?: boolean
}) {
  return (
    <label
      /* ⚠️ ช่องแรกของตารางแคบ (~16px) ⇒ `w-full` ไม่ช่วยอะไร — ต้องกำหนดเป้ากดขั้นต่ำเอง
         32×32 เป็นขั้นต่ำที่พอสำหรับนิ้ว (ยังไม่ถึง 44 ของ Apple แต่ไม่ดันคอลัมน์อื่นจนเบียด) */
      /* ⚠️ ไม่ใช้ระยะขอบติดลบดึงเป้ากดออกนอกช่อง — เคยลองแล้วเป้าไปทับแถว/หัวตารางข้าง ๆ
         แล้วกดมุมล่างซ้ายไม่ติ๊ก (วัดจริง 16 ก.ย. 2569) ⇒ ให้เป้าอยู่ในช่องของตัวเอง */
      /* ✅ CEO 1 ธ.ค. 20:00: จอกว้าง (≥1024 · lg) = เป้าตาม ZORT 22 (ใช้เมาส์) · จอแคบ/มือถือ = 32 เพื่อนิ้ว — media query เดียว ไม่ใช้ระยะติดลบ */
      className={`flex ${เหมือนZORT ? 'min-w-[32px] min-h-[32px] lg:min-w-[22px] lg:min-h-[22px]' : 'min-w-[32px] min-h-[32px]'} items-center justify-center ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      title={title}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        type="checkbox"
        aria-label={label}
        /* 📏 โหมดเหมือน ZORT: กล่องติ๊ก 13 แบบ ZORT (เดิม 16 · วิจารณ์ impeccable 21 ต.ค. 2569) — เป้ากด 32 รอบกล่องยังเท่าเดิม */
        className={เหมือนZORT ? 'w-[13px] h-[13px]' : 'w-4 h-4'}
        checked={checked}
        disabled={disabled}
        ref={(el) => { if (el) el.indeterminate = !!indeterminate }}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  )
}

/* ── แถบคำสั่งของแถวที่เลือก ───────────────────────────────────────────
   🔴 **ทำไมต้องติดขอบล่าง ไม่ใช่วางเหนือตาราง** (เจอตอนลองใช้ด้วยนิ้วบนแท็บเล็ต 16 ก.ย. 2569)
      แถบที่โผล่เหนือตาราง **ดันทั้งตารางเลื่อนลง** ⇒ ติ๊กใบแรกเสร็จ แถวขยับ
      แล้วนิ้วที่กำลังจะกดใบที่สองไปโดน "แถวอื่น" หรือ "เลือกทั้งหน้า" (เกิดจริงตอนวัด: ติ๊กไป 33 ใบ)
   ⇒ วางไว้ **ท้ายตาราง** แล้วให้ `sticky bottom-0`:
      · โผล่/หายแล้วแถวในตารางไม่ขยับสักพิกเซล
      · เลื่อนดูรายการยาว ๆ แถบยังอยู่กับตาตลอด (คนแพ็กของเลือกไปเลื่อนไป)
   ⚠️ ต้องมีพื้นทึบ ไม่งั้นตัวหนังสือแถวล่างทะลุขึ้นมาอ่านปนกัน */
export function BulkBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 mt-2 flex flex-wrap items-center gap-2 text-[12.5px]
      bg-[#eef1fa] border border-[#c9d4f5] rounded px-3 py-2 shadow-[0_-2px_8px_rgba(34,42,87,0.08)]">
      {children}
    </div>
  )
}

/* ── ปุ่ม ──────────────────────────────────────────────────────────────
   ZORT ใช้ปุ่มทรงแคปซูล — ปุ่มรองพื้นขาวขอบเทา · ปุ่มหลักพื้นน้ำเงินเข้ม */
export function BtnPrimary({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className="text-[16px] leading-6 font-normal text-white rounded-full px-5 py-[9px] transition-opacity hover:opacity-90 disabled:opacity-50"
      style={{ background: ZORT_BLUE }}
    >
      {children}
    </button>
  )
}
/* 📏 ZORT (วัด 17 ต.ค. 2569): ปุ่มหลัก Kanit 16 น้ำหนัก 400 ขาวบน #4165ed สูง 42 · ปุ่มรอง #868e96 บนพื้น #f1f3f5 สูง 42 */
export function BtnGhost({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className="text-[16px] leading-6 font-normal text-[#868e96] bg-[#f1f3f5] rounded-full px-5 py-[9px] hover:bg-[#e9ecef] transition-colors disabled:opacity-50"
    >
      {children}
    </button>
  )
}

/* ── แถวค้นหา ──────────────────────────────────────────────────────────── */
export function SearchRow({
  value, onChange, onSubmit, placeholder, zortPlaceholder, right, advanced, rightShrink,
}: {
  value: string
  onChange: (v: string) => void
  onSubmit: () => void
  placeholder?: string
  /** คำในช่องของจอ ZORT คู่นี้ (เช่น "พิมพ์คำค้นหา") — โหมดเหมือน ZORT ใช้คำนี้ ส่วน placeholder ของเรา (บอกว่าค้นอะไรได้) ย้ายไปเป็น title/ชื่อช่อง ไม่หาย */
  zortPlaceholder?: string
  /** ฝั่งขวา — ZORT วางตัวเลือกช่วงเวลากับปุ่มตัวกรองไว้ตรงนี้ */
  right?: ReactNode
  /** ลิงก์ "ค้นหาขั้นสูง" ข้างช่องค้นหา */
  advanced?: ReactNode
  /** ฝั่งขวาเป็นข้อความยาว (ไม่ใช่ปุ่ม) ⇒ ให้หดอยู่บรรทัดเดียวกับช่องค้นหาแทนการตกลงไปขึ้นแถวใหม่
   *  (flex-wrap ตัดแถวจากความกว้างเต็มของข้อความ ⇒ ข้อความยาวตกแถวเสมอ · basis 280 = จอแคบยังตกแถวเองได้) */
  rightShrink?: boolean
}) {
  return (
    /* 📐 โหมดเหมือน ZORT — วัดตำแหน่งจริง (CSS px) /Bundle/list 18 ต.ค. 2569: บรรทัด "จำนวน" ล่าง 144 → ช่องค้นหา 164–204 → หัวตาราง 224
       ของเราเดิม ช่องค้นหา 160–200 แล้วต่อด้วยแท็บ/ตารางห่าง 16 (บางจอ 12) ⇒ เลื่อนลง 4 และเว้นล่าง 20 (mb-5)
       ⚠️ เลื่อนลงต้องใช้ pt-1 ไม่ใช่ mt-1 — mt-1 ยุบรวมกับ mb-4 ของ PageHead (margin collapse) ⇒ ไม่ขยับเลย
          (รอบแรกใช้ mt-1 · วัดบน preview ได้ 160 เท่าเดิม ทั้งที่ class ขึ้นครบ) */
    <div className={`flex flex-wrap items-center gap-3 ${เหมือนZORT ? 'pt-1 mb-5' : 'mb-4'}`}>
      {/* 📱 กล่องแม่กว้าง 400 แต่ไม่เกินแถว — เดิมช่องค้น w-[400px] max-w-full ในกล่องที่ไม่จำกัดกว้าง ⇒ จอ 375 เลื่อนแนวนอนทุกจอรายการ (วัด 21 ต.ค. 2569: 9 จอ กว้าง 416) */}
      <div className="relative w-[400px] max-w-full">
        {/* 📐 โหมดเหมือน ZORT: แว่นขยายเส้นสีเทา (ภาพจอรายการ ZORT 20 ต.ค. 2569 · วาดเอง ไม่ใช้ฟอนต์ไอคอนของ ZORT) แทนอีโมจิ */}
        {เหมือนZORT
          ? <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#868e96" strokeWidth={1.4} strokeLinecap="round" className="absolute left-4 top-1/2 -translate-y-1/2"><circle cx={7} cy={7} r={5.5} /><path d="M11 11l4 4" /></svg>
          : <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[12.5px]">🔍</span>}
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') onSubmit() }}
          placeholder={เหมือนZORT && zortPlaceholder ? zortPlaceholder : placeholder}
          title={เหมือนZORT && zortPlaceholder ? placeholder : undefined}
          aria-label={placeholder}
          className={`w-full h-10 text-[14px] text-[#3e3e3e] border border-[#adb5bd] rounded-[24px] ${เหมือนZORT ? 'pl-[42px]' : 'pl-9'} pr-3 py-2 focus:outline-none focus:border-[#868e96]`} /* ZORT ช่องซ้าย 42 (วัด DOM 20 ต.ค. 2569) */
        />
      </div>
      {advanced}
      {right && <div className={`flex flex-wrap items-center gap-2 ml-auto ${rightShrink ? 'flex-1 basis-[280px] min-w-0 justify-end' : ''}`}>{right}</div>}
    </div>
  )
}

/** ลิงก์ข้อความสีน้ำเงินแบบที่ ZORT ใช้ ("ค้นหาขั้นสูง" · "แพ็คสินค้า") */
export function LinkText({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...p} className="text-[12.5px] text-blue-600 hover:underline">{children}</button>
  )
}

/* ── แท็บสถานะ (มีจำนวนในวงเล็บ + ขีดน้ำเงินใต้ตัวที่เลือก) ───────────────── */
/* ZORT ใส่ตัวเลขเฉพาะแท็บงานค้าง (รอโอน · รอชำระ · จัดส่งด่วน) — แท็บชุดนี้ไม่มีเลข (อ่านจอ /Sell/list · /Quotation/list · /Buy/list · /Warehouse/Transferlist 29 พ.ย. 2569)
   ยอดยังดูได้จากหัวจอและ title ของแท็บ */
const ZORTไม่ใส่เลข = new Set(['ทั้งหมด', 'สำเร็จ', 'อนุมัติแล้ว'])
export function Tabs({
  tabs, active, onChange, right, แถบขาว,
}: {
  /* 🔴 **`ปิดไว้` มีเพราะแท็บที่กดได้แต่ไม่ทำอะไร อ่านไม่ออกว่าตั้งใจหรือพัง**
     เจอของจริง 4 ต.ค. 2569 ตอนกวาดกดจริง: แท็บ `ลูกค้า` / `คู่ค้า` ของจอผู้ติดต่อ
     ถูกกันไว้ด้วย `if (id && !hasType) return` ในตัวจอ ⇒ **กดได้ แต่ไม่มีอะไรเกิดขึ้น**
     ⇒ ตัวกวาดรายงานว่า "กดสองรอบในสองสถานะแล้วจอไม่เปลี่ยน" = เข้าข่ายปุ่มตาย
        และคนใช้ก็อ่านไม่ออกเหมือนกันว่าตั้งใจปิด (คำอธิบายอยู่ใต้แถบแท็บ ต้องกวาดตาลงไปอ่าน)
     🔑 เจตนาต้องอยู่ใน **ตัวปุ่มเอง** ไม่ใช่ในย่อหน้าใต้แถบ ⇒ `disabled` + `title` บอกเหตุ
        ⇒ ทั้งคนและเครื่องแยก "ปิดไว้" ออกจาก "ตาย" ได้ที่จุดเดียวกัน */
  tabs: { id: string; label: string; count?: number; ปิดไว้?: string }[]
  active: string
  onChange: (id: string) => void
  right?: ReactNode
  /** โหมดเหมือน ZORT: แถบแท็บอยู่บนการ์ดขาวเดียวกับตาราง ไม่มีช่องซ้าย (วัด DOM: ระยะเยื้องมาจากช่องในของปุ่มแท็บเอง) (ภาพ /Quotation/list · /Sell/list 19 ต.ค. 2569)
   *  ใช้กับจอที่วางแท็บเดี่ยว ๆ · จอที่มีแถวครอบ (แท็บ + ปุ่มโหลดใหม่) ให้ทำขาวที่แถวครอบแทน ไม่งั้นช่องซ้ายซ้อนสองชั้น */
  แถบขาว?: boolean
}) {
  return (
    /* 🔴 **แถบแท็บต้องเลื่อนในตัวเอง ห้ามดันทั้งหน้าให้กว้างเกินจอ** (แก้ 19 ก.ย. 2569)
       เจอตอนกวาดจอที่ความกว้างมือถือ 390px: `/core/sales` ทั้งหน้ากว้าง 469px ⇒ **ล้น 79px**
       ⇒ ต้องเลื่อนซ้าย-ขวาทั้งหน้าเพื่ออ่านตาราง และหัวจอก็เลื่อนตามไปด้วย
       เหตุ: แท็บเพิ่มจาก 5 เป็น 6 ตัวคืนนี้ (ท่อส่ง `statusesAll` ⇒ มีแท็บ Returned เพิ่ม)
       🔑 **ของเดิมไม่ได้พัง — มันโตข้ามเส้นเฉย ๆ** (คลาสเดียวกับ display-limits-cant-decide)
          และวันที่ ZORT เพิ่มสถานะใหม่ แท็บจะโผล่เองอีก ⇒ ต้องกันไว้ที่คอมโพเนนต์ ไม่ใช่รายจอ
       ⚠️ `overflow-x-auto` ต้องมากับ `flex-none` ที่ปุ่ม ไม่งั้น flex จะบีบปุ่มให้แคบแทนที่จะเลื่อน */
    <div role="tablist" className={`flex items-center gap-1 border-b border-gray-200 mb-0 overflow-x-auto ${แถบขาว && เหมือนZORT ? 'bg-white pr-4' : ''}`}>
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          disabled={!!t.ปิดไว้}
          title={t.ปิดไว้ || (เหมือนZORT && ZORTไม่ใส่เลข.has(t.label) && typeof t.count === 'number' ? `${t.count.toLocaleString('th-TH')} รายการ` : undefined)}
          /* 🔴 **แท็บที่เลือกอยู่เคยบอกด้วยสีเท่านั้น** (เจอ 4 ต.ค. 2569 ตอนกวาดกดจริง)
             `active === t.id` เปลี่ยนแค่ `className` ⇒ ตัวหนังสือบนจอไม่เปลี่ยนเลย
             ⇒ **ทั้งตัวทดสอบและโปรแกรมอ่านหน้าจอไม่รู้ว่าตอนนี้อยู่แท็บไหน**
             🔑 สถานะที่เห็นได้ด้วยสีเท่านั้น = สถานะที่ตรวจไม่ได้ และคนตาไม่ดีใช้ไม่ได้
             ⇒ ใส่ `role="tab"` + `aria-selected` ที่ **คอมโพเนนต์** ⇒ ทุกจอที่ใช้ Tabs ได้มาฟรี */
          role="tab"
          aria-selected={active === t.id}
          /* 📐 แท็บตาม ZORT: Kanit 16px น้ำหนัก 400 · แท็บที่เลือกสีน้ำเงิน rgb(65,101,237) (วัด 17 ต.ค. 2569) */
          className={`text-[16px] ${แถบขาว && เหมือนZORT ? 'px-4 border-b-[3px]' : 'px-3.5 border-b-2'} py-[11px] -mb-px transition-colors whitespace-nowrap flex-none ${
            t.ปิดไว้
              /* โหมด ZORT: ZORT ไม่มีแท็บปิด — หน้าตาเท่าแท็บปกติ บอกเหตุด้วย title + cursor (CEO 20:26 รับ aria-disabled แทนจาง) */
              ? (เหมือนZORT ? 'border-transparent font-light text-[#adb5bd] cursor-not-allowed' : 'border-transparent text-gray-300 cursor-not-allowed')
              : active === t.id
                ? 'border-[#4165ed] text-[#4165ed]'
                : 'border-transparent font-light text-[#adb5bd] hover:text-[#3e3e3e]' /* ZORT แท็บที่ไม่ได้เลือก: น้ำหนัก 300 สี #adb5bd สูง 48 (วัด 17 ต.ค. 2569) */
          }`}
        >
          {t.label}
          {typeof t.count === 'number' && !(เหมือนZORT && ZORTไม่ใส่เลข.has(t.label)) && <span className="text-gray-400"> ({t.count.toLocaleString('th-TH')})</span>}
        </button>
      ))}
      {right && <div className="ml-auto pb-1">{right}</div>}
    </div>
  )
}

/* ── ป้ายกลมบอกสถานะ ───────────────────────────────────────────────────
   ZORT: เขียว = สำเร็จ/ชำระครบ · ส้ม = รอโอน/รอชำระ · แดง = ยกเลิก · เทา = อื่น ๆ */
export type PillTone = 'green' | 'orange' | 'red' | 'gray' | 'blue'
/* สีป้ายวัดจากภาพจริงเช่นกัน — ZORT ใช้พื้นอ่อนมากกับตัวหนังสือเข้มปานกลาง
   เขียว พื้น #d8fef2 ตัว #458e72 · ส้ม พื้น #fef8e8 ตัว #de9353 · ฟ้า(COD) พื้น #edf6fe ตัว #498dd8 */
const PILL: Record<PillTone, string> = {
  green: 'bg-[#d8fef2] text-[#458e72]',
  orange: 'bg-[#fef8e8] text-[#de9353]',
  red: 'bg-red-50 text-red-600',
  gray: 'bg-gray-100 text-gray-600',
  blue: 'bg-[#edf6fe] text-[#498dd8]',
}
/* 📐 โหมดเหมือน ZORT — วัด DOM 18 ต.ค. 2569 (/Bundle/list · /Quotation/list): span.z-badge--sm
   Boon 14px 400 · ขอบมน 24px · ช่องใน 4px 12px · บรรทัด 14px
   เขียว(success) ตัว rgb(31,144,112) พื้น rgb(206,255,241) · แดง(error) ตัว rgb(211,53,53) พื้น rgb(255,235,235)
   ส้ม/ฟ้า/เทา ยังไม่ได้วัดจาก DOM ⇒ คงสีเดิมที่วัดจากภาพ */
const PILL_ZORT: Partial<Record<PillTone, string>> = {
  green: 'bg-[rgb(206,255,241)] text-[rgb(31,144,112)]',
  red: 'bg-[rgb(255,235,235)] text-[rgb(211,53,53)]',
  /* วัด DOM ซ้ำ 19 ต.ค. 2569 (/Sell/list · /Quotation/list · /Logistics/list): z-badge--waiting · z-badge--progress
     ค่าเดิมของสองสีนี้ประมาณจากภาพ (#de9353/#fef8e8 · #498dd8/#edf6fe) ⇒ ใช้ค่าจาก DOM ในโหมด */
  orange: 'bg-[rgb(255,248,230)] text-[rgb(234,144,67)]',
  blue: 'bg-[rgb(235,246,255)] text-[rgb(47,141,222)]',
}
/** สีป้ายตามโทน (ค่า DOM ของ ZORT ถ้ามี · ไม่มีใช้สีเดิม) — ให้จอที่ทำป้ายขนาดอื่นเองใช้สีชุดเดียวกัน */
export const PILL_ZORT_CLASS = (tone: PillTone): string => PILL_ZORT[tone] || PILL[tone]
/** ป้าย COD — ZORT: span.z-badge--progress Boon 12px 700 · rgb(47,141,222) บน rgb(235,246,255) · ขอบมน 10 · ช่องใน 3px 7px (วัด 19 ต.ค. 2569)
 *  นอกโหมดคงป้ายเหลืองเดิม */
export const COD_BADGE = เหมือนZORT
  ? 'inline-block text-[12px] font-bold leading-none rounded-[10px] px-[7px] py-[3px] text-[rgb(47,141,222)] bg-[rgb(235,246,255)]'
  : 'text-[11.5px] font-semibold text-amber-800 bg-amber-100 rounded px-1.5 py-0.5'
export function Pill({ tone = 'gray', children }: { tone?: PillTone; children: ReactNode }) {
  if (เหมือนZORT) return (
    <span className={`inline-block text-[14px] leading-[14px] font-normal rounded-[24px] px-3 py-1 whitespace-nowrap ${PILL_ZORT[tone] || PILL[tone]}`}>
      {children}
    </span>
  )
  return (
    <span className={`inline-block text-[11.5px] font-semibold rounded-full px-2.5 py-0.5 whitespace-nowrap ${PILL[tone]}`}>
      {children}
    </span>
  )
}

/** เดาโทนสีจากข้อความสถานะไทย/อังกฤษที่ระบบเรามีจริง
 *  ⚠️ ไม่รู้จัก = เทา ห้ามเดาเป็นเขียว — สถานะแปลก ๆ ที่ขึ้นเขียวคือจอโกหก
 *
 *  🔴 **ตัวนี้แปลง "คำ" เป็น "สี" เท่านั้น ปลอดภัยข้ามแพลตฟอร์ม — แต่ตัวแปล "คำ" ไม่ปลอดภัย**
 *     (ฝั่งท่อเตือน 6 ก.ย. 2569 ตอนต่อ TikTok)
 *     สถานะ TikTok มีสองภาษา: ผ่าน ZORT เป็นรหัสตัวเลข (121/130/140) ·
 *     ท่อตรงเป็นตัวหนังสือ (COMPLETED/CANCELLED) **ซึ่งสะกดชนกับ Shopee เป๊ะ**
 *     ⇒ ห้ามเอาค่าจากตาราง tiktok_orders ไปแปลด้วย STATUS_TH ของจอรายการขาย
 *       (แผนที่นั้นทำไว้สำหรับค่าดิบของ ZORT: Success/Voided/Pending/Waiting)
 *       แปลข้ามแหล่งเมื่อไหร่ **ยอดจะไปกองผิดแพลตฟอร์มแบบเงียบ ๆ** ไม่มีอะไรฟ้อง
 *     ⇒ ถ้าวันไหนทำจอที่โชว์ค่าจาก tiktok_orders ตรง ๆ **ต้องมีแผนที่ของ TikTok แยกต่างหาก
 *       และรับรหัสตัวเลขด้วย** ไม่ใช่ยืมของเดิม */
export function toneOfStatus(s: string): PillTone {
  const t = String(s ?? '').toLowerCase()
  if (/ยกเลิก|cancel|void|คืน/.test(t)) return 'red'
  /* 18 ต.ค. 2569: เติม success — ค่าดิบของ ZORT คือ `Success` (= สำเร็จ / อนุมัติแล้ว) แต่ไม่เข้าคำไหนเลย
     ⇒ ป้ายขึ้นเทาในจอใบเสนอราคา/ขนส่ง/รายการขาย ทั้งที่ ZORT เป็นเขียว (z-badge--success · เทียบภาพ preview 6ad4b257f0) */
  if (/สำเร็จ|complete|done|paid|ชำระครบ|approve|success/.test(t)) return 'green'
  if (/รอ|pending|wait|unpaid|ค้าง/.test(t)) return 'orange'
  return 'gray'
}

/* ── ตาราง ─────────────────────────────────────────────────────────────
   หัวตารางตัวเล็กสีเทา · เส้นคั่นบาง · แถวมี hover · ตัวเลขชิดขวา */
/** กล่องตารางแบบ ZORT สำหรับจอที่สร้างกล่องเอง (ไม่ได้ใช้ TableWrap) — ค่าเดียวกับ TableWrap ในโหมดเหมือน ZORT
 *  ใช้: ผู้ใช้งาน · สิทธิ์การใช้งาน (เปลี่ยนที่นี่ที่เดียว ทุกจอตามกัน) */
export const ZORT_TABLE_SHADOW = '0 3px 6px #4165ed1a'
export const ZORT_TABLE_BOX = 'zort-table bg-white overflow-hidden [&_tbody_tr]:h-[41.3px]'

/** ล้นได้: ตารางแถวน้อยที่เมนู ⋮ ต้องล้นพ้นกล่องลงมาแบบ ZORT (เช่นคลัง 3 แถว ภาพ x_t2b/whmenu_1) — ปิดการเลื่อนแนวนอน ใช้กับตารางคอลัมน์น้อยเท่านั้น */
export function TableWrap({ children, แถว38, แถว36, ล้นได้ }: { children: ReactNode; แถว38?: boolean; แถว36?: boolean; ล้นได้?: boolean }) {
  /* ⚠️ พื้นตารางของ ZORT ไม่ใช่ขาวสนิท — วัดได้ #f8f9fa (พบ 85% ในบริเวณแถว)
     ขาวสนิทบนพื้นหน้า #f0f2f9 จะดูตัดกันแรงกว่าของจริง */
  /* 📏 **วัด DOM ZORT 5 จอ 17 ต.ค. 2569** (แทนค่าที่เคยวัดจากพิกเซลภาพข้างบน):
     กล่องตาราง พื้นขาว · เงา rgba(65,101,237,.1) 0 3px 6px · ไม่มีขอบ · มุมเหลี่ยม
     หัวตาราง #e8ecef · **ไม่มีเส้นคั่นแถว** ใช้แถวสลับสี #f8f9fa แทน ⇒ กฎอยู่ที่ `.zort-table` ใน globals.css */
  return (
    /* 📐 โหมดเหมือน ZORT — วัด 19 ต.ค. 2569 (/Warehouse/Transferlist): แถว ZORT สูงต่ำสุด 41.3px
       เพราะช่องติ๊กทุกแถว (กล่อง 25px + ช่องใน 16) · ของเรา 40px ในจอที่ไม่มีช่องติ๊ก ⇒ แถวเหลื่อมสะสม 1.3px ต่อแถว
       ⇒ ความสูงแถวขั้นต่ำ 41px (เป็นขั้นต่ำ แถวที่สูงกว่าไม่กระทบ) · นอกโหมดเหมือนเดิม */
    <div className={`zort-table bg-white ${ล้นได้ ? 'overflow-visible' : 'overflow-hidden'} ${เหมือนZORT ? (แถว36 ? '[&_tbody_tr]:h-[36px]' : แถว38 ? '[&_tbody_tr]:h-[38px]' : '[&_tbody_tr]:h-[41.3px]') : ''}`} style={{ boxShadow: ZORT_TABLE_SHADOW }}>{/* แถว36: ตารางสินค้าจม /Dashboard/ProductReport ZORT แถวขั้นต่ำ 36 (บรรทัดเดียว 20 + ช่องบนล่าง 8 · ภาพ zc1f/z18 29 ธ.ค.) — แถวที่มีชื่อ+หมวดหมู่สองบรรทัดยังสูง 56 ตามเนื้อ */}{/* แถว38: จอที่ ZORT แถวสูง 38 (/Contact/list วัด 30 พ.ย.) — ค่าตั้งต้น 41.3 มาจาก /Warehouse/Transferlist */}
      <div className={ล้นได้ ? undefined : 'overflow-x-auto'}>{children}</div>
    </div>
  )
}
/* 📐 **ช่องว่างซ้าย/ขวาของเซลล์ = 8px (`px-2`) ตาม ZORT** — เปลี่ยนจาก `px-3` (12px) 15 ต.ค. 2569
   📏 วัดค่าที่เบราว์เซอร์ใช้จริง (`getComputedStyle`) บนจอ ZORT **3 จอ**:
      `/Contact/list` 8px/8px · `/Bundle/list` 8px/8px · `/Warehouse/list` 8px/8px
      (ตัวอักษรของเขา 14px · `white-space: normal` · **ไม่มีจุดไข่ปลา** = เขาตัดบรรทัด ไม่ตัดตัวอักษร)
   🔑 เหตุที่คุ้ม: 12⇒8 คืนความกว้าง **4px × 2 ด้าน × จำนวนคอลัมน์** โดย **ไม่ตัดข้อมูลแม้ตัวเดียว**
      (ตารางจอขาย 11 คอลัมน์ ⇒ คืน ~88px) ⇒ ต่างจากการใส่เพดาน/ตัดคำซึ่งจ่ายด้วยข้อมูลที่คนอ่านไม่เห็น
   ⚠️ เป็นของร่วมหลายจอ ⇒ ถ้าวันหนึ่งจะขยับอีก **ต้องวัดต้นแบบใหม่ ≥3 จอก่อน** และวัดผลหลังเปลี่ยนทุกครั้ง */
/* 📐 ขนาด/สีตาม ZORT (วัด /Sell/list 17 ต.ค. 2569 · ท่านประธานสั่ง font สี ขนาด เหมือน 100%):
   หัวคอลัมน์ Lato 12px rgb(134,142,150) · เซลล์ Boon 14px rgb(62,62,62) */
/* ⚠️ แก้ 18 ต.ค. 2569: "Lato 12 เทา" ข้างบนวัดได้จาก **ช่อง # เท่านั้น** — วัด DOM ใหม่ทุกช่อง
   (/Sell/list · /Quotation/list · /Bundle/list): หัวช่องอื่นเป็น **Kanit 14** (#3e3e3e · ช่องที่เรียงได้เป็นลิงก์ #337ab7)
   ⇒ ในโหมดเหมือน ZORT หัวช่องเป็น Kanit 14 · ช่อง # ใช้ TH_NO (Lato 12 เทา ตามที่วัดถูกแล้ว) */
const TH_LATO = 'text-left font-normal text-[12px] text-[#868e96] px-2 py-2.5 whitespace-nowrap'
/* 📏 หัวตารางโหมดเหมือน ZORT — วัด DOM 20 ต.ค. 2569 (/Quotation/list · /Product/list · /Contact/list):
   ช่องใน 12/8 · บรรทัด 20 · ชิดล่าง (vertical-align: bottom) ⇒ หัวบรรทัดเดียวสูง 45 (ของเรา 42: ช่องใน 10 บรรทัด 21 กึ่งกลาง)
   หัวที่ตกสองบรรทัด ZORT ชิดล่าง ⇒ ข้อความหัวคอลัมน์อื่นในแถวเดียวกันอยู่ระดับเดียวกับบรรทัดล่าง */
const หัวZ = 'py-3 leading-5 align-bottom'
export const TH_NO = เหมือนZORT ? TH_LATO.replace('py-2.5', หัวZ) : TH_LATO
export const TH = เหมือนZORT
  /* เขียนคลาสเต็มเป็นสตริง ไม่แทรก ${หัวZ}: เทส ผังเทียบ-ZORT อ่านค่าจากสตริงในเครื่องหมายคำพูด — template literal ทำให้มันอ่านชื่อฟอนต์ในวงเล็บเหลี่ยมเป็นค่าคลาส (ตกลวง 20 ต.ค. 2569 · ห้ามใส่เครื่องหมายคำพูดในคอมเมนต์ตรงนี้ด้วย) */
  ? "text-left font-normal font-['Kanit','Boon',sans-serif] text-[14px] text-[#3e3e3e] px-2 py-3 leading-5 align-bottom whitespace-nowrap"
  : TH_LATO
export const THR = เหมือนZORT
  ? "text-right font-normal font-['Kanit','Boon',sans-serif] text-[14px] text-[#3e3e3e] px-2 py-3 leading-5 align-bottom whitespace-nowrap"
  : 'text-right font-normal text-[12px] text-[#868e96] px-2 py-2.5 whitespace-nowrap'
/** หัวคอลัมน์แบบ Kanit 14 #3e3e3e — ZORT ใช้ที่ /Logistics/list กับ /Product/Categorylist (วัด 17 ต.ค. 2569) ไม่ใช่ Lato 12 เหมือนจออื่น */
/* หัวช่องติ๊กเลือกทั้งหน้า — ป้ายเป้ากด 32 (RowCheck · กันนิ้วพลาดบนแท็บเล็ต) ทำให้หัวแถวสูง 57 ทั้งแถว ขณะที่ ZORT สูง 45 (DOM /Buy/List 21 ต.ค. 2569)
   ⇒ โหมดเหมือน ZORT ลดช่องในบนล่างเฉพาะช่องนี้เป็น 6 ⇒ 6+32+6+1 = 45 · เป้ากดเท่าเดิม · เขียนเป็นสตริงเต็มตามเหตุผลของ TH ข้างบน */
export const TH_CHECK = เหมือนZORT
  ? "text-left font-normal font-['Kanit','Boon',sans-serif] text-[14px] text-[#3e3e3e] px-0 py-1.5 leading-5 align-middle whitespace-nowrap w-[34px] lg:w-[var(--ติ๊กZ,34px)]" /* ZORT: ช่องติ๊กหัวตารางอยู่กลางแถวหัว (ภาพ /Contact/list 30 พ.ย.) · กว้างด้วย กว้างช่องติ๊ก() */
  : TH
export const TH_KANIT = `text-left font-normal font-['Kanit','Boon',sans-serif] text-[14px] text-[#3e3e3e] px-2 ${เหมือนZORT ? หัวZ : 'py-2.5'} whitespace-nowrap`
export const THR_KANIT = `text-right font-normal font-['Kanit','Boon',sans-serif] text-[14px] text-[#3e3e3e] px-2 ${เหมือนZORT ? หัวZ : 'py-2.5'} whitespace-nowrap`
/* 📐 วัดซ้ำ 19 ต.ค. 2569 (/Quotation/list · /Sell/list): เซลล์ Boon 14px **บรรทัด 20px** (ของเราเดิม 21px ⇒ ชื่อยาวที่ตกหลายบรรทัดสูงกว่า ZORT บรรทัดละ 1px)
   ⇒ โหมดเหมือน ZORT ใส่ leading-5 · นอกโหมดเหมือนเดิม */
export const TD = เหมือนZORT
  ? 'px-2 py-2 text-[14px] leading-5 text-[#3e3e3e] align-top'
  : 'px-2 py-2 text-[14px] text-[#3e3e3e] align-top'
/* ช่องติ๊กของแถว — คู่กับ TH_CHECK · โหมดเหมือน ZORT ไม่มีช่องในข้าง (คอลัมน์เหลือ 32 = เป้ากด · เดิม 48 จาก px-2 สองข้าง ⇒ ทุกคอลัมน์เลื่อนขวา ~16 จาก ZORT)
   · pt-0.5 ให้กึ่งกลางกล่องตรงบรรทัดแรกของแถว (ZORT กล่องอยู่แนวเดียวกับตัวหนังสือ · วิจารณ์ impeccable 21 ต.ค. 2569) */
/* 📏 โหมด ZORT: ช่องติ๊กของ ZORT สูง 21 + ช่องใน 8/8 ⇒ แถวบรรทัดเดียวสูง 38 (วัด /Contact/list 30 พ.ย. — เดิมกล่องกด 32 ดันแถวเป็น 42) */
/** ความกว้างคอลัมน์ช่องติ๊ก — CEO 1 ธ.ค. 20:00: โหมด ZORT จอ ≥1024 (lg) = ค่าที่วัดจาก ZORT รายจอ · จอแคบ = 34 (เป้านิ้ว)
 *  ใช้คู่กับ TH_CHECK (คลาส w-[34px] lg:w-[var(--ติ๊กZ)]) · โหมดปกติ = 34 ทุกจอ */
export function กว้างช่องติ๊ก(zortPx: number): CSSProperties {
  return เหมือนZORT ? ({ ['--ติ๊กZ' as string]: `${zortPx}px` } as CSSProperties) : { width: 34 }
}
export const TD_CHECK = เหมือนZORT
  ? "px-0 py-2 align-top text-center font-['Lato','Boon',sans-serif] text-[12px]" /* ZORT: ช่องติ๊ก Lato 12 จัดกลาง (วัด 30 พ.ย. 21:55) */
  : TD
/* 📏 29 ธ.ค. c3-tblnum (ส้ม: วัด3 เห็นซ้ำแถว 98/67/18): ช่องตัวเลขชิดขวาของ ZORT เป็นฟอนต์ Lato — ภาพ ZORT ตัวปิด c1 (priv/v2120 z67 z98 z18 · c3n/z100)
   จุดปิดในช่องตัวเลข ZORT ตัวโตเข้ม (จุดของ Lato) ขณะที่ช่องลิงก์/ข้อความ (Boon) จุดเล็กบางทั้งสองฝั่ง · ของเราเดิม Boon ⇒ จุดเล็กจาง
   แถว 100 ใส่ Lato ที่ช่องตัวเลขแล้วแถบตารางลด 1.4→0.3 · ตัวเลขไทย/ข้อความไทยในช่องยังตกไป Boon ⇒ ใช้คู่ Lato,Boon */
export const เลขZ = เหมือนZORT ? "font-['Lato','Boon',sans-serif]" : ''
export const TDR = เหมือนZORT
  ? "px-2 py-2 font-['Lato','Boon',sans-serif] text-[14px] leading-5 text-[#3e3e3e] align-top text-right whitespace-nowrap"
  : 'px-2 py-2 text-[14px] text-[#3e3e3e] align-top text-right whitespace-nowrap'
/** ช่องวันที่ในตาราง — ZORT เป็นสีเดียวกับเซลล์อื่น #3e3e3e (วัด 19 ต.ค. 2569) · ของเราเดิมเทา text-gray-600 */
export const TD_DATE = เหมือนZORT ? `${TD} whitespace-nowrap` : `${TD} whitespace-nowrap text-gray-600`
/* 📐 ช่องสถานะ/ชำระเงิน — วัด /Buy/list 18 ต.ค. 2569: ZORT จัดกลาง (td.status / td.payment text-center)
   ชื่อคลังใต้ป้าย Boon 12px rgb(65,101,237) · นอกโหมดเหมือนเดิมทุกตัว */
export const THC = เหมือนZORT ? TH.replace('text-left', 'text-center') : TH
export const TDC = เหมือนZORT ? `${TD} text-center` : TD
/* วัดซ้ำ 19 ต.ค. 2569 (/Buy/list?sttype=1): ชื่อคลังเป็น span.z-tag (Boon 12 · บรรทัด 12 · ช่องใน 4px 8px · ขอบบน 4) อยู่ใน div สูง 30
   ⇒ ตัวหนังสือเริ่มที่ +8 และกินที่ 30px ⇒ แถวของ ZORT สูง 68 (ของเราเดิม ~60 ⇒ แถวเหลื่อมสะสมทุกแถว) · รวมระยะไว้ในค่าคงที่นี้แล้ว ห้ามเติม mt ที่จุดใช้ */
export const คลังใต้ป้าย = เหมือนZORT
  ? 'block text-[12px] leading-[12px] pt-2 pb-[10px] text-[rgb(65,101,237)]'
  : 'block text-[11.5px] text-gray-500 mt-0.5'
/** ช่องลำดับแถว (#) — ZORT ใช้ Lato 12 สีเทา #868e96 (วัด DOM 8 จอรายการ 17 ต.ค. 2569) */
/*  ⚠️ เขียนเต็ม ห้ามต่อจาก TD — TD มี text-[14px] อยู่แล้ว สองคลาสขนาดชนกัน
       Tailwind ตัดสินด้วยลำดับใน CSS ไม่ใช่ลำดับในสตริง ⇒ 14 ชนะ (วัดเว็บจริงได้ 14 ทั้ง 6 จอ) */
/* 📏 ZORT computed style (/Contact/list · /Buy/list · /Warehouse/Transferlist 30 พ.ย. 21:55): ช่อง # จัดกลาง ช่องใน 8/5 */
export const TD_NO = เหมือนZORT ? "px-[5px] py-2 align-top text-center font-['Lato','Boon',sans-serif] text-[12px] text-[#868e96]" : "px-2 py-2 align-top font-['Lato','Boon',sans-serif] text-[12px] text-[#868e96]"
/** ลิงก์ในแถวตาราง — ZORT ใช้ Boon 14 น้ำหนัก 400 สี #337ab7 (วัด 8 จอรายการ 17 ต.ค. 2569)
 *  ⚠️ ยกเว้น /Sell/list ที่ ZORT ใช้ Kanit — จอขายใส่ฟอนต์เพิ่มเอง */
export const ROW_LINK = 'text-[#337ab7] font-normal hover:underline'
/* ── จอรายละเอียด (ใบขาย/ใบซื้อ/ใบเสนอราคา) — วัด DOM ZORT /Sell/Details /Buy/Details /Quotation/Details 17 ต.ค. 2569
   การ์ด: พื้นขาว ไม่มีขอบ มุม 6 ช่องใน 20 · หัวการ์ด Boon 14 น้ำหนัก 500 #868e96
   ป้ายชื่อช่อง Boon 16 #868e96 · ค่า Boon 16 #3e3e3e */
export const DL_CARD = 'bg-white rounded-md p-5'
export const DL_CARD_TITLE = "font-['Boon',sans-serif] text-[14px] font-medium text-[#868e96]"
export const DL_LABEL = 'text-[16px] text-[#868e96]'
export const DL_VALUE = 'text-[16px] text-[#3e3e3e]'
/* ── ฟอร์มสร้าง/แก้ไข — วัด DOM ZORT /Sell/Add กับ /Buy/Add 17 ต.ค. 2569
   ช่องกรอก/dropdown: Boon 14 #3e3e3e พื้นขาว ขอบ #adb5bd มุม 4 สูง 40 · ป้ายชื่อช่อง Boon 16 น้ำหนัก 500 #3e3e3e
   ⚠️ เดิมแต่ละฟอร์มประกาศ `const inp` ของตัวเอง 5 ไฟล์ค่าเดียวกัน ⇒ รวมมาที่นี่ (กติกาข้อ 5)
   ⚠️ มีความสูงตายตัว ⇒ ห้ามใช้กับ <textarea> */
export const FORM_INPUT = 'w-full h-10 rounded border border-[#adb5bd] bg-white px-3 text-[14px] text-[#3e3e3e] outline-none focus:border-[#4165ed]'
export const FORM_LABEL = 'block text-[16px] font-medium text-[#3e3e3e] mb-1'
/** ปุ่มกรอบในแถบปุ่มจอรายละเอียด (แก้ไข · พิมพ์ · คำสั่ง ▾) — ZORT Kanit 14 #3e3e3e ขอบ #adb5bd มุม 4 สูง 39 (วัด 17 ต.ค. 2569) */
/** ลิงก์กลับ "‹ หน้าก่อน" เหนือหัวจอ — โหมดเหมือน ZORT: Kanit 14 #337ab7 (วัด /Buy/Details 19 ต.ค. 2569) · ใช้กับ <Link className={ZORT_BACK_LINK}> */
/* 📏 กล่องข้อมูลจอรายละเอียด (สินค้า · ชุด) — อ่าน DOM /Bundle/Details 19 ต.ค. 2569:
   ป้าย Boon 14/400 #868e96 · ค่า Lato 18/700 #3e3e3e · ชื่อ Kanit 16/500 #3e3e3e */
export const ZORT_INFO_LABEL = "font-['Boon',sans-serif] text-[14px] text-[#868e96] leading-[14px] mb-[5px]"
export const ZORT_INFO_VALUE = "font-['Lato','Boon',sans-serif] text-[18px] font-bold text-[#3e3e3e]"
export const ZORT_INFO_NAME = "font-['Kanit',sans-serif] text-[16px] font-medium text-[#3e3e3e]"
export const ZORT_BACK_LINK = เหมือนZORT ? "font-['Kanit',sans-serif] text-[14px] text-[#337ab7] hover:underline" : 'text-[12.5px] text-[#337ab7] hover:underline'

/* 📏 วัด DOM /Product/Details 19 ต.ค. 2569 ซ้ำ: Kanit 14/400 #3e3e3e สูง 39 ขอบ #adb5bd มุม 4 ช่องใน 12 — เดิมไม่ได้ระบุฟอนต์ ⇒ ตกเป็น Boon ตัวดูเล็กกว่า ZORT */
export const DETAIL_BTN = "inline-block font-['Kanit',sans-serif] text-[14px] leading-[21px] text-[#3e3e3e] bg-white border border-[#adb5bd] rounded px-3 py-2 hover:bg-gray-50"

/** ตัวเลขในตาราง — **ติดลบต้องเป็นสีแดง** (ZORT ทำแบบนี้ในจอสินค้า คงเหลือ -2 -3) */
/* 🔴 **ตัวช่วยที่ใช้ร่วมหลายจอ — พังตัวเดียว ล้มพร้อมกันหลายจอ**
   เจอ 7 ก.ย. 2569 ตอนกวาดด้วยโหมด "ตอบ 200 แต่ก้อนขาดช่องลูก":
   แถวมาเป็น `{}` ⇒ `v` เป็น undefined ⇒ `.toLocaleString` โยน error ⇒ **จอสินค้ากับจอ POS ขาวทั้งหน้า**
   ⚠️ ชนิดข้อมูลบอกว่าเป็น `number` ก็จริง — **แต่ชนิดข้อมูลไม่ได้บังคับข้อมูลที่วิ่งมาจากเซิร์ฟเวอร์**
   ⇒ ไม่ใช่ตัวเลข = เขียน "—" ไปตรง ๆ ดีกว่าล้มทั้งจอ (และห้ามแกล้งเป็น 0) */
export function Num({ v, zeroRed = false }: { v?: number | null; zeroRed?: boolean }) {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    return <span className="text-gray-300">—</span>
  }
  const red = v < 0 || (zeroRed && v === 0)
  return (
    <span className={red ? 'text-red-500 font-semibold' : 'text-gray-800'}>
      {v.toLocaleString('th-TH')}
    </span>
  )
}

/* ── ป้ายช่องทางขาย ────────────────────────────────────────────────────
   ZORT วางโลโก้แพลตฟอร์มนำหน้าชื่อช่องทาง เพื่อให้กวาดตาแล้วรู้ทันทีว่าใบไหนมาจากไหน
   ⚠️ เรามีแต่โลโก้ TikTok ในโปรเจกต์ ไม่มี Shopee/Lazada — **ไม่ใช้โลโก้ปลอม**
      ใช้จุดสีประจำช่องทางแทน ได้ผลเดียวกันคือกวาดตาแล้วแยกออก และไม่อ้างของที่ไม่มี */
// เจ้าของร้านสั่งให้ใส่โลโก้จริง (2 ก.ย. 2569) — ก่อนหน้านี้ใช้จุดสีเพราะยังไม่มีไฟล์
// และเป็นเครื่องหมายการค้าของคนอื่น ซึ่งไม่ใช่เรื่องที่เราตัดสินใจแทนเจ้าของร้าน · ตอนนี้เขาสั่งแล้ว
// ไฟล์อยู่ public/logos/ · ช่องทางที่ไม่มีโลโก้ยังใช้จุดสีเหมือนเดิม (ไม่ทำโลโก้ปลอม)
// ⚠️ ต้องเป็น **ไอคอนสี่เหลี่ยม (app icon)** ไม่ใช่โลโก้ตัวอักษร
//    รอบแรกผมโหลดโลโก้แบบตัวอักษรมา (อัตราส่วน 3:1) ย่อลงกล่อง 16px แล้วอ่านไม่ออกเลย
//    เจ้าของร้านส่งภาพ ZORT มาให้ดูถึงเห็นว่าเขาใช้ไอคอนสี่เหลี่ยมเล็ก ๆ นำหน้าชื่อ
const CHANNEL_LOGO: [RegExp, string][] = [
  [/shopee/i, '/logos/shopee.png'],
  [/lazada/i, '/logos/lazada.png'],
  [/tiktok/i, '/logos/tiktok.png'],
  [/facebook|เฟ(ส|ซ)/i, '/logos/facebook.webp'],
  [/line|ไลน์/i, '/logos/line.png'],
  // เว็บร้านเองก็เป็นช่องทางขายหนึ่ง — เจ้าของร้านส่งโลโก้มาให้ 3 ก.ย. 2569
  // ⚠️ ต้องอยู่**ท้ายสุด** เพราะชื่อช่องทางอย่าง "Shopee-gucut" มีคำว่า gucut อยู่ด้วย
  //    ถ้าวางไว้บน จะกลายเป็นโลโก้ร้านเราทับโลโก้ Shopee ทุกแถว
  [/gucut|เว็บร้าน/i, '/logos/gucut.png'],
]
const CHANNEL_DOT: [RegExp, string][] = [
  [/gucut|เว็บ|web/i, 'bg-red-500'],
  [/pos|หน้าร้าน/i, 'bg-emerald-500'],
]
/** จำนวน/เงินจากท่อ: number ตรง ๆ · สตริงไม่ว่าง (ตัดจุลภาค) · อื่น ๆ = NaN (ไม่รู้ ≠ 0) — ใช้ร่วมหน้ารายละเอียดใบ */
/* 6 ธ.ค. 2569 (CEO): ตัวแปลงเลขเหลือตัวเดียว = เลขหรือไม่รู้() ใน lib/format.ts · ตัวนี้แค่ห่อให้ผู้เรียกเดิมได้ NaN แทน null */
export function แปลงเลข(v: unknown): number {
  return เลขหรือไม่รู้(v) ?? NaN
}
export function ChannelTag({ name, ห่อ = false }: { name: string; /** true = ไม่ตัดท้าย ห่อบรรทัด ตัว 14 (การ์ดตารางรายงาน ZORT) */ ห่อ?: boolean }) {
  if (!name) return <span className="text-gray-400">—</span>
  /* โหมด ZORT (แถว GUCUT.COM 1 ธ.ค.): ช่องทางที่ร้านสร้างเองไม่มีโลโก้/จุด — มีแค่ชื่อ · โลโก้เฉพาะช่องทางที่ ZORT ต่อตรง */
  const logoหา = CHANNEL_LOGO.find(([re]) => re.test(name))?.[1]
  /* ตรวจ 13:02 P2 + 13:32 P2: โหมด ZORT ให้โลโก้เฉพาะชื่อที่เป็นแพลตฟอร์มที่ ZORT ต่อตรง · ช่องทางที่ร้านสร้างเองไม่มีโลโก้
     ขอบคำเฉพาะ 'line' ที่ชนคำอื่น (Online/Offline · ออนไลน์/ออฟไลน์) — แพลตฟอร์มอื่นจับแบบคำย่อยได้ (TikTokShop · Shopee2 · Shopee_GUCUT)
     ครอบทุกแพลตฟอร์มใน CHANNEL_LOGO (ยกเว้น gucut = ร้านเอง)
     ตรวจ 17:57: ไม่ใช้ lookbehind (Safari < 16.4 พังทั้ง bundle) — ตัดคำที่ชนออกก่อน (ออนไลน์/ออฟไลน์/เดดไลน์/เฟสติวัล) · LINE MAN/Linen ไม่ใช่ LINE */
  const ชื่อตรวจ = name.replace(/ออนไลน์|ออฟไลน์|เดดไลน์|เฟสติวัล|ไลน์แมน/g, ' ')
  const เป็นแพลตฟอร์ม = /shopee|lazada|tiktok|facebook|(^|[^a-z])line(?![\s_-]?man|n)|เฟ(ส|ซ)|ไลน์|ช[้็]?อปปี้|ลาซาด้า|ติ๊?ก\s?ต[็๊]?อก/i.test(ชื่อตรวจ)
  const logo = เหมือนZORT && !เป็นแพลตฟอร์ม ? undefined : logoหา
  const dot = CHANNEL_DOT.find(([re]) => re.test(name))?.[1] ?? 'bg-gray-400'
  /* 🔴 **ต้องมี `max-w-full`** (แก้ 2 ต.ค. 2569 23:xx — เห็นด้วยตาบนจอจริง)
     ของเดิมมี `min-w-0` + `truncate` ข้างใน **แต่ไม่มีเพดานกว้าง** ⇒ ตัว `inline-flex` เอง
     กว้างตามเนื้อหา ⇒ ทะลุ `max-w-[170px]` ของช่องที่ครอบอยู่ (ซึ่ง `overflow` เป็น `visible`)
     📏 วัดจากจอจริง `/core/sales`: ช่องกว้างจริง 248px · กรอบ 170px ⇒ ล้นไปทับคอลัมน์ "บริการขนส่ง"
        ผลคือ "Facebook เลื่อยยนต์ gucut newwave" ซ้อนกับ "Flash express" ⇒ **อ่านไม่ออกทั้งสองช่อง**
        (เซลล์ที่เนื้อล้นกรอบในหน้าเดียว 7 จุด)
     🔑 แก้ที่คอมโพเนนต์ ไม่ใช่ที่หน้าใดหน้าหนึ่ง — ตัวนี้ถูกใช้ 7 ที่ และหน้าอื่นก็มีโอกาสล้นเหมือนกัน
     🔑 `title` จำเป็น: ตัดท้ายด้วย … แล้วชื่อเต็มต้องยังเข้าถึงได้ ไม่ใช่หายไปเฉย ๆ */
  /* ห่อ (การ์ดตาราง ZORT · ภาพ 7 ธ.ค.): โลโก้อยู่ในบรรทัดเดียวกับตัวอักษร บรรทัดที่สองเริ่มใต้โลโก้ (ไม่เยื้อง) */
  if (ห่อ) return (
    <span className="text-[14px] leading-[21px]" title={name}>
      {logo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" className="inline-block w-[15px] h-[15px] rounded-[3px] object-contain align-[-2px] mr-[3px]" />
      )}
      {name}
    </span>
  )
  return (
    <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full align-middle">
      {logo
        ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className={`${เหมือนZORT ? 'w-[15px] h-[15px]' : 'w-[18px] h-[18px]'} rounded-[3px] object-contain shrink-0`} />
        )
        : เหมือนZORT ? null : <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />}
      <span className={`truncate ${เหมือนZORT ? 'text-[12px]' : ''}`} title={name}>{name}</span>{/* ZORT: ชื่อช่องทาง 12px (computed style /Sell/list 1 ธ.ค.) */}
    </span>
  )
}

/** วันที่แบบ ZORT: ใบล่าสุดเขียน "วันนี้ / เมื่อวานนี้" ไม่ใช่วันที่ดิบ
 *  ⚠️ เทียบด้วย "วันแบบไทย" เท่านั้น — ใช้วันของเครื่องผู้ใช้จะเพี้ยนถ้าเขาตั้งโซนเวลาอื่น */
export function relDay(day: string): string {
  if (!day) return '—'
  const thai = (back: number) =>
    new Date(Date.now() + 7 * 3600e3 - back * 864e5).toISOString().slice(0, 10)
  if (day === thai(0)) return 'วันนี้'
  if (day === thai(1)) return 'เมื่อวานนี้'
  return thaiDate(day)
}


/** "2026-03-10" → "10 มี.ค. 2569" — รูปแบบเดียวกับที่ ZORT ใช้ทั้งระบบ
 *
 * ⚠️ **ทั้งร้านอ่านปี พ.ศ.** — โชว์ 2026 คู่กับ 2569 ต่างกัน 543 ปี
 *    คนที่กวาดตาเร็ว ๆ จะอ่านผิดปีทันที และไม่มีอะไรบนจอบอกว่ามันคนละระบบปี
 * ⚠️ **แปลงที่จอ ไม่ใช่ให้เซิร์ฟเวอร์ส่งวันที่ไทยมาเพิ่มอีกช่อง**
 *    ค่าดิบต้องใช้เรียงลำดับ/กรอง/ส่งต่อ PEAK ⇒ มีสองช่องเมื่อไหร่ วันหนึ่งจะไม่ตรงกัน
 *    หลักเดียวกับที่เราทำกับชื่อสถานะอยู่แล้ว: **เก็บดิบ แปลตอนแสดง**
 * ⚠️ อ่านไม่ออกให้คืนค่าเดิม ห้ามคืนค่าว่าง — วันที่หายทั้งคอลัมน์แย่กว่าวันที่รูปแบบแปลก */
/** วันแบบสั้นอย่าง ZORT: "2026-06-01" → "1/6/2569"
 *  ใช้ในบรรทัดสรุปช่วงเวลา ZORT เขียนแบบนี้ ไม่ใช่ ISO
 *  ⚠️ แปลงไม่ได้ให้คืนค่าเดิม ห้ามคืนค่าว่าง — ช่องว่างอ่านไม่ออกว่าคือวันไหน */
export function thaiShort(iso?: string | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ''))
  if (!m) return String(iso ?? '')
  return `${Number(m[3])}/${Number(m[2])}/${Number(m[1]) + 543}`
}

/** วันที่แบบไทยสั้น — **ตรรกะจริงอยู่ที่ lib/format.ts** (ย้ายไป 14 ก.ย. 2569 เพื่อให้เทสเรียกตัวจริงได้)
 *  ส่งต่อจากที่นี่เพื่อไม่ต้องแก้ import ของจอสิบกว่าจอ */
export { thaiDate }

/* ── สถานะการชำระเงิน ─────────────────────────────────────────────────
   🔴 **คำย้ายไป `lib/zort-words.ts` แล้ว** (15 ก.ย. 2569 · ใบ t_mu23dljn)
      เพราะเดิมแผนที่คำอยู่ที่นี่ชุดหนึ่ง และอยู่ในเพจอีก 5 ไฟล์คนละชุด
      ⇒ ค่าเดียวกันแปลไม่เหมือนกัน และค่าที่ไม่อยู่ในแผนที่ **หลุดเป็นอังกฤษออกจอ**
      (นั่นคือ "Pending" ที่ท่านประธานถ่ายจอมาให้ดู — ท่อส่ง `Pending` แต่แผนที่เดิมมีแต่ `Unpaid`)
   📏 วัดแล้วท่อส่งมาแค่ 4 ค่า: Paid 20,977 · Voided 892 · Pending 269 · Partial Payment 3
      ⇒ ค่าเดิมในแผนที่นี้ (`Unpaid` · `PartialPaid` · `Overpaid`) **ไม่มีในข้อมูลจริงเลย**
        = เคยเขียนเผื่อไว้จากชื่อที่เดา แล้วค่าที่มาจริงกลับไม่ถูกครอบ
   ⚠️ ค่าที่ไม่รู้จักยังคงแสดงค่าดิบ **ห้ามเดาว่าเป็นชำระครบ** — เดาผิดข้างนี้
      = จอบอกว่าเก็บเงินแล้วทั้งที่ยังไม่ได้เงิน */
const PAY_TONE: Record<string, PillTone> = {
  Paid: 'green',
  Pending: 'orange',
  'Partial Payment': 'orange',
  Voided: 'red',
}
export function PaymentPill({ value }: { value?: string | null }) {
  const raw = String(value ?? '').trim()
  if (!raw) return <span className="text-gray-300">—</span>
  const w = zortWord(PAY_STATUS, raw)
  return <Pill tone={PAY_TONE[raw] ?? 'gray'}>{w.text}</Pill>
}

/* ── เมนูจุดสามจุดท้ายแถว ──────────────────────────────────────────────
   🔑 **ชนิด `RowMenuItem` ย้ายไป `lib/types.ts` แล้ว 20 ก.ย. 2569** (ใบ S5 · กฎข้อ 7)
      เหตุ: `lib/product-menu.ts` เคย import ชนิดนี้จากที่นี่ ⇒ `lib/` พึ่ง `components/` = ทิศกลับหัว
      ⇒ ส่งต่อ (re-export) ไว้ที่นี่ด้วย เพื่อให้จอที่ import จาก `@/components/zort` อยู่แล้ว **ไม่ต้องแก้**
   ⚠️ ใส่เฉพาะคำสั่งที่ทำได้จริง — ปุ่มที่กดแล้วไม่เกิดอะไรแย่กว่าไม่มีปุ่ม */
import type { RowMenuItem } from '@/lib/types'
export type { RowMenuItem }

/** ลูกศรของปุ่มเมนูแบบ dropdown — โหมดเหมือน ZORT เป็นเชฟรอนเส้นวาดเอง (ZORT ใช้เชฟรอน ไม่ใช่สามเหลี่ยม · ภาพ /Product/Details 21 ต.ค. 2569)
 *  โหมดปกติคงสามเหลี่ยม ▾ เดิม · ใช้ร่วมทุกปุ่มมีเมนูบนแถบหัวจอรายละเอียด */
export function ลูกศรลง() {
  return เหมือนZORT
    ? <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="inline-block ml-1 -mt-0.5"><path d="M6 9l6 6 6-6" /></svg>
    : <> ▾</>
}

export function RowMenu({ items, label, กว้าง, แถวคั่น, จุดหนา }: {
  items: RowMenuItem[]
  /** โหมด ZORT: วาด ⋮ เป็นจุดกลม 3px ห่าง 4px แบบไอคอน ZORT แทนตัวอักษร ⋮ (จุด 2px ห่าง ~5) · วัด 22.png แถวโอนสินค้า (ตรวจ2 27 ธ.ค.) */
  จุดหนา?: boolean
  /** โหมด ZORT: กว้างเมนู (px) แทน 246 · เช่นเมนู ⋮ แถวคลัง/แถวโอนของ ZORT กว้าง 160 */
  กว้าง?: number
  /** โหมด ZORT: ทุกรายการสูง 45 มีเส้นคั่นทุกบรรทัด (เมนู ⋮ แถวโอนสินค้า ZORT ภาพ x_t2b/tlmenu_1) */
  แถวคั่น?: boolean
  /** ใส่ = ปุ่มกรอบมีข้อความ + ▾ แบบแถบปุ่มหัวจอรายละเอียดของ ZORT (คำสั่ง · พิมพ์เอกสาร) · ไม่ใส่ = ⋮ ท้ายแถว */
  label?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  /* 🖱 ปิดเมนูแบบ dropdown ของ ZORT (ตรวจ1 21 ธ.ค. 2569 กดจริง /Sell/Details):
     เดิมใช้แผ่นใส fixed ปิดเมนู ⇒ กด Esc ไม่ปิด และกดปุ่มอื่น (เช่น "พิมพ์เอกสาร" ขณะ "คำสั่ง" เปิดอยู่)
     ต้องกดสองครั้ง เพราะครั้งแรกโดนแผ่นใสกินไป · ZORT กดครั้งเดียวเปิดเมนูใหม่เลย
     ⇒ ฟังกดเมาส์นอกเมนูที่ document (ไม่กินคลิก) + Esc */
  const กล่อง = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const นอก = (e: MouseEvent) => { if (กล่อง.current && !กล่อง.current.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', นอก)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', นอก); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <span ref={กล่อง} className="relative inline-block">
      {label
        ? (
          <button type="button" aria-expanded={open}
            onClick={(e) => { e.stopPropagation(); setOpen((v) => !v) }}
            /* 📏 ZORT แถบปุ่มหัวจอรายละเอียด (วัด /Sell/Details 17 ต.ค. 2569): Kanit 14 #3e3e3e ขอบ #adb5bd มุม 4 สูง 39 */
            /* โหมด ZORT: ปุ่มที่เมนูเปิดอยู่เป็นสีน้ำเงิน (ภาพ ZORT x_prodd/s02 s03 · ตรวจ2 21 ธ.ค.) */
            className={`${DETAIL_BTN} ${เหมือนZORT && open ? '!bg-[#4165ed] !border-[#4165ed] !text-white' : ''}`}>
            {label}<ลูกศรลง />
          </button>
        )
        : (
          <button
            onClick={(e) => { e.stopPropagation(); setOpen((v) => !v) }}
            /* โหมดเหมือน ZORT: ⋮ เข้มหนาแบบ ZORT · สูง 20 (เดิม 24 ทำแถวบรรทัดเดียวสูง 41 vs ZORT 38) */
            className={เหมือนZORT ? "w-6 h-5 rounded text-[#333] font-normal font-['Boon',sans-serif] text-[14px] hover:bg-gray-100 leading-none" : 'w-6 h-6 rounded text-gray-400 hover:bg-gray-100 hover:text-gray-600 leading-none'}
            title="เมนูลัด"
          >
            {เหมือนZORT && จุดหนา
              /* ตัว ⋮ ล่องหนคงความสูงแถวเดิม (svg แบบ block ดันแถวสูงขึ้น 0.7px/แถว) · จุดวาดทับตรงกลางปุ่ม */
              ? <span className="relative inline-block"><span className="invisible">⋮</span><svg aria-hidden width="6" height="14" viewBox="0 0 6 14" fill="#333" className="absolute left-[50%] top-[50%] -translate-x-[50%] -translate-y-[50%]"><circle cx={2.3} cy={3.8} r={1.5} /><circle cx={2.3} cy={7.7} r={1.5} /><circle cx={2.3} cy={11.8} r={1.5} /></svg></span>
              : '⋮'}
          </button>
        )}
      {open && (
        <>
          {/* 📏 ZORT เมนูสามจุด (ภาพ x_prod/s07 · 21 ธ.ค. ตรวจ2): กว้าง 246 · ขอบขวาตรงปุ่ม ⋮ · ห่างใต้ปุ่ม ~4 · ข้อความ 13 สูงบรรทัด 26 ชิดซ้าย 20
              · เส้นคั่นกลุ่ม · อยู่เหนือแถบ Task Manager (ZORT เมนูทับแถบ ของเราเดิมแถบทับเมนู) */}
          <span className={`absolute ${label ? (เหมือนZORT ? 'left-0 top-[45px]' : 'left-0 top-9') : เหมือนZORT ? 'right-0 top-6' : 'right-0 top-7'} ${เหมือนZORT ? `z-40 ${label ? 'min-w-[160px] whitespace-nowrap' : กว้าง ? 'whitespace-nowrap' : 'min-w-[246px]'} ${แถวคั่น ? 'py-0' : 'py-[5px]'} rounded-[4px] border-[#dee2e6] shadow-[0_2px_8px_rgba(0,0,0,.15)]` : 'z-20 min-w-[150px] py-1 rounded-md border-gray-200 shadow-lg'} bg-white border block`} style={เหมือนZORT && กว้าง && !label ? { width: กว้าง } : undefined}>
            {items.map((it, i) => [
              ((it.sep && เหมือนZORT && !label) || it.คั่น) && <span key={`sep-${it.label}`} aria-hidden className="block border-t border-[#e9ecef] my-[9px]" />,
              it.disabled
                ? (
                  <span
                    key={it.label}
                    aria-disabled="true"
                    title={it.disabled}
                    className={`block w-full text-left cursor-not-allowed ${เหมือนZORT ? `text-[13px] px-5 text-[#adb5bd] ${แถวคั่น ? `leading-[44px] ${i < items.length - 1 ? 'border-b border-[#e9ecef]' : ''}` : 'leading-[26px]'}` : 'text-[12.5px] text-gray-300 px-3 py-1.5'}`}
                  >
                    {it.label}
                  </span>
                )
                : (
                  <button
                    key={it.label}
                    onClick={(e) => { e.stopPropagation(); setOpen(false); it.onClick?.() }}
                    className={`block w-full text-left hover:bg-gray-50 ${เหมือนZORT ? `text-[13px] px-5 text-[#3e3e3e] ${แถวคั่น ? `leading-[44px] ${i < items.length - 1 ? 'border-b border-[#e9ecef]' : ''}` : 'leading-[26px]'}` : 'text-[12.5px] text-gray-700 px-3 py-1.5'}`}
                  >
                    {it.label}
                  </button>
                ),
            ])}
            {/* รายการสีเทาคือของที่ ZORT มีแต่เรายังทำไม่ได้ — ชี้ค้างเพื่อดูเหตุผล */}
            {/* โหมด ZORT: ZORT ไม่มีบรรทัดนี้ ⇒ ซ่อน · เหตุผลรายการสีเทายังอยู่ใน title ของแต่ละรายการ */}
            {!เหมือนZORT && items.some((it) => it.disabled) && (
              <span className="block text-[11.5px] text-gray-400 px-3 py-1.5 border-t border-gray-100">
                รายการสีเทายังทำไม่ได้ — ชี้ค้างเพื่อดูเหตุผล
              </span>
            )}
          </span>
        </>
      )}
    </span>
  )
}

/** บรรทัดสรุปใต้ชื่อจอแบบ ZORT: "จำนวน N รายการ, มูลค่าทั้งหมด X บาท" */
/* 🔴 **ตัวนี้เคยทำจอทั้งหน้าเป็นสีขาว** — เจอ 6 ก.ย. 2569 ด้วยท่อปลอมโหมด "ตอบ {} เปล่า ๆ"
   ผู้เรียกส่ง `data.total` เข้ามา ซึ่งเป็น undefined ตอนท่อตอบไม่ครบ
   ⇒ `count.toLocaleString` โยน TypeError ⇒ React ทิ้งทั้งหน้า ⇒ **จอว่างเปล่า ไม่มีข้อความอะไรเลย**
   วัดของจริง: /core/sales · /core/stock · /core/purchases ขาวสนิททั้งสามหน้า (200 ทุกคำขอ ไม่มีกล่องแดง)
   ⚠️ เป็นตัวใช้ร่วมหลายจอ ⇒ พังตัวเดียว ล้มพร้อมกันหลายจอ
   ⇒ ไม่ใช่ตัวเลข ต้องเขียนว่า "ไม่รู้" ไม่ใช่โยน error และไม่ใช่แกล้งเป็น 0 */
export function summaryLine(count?: number, amount?: number) {
  const a = typeof amount === 'number'
    // ZORT เขียน "1,804,130.3 บาท" — ทศนิยมท้ายที่เป็นศูนย์ไม่ถูกเติม
    ? `, มูลค่าทั้งหมด ${amount.toLocaleString('th-TH', { maximumFractionDigits: 2 })} บาท`
    : ''
  if (typeof count !== 'number' || !Number.isFinite(count)) {
    return `จำนวน — รายการ (เซิร์ฟเวอร์ไม่ได้ส่งจำนวนมา)${a}`
  }
  return `จำนวน ${count.toLocaleString('th-TH')} รายการ${a}`
}

/* ── จอว่าง แบบ ZORT ───────────────────────────────────────────────────
   ⚠️ ZORT **ไม่โชว์ตารางเปล่า** ตอนไม่มีข้อมูล — หัวตารางยังอยู่ แต่ในตัวตาราง
      เป็นรูปประกอบ + ลิงก์ชวนทำ + คำอธิบายว่าจอนี้มีไว้ทำอะไร
      (ภาพจริง zort-ui/28-zort-รายจ่ายอื่น-ว่าง-empty-state.jpg)
   ตารางเปล่าอ่านได้สองแบบ — "ไม่มีข้อมูล" กับ "โหลดไม่สำเร็จ" — และคนใช้แยกไม่ออก
   ⇒ ต้องบอกให้ชัดว่าไม่มีข้อมูลจริง ๆ และทำอะไรต่อได้ */
export function EmptyState({
  icon = '📄', title, detail, action, href, cols, รูปZORT,
}: {
  icon?: string
  /** โหมด ZORT: กรอบรูปแฟ้มว่างขนาดเดียวกับ ZORT (icon-folder.svg 99×85 · DOM /Marketplace/List 1 ธ.ค.) — ไม่ลอกรูป ZORT ⇒ เป็นโซน */
  รูปZORT?: boolean
  /** บรรทัดสีน้ำเงิน — ชวนให้ทำอะไรต่อ ไม่ใช่แค่บอกว่าว่าง */
  title: string
  detail?: string
  action?: ReactNode
  href?: string
  /** จำนวนคอลัมน์ของตาราง — ต้องใส่ให้ตรง ไม่งั้นแถวจะกินไม่เต็มความกว้าง */
  cols: number
}) {
  if (เหมือนZORT && รูปZORT) return (
    <tr>
      <td colSpan={cols} className="px-3 pt-[37px] pb-[32px] text-center">{/* 29 ธ.ค. ภาพ z44: กรอบรูป ZORT y391 ขนาด 98×84 ทึบ (ของเราเคยจาง 70% ⇒ ตอนวัดสีเทาอ่อนกว่า ZORT) · ข้อความห่างกรอบ 23 */}
        <span aria-hidden data-zone="รูปแฟ้มว่างของ ZORT (ไม่ลอกรูป — กรอบขนาดเดียวกัน)" className="mx-auto block w-[98px] h-[84px] text-[56px] leading-[84px]">{icon}</span>
        <span className="block mt-[23px] font-['Boon',sans-serif] text-[14px] leading-[18px] text-[#868e96]">{title}</span>
      </td>
    </tr>
  )
  return (
    <tr>
      <td colSpan={cols} className="px-3 py-12 text-center">
        <span className="block text-[40px] leading-none mb-2 opacity-70">{icon}</span>
        {href
          ? <Link href={href} className="block text-[12.5px] text-[#337ab7] hover:underline">{title}</Link>
          /* 📐 ZORT: ตารางว่างธรรมดาเขียน 'ไม่มีข้อมูล' สีเทา Boon 14 (สีฟ้าใช้กับข้อความชวนสร้าง) */
          : <span className={เหมือนZORT && title === 'ไม่มีข้อมูล' ? "block font-['Boon',sans-serif] text-[14px] text-[#868e96]" : 'block text-[12.5px] text-blue-600'}>{title}</span>}
        {detail && <span className="block text-[12.5px] text-gray-500 mt-1 max-w-[520px] mx-auto leading-relaxed">{detail}</span>}
        {action && <span className="block mt-2.5">{action}</span>}
      </td>
    </tr>
  )
}

/* ── โลโก้ช่องทางที่สินค้าลงขายอยู่ (คอลัมน์ Marketplace ของ ZORT) ──────────
   ⚠️ ต้องมาจาก **รายการสินค้าจริงบนแพลตฟอร์ม ไม่ใช่ประวัติการขาย**
      "เคยขายได้" กับ "กำลังลงขายอยู่" คนละเรื่อง
   ⚠️ ช่องทางที่ยังไม่มีไฟล์โลโก้ให้แสดงชื่อเป็นตัวหนังสือ **ห้ามซ่อน**
      ซ่อน = สินค้าดูเหมือนลงขายน้อยช่องทางกว่าความจริง
   ⚠️ ไม่มีข้อมูลเลยให้แสดงขีด **ห้ามแสดงว่างเปล่า** — ช่องว่างอ่านได้ว่า "ไม่ได้ลงขาย"
      ซึ่งเป็นคำกล่าวอ้างที่เรายังพิสูจน์ไม่ได้ */
const MARKET_LOGO: Record<string, { src: string; label: string }> = {
  shopee: { src: '/logos/shopee.png', label: 'Shopee' },
  lazada: { src: '/logos/lazada.png', label: 'Lazada' },
  tiktok: { src: '/logos/tiktok.png', label: 'TikTok' },
  gucut: { src: '/logos/gucut.png', label: 'gucut.com' },
}
/** ตราย่อของขนส่ง — **ไม่ใช่โลโก้ของเจ้านั้น และตั้งใจไม่ให้เหมือน**
 *
 * ZORT โชว์โลโก้จริงในคอลัมน์บริการขนส่ง แต่การเอาโลโก้ของขนส่งมาใช้
 * ต้องดูเงื่อนไขเครื่องหมายการค้าของเขาก่อน (ข้อสังเกตจากฝั่งท่อ 4 ก.ย. 2569)
 * ⇒ ใช้ **ตัวอักษรย่อบนพื้นสีกลาง** แทน — สื่อสารได้เท่ากันในตาราง
 *   ไม่ต้องโหลดไฟล์เพิ่ม และ **ไม่มีทางถูกเข้าใจว่าเป็นตราของเจ้านั้น**
 * ⚠️ ห้ามเปลี่ยนไปใช้สีประจำแบรนด์ของขนส่ง — สีประจำแบรนด์ก็เป็นส่วนหนึ่งของตราเหมือนกัน
 */
export function CarrierMark({ name }: { name?: string | null }) {
  const n = String(name ?? '').trim()
  if (!n) return null
  // เอาตัวแรกของคำแรกที่เป็นตัวอักษร — ชื่อไทย/อังกฤษใช้ได้เหมือนกัน
  const ch = (n.match(/[A-Za-zก-ฮ]/)?.[0] ?? '?').toUpperCase()
  return (
    <span
      title={n}
      aria-label={n}
      className="inline-flex items-center justify-center w-4 h-4 rounded-[3px] bg-slate-200 text-slate-600 text-[10px] font-bold leading-none shrink-0"
    >
      {ch}
    </span>
  )
}

/** บรรทัดอธิบายจุดส้มมุมโลโก้ — เดิมความหมายอยู่แค่ใน title ซึ่งมือถือไม่มี hover (ใบ 12:59 กวาดทั้งคลาส)
 *  โชว์เฉพาะเมื่อหน้านั้นมีแถวที่จับคู่จากการเดาจริง — คำอธิบายของสัญลักษณ์ที่ไม่ได้โผล่คือเสียงรบกวน */
export function MarketGuessNote({ rows }: { rows?: Array<{ marketplacesBy?: Record<string, string> | null }> | null }) {
  const มี = Array.isArray(rows) && rows.some((r) => r?.marketplacesBy && Object.values(r.marketplacesBy).indexOf('base') >= 0)
  if (!มี) return null
  return (
    <p className="text-[11.5px] text-gray-500 mb-2 leading-snug">
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-500 align-middle mr-1" />
      จุดส้มมุมโลโก้ = รหัสบนแพลตฟอร์มไม่ตรงตัว ระบบจับคู่จากรหัสฐาน (ชี้ที่โลโก้เห็นรหัสเต็ม)
    </p>
  )
}

export function MarketLogos(
  { list, by, from }: {
    list?: string[] | null
    /** จับคู่รหัสได้ยังไง — `exact` = รหัสตรงตัว · `base` = **เดารหัสฐานจากรหัสตัวเลือก** */
    by?: Record<string, string> | null
    /** ถ้าเดา: รหัสเต็มบนแพลตฟอร์มที่ตัดมา — ไล่กลับได้ในคลิกเดียว */
    from?: Record<string, string[]> | null
  },
) {
  if (!Array.isArray(list) || list.length === 0) return <span className="text-gray-300">—</span>
  return (
    <span className="flex items-center gap-1">
      {list.map((name) => {
        const k = String(name).toLowerCase()
        const hit = MARKET_LOGO[k]
        /* 🔴 **โลโก้ที่มาจากการเดาต้องดูออกว่าเดา**
           98% จับคู่ด้วยรหัสตรงตัว · อีก ~1% เดารหัสฐานจากรหัสตัวเลือก (00073-11.8-KK → 00073)
           วัดแล้วเดาถูกทุกตัวเท่าที่ตรวจ **แต่ "ถูกตอนนี้" ไม่เท่ากับ "ตรวจไม่ได้"**
           ⇒ ติดจุดส้มมุมบน แล้วชี้ค้างเห็นรหัสเต็มที่ตัดมา
           เกณฑ์ที่ตกลงกัน: การตีความทำได้ แต่ **ต้องพาไปดูของดิบได้จากจอที่คนใช้จริง** */
        const guessed = by?.[k] === 'base'
        const raw = from?.[k]
        const tip = guessed
          ? `${hit?.label ?? name} — จับคู่จากการเดารหัสฐาน\nรหัสบนแพลตฟอร์ม: ${(raw ?? []).join(' · ') || 'ไม่ทราบ'}`
          : (hit?.label ?? name)
        return (
          <span key={name} className="relative inline-flex shrink-0" title={tip}>
            {hit
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={hit.src} alt={hit.label} width={16} height={16}
                  className="w-4 h-4 rounded-[3px] object-contain" />
              : <span className="text-[10px] text-gray-500 bg-gray-100 rounded px-1 py-0.5">{name}</span>}
            {guessed && (
              <span aria-label="จับคู่จากการเดารหัสฐาน"
                className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-amber-500 ring-1 ring-white" />
            )}
          </span>
        )
      })}
    </span>
  )
}

/** บอกว่ารอบนี้เช็คช่องทางไหนได้บ้าง — **จำเป็น ไม่ใช่รายละเอียดปลีกย่อย**
 *
 * ⚠️ **ห้ามเขียนสถานะของแพลตฟอร์มลงคอมเมนต์นี้ ให้เขียนเป็นเหตุการณ์+วันที่เท่านั้น**
 *    รายชื่อที่เช็คได้จริงมาจาก `checked` ตอนรัน ⇒ ข้อความบนจออัปเดตตัวเองอยู่แล้ว
 *    (กฎ stale-state-comments — 4 ก.ย. 2569 · คอมเมนต์เดิมตรงนี้เคยเขียนว่า
 *     "ยังเช็ค Lazada ไม่ได้ (รอ review)" แล้วค้างข้ามวันที่ Lazada ต่อสำเร็จ)
 *
 * **เหตุการณ์ 3 ก.ย. 2569** — เช็คได้เฉพาะ Shopee · ZORT บอกว่า Lazada เชื่อมไว้
 *    1,988 ตัว มากกว่า Shopee อีก ⇒ จอขาดโลโก้ Lazada เกือบสองพันตัว
 *    จึงต้องมีข้อความ "ยังเช็ค … ไม่ได้" ไม่งั้นคนอ่านจะสรุปว่าร้านแทบไม่ได้ขายบน Lazada
 *    ซึ่งตรงข้ามกับความจริงโดยสิ้นเชิง
 * **เหตุการณ์ 4 ก.ย. 2569** — Lazada ต่อสำเร็จ (1,870 รหัส) และเสียบเว็บร้านเองเข้ามาด้วย
 *    ⇒ ยิงของจริง 5 ก.ย. ได้ `checked: [gucut, shopee, lazada]` · เหลือ TikTok
 *    ✅ **6 ก.ย. 05:00 TikTok เชื่อมสำเร็จ** — ยิงซ้ำได้ `[gucut, shopee, tiktok, lazada]` ครบแล้ว
 *    (บันทึกวันที่ไว้ทั้งสองบรรทัด เพราะประโยคที่ไม่มีวันที่จะกลายเป็นคำโกหกเงียบ ๆ)
 *    (ลิงก์อนุญาตขึ้นว่า "ไม่มีจำหน่ายในภูมิภาคของร้านค้าของคุณ")
 * ⚠️ Shopify จะไม่มีวันขึ้นเพราะร้านปิดไปแล้ว — เราถามแพลตฟอร์มเอง ไม่ได้ลอกจาก ZORT
 *    (ZORT ยังโชว์โลโก้ Shopify ค้างอยู่ที่ระดับสินค้า แต่ไม่มีในหน้าเชื่อมต่อแล้ว) */
/** 🔴 แถบเตือน "ช่องทางนี้เชื่อไม่ได้" — **ต้องวางบนหัวจอ เหนือตาราง**
 *
 *  ⚠️ **เคยวางไว้ท้ายตาราง แล้วไม่มีใครเห็น** (4 ก.ย. 2569)
 *     ฝั่งท่อเปิดจอ *เพื่อหาแถบนี้โดยเฉพาะ* รู้ว่าต้องมี รู้ว่าเขียนว่าอะไร
 *     แล้วยังรายงานว่า "ไม่ขึ้น" — ตรวจทีหลังด้วย innerText พบว่ามันวาดถูกทุกชั้น
 *     ⇒ **การทดสอบที่ดีที่สุดเท่าที่เป็นไปได้ว่ามองเห็นไหม และมันสอบตก**
 *  ⇒ กฎ: **ความรุนแรงของข้อความกำหนดตำแหน่ง** — "อย่าใช้ตัดสินใจ" ต้องอยู่**เหนือ**
 *     สิ่งที่ห้ามใช้ตัดสินใจ ไม่ใช่ใต้มัน 50 แถว
 *  🔎 เกณฑ์: **ถ้าต้องเลื่อนจอเพื่อเห็นคำเตือน = วางผิดที่แล้ว**
 */
/** 🔴 แถบเตือนทั่วไป "ข้อมูลบนจอนี้เชื่อไม่ได้ตอนนี้" — **วางบนหัวจอเท่านั้น**
 *
 *  ใช้กับตัวเลขที่จอโชว์อยู่แล้วและหน้าตาเหมือนของจริง (เลขบนแท็บ · ยอดรวม · จำนวนแถว)
 *  ⚠️ จอ **ไม่รู้จักเนื้อหาของปัญหา** — อ่านข้อความจากท่อล้วน ๆ
 *     ฝั่งท่อใส่ธงตอนไม่แน่ใจ · ตั้งเป็น null ตอนยืนยันได้ ⇒ **จอหยุดเตือนเอง**
 *     ห้ามฮาร์ดโค้ดเงื่อนไขลงจอ ไม่งั้นจะเตือนค้างหลังปัญหาหายแล้ว (กฎ nets-expire-silently กลับด้าน)
 *  🔎 ตำแหน่ง: หัวจอ เหนือตาราง — **ถ้าต้องเลื่อนจอถึงจะเห็น = วางผิดที่** (กฎ warning-placement)
 */
export function DataUnreliableBanner(
  { reason, what = 'ตัวเลขบนจอนี้' }: { reason?: string | null; what?: string },
) {
  const msg = String(reason ?? '').trim()
  if (!msg) return null
  return (
    <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
      🔴 <b>{what}เชื่อไม่ได้ตอนนี้</b> — {pipeText(String(msg))}
    </div>
  )
}

/** เหตุรายช่องทางจากท่อ ⇒ ข้อความบนจอ
 *  · ท่อใช้ **ตัวหนา** แบบ markdown ⇒ ผ่าน pipeText (เจอดอกจันดิบบนจอสินค้า/สินค้าเป็นชุด 18 ต.ค. 2569)
 *  · error ดิบของ Node ("Cannot find module …") เป็นภาษาอังกฤษ ⇒ แปลว่าพังที่ไหน ข้อความเดิมอยู่ใน title
 *    (ตัวเดียวกับที่จอ Marketplace Dashboard ทำ) */
export function เหตุช่องทางบนจอ(id: string, raw: string): ReactNode {
  if (!raw) return ''
  if (/Cannot find module/i.test(raw)) return (
    <span title={raw}><b>ระบบฝั่งท่อหาไฟล์ที่ใช้ถาม {id} ไม่เจอ</b> (ท่อพัง ไม่ใช่ร้านหลุดการเชื่อมต่อ) — ชี้เพื่อดูข้อความเดิม</span>
  )
  return pipeText(raw)
}

export function MarketUnreliableBanner({ unreliable }: { unreliable?: Record<string, string> | null }) {
  const bad: [string, string][] = Object.entries(unreliable ?? {})
  if (bad.length === 0) return null
  return (
    <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
      {bad.map(([k, reason]) => (
        <p key={k}>
          🔴 <b>คอลัมน์ Marketplace: ข้อมูลของ {k} เชื่อไม่ได้ตอนนี้</b> — {pipeText(String(reason))}
          {' '}<b>อย่าใช้คอลัมน์นี้ตัดสินใจกับ {k} จนกว่าจะแก้เสร็จ</b>
        </p>
      ))}
    </div>
  )
}

/** แถบ "กำลังอัปเดต" ของจอที่วาดจากแคชในหน่วยความจำ
 *
 *  ⚠️ **ต้องวางเป็นชิ้นแรกสุดของหน้า เหนือหัวจอ** — กติกาข้อ ④ ที่ตกลงกับฝั่งท่อ:
 *     คำเตือนที่ต้องเลื่อนจอถึงจะเห็น คือคำเตือนที่วางผิดที่
 *     คนอ่านตัวเลขจากจอนี้ต้องรู้ตั้งแต่วินาทีแรกว่ามันเป็นของเมื่อกี้ ไม่ใช่ของสด
 *  ⚠️ ไม่มีแคช (`ageMs` เป็น null) = ไม่ต้องมีแถบ — จอปกติห้ามมีแถบอะไรมาเกะกะ */
export function StaleBar(
  { ageMs, ageText, failed = false }: {
    ageMs: number | null
    ageText: (ms: number) => string
    /** ⚠️ **ดึงของใหม่ไม่สำเร็จ แต่ยังโชว์ของเก่าอยู่ — ห้ามเอาแถบออก**
     *  เจอตอนไล่อ่านโค้ดตัวเองซ้ำ 5 ก.ย. 2569: เดิมพอยิงพลาดจะล้างแถบทิ้ง
     *  ⇒ จอโชว์ตัวเลขอายุ 60 วินาที **โดยไม่มีอะไรบอกว่ามันเก่า** มีแค่กล่องแดงบอกว่ายิงพลาด
     *  ซึ่งคนอ่านจะตีว่า "โหลดไม่ได้" แล้วมองข้ามตัวเลขที่เห็นอยู่ตรงหน้าว่าเป็นของสด
     *  **แถบเตือนที่หายไปตอนที่เงื่อนไขยังอยู่ คือแถบที่ทำร้ายคนอ่าน** */
    failed?: boolean
  },
) {
  if (ageMs === null || ageMs === undefined) return null
  return (
    <div className={`sticky top-0 z-20 -mx-4 md:-mx-6 -mt-4 md:-mt-6 mb-3 px-4 md:px-6 py-2
      border-b text-[12.5px] flex items-center gap-2 ${
      failed ? 'bg-red-50 border-red-200 text-red-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
      <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${
        failed ? 'bg-red-500' : 'bg-amber-500 animate-pulse'}`} />
      <span>
        ตัวเลขบนจอนี้เป็น<b>ข้อมูลเมื่อ {ageText(ageMs)}</b>
        {failed
          ? <> · <b>ดึงของใหม่ไม่สำเร็จ</b> — ยังไม่ใช่ตัวเลขล่าสุด กดรีเฟรชอีกครั้ง</>
          : <> · กำลังดึงของใหม่อยู่…</>}
      </span>
    </div>
  )
}

/** เวลา UTC จากท่อ → "ชม.:นาที" เวลาไทย · อ่านไม่ออก = คืนค่าว่าง ไม่ใช่เดา
 *
 *  ⚠️ **สองกับดักที่เจอจริงตอนไล่ทดสอบ 5 ก.ย. 2569**
 *  1. `new Date("ขยะ").toISOString()` **โยน error** ⇒ จอขาวทั้งหน้า
 *     (คลาสเดียวกับ fmtNum(null) · verdictTone(null) ที่เพิ่งเจอวันนี้)
 *  2. ถ้าเผลอรับตัวเลขมา `new Date(12345)` ได้ค่าที่ดู "สมเหตุสมผล" คือ 07:00
 *     ⇒ ไม่ได้พังให้เห็น แต่**โชว์เวลาปลอม** ซึ่งแย่กว่า — จึงบังคับว่าต้องเป็นสตริงเท่านั้น
 *
 *  ชนิดข้อมูลใน TypeScript กันไม่ได้ เพราะค่านี้มาจาก JSON ของท่อซึ่งไม่มีชนิดจริง */
export function thaiHm(at?: unknown): string {
  if (typeof at !== 'string' || !at.trim()) return ''
  const t = new Date(at).getTime()
  if (!Number.isFinite(t)) return ''
  return new Date(t + 7 * 3600e3).toISOString().slice(11, 16)
}

export function MarketCoverage(
  { checked, failed, notConnected, at }: {
    checked?: string[] | null
    /** เจ้าที่ยิงแล้วพัง + **เหตุผล** (ท่อส่งมาตั้งแต่ 4 ก.ย. 2569) */
    failed?: Record<string, string> | null
    /** เจ้าที่ยังไม่ได้เชื่อมร้าน + เหตุผล */
    notConnected?: Record<string, string> | null
    /** เวลาที่ถามแพลตฟอร์มล่าสุด — เป็น UTC ต้องบวก 7 ก่อนโชว์ */
    at?: string | null
  },
) {
  const list = Array.isArray(checked) ? checked : []
  /** ⚠️ **"ยังเช็คไม่ได้" เฉย ๆ ไม่พอ ต้องบอกว่าเพราะอะไร**
   *  ของจริงตอนเขียน (5 ก.ย.): TikTok ไม่ได้พัง — ยังไม่เคยถูกกดอนุญาต ซึ่งเจ้าของร้านทำได้เลย
 *  ✅ **กดแล้ว 6 ก.ย. 05:00 — ตอนนี้ไม่มีเจ้าไหนค้าง** · ตัวอย่างนี้เก็บไว้เพราะยังอธิบายกฎได้
 *     (ข้อความบนจอไม่ได้เขียนตายตัว มันอ่านจาก failed/notConnected ของท่อ จึงหายเองแล้ว)
   *  เขียนแค่ "เช็คไม่ได้" คนอ่านจะนึกว่าเป็นข้อจำกัดของระบบแล้วเลิกตาม (กฎ ❌ vs ⏳) */
  const why = (k: string) => (failed?.[k] ?? notConnected?.[k] ?? '').trim()
  if (list.length === 0) {
    return (
      <>คอลัมน์ <b>Marketplace</b> ยังไม่มีข้อมูล — กำลังต่อจากรายการสินค้าจริงบนแพลตฟอร์ม</>
    )
  }
  /** ⚠️ ใส่ `gucut` (เว็บร้านเอง) ไว้ในรายการที่ "ควรเช็คได้" ด้วย
   *  ปกติมันจะอยู่ใน `checked` เสมอเพราะอ่านจากไฟล์ในเครื่อง ไม่ได้ยิงออกไปข้างนอก
   *  ⇒ วันไหนมันหลุดหายไป **จอจะขึ้นว่า "ยังเช็ค gucut ไม่ได้" ให้เห็นทันที**
   *     ไม่ใช่เงียบ ๆ แล้วสินค้าที่ลงเว็บอย่างเดียวกลายเป็นขีดทั้งกอง */
  const ALL = ['gucut', 'shopee', 'lazada', 'tiktok']
  const missing = ALL.filter((x) => !list.some((c) => String(c).toLowerCase() === x))
  return (
    <>
      คอลัมน์ <b>Marketplace</b> ตรวจจากรายการสินค้าจริงบน <b>{list.join(' · ')}</b>
      {/* ⚠️ ค่าที่ท่อส่งมาเป็น UTC — ต้องบวก 7 แล้วเขียนกำกับว่าเป็นเวลาไทย
          เดิมเรียก `new Date(at).toISOString()` ตรง ๆ ⇒ ท่อส่งค่าที่อ่านไม่ออกมาเมื่อไหร่
          โยน error ตอนวาด = **จอขาวทั้งจอสินค้าและจอสินค้าเป็นชุด** (แก้ 5 ก.ย. 2569) */}
      {thaiHm(at) && (
        <> · ถามล่าสุด <span title={String(at)}>{thaiHm(at)} น. (เวลาไทย)</span></>
      )}
      {missing.length > 0 && (
        <> · <b className="text-amber-700">ยังเช็ค {missing.join(' · ')} ไม่ได้</b> —
          สินค้าที่ไม่มีโลโก้ของเจ้านั้น <b>ไม่ได้แปลว่าไม่ได้ลงขาย</b> แปลว่าเรายังมองไม่เห็น
          {/* บอกเหตุผลรายเจ้า — ต่างกันคนละเรื่อง: ยังไม่กดอนุญาต vs ยิงแล้วล่ม */}
          {missing.filter((k) => why(k)).map((k) => (
            <span key={k} className="block text-gray-500">· {k}: {เหตุช่องทางบนจอ(k, why(k))}</span>
          ))}
        </>
      )}
      {/* ⚠️ **โลโก้ตอบคำถามคนละข้อกับ ZORT — ต้องเขียนไว้ ไม่งั้นคนอ่านสรุปผิด**
          ของเรา  = "ตอนนี้ลงขายอยู่จริง" (Shopee ถามเฉพาะสถานะ NORMAL)
          ของ ZORT = "เชื่อมต่อไว้" (นับของที่ผูกรหัสกันไว้ ถึงจะปิดการขายอยู่ก็นับ)
          วัดของจริง 5 ก.ย. 2569 ด้วยการไล่ทั้ง 2,672 รหัส (14 หน้า ไม่ใช่หน้าแรกหน้าเดียว):
            ติดโลโก้ Shopee 76 · Lazada 1,661 · เว็บร้าน 2,027 · ไม่ติดเลย 556 (21%)
          ส่วนจอ Marketplace Dashboard ของ ZORT วันเดียวกันเขียน Shopee 1,926 · Lazada 1,988
          ⇒ ต่างกัน 25 เท่าที่ Shopee **ไม่ใช่ของหาย** — ฝั่งท่อไล่นับแล้ว 4 ก.ย.
            ลงขายอยู่จริง 37 สินค้า · 310 ตัวเลือก · กรอกรหัสครบทุกตัว
          ห้ามลบบรรทัดนี้จนกว่าจะมีตัวเลข "เชื่อมต่อ" ของเราเองมาวางคู่กัน */}
      {' '}· <span className="text-gray-500">
        โลโก้ = <b>กำลังลงขายอยู่</b> ไม่ใช่ &ldquo;เชื่อมต่อไว้&rdquo; —
        เลขนี้จึงน้อยกว่าจอ Marketplace Dashboard ของ ZORT โดยไม่ได้แปลว่ามีของหาย
      </span>
    </>
  )
}

/* ── ผลของการเขียนทะลุไป ZORT — อยู่ในไฟล์แยก ──────────────────
   ⚠️ **สี่สถานะ ไม่ใช่สอง** และข้อที่สาม (unknown = ส่งแล้วไม่รู้ผล)
      ห้ามแสดงว่า "ไม่สำเร็จ" เด็ดขาด — ดูเหตุผลเต็มในไฟล์ WriteResult.tsx */
export { default as PageNav } from './PageNav'
export { WriteResult } from './WriteResult'
export type { WriteResp } from './WriteResult'

/** ข้อความตอนเส้นที่ขอ "ไม่ตอบ" — **แยกสองกรณีที่หน้าตาเหมือนกันแต่คนละเรื่อง**
 *
 *  🔴 `known=false` (ท่อไม่ส่งหัว x-core-build มา) = ท่อยังเป็นรุ่นเก่า **เรายังบอกไม่ได้**
 *  🔴 `known=true`  = ท่อรุ่นใหม่แล้ว **แต่เส้นนี้ไม่มีอยู่จริง** ⇒ นี่คือของที่ต้องแจ้งฝั่งท่อ
 *
 *  ⚠️ ยุบสองอันนี้เป็นข้อความเดียวเมื่อไหร่ = วันที่ deploy แล้วเส้นหาย จะดูเหมือน
 *     "ยังไม่ deploy" ไปตลอดกาล แล้วไม่มีใครไปตามหาสาเหตุ
 */
export function EndpointMissing(
  { known, what, effect }: { known: boolean; what: string; effect: string },
) {
  return (
    <div className={`text-[12.5px] rounded-md px-3.5 py-2.5 leading-relaxed border ${
      known ? 'text-red-900 bg-red-50 border-red-300' : 'text-amber-800 bg-amber-50 border-amber-300'
    }`}>
      {known ? (
        <>
          {/* 🔴 **เดิมเขียนว่า "ไม่ใช่เรื่องรอ deploy · ต้องแจ้งฝั่งท่อ"** — ซึ่งเป็นการเลือกข้างที่หลักฐานไม่รองรับ
              (แก้ 20 ก.ย. 2569 · ฝั่งท่อพิสูจน์ว่าหัว x-core-build ใหม่กว่าคอมมิตได้ โดยไม่เคยเห็นคอมมิตนั้น
               เพราะคอมมิตยังไม่ถูก push ⇒ ของจริงวันนี้ค้างทั้งสองฝั่ง)
              ⇒ ข้อความเดิมส่งคนไป **หาบั๊กในโค้ดที่ไม่มีบั๊ก** */}
          🔴 <b>ท่อที่ตอบมา ไม่มีเส้น {what}</b> — <b>แยกสองเหตุนี้จากตรงนี้ไม่ได้</b>
          {' '}① คอมมิตที่เพิ่มเส้นนี้ <b>ยังไม่ถูก deploy</b> · ② เส้นนี้ <b>ไม่มีอยู่จริง</b>
          {' '}⇒ ก่อนแจ้งฝั่งท่อ ให้เช็คว่าคอมมิตนั้นขึ้น <code>origin/main</code> แล้วหรือยัง
        </>
      ) : (
        <>
          ⚠️ <b>เส้น {what} ยังไม่ขึ้นเว็บ</b> (ท่อยังเป็นรุ่นก่อน 6 ก.ย. 2569) —
          จอนี้จะมีข้อมูลเองหลัง deploy รอบถัดไป
        </>
      )}
      <br />
      <b>{effect}</b>
    </div>
  )
}
