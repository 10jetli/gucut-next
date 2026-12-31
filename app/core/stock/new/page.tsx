'use client'
// สินค้า → เพิ่มสินค้า (เขียนทะลุไป ZORT) — ปิดแถว 17
//
// ✅ **ปุ่มส่งจริงเปิดแล้ว 18 ก.ย. 2569** (ท่านประธานอนุมัติ · ใบ t_mu6i5c5k)
//    ข้างล่างนี้คือเหตุผลที่**เคยปิด** และสิ่งที่ทำให้เปิดได้ — เก็บไว้ทั้งดุ้น ห้ามลบ
//    เพราะคนรอบหน้าต้องรู้ว่าเราเคยกลัวอะไร และอะไรที่ทำให้เลิกกลัว
//
// 🔴 **เหตุผลเดิมที่ปิด (6 ก.ย. 2569)**
//    **ยังไม่รู้ว่า ZORT ของร้านตั้ง "ดันสินค้าใหม่ขึ้นมาร์เก็ตเพลสอัตโนมัติ" ไว้หรือเปล่า**
//    🔎 **ตรวจซ้ำ 18 ก.ย. 2569 (งานยืนไล่คำเตือนหมดอายุ) — ยังจริงอยู่ ยังไม่พบสวิตช์นี้**
//       ไล่เมนูตั้งค่าของ ZORT ทั้งหมด (`/Setting/*`) และหน้าเชื่อมต่อ (`/Integration/Main`, `/Integration/list`)
//       เจอแต่ **"การกระจายสินค้า" รายช่องทาง** (TIKTOK · Shopee-gucut · Lazada-gucut · Shopify = 100% ทุกช่อง)
//       กับสวิตช์ etax/สร้างคลังใหม่ ⇒ **ไม่เจอสวิตช์ดันสินค้าใหม่ขึ้นมาร์เก็ตเพลส**
//       ⚠️ "ไม่เจอ" ≠ "ไม่มี" — มันอาจอยู่ในหน้าตั้งค่าของแต่ละช่องทางซึ่งต้องกดเข้าไปทีละเจ้า
//       ⇒ **ยังต้องให้ท่านประธานยืนยันก่อนเปิดปุ่มส่งจริง เหมือนเดิม**
//    🔬 **ตรวจเพิ่ม 18 ก.ย. 2569 — ความเสี่ยงแคบลงมาก (อ่านจอ ZORT อย่างเดียว ไม่ได้กดบันทึก)**
//       ① ฟอร์ม `/Product/CreateMainProduct` ของ ZORT **ไม่มีช่อง/ช่องติ๊กเรื่องดันขึ้นช่องทางขายเลย**
//          (ช่องติ๊กที่มีคือ ดรอปชิป · Serial Number · ล็อต/วันหมดอายุ · สินค้าแถม)
//       ② การดันขึ้นช่องทางเป็น **คำสั่งแยกต่างหากของผู้ใช้** — ปุ่ม "เพิ่มสินค้าไปช่องทางการขายอื่น"
//          ในจอรายการสินค้า เปิดกล่องให้เลือกช่องทางแล้วกดบันทึก (`doOpenCreateProductData`)
//       ③ **กล่องนั้นมีช่องทางให้เลือกแค่ `Shopify` ช่องเดียว** — Shopee/Lazada/TikTok ไม่ได้อยู่ในรายการด้วยซ้ำ
//       ⇒ สินค้าที่สร้างจากจอนี้ **ไม่น่าโผล่หน้าร้านมาร์เก็ตเพลสเอง** · ความเสี่ยงที่เหลือคือ Shopify และยังเป็นคำสั่งมือ
//       ④ **เปิดดูหน้าตั้งค่าของแต่ละช่องทางครบแล้ว 18 ก.ย. 2569** (อ่านอย่างเดียว)
//          ไล่ครบทั้ง 7 ช่องทางที่เชื่อมไว้: TIKTOK · Shopee-gucut · Lazada-gucut · Shopify
//          · เพจเลื่อยยนต์ · @gucut1 · PEAK
//          ⇒ **ไม่มีช่องติ๊กเรื่องดัน/สร้างสินค้าอัตโนมัติเลยสักเจ้า**
//            (ที่มีคือ ยืนยันพร้อมส่งอัตโนมัติ · วันที่ยกเว้น · หน่วงเวลา · เวลาเข้ารับพัสดุ)
//          ⚠️ **"ไม่พบ" ยังไม่เท่ากับ "ไม่มี"** — สวิตช์อาจอยู่ในรูปอื่นที่ไม่ใช่ช่องติ๊ก
//             หรืออยู่ฝั่ง Seller Center ของมาร์เก็ตเพลสเอง ซึ่งไม่ได้อยู่ในมือเรา
//          ⇒ ความเสี่ยงแคบลงจนเหลือเท่าที่ "การอ่าน" พิสูจน์ได้ · ที่เหลือเป็นการตัดสินใจของท่านประธาน
//    ⇒ ถ้าตั้งไว้ สินค้าที่สร้างจากจอนี้ **จะโผล่หน้าร้านลูกค้าจริงทันที**
//       (Shopee/Lazada/TikTok) โดยไม่มีใครกดอะไรเพิ่ม
//
// ✅ **สิ่งที่ปิดช่องว่างนั้นได้จริง — สร้างของจริงหนึ่งตัวแล้วไปดูผล** (ฝั่ง CTO · 18 ก.ย. 11:50 น.)
//    TEST-20260918 (ไอดี 24171588 · ราคา 999,999 · สต็อก 0) สร้างผ่านเส้นท่อจริง
//    ⇒ จอ ZORT เห็นทันที และ **คอลัมน์ Marketplace ไม่มีไอคอนเลยสักช่องทาง**
//      (ต่างจากสินค้า 01209 ที่มีไอคอน Shopify) ⇒ **ไม่มีการดันขึ้นช่องทางอัตโนมัติ**
//    🔑 บทเรียนของใบนี้: การไล่อ่านตั้งค่าทำให้ความเสี่ยง**แคบลง**ได้ แต่ **ปิดไม่ได้**
//       เพราะทั้งหมดนั้นคือ "ไม่พบ" ซึ่งไม่เท่ากับ "ไม่มี" — ที่ปิดได้คือการทดลองที่ถอยกลับได้
//
// 🔴 **ของแถมจากการทดลองนั้น ซึ่งอันตรายกว่าตัวปุ่ม**
//    คนกดเพิ่มจากจอนี้ **จะไม่เห็นของที่ตัวเองเพิ่งสร้าง** ในจอสินค้า แม้กดรีเฟรช
//    ⇒ เชื่อว่าไม่สำเร็จ ⇒ กดเพิ่มซ้ำ ⇒ **สินค้าซ้ำใน ZORT ซึ่งลบผ่าน API ไม่ได้**
//
//    ⚠️ **สาเหตุที่แท้จริง — และร่างแรกของไฟล์นี้เขียนผิด (แก้ 18 ก.ย. 12:4x)**
//    ร่างแรกเขียนว่า "ZORT ไม่ส่งสินค้าใหม่มาในรายการรวมของ API" ⇒ **ไม่จริง**
//    ของจริง: จอสินค้าอ่านจาก **ภาพถ่ายสต็อกของวัน** (stock_snapshots) ไม่ได้อ่านทะเบียนสินค้า
//    ภาพของวันถูกถ่าย**ก่อน**สินค้าถูกสร้าง ⇒ ของใหม่ไม่อยู่ในภาพนั้น
//    สั่งถ่ายภาพรอบใหม่แล้วเห็นทันที (ฝั่ง CTO พิสูจน์: ก่อนถ่าย ค้นไม่เจอ · ถ่ายแล้วได้ 2,674 รหัส เจอทันที)
//    🔑 **เหตุผลที่ผิดอันตรายกว่าไม่มีเหตุผล**: ถ้าจอบอกว่า "ZORT ยังไม่ส่ง" คนจะไปนั่งรอ ZORT
//       ซึ่งไม่มีวันเปลี่ยน — ของที่ต้องทำจริงคือกดถ่ายภาพรอบใหม่ (จอนี้จึงมีปุ่มนั้นให้เลย)
//
// 🚫 **ยังไม่เปิด และห้ามเปิดพร้อมกัน**: ลบสินค้าเป็นชุด · แก้ไขเป็นชุด (รอท่านประธานสั่งแยก)
// 🚫 **ห้ามลบ TEST-20260918 ก่อน 20 ก.ย. 2569** (ต้องดูข้ามวันว่ามันเข้ากระจกเมื่อไหร่)
import ZortSaveBar from '@/components/zort/ZortSaveBar'
import { การ์ด, แถวZ, ยังส่งไม่ได้, หัวมีไอคอน } from '@/components/zort/ZortForm'
import { ช่องเปิดZ, ยืนยันช่องที่ไม่ส่ง } from '@/components/zort/ช่องเปิดZ'
import { ชื่อคลังจากคำตอบ } from '@/lib/warehouse-names'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { FORM_INPUT, FORM_LABEL, PageHead, WriteResult } from '@/components/zort'
import type { WriteResp } from '@/components/zort'
import { ส่งจริงได้, เหตุที่ยังไม่เปิด } from '@/lib/real-send'
import { เลขอ้างอิงเอกสาร } from '@/lib/format'
import PillSend from '@/components/ui/PillSend'

/** ✅ **เปิดแล้ว 18 ก.ย. 2569 — ท่านประธานอนุมัติเอง** (ใบกระดาน t_mu6i5c5k)
 *
 *  สองข้อที่เคยกั้นไว้ ตอบได้ครบทั้งคู่ด้วย **การทดลองจริง ไม่ใช่การอ่านอย่างเดียว**:
 *  ① ท่านประธานอนุมัติจอนี้โดยเฉพาะ (12:0x น.)
 *  ② ฝั่ง CTO สร้างสินค้าทดสอบผ่านเส้นท่อจริงเมื่อ 11:50 น. (TEST-20260918 · ไอดี 24171588
 *     ราคา 999,999 สต็อก 0) แล้ว **เปิดจอ ZORT ดูคอลัมน์ Marketplace: ไม่มีไอคอนเลยสักช่องทาง**
 *     ต่างจากสินค้า 01209 ที่มีไอคอน Shopify ⇒ **ไม่มีการดันขึ้นช่องทางอัตโนมัติ**
 *  ⚠️ ของเดิมเรามีแค่ "ไล่หน้าตั้งค่าแล้วไม่เจอสวิตช์" ซึ่งคือ "ไม่พบ" ไม่ใช่ "ไม่มี"
 *     ⇒ ที่ปิดช่องว่างนั้นได้จริงคือการสร้างของจริงหนึ่งตัวแล้วไปดูผล
 *
 *  🚫 **ที่ยังไม่เปิดและห้ามเปิดพร้อมกัน**: ลบสินค้าเป็นชุด · แก้ไขเป็นชุด (รอท่านประธานสั่งแยก)
 *  🚫 **ห้ามลบ TEST-20260918 ก่อน 20 ก.ย. 2569** — ฝั่ง CTO ต้องดูข้ามวันว่ามันโผล่ในรายการรวมเมื่อไหร่ */
/* ⚠️ ค่าอยู่ที่ `lib/real-send.ts` ที่เดียว — **ห้ามเขียนค่าตายตรงนี้**
   เพราะค่านี้คือ *สถานะการอนุมัติของท่านประธาน* ไม่ใช่ค่าคงที่ของโค้ด
   (เขียนซ้ำหลายที่มาแล้ว 12 ไฟล์ ⇒ จอรายการซื้อพูดเท็จอยู่ 5 วัน · ใบ S4 19 ก.ย. 2569) */
const REAL_SEND_ENABLED = ส่งจริงได้('stock/new')
/* 🔴 **ทำไมกล่องข้อความหลังส่งสำเร็จถึงเป็นส่วนหนึ่งของความถูกต้อง ไม่ใช่ของประดับ**
   คนกดเพิ่มจะไม่เห็นของที่เพิ่งสร้างในจอสินค้า (จอนั้นอ่านจากภาพถ่ายสต็อกของวัน)
   ⇒ ถ้าจอเงียบ คนจะสรุปว่าไม่สำเร็จแล้วกดซ้ำ ⇒ สินค้าซ้ำใน ZORT ที่ลบผ่าน API ไม่ได้
   ⇒ นี่คือ "ระบบทำงานถูก แต่สื่อสารผิด" ตัวจริง — และคำอธิบายที่ผิดก็พาคนไปรอผิดที่เหมือนกัน
      (ดูย่อหน้า "สาเหตุที่แท้จริง" บนหัวไฟล์ ว่าร่างแรกเขียนผิดไว้ว่าอย่างไร) */

/** ช่องกรอกหนึ่งช่อง — **ต้องอยู่ระดับโมดูล** (เหตุผลอยู่ในคอมเมนต์ที่จุดเรียก) */
function Field({ label, value, onChange, ph, hint }:
  { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; ph?: string; hint?: string }) {
  return (
    <label className="block">
      <span className={FORM_LABEL}>{label}</span>
      <input value={value} onChange={onChange} placeholder={ph}
        className={`${FORM_INPUT} mt-1`} />
      {hint && <span className="block text-[11.5px] text-gray-400 mt-0.5">{hint}</span>}
    </label>
  )
}

export default function NewProductPage() {
  /* 🔑 **ช่องขนส่งกับ Tag เพิ่ม 18 ก.ย. 2569** — ท่อ `?addproduct=1` รับ `weight/width/length/height/tags`
     มาตั้งแต่ต้น (ยืนยันในซอร์สท่อ `zortAddProduct` + เอกสาร ZORT API V4)
     แต่จอนี้เขียนไว้เองว่า "ท่อเรายังไม่มีช่องนี้" ⇒ **คำกล่าวอ้างที่เป็นเท็จโดยไม่มีใครรู้**
     ⇒ ตรงกับกติกาที่ตกลงกันคืนนี้: **ก่อนบอกว่าอีกฝั่งไม่มี ให้ไปอ่านของอีกฝั่งก่อน** */
  /* 🔴🔴 **ประตูรูปของท่อ — จอนี้ส่งจริงไม่ได้เลยมา 14 วันโดยไม่มีใครรู้** (เจอ 12 ต.ค. 2569)
     ท่อเพิ่มกติกา "สินค้าใหม่ต้องมีรูป" เมื่อ 28 ก.ย. 2569 (ท่านประธานอนุมัติ)
     ⇒ `zortAddProduct` **ตีกลับทุกใบ** ที่ไม่ส่ง `รูป` หรือ `ไม่มีรูปเพราะ`
     ⇒ จอนี้ไม่เคยส่งทั้งสองช่อง ⇒ ทั้งโหมดซ้อมและส่งจริง **ได้ 400 ทุกครั้ง**
     📏 ยิงพิสูจน์กับ production 12 ต.ค. 2569 ด้วยเนื้อที่จอนี้ส่งจริง:
        ไม่มีช่องรูป ⇒ **HTTP 400** "สินค้าใหม่ต้องมีรูป…" · ใส่ `ไม่มีรูปเพราะ` ⇒ 200 dryRun ok
     🔑 คลาส: ประตูถูกเพิ่มที่ท่อ แต่ผู้เรียกไม่ถูกตามไปแก้ ⇒ ปุ่มที่ "เปิดแล้ว" กดไม่สำเร็จ
        และตารางเทียบเมนูยังเขียนว่า "ส่งจริงได้แล้ว 18 ก.ย." ซึ่งกลายเป็นเท็จเมื่อ 28 ก.ย.
     ⚠️ **ZORT ไม่มีช่องรูปในเส้นสร้างสินค้า** ⇒ ค่านี้ถูกจดฝั่งเราเท่านั้น ไม่ได้ส่งไป ZORT
        ⇒ ต้องเขียนบนจอให้ชัด ไม่งั้นคนกรอก URL แล้วรอรูปโผล่ใน ZORT ซึ่งไม่เกิดขึ้น */
  const [f, setF] = useState({ sku: '', name: '', price: '', cost: '', unit: '', barcode: '', category: '',
    weight: '', width: '', length: '', height: '', tags: '',
    /* ช่องที่ท่อรับได้อยู่แล้วแต่จอนี้ยังไม่มี — วัดจากซอร์ส `zortAddProduct` 12 ต.ค. 2569 */
    description: '', vat: '', purchaseVat: '', productType: '',
    /* ประตูรูป: กรอกอันใดอันหนึ่ง */
    รูป: '', ไม่มีรูปเพราะ: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  /* 31 ธ.ค. c14 แถว31 (ส้ม e33316f5): จอ ZORT ไม่มีช่องรูป/ยังไม่มีรูปเพราะ (ด่านของท่อเรา) ⇒ โหมด ZORT ซ่อนไว้หลัง ⓘ แบบช่อง VAT
     แต่เป็นช่องบังคับ ⇒ กดบันทึก/ทดลองแล้วขาด จะเปิดช่องนี้ให้เห็นทันทีพร้อมข้อความ (ไม่ทิ้งให้หาเอง) */
  const [โชว์ช่องรูป, setโชว์ช่องรูป] = useState(false)
  /* สินค้าเข้าที่ = ชื่อคลังจริงจาก list=warehouses (GET เดิม) · ยังโหลดไม่ได้ ⇒ 'โกดัง' ตามจอ ZORT */
  const [ชื่อคลังทั้งหมด, setชื่อคลังทั้งหมด] = useState<string[]>([])
  useEffect(() => {
    fetch('/api/web/core?list=warehouses').then((r) => r.json()).catch(() => null)
      .then((j) => setชื่อคลังทั้งหมด(Object.values(ชื่อคลังจากคำตอบ(j).names)))
  }, [])
  /* 31 ธ.ค. c14 แถว 31 (ส้ม bda98895 · c13 ตรวจ): ZORT เติมรหัสสินค้าให้เองตอนเปิดฟอร์ม ⇒ เติมจากลำดับจริงในระบบเรา
     ZORT ใช้ P+เลขนับภายในของ ZORT (เลขนี้ไม่มีในข้อมูลเรา มีรหัส P แค่ตัวเดียว ⇒ คิดเลขของ ZORT ไม่ได้ ห้ามเดา)
     ⇒ ใช้ลำดับของร้าน: รหัสตัวเลข 5 หลัก (2,584 จาก 2,900 ตัว) ตัวมากที่สุด + 1 จาก list=zortproducts เรียง sku มากไปน้อย (GET เดิม)
     ไม่ซ้ำของเดิมแน่ (มากกว่าตัวมากสุด) · เติมเฉพาะตอนช่องยังว่าง (พิมพ์ก่อนโหลดเสร็จ = ไม่ทับ) · หาไม่ได้/ท่อไม่เรียงให้ ⇒ ว่างเหมือนเดิม */
  const [รหัสแนะนำ, setรหัสแนะนำ] = useState<{ รหัส: string; จาก: string } | null>(null)
  useEffect(() => {
    let เลิก = false
    ;(async () => {
      for (let off = 0; off < 1000 && !เลิก; off += 200) {
        const j = await fetch(`/api/web/core?list=zortproducts&sort=sku&dir=desc&limit=200&offset=${off}`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
        if (เลิก || !j || j.applied?.sort !== 'sku' || j.applied?.dir !== 'desc' || !Array.isArray(j.rows)) return
        const พบ = (j.rows as { sku?: unknown }[]).map((r) => r?.sku).find((x): x is string => typeof x === 'string' && /^\d{5}$/.test(x))
        if (พบ) {
          const ถัด = String(Number(พบ) + 1).padStart(5, '0')
          if (ถัด.length !== 5) return
          setรหัสแนะนำ({ รหัส: ถัด, จาก: พบ })
          setF((v) => (v.sku ? v : { ...v, sku: ถัด }))
          return
        }
        if (j.nextOffset == null || j.rows.length === 0) return
      }
    })()
    return () => { เลิก = true }
  }, [])
  const [res, setRes] = useState<WriteResp | null>(null)
  const [okDry, setOkDry] = useState('')
  /** ส่งจริงไปแล้วในหน้านี้ ⇒ ปิดปุ่มถาวรจนกว่าจะเปิดหน้าใหม่ (ดูเหตุผลที่ setLocked) */
  const [locked, setLocked] = useState(false)
  /** ผลการสั่งถ่ายภาพสต็อกรอบใหม่ — ว่าง = ยังไม่ได้สั่ง */
  const [snap, setSnap] = useState('')
  /* 🔴 **สร้างเลขอ้างอิงฝั่งเบราว์เซอร์เท่านั้น** (แก้ 14 ก.ย. 2569 · เจอตอนกวาดทุกหน้าด้วยเบราว์เซอร์จริง)
     `useState(() => …Math.random()…)` ทำงาน **ทั้งตอน SSR และตอน hydrate** ⇒ ได้คนละค่า
     React จึงฟ้อง "Text content did not match" แล้ว **ทิ้ง HTML ฝั่งเซิร์ฟเวอร์ทั้งหน้า**
     ⇒ ไม่ได้ทำให้เลขซ้ำ (ค่าฝั่งเบราว์เซอร์ชนะเสมอ กลไกกันส่งซ้ำจึงยังดี)
        แต่เป็น error จริงในคอนโซล ซึ่งกลบ error อื่นที่ควรเห็น และทำให้ทั้งหน้าเรนเดอร์ใหม่
     ⚠️ **ห้ามเปลี่ยนกลไกกันส่งซ้ำ** — ยังต้องสร้างครั้งเดียวต่อการเปิดหน้าหนึ่งครั้ง
        (deps ว่าง) ไม่ใช่สร้างใหม่ทุกครั้งที่กด ไม่งั้นกดสองครั้ง = ได้เอกสารสองใบใน ZORT ที่ลบไม่ได้ */
  const [ref, setRef] = useState('')
  useEffect(() => {
    setRef(เลขอ้างอิงเอกสาร('PD'))
  }, [])

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }))
  const sig = useMemo(() => JSON.stringify(f), [f])
  const dryOk = okDry !== '' && okDry === sig

  /** คืน true = ทดลองผ่าน / ส่งจริงสำเร็จ — ตรรกะ/ด่าน/ล็อกเดิมไม่เปลี่ยน แค่บอกผลให้ ZortSaveBar */
  const send = useCallback(async (confirm: boolean): Promise<boolean> => {
    setErr(''); setRes(null)
    if (!f.sku.trim() || !f.name.trim()) { setErr('ต้องมีทั้งรหัสสินค้าและชื่อสินค้า'); return false }
    /* ช่องที่ ZORT เปิดแต่ท่อยังไม่รับ (ช่องเปิดZ / ติ๊กตั้งค่า) — แก้ไว้ ⇒ เตือนก่อนส่งจริง ไม่ทิ้งค่าเงียบ ๆ */
    if (confirm && !ยืนยันช่องที่ไม่ส่ง()) return false
    /* 🔑 บอกที่จอก่อน ไม่ปล่อยให้ท่อตีกลับ — ข้อความของท่อถูกแล้วแต่มาถึงหลังกดและอ่านยากกว่า
       ⚠️ และห้ามใส่ค่าให้เองอัตโนมัติ (เช่นเติม "ยังไม่ได้ถ่าย") — นั่นคือการตอบแทนคนกรอก
          ว่าสินค้านี้ไม่มีรูป ซึ่งเป็นหนี้ที่ร้านต้องรู้ตัวว่ากำลังก่อ */
    if (!f.รูป.trim() && !f.ไม่มีรูปเพราะ.trim()) {
      setโชว์ช่องรูป(true)
      setErr('ต้องกรอก “รูป” (ลิงก์หรือคำยืนยันว่าถ่ายแล้ว) หรือ “ยังไม่มีรูปเพราะ” อย่างน้อยหนึ่งช่อง — '
        + 'กติกาของท่อตั้งแต่ 28 ก.ย. 2569 ไม่ใช่กฎของจอนี้')
      return false
    }
    /* ⚠️ ตัวเลขต้องเป็นตัวเลขจริง — ท่อจะตีกลับอยู่แล้ว แต่บอกที่จอเร็วกว่าและชัดกว่า */
    for (const [k, label] of [['price', 'ราคาขาย'], ['cost', 'ราคาซื้อ'],
      ['weight', 'น้ำหนัก'], ['width', 'กว้าง'], ['length', 'ยาว'], ['height', 'สูง']] as const) {
      const raw = f[k].trim()
      if (raw !== '' && !Number.isFinite(Number(raw))) { setErr(`${label}ต้องเป็นตัวเลข`); return false } // coerce-ok: ตรวจว่ากรอกเป็นตัวเลขไหม (ว่างข้ามแล้ว)
    }
    setBusy(true)
    try {
      const r: WriteResp = await fetch('/api/web/core?addproduct=1', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ref,
          sku: f.sku.trim(),
          name: f.name.trim(),
          ...(f.price.trim() ? { price: Number(f.price) } : {}),
          ...(f.cost.trim() ? { cost: Number(f.cost) } : {}),
          ...(f.unit.trim() ? { unit: f.unit.trim() } : {}),
          ...(f.barcode.trim() ? { barcode: f.barcode.trim() } : {}),
          ...(f.category.trim() ? { category: f.category.trim() } : {}),
          /* ⚠️ ท่อตีกลับถ้าไม่ใช่ตัวเลขไม่ติดลบ · ช่องว่างไม่ส่ง (ท่อข้ามให้เอง) */
          ...(f.weight.trim() ? { weight: Number(f.weight) } : {}),
          ...(f.width.trim() ? { width: Number(f.width) } : {}),
          ...(f.length.trim() ? { length: Number(f.length) } : {}),
          ...(f.height.trim() ? { height: Number(f.height) } : {}),
          /* Tag: ท่อรับเป็นอาเรย์ (≤20 ตัว ตัวละ ≤40 ตัวอักษร) ⇒ จอรับเป็นคำคั่นด้วยจุลภาค */
          ...(f.tags.trim() ? { tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean) } : {}),
          ...(f.description.trim() ? { description: f.description.trim() } : {}),
          /* vat / purchaseVat / productType — ท่อรับเป็นจำนวนเต็ม ช่องว่างไม่ส่ง */
          ...(f.vat.trim() ? { vat: Number(f.vat) } : {}),
          ...(f.purchaseVat.trim() ? { purchaseVat: Number(f.purchaseVat) } : {}),
          ...(f.productType.trim() ? { productType: Number(f.productType) } : {}),
          /* 🔴 ประตูรูปของท่อ — ไม่ส่ง = 400 ทุกใบ (ยิงพิสูจน์แล้ว 12 ต.ค. 2569) */
          ...(f.รูป.trim() ? { 'รูป': f.รูป.trim() } : {}),
          ...(f.ไม่มีรูปเพราะ.trim() ? { 'ไม่มีรูปเพราะ': f.ไม่มีรูปเพราะ.trim() } : {}),
          ...(confirm ? { confirm: true } : {}),
        }),
      }).then((x) => x.json())
      setRes(r)
      if (!confirm && r?.dryRun && r?.ok !== false) setOkDry(sig)
      /* 🔴 **ล็อกใบนี้ทันทีที่ปลายทางรับไปแล้ว — รวมกรณี "เคยบันทึกแล้ว" และ "ไม่รู้ผล"**
         ทั้งสามกรณีมีของอยู่ใน ZORT แล้ว (หรืออาจมี) ⇒ กดซ้ำได้ = ทางไปสู่สินค้าซ้ำ
         และ ZORT ลบสินค้าผ่าน API ไม่ได้ ⇒ ปิดทางไว้ก่อน ให้เปิดหน้าใหม่ถ้าจะเพิ่มตัวถัดไป */
      if (confirm && (r?.ok || r?.duplicate || r?.unknown)) { setOkDry(''); setLocked(true) }
      return confirm ? !!(r?.ok && !r?.dryRun) : !!(r?.dryRun && r?.ok !== false) /* ผู้ตรวจ 0844 P3-1: ส่งจริงนับสำเร็จเมื่อไม่ใช่ผลทดลอง */
    } catch (e) { setErr(String(e instanceof Error ? e.message : e)); return false } finally { setBusy(false) }
  }, [f, ref, sig])

  /* 🔴🔴 **เคยเป็นบั๊กที่ทำให้ฟอร์มนี้ใช้ไม่ได้เลย — พิมพ์ได้ทีละตัวอักษร** (แก้ 18 ก.ย. 2569)
     เดิมประกาศ `const F = (...) => ...` **ไว้ในตัว component** ⇒ ทุกครั้งที่ state เปลี่ยน
     React เห็นเป็น **ชนิด component ตัวใหม่** ⇒ **ถอด `<input>` เดิมทิ้งแล้วสร้างใหม่**
     ⇒ พิมพ์ตัวแรก → state เปลี่ยน → input ถูกสร้างใหม่ → **โฟกัสหลุดไปที่ body**
     ⇒ ตัวที่สองเป็นต้นไปไม่เข้าช่องเลย · ค่าที่ส่งท่อจึงเหลือ **ตัวอักษรเดียวทุกช่อง**
     🔬 วัดของจริง: พิมพ์ `ABCDE` ทีละตัว ⇒ ค่าในช่อง = `'A'` · `document.activeElement` = `BODY`
        และโหมดซ้อมส่งท่อได้ `{sku:'Z', name:'ท', weight:'2', tag:['โ']}`
     🔑 **ทำไมไม่มีใครเจอมาก่อน**: จอเรนเดอร์ครบ ไม่มี error ไม่มีอะไรแดง ตัวกวาดจอผ่านฉลุย
        และคนที่ "สร้างสินค้าจริงสำเร็จ" ทำผ่าน **เส้นท่อโดยตรง ไม่ได้พิมพ์บนฟอร์มนี้**
        ⇒ ของที่ไม่เคยมีใคร **ใช้จริงด้วยมือ** จะดูดีตลอดกาล
     ⚠️ **ห้ามย้าย F กลับเข้าไปข้างในอีก** ไม่ว่าจะเพื่อให้อ่านง่ายแค่ไหน */

  /* ⚠️ คำเตือนส่งจริง (ห้ามซ่อน) — โหมด ZORT วางท้ายแถวหัวจอ (หัวจอ ZORT ไม่มีบรรทัดใต้ชื่อ) · โหมดปกติอยู่ใต้หัวจอเหมือนเดิม */
  const คำเตือนส่งจริง = (
      <ZortLookFold tone="amber" สรุป="⚠️ จอนี้สร้างสินค้าใน ZORT จริง และลบผ่านระบบไม่ได้ อย่ากดส่งซ้ำ">
      <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2.5 mb-4 leading-relaxed">
        ⚠️ <b>จอนี้เขียนทะลุไป ZORT จริง และ ZORT ลบสินค้าผ่าน API ไม่ได้</b> — ส่งแล้วส่งเลย
        <br />
        ✅ <b>เปิดให้ส่งจริงแล้ว 18 ก.ย. 2569</b> (ท่านประธานอนุมัติ) หลังทดลองสร้างของจริงหนึ่งตัว
        แล้วเปิดจอ ZORT ดู: คอลัมน์ Marketplace <b>ไม่มีไอคอนเลยสักช่องทาง</b>
        {' '}⇒ <b>ไม่มีการดันขึ้นมาร์เก็ตเพลสอัตโนมัติ</b> สินค้าที่สร้างจากจอนี้จะไม่โผล่หน้าร้านลูกค้าเอง
        <br />
        📦 <b>ของที่เพิ่งสร้างจะขึ้นในจอสินค้าหลังภาพถ่ายสต็อกรอบถัดไป</b> —
        {' '}<b>ไม่ใช่ว่าสร้างไม่สำเร็จ</b> · อย่ากดเพิ่มซ้ำเพราะหาไม่เจอในรายการ (มีปุ่มสั่งถ่ายภาพให้หลังส่งสำเร็จ)
      </div>
      </ZortLookFold>
  )
  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? 'max-w-[1240px] lg:!pr-[39px]' : 'max-w-[820px]'}`}>{/* ภาพ ZORT 19 ธ.ค. 14:3x (อ่านอย่างเดียว): การ์ดจบขวา x1394 (ของเรา 1410) ⇒ โหมด ZORT เว้นขวา 39 แบบหน้า /Sell/Add */}
      {/* ZORT มีลิงก์ย้อนกลับเหนือหัวจอ (อ่านจอจริง 29 พ.ย. 2569) */}
      {เหมือนZORT && <Link href="/core/stock" className="text-[16px] leading-[18px] text-[#337ab7] hover:underline"><span className="mr-[6px]">‹</span>สินค้า</Link>}
      <PageHead
        title={เหมือนZORT ? 'เพิ่มสินค้าใหม่' : 'เพิ่มสินค้า'}
        /* 📐 โหมด ZORT: หัวจอ ZORT ไม่มีบรรทัดสรุป ⇒ ย้ายเลขอ้างอิง (กันส่งซ้ำ — ค่าเดิม ไม่เปลี่ยน) ไปท้ายแถวหัวจอ ยังเห็นบนจอ */
        summary={เหมือนZORT ? undefined : <>สร้างสินค้าใน ZORT โดยตรง{' | '}<span className="text-gray-400">เลขอ้างอิง: <b>{ref}</b> (กันการส่งซ้ำ)</span></>}
        actions={เหมือนZORT ? <span data-zone="เลขอ้างอิงกันส่งซ้ำ + คำเตือนส่งจริงของเรา (ZORT ไม่มี · ชั้นคำเตือนอนุมัติล่วงหน้า · 7 ธ.ค. · เดิมโซนหมึก)" className="block text-right text-[12.5px] text-gray-400 max-w-[560px]">สร้างใน ZORT โดยตรง · เลขอ้างอิง <b>{ref}</b> (กันส่งซ้ำ){คำเตือนส่งจริง}</span> : <Link href="/core/stock" className="text-[12.5px] text-[#337ab7] hover:underline">← กลับรายการสินค้า</Link>}
      />

      {/* 🔴 คำเตือนที่ต่างจากจออื่น — จอนี้มีทางที่ของหลุดออกไปถึงลูกค้า */}
      {/* 🔴 กล่องนี้เคยเขียนว่า "ตอนนี้ยังกดส่งจริงไม่ได้" — **ต้องเปลี่ยนพร้อมกับการเปิดปุ่ม**
          จอที่บอกว่ากดไม่ได้ทั้งที่กดได้ คือบั๊ก ไม่ใช่เรื่องถ้อยคำ (กฎข้อ 3 ใน CLAUDE.md) */}
      {!เหมือนZORT && คำเตือนส่งจริง}

      {เหมือนZORT ? (
      <>
      <div className={`${การ์ด} xl:!pt-[19px] xl:!pb-[35px] xl:!-mt-[3px]`}>{/* 5 ธ.ค. วัด DOM ZORT: หัว/แถวแรกสูงกว่าเรา 8 */}
        <div className="grid lg:grid-cols-2 xl:grid-cols-[514px_1fr] gap-x-[32px] xl:pl-[60px]">
          <div>
            <div className="-mt-[3px] pb-[3px]"><หัวมีไอคอน วงฟอร์ม รูป="กรอบรายการ"><span className="-ml-[2px]">รายละเอียดสินค้า</span></หัวมีไอคอน></div>
            <ช่องเปิดZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={356} label="คุณสมบัติ" ชนิด={{ select: ['ไม่มีคุณสมบัติ'] }} />{/* 31 ธ.ค. c14: เปิดแบบ ZORT · ระบบยังไม่มีรายการคุณสมบัติ ⇒ มีแค่ค่าตั้งต้น (ไม่แต่งตัวเลือก) */}
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={27} label="ประเภท">
              <span className="block pt-[2px] text-[13px] space-y-[8px]">{/* ภาพ ZORT 19 ธ.ค. 14:32: แถววิทยุ y297/325 (ห่าง 28) */}
                <span className="flex items-center h-[20px] text-[16px]"><input type="radio" name="ptype" className="mr-[13px]" checked={f.productType !== '1'} onChange={() => setF((v) => ({ ...v, productType: '0' }))} />สินค้า</span>
                <span className="flex items-center h-[20px] text-[16px]"><input type="radio" name="ptype" className="mr-[13px]" checked={f.productType === '1'} onChange={() => setF((v) => ({ ...v, productType: '1' }))} />บริการ</span>
              </span>
            </แถวZ>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={361} label="รหัสสินค้า">{/* 1 ม.ค. c14 ส้ม e532ed32 ภาพ s0000/z31: ป้ายรหัสสินค้าของ ZORT ไม่มีดอกจัน (ยังบังคับตอนกดบันทึกเหมือนเดิม) */}{/* คำเตือนเห็นเสมอ — วางขวาช่อง 200 (ที่ว่างในแถว 361 แบบ ZORT) ไม่ดันแถวล่าง */}
              <span className="flex items-center gap-2 w-[361px] max-w-full"><input className={`${FORM_INPUT} peer !w-[200px] shrink-0`} value={f.sku} onChange={set('sku')} placeholder="เช่น 03731" title={รหัสแนะนำ && f.sku === รหัสแนะนำ.รหัส ? `รหัสสินค้า: เติมให้อัตโนมัติ = ถัดจาก ${รหัสแนะนำ.จาก} (รหัสตัวเลข 5 หลักที่มากที่สุดในระบบเรา) · ZORT เติมเป็น P+เลขนับของ ZORT ซึ่งระบบเราไม่รู้ จึงใช้ลำดับของร้านแทน · แก้ได้ · ตั้งผิดแล้วแก้ยาก ใช้เป็นกุญแจของทั้งระบบ` : 'รหัสสินค้า: ตั้งผิดแล้วแก้ยาก ใช้เป็นกุญแจของทั้งระบบ'} />
                {/* โหมด ZORT: ZORT ไม่มีคำในที่ว่างขวาช่อง ⇒ คำเตือนโผล่ตอนกำลังกรอก (โฟกัสหรือมีค่า · ไม่ดันผัง) + อยู่ใน title ของช่องเสมอ · โหมดปกติเห็นตลอด */}<span className={`text-[11px] leading-[14px] text-gray-500 ${เหมือนZORT ? (รหัสแนะนำ && f.sku === รหัสแนะนำ.รหัส ? 'invisible peer-focus:!visible' : 'peer-placeholder-shown:invisible peer-focus:!visible') : ''}`}>ตั้งผิดแล้วแก้ยาก ใช้เป็นกุญแจของทั้งระบบ</span></span></แถวZ>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={356} label="ชื่อสินค้า" required><input className={FORM_INPUT} value={f.name} onChange={set('name')} title="ชื่อที่จะโชว์" /></แถวZ>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={23} ช่องกว้าง={356} label="หมวดหมู่"><input className={FORM_INPUT} value={f.category} onChange={set('category')} placeholder="ไม่มีหมวดหมู่" title="ต้องเป็นชื่อที่มีอยู่แล้วใน ZORT (คำเตือนเต็มอยู่ท้ายจอ)" /><button type="button" disabled title="สร้างหมวดหมู่ใหม่ = เขียนเข้า ZORT — จอนี้ยังทำไม่ได้ · สร้างที่ ZORT ก่อน แล้วพิมพ์ชื่อหมวดที่มีอยู่ (ต้องเป็นชื่อที่มีอยู่แล้วใน ZORT)" className="mt-1 font-normal text-[14px] leading-[18px] text-[#337ab7] cursor-not-allowed">+เพิ่มหมวดหมู่</button></แถวZ>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={200} label="หน่วย"><input className={FORM_INPUT} value={f.unit} onChange={set('unit')} placeholder="ตัวอย่าง: ชิ้น, ตัว" /></แถวZ>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={24} ช่องกว้าง={356} label={"รหัสคิวอาร์โค้ด\u200bและ\u2060บาร์โค้ด"}><input className={FORM_INPUT} value={f.barcode} onChange={set('barcode')} placeholder="" /><button type="button" disabled={!f.sku.trim()} onClick={(e) => { e.preventDefault(); setF((v) => (v.sku.trim() ? { ...v, barcode: v.sku } : v)) }} title="คัดลอกรหัสสินค้ามาใส่ช่องนี้ (ทำในจอเท่านั้น ยังไม่ส่งจนกดบันทึก)" className="block relative top-[2px] mt-1 font-['Kanit',sans-serif] font-light text-[14px] leading-[18px] text-[#337ab7] hover:underline disabled:no-underline disabled:cursor-not-allowed">คัดลอกจากรหัสสินค้า</button></แถวZ>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={361} label="Tag สินค้า">{/* ตรวจ 18:37: ข้อจำกัดต้องเห็นตอนพิมพ์ ⇒ วางขวาช่อง (ช่อง 300 แบบกล่องแท็ก ZORT) ไม่ดันแถว */}
              <span className="flex items-center gap-1.5"><input className={`${FORM_INPUT} !w-[314px] shrink-0`} value={f.tags} onChange={set('tags')} title="คั่นด้วยจุลภาค เช่น โซ่, NEWWAVE · ไม่เกิน 20 แท็ก แท็กละ 40 ตัวอักษร" aria-label="Tag สินค้า (คั่นด้วยจุลภาค ไม่เกิน 20 แท็ก)" /></span></แถวZ>
          </div>
          <div>
            <div className="grid grid-cols-4 w-[412px] max-w-full gap-[4px] xl:mt-[43px] xl:-ml-[5px]" aria-label="รูปสินค้า (อัปตอนสร้างยังไม่ได้)">{/* 5 ธ.ค. DOM ZORT: ช่อง 100×100 + ป้าย 17 · ห่างแถว 121 */}{/* ภาพ 29 พ.ย.: ช่องรูป 100×114 · ห่าง 4 */}
              {['รูปสินค้าหลัก', 'รูปภาพ 1', 'รูปภาพ 2', 'รูปภาพ 3', 'รูปภาพ 4', 'รูปภาพ 5', 'รูปภาพ 6', 'รูปภาพ 7', 'รูปภาพ 8'].map((t) => (
                <div aria-disabled="true" key={t} title="อัปรูปตอนสร้างยังไม่ได้ — ใส่ทีหลังที่จอแก้สินค้า" className="h-[117px] flex flex-col border border-dashed border-[#dee2e6] bg-[#f8f9fa] text-center cursor-not-allowed">{/* ภาพ ZORT 14:32: ช่องเริ่ม x855 ขอบประ · วงบวกเข้ม 24px กลาง y270 · ป้าย 12px */}
                  <div className="flex-1 grid place-items-center pb-[9px]"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3e3e3e" strokeWidth="1.8" aria-hidden><circle cx="12" cy="12" r="11" /><path d="M12 6.5v11M6.5 12h11" /></svg></div>
                  <div className="bg-[#e9ecef] text-[13px] text-[#6c757d] leading-[17px]">{t}</div>
                </div>
              ))}
            </div>
            <div className="-ml-[6px] pt-[2px] -mb-[2px]"><หัวมีไอคอน วงฟอร์ม รูป="กรอบรายการ" ห่างบน><span className="-ml-[2px]">ตั้งค่า</span></หัวมีไอคอน></div>
            {['แสดงในหน้าสั่งซื้อ', 'Serial Number', 'ล็อต/วันหมดอายุ', 'สินค้าแถม'].map((t, i) => (
              <label key={t} className={`block -ml-[6px] text-[16px] leading-[23px] text-[#3e3e3e] mb-[4px] ${i === 0 ? 'pt-[4px]' : ''}`} title={`${t}: ${i === 0 ? 'ติ๊กไว้ตามค่าเริ่มต้นของจอ ZORT · ' : ''}เลือกได้ แต่ระบบยังส่งช่องนี้เข้า ZORT ไม่ได้ — ตอนส่งจะเตือนก่อน`}><input type="checkbox" data-ยังไม่ส่ง={t} defaultChecked={i === 0} className="mr-[13px] cursor-pointer" />{t}</label>
            ))}
          </div>
        </div>
        <div className="grid lg:grid-cols-2 xl:grid-cols-[514px_1fr] gap-x-[27px] xl:pl-[60px] mt-[10px]">{/* DOM ZORT: Tag→หัวราคา 70 */}
          <div>
            <div className="-mt-[2px] pb-[2px]"><หัวมีไอคอน วงฟอร์ม รูป="ธนบัตร"><span className="-ml-[2px]">ราคาสินค้า</span></หัวมีไอคอน></div>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={162} label="ราคาขาย"><input className={FORM_INPUT} value={f.price} onChange={set('price')} placeholder="0" inputMode="decimal" /></แถวZ>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={162} label="ราคาซื้อ"><input className={FORM_INPUT} value={f.cost} onChange={set('cost')} placeholder="0" inputMode="decimal" /></แถวZ>
            <div className="h-[10px]" aria-hidden />{/* DOM ZORT: ราคาซื้อ→หัวขนส่ง 70 (6 ธ.ค. วัดซ้ำหลังป้าย 16/500) */}<div className="-mt-[2px] pb-[2px]"><หัวมีไอคอน วงฟอร์ม รูป="🚚"><span className="-ml-[2px]">ข้อมูลขนส่ง</span></หัวมีไอคอน></div>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={150} label="น้ำหนัก (กรัม)"><input className={FORM_INPUT} value={f.weight} onChange={set('weight')} placeholder="0" inputMode="decimal" /></แถวZ>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={355} label="ขนาด (กว้าง ยาว สูง) (ซม.)">
              <span className="grid grid-cols-[99px_98px_98px] gap-[30px]">
                <input className={FORM_INPUT} value={f.width} onChange={set('width')} placeholder="กว้าง" aria-label="กว้าง (ซม.)" inputMode="decimal" />
                <input className={FORM_INPUT} value={f.length} onChange={set('length')} placeholder="ยาว" aria-label="ยาว (ซม.)" inputMode="decimal" />
                <input className={FORM_INPUT} value={f.height} onChange={set('height')} placeholder="สูง" aria-label="สูง (ซม.)" inputMode="decimal" />
              </span>
            </แถวZ>
          </div>
          <div>{/* ของเรา: ช่องที่ท่อรับแต่จอ ZORT ไม่มีในตำแหน่งนี้ — วางในที่ว่างขวา (ไม่แทรกกลางผัง ZORT) */}
            <div className={เหมือนZORT && !โชว์ช่องรูป ? 'zort-note' : ''}>{/* ของเรา: ZORT ไม่มีช่องนี้ (ประตูรูปของท่อ) — โหมด ZORT อยู่หลัง ⓘ จนกว่าจะกดบันทึกแล้วขาด (31 ธ.ค. c14) */}
              <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={360} label="รูป" hint="สินค้าใหม่ต้องกรอกช่องนี้หรือช่องล่าง · จดไว้ฝั่งเรา ไม่ส่งเข้า ZORT"><input className={FORM_INPUT} value={f.รูป} onChange={set('รูป')} placeholder="ลิงก์รูป หรือ “ถ่ายแล้ว”" /></แถวZ>
              <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={360} label="ยังไม่มีรูปเพราะ"><input className={FORM_INPUT} value={f.ไม่มีรูปเพราะ} onChange={set('ไม่มีรูปเพราะ')} placeholder="เช่น ของยังไม่เข้าคลัง" /></แถวZ>
            </div>
            {/* 6 ธ.ค.: ZORT ไม่มี VAT ขาย/ซื้อ/คำอธิบายในจอเพิ่มสินค้า (อ่าน DOM แล้ว) ⇒ โหมด ZORT อยู่หลัง ⓘ (ไม่บังคับ · ท่อรับได้) · ช่องรูปยังเห็นเพราะเป็นด่านบังคับของร้าน */}
            <div className={เหมือนZORT ? 'zort-note' : ''}>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={166} label="VAT ขาย">
              <select className={FORM_INPUT} value={f.vat} onChange={(e) => setF((v) => ({ ...v, vat: e.target.value }))}>
                <option value="">ไม่ระบุ</option><option value="0">0</option><option value="1">1</option><option value="2">2</option><option value="3">3</option>
              </select>
            </แถวZ>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={166} label="VAT ซื้อ">
              <select className={FORM_INPUT} value={f.purchaseVat} onChange={(e) => setF((v) => ({ ...v, purchaseVat: e.target.value }))}>
                <option value="">ไม่ระบุ</option><option value="0">0</option><option value="1">1</option><option value="2">2</option>
              </select>
            </แถวZ>
            <แถวZ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={360} label="คำอธิบาย" hint="ไม่เกิน 500 ตัวอักษร"><input className={FORM_INPUT} value={f.description} onChange={set('description')} placeholder="" /></แถวZ>
            </div>
          </div>
        </div>
      </div>
      <div className={`${การ์ด} xl:!mt-[30px] xl:!pt-[17px] xl:!pb-[23px]`}>{/* 6 ธ.ค. ขอบภาพ ZORT: การ์ดคลังสูง 190 ห่างการ์ดบน 30 · หัว 34 · ป้ายแรก 82 */}
        <div className="xl:pl-[60px]">{/* ภาพ 29 พ.ย.: เนื้อในเริ่ม 86 จากขอบการ์ด เหมือนการ์ดบน */}
          <หัวมีไอคอน วงฟอร์ม รูป="กรอบรายการ"><span className="-ml-[2px]">คลังสินค้า</span></หัวมีไอคอน>{/* 1 ม.ค. c14 ส้ม e532ed32 ภาพ s0000/z31: หัว รายละเอียดสินค้า/ตั้งค่า/คลังสินค้า ZORT ใช้ไอคอนกรอบสี่เหลี่ยมตัวเดียวกันทั้งสาม · ราคาสินค้าเป็นธนบัตร ⇒ ใช้ลายวาดเอง กรอบรายการ/ธนบัตร (โซน CEO 1207-224852 ไม่ลอก) */}
          <div className="xl:mt-[8px]" />
          <ยังส่งไม่ได้ ป้ายกว้าง={128} ห่างล่าง={20} ช่องกว้าง={356} label="ยอดยกมา" จาง="0" />
          <ช่องเปิดZ key={ชื่อคลังทั้งหมด.join('|')} ป้ายกว้าง={128} ห่างล่าง={0} ช่องกว้าง={356} label="สินค้าเข้าที่" ชนิด={{ select: ชื่อคลังทั้งหมด.length ? ชื่อคลังทั้งหมด : ['โกดัง'] }} />{/* 31 ธ.ค. c14: เปิดแบบ ZORT · ยอดยกมายังปิด (ไม่อยู่ในรายการตรวจ) */}
        </div>
      </div>
      </>
      ) : (
      <>
      <div className="bg-white border border-gray-200 rounded-md p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* 🔤 **ป้ายช่องลอกจากจอ ZORT จอเดียวกัน** (`/Product/CreateMainProduct` · อ่านอย่างเดียว 16 ก.ย. 2569)
            เดิมเราตั้งชื่อเอง: "ต้นทุน" · "หน่วยนับ" · "บาร์โค้ด" ⇒ คนที่ชิน ZORT ต้องแปลในหัวทุกช่อง
            ZORT เรียก: ราคาซื้อ · หน่วย · รหัสคิวอาร์โค้ดและบาร์โค้ด (คำสั่งท่านประธาน: ให้เหมือน 100%) */}
        <Field label="รหัสสินค้า *" value={f.sku} onChange={set('sku')} ph="เช่น 03731" hint="ใช้เป็นกุญแจของทั้งระบบ — ตั้งผิดแล้วแก้ยาก (ZORT เรียกช่องนี้ว่ารหัสสินค้า ไม่ใช่ SKU)" />
        <Field label="ชื่อสินค้า *" value={f.name} onChange={set('name')} ph="ชื่อที่จะโชว์" />
        <Field label="ราคาขาย" value={f.price} onChange={set('price')} ph="ไม่ใส่ก็ได้" />
        <Field label="ราคาซื้อ" value={f.cost} onChange={set('cost')} ph="ไม่ใส่ก็ได้" />
        <Field label="หน่วย" value={f.unit} onChange={set('unit')} ph="ตัวอย่าง: ชิ้น, ตัว" />
        <Field label="รหัสคิวอาร์โค้ดและบาร์โค้ด" value={f.barcode} onChange={set('barcode')} ph="ไม่ใส่ก็ได้" />
        <Field label="น้ำหนัก (กรัม)" value={f.weight} onChange={set('weight')} ph="ไม่ใส่ก็ได้" hint="กล่อง “ข้อมูลขนส่ง” ของ ZORT — หน่วยตามที่จอ ZORT เขียนไว้" />
        <Field label="กว้าง (ซม.)" value={f.width} onChange={set('width')} ph="ไม่ใส่ก็ได้" />
        <Field label="ยาว (ซม.)" value={f.length} onChange={set('length')} ph="ไม่ใส่ก็ได้" />
        <Field label="สูง (ซม.)" value={f.height} onChange={set('height')} ph="ไม่ใส่ก็ได้" />
        <Field label="Tag สินค้า" value={f.tags} onChange={set('tags')} ph="คั่นด้วยจุลภาค เช่น โซ่, NEWWAVE" hint="ท่อรับได้ไม่เกิน 20 แท็ก แท็กละ 40 ตัวอักษร" />
        <Field label="หมวดหมู่" value={f.category} onChange={set('category')} ph="ไม่มีหมวดหมู่" hint="ต้องเป็นชื่อที่มีอยู่แล้วใน ZORT ไม่งั้นมันจะเมินช่องนี้เงียบ ๆ (จอ ZORT สร้างหมวดใหม่ได้ในจอเดียวกัน จอเรายังไม่ได้)" />
        <Field label="คำอธิบาย" value={f.description} onChange={set('description')} ph="ไม่ใส่ก็ได้" hint="ท่อรับได้ไม่เกิน 500 ตัวอักษร" />

        {/* 🔑 สามช่องนี้ท่อรับเป็น **จำนวนเต็ม** และตีกลับค่าที่แปลไม่ออก (ไม่เมินเงียบ) · จด 12 ต.ค. 2569
            ⇒ ใช้ดรอปดาวน์ ไม่ใช่ช่องพิมพ์ เพื่อให้พิมพ์ผิดไม่ได้ตั้งแต่ต้น
            ⚠️ ค่าว่าง = ไม่ส่งช่องนั้น ⇒ ZORT ใช้ค่าปริยายของตัวเอง
               (ห้ามยัด 0 ให้เอง — 0 มีความหมายว่า "สินค้า"/"ไม่มี VAT" ไม่ใช่ "ไม่ระบุ") */}
        <label className="block">
          <span className={FORM_LABEL}>ประเภทสินค้า</span>
          <select value={f.productType} onChange={(e) => setF((v) => ({ ...v, productType: e.target.value }))}
            className={`${FORM_INPUT} mt-1`}>
            <option value="">ไม่ระบุ (ให้ ZORT ใช้ค่าปริยาย)</option>
            <option value="0">0 — สินค้า</option>
            <option value="1">1 — บริการ (ไม่มีสต็อก เช่น ค่าส่ง ค่าซ่อม)</option>
          </select>
        </label>
        <label className="block">
          <span className={FORM_LABEL}>VAT ขาย</span>
          <select value={f.vat} onChange={(e) => setF((v) => ({ ...v, vat: e.target.value }))}
            className={`${FORM_INPUT} mt-1`}>
            <option value="">ไม่ระบุ</option>
            <option value="0">0</option><option value="1">1</option>
            <option value="2">2</option><option value="3">3</option>
          </select>
        </label>
        <label className="block">
          <span className={FORM_LABEL}>VAT ซื้อ</span>
          <select value={f.purchaseVat} onChange={(e) => setF((v) => ({ ...v, purchaseVat: e.target.value }))}
            className={`${FORM_INPUT} mt-1`}>
            <option value="">ไม่ระบุ</option>
            <option value="0">0</option><option value="1">1</option><option value="2">2</option>
          </select>
        </label>

        {/* 🔴 ประตูรูป — ต้องกรอกอย่างน้อยหนึ่งช่อง ไม่งั้นท่อตีกลับ 400 */}
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-[12.5px] leading-relaxed text-amber-900">
          <b>สินค้าใหม่ต้องมีรูป</b> — กติกาของท่อตั้งแต่ 28 ก.ย. 2569 (ท่านประธานอนุมัติ ·
          ของค้างที่ไม่มีรูปมี 566 รหัส แก้ครั้งเดียวได้ แต่ของใหม่ต้องไม่ไหลเข้ามาเพิ่ม)
          <div className="mt-1">
            ⚠️ <b>ZORT ไม่มีช่องรูปในเส้นสร้างสินค้า</b> ⇒ ค่าที่กรอกนี้ <b>ถูกจดฝั่งเราเท่านั้น</b>
            ไม่ได้ส่งไป ZORT — รูปต้องอัปในจอ ZORT อีกที
          </div>
        </div>
        <Field label="รูป" value={f.รูป} onChange={set('รูป')} ph="ลิงก์รูป หรือ “ถ่ายแล้ว”"
          hint="กรอกช่องนี้ หรือช่องล่างอย่างน้อยหนึ่งช่อง" />
        <Field label="ยังไม่มีรูปเพราะ" value={f.ไม่มีรูปเพราะ} onChange={set('ไม่มีรูปเพราะ')}
          ph="เช่น ของยังไม่เข้าคลัง" hint="กรอกช่องนี้แล้วผ่านได้ แต่สินค้านี้จะถูกนับเป็นหนี้ในกองที่ไม่มีรูป" />
      </div>
      </>
      )}

      {/* 🔬 **เทียบกับจอ ZORT จริงแล้วเขียนไว้บนจอ** — ใบงานยืน t_mu2u9mym
          อ่านโครงฟอร์ม `/Product/CreateMainProduct` แบบอ่านอย่างเดียว 16 ก.ย. 2569
          (เก็บไว้ที่ `~/zort-export-private/zort-เพิ่มสินค้า-โครงจอ.json` ไม่เข้า repo)
          ZORT แบ่งเป็น 6 กล่อง: รายละเอียดสินค้า · ราคาสินค้า · ข้อมูลขนส่ง · ตั้งค่า · สินค้าหลากคุณสมบัติ · คลังสินค้า
          ⚠️ **ห้ามแปะช่องพวกนี้ไปก่อนแล้วเงียบ** — ยังไม่ได้ยิงตรวจว่าท่อ addproduct รับช่องไหนได้
             และ ZORT **เมินช่องที่ไม่รู้จักแบบไม่บอก** ⇒ เขียนไว้ว่ายังไม่มี ตรงกว่าใส่ช่องที่ส่งไปแล้วหาย */}
      <ZortLookFold tone="gray" สรุป="ⓘ ช่องที่จอ ZORT มีแต่จอนี้ยังส่งไม่ได้">
      <div className="text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2.5 mt-3 leading-relaxed">
        <b>ช่องที่จอ ZORT มี แต่จอนี้ยังไม่มี</b> (เทียบของจริง 16 ก.ย. 2569)
        <ul className="list-disc ml-5 mt-1 space-y-0.5">
          <li><b>ประเภท: สินค้า / บริการ</b> — ของเราสร้างได้แบบเดียว ยังไม่รู้ว่าท่อส่งประเภทได้ไหม</li>
          <li><b>รูปสินค้า (ZORT ใส่ได้ 9 รูปตอนสร้าง)</b> — จอเราใส่รูปได้ทีหลังทีละรหัสที่จอแก้สินค้า</li>
          {/* ✅ **สองข้อนี้ถูกถอดออก 18 ก.ย. 2569 — เพราะมันเป็นเท็จมาตลอด**
              เดิมเขียนว่า "ท่อเรายังไม่มีช่องนี้" แต่ `zortAddProduct` ของท่อรับ weight/width/length/height/tags
              มาตั้งแต่ต้น (ยืนยันจากซอร์สท่อ + เอกสาร ZORT API V4) ⇒ **จอเขียนดูถูกความสามารถของท่อเอง**
              🔑 คลาสเดียวกับ channel-gaps กลับด้าน: ท่อมีของ แต่จออ้างว่าไม่มี ⇒ ไม่มีใครไปใช้
                 และคำอ้างแบบนี้ **ไม่มีด่านไหนจับได้** เพราะมันพูดถึงของอีก repo หนึ่ง */}
          <li><b>Tag สินค้า — ตอนค้นหา</b> ยังไม่มีในจอสินค้า (ตอนสร้างมีแล้ว)</li>
          <li><b>Serial Number · ล็อต/วันหมดอายุ · สินค้าแถม · แสดงในหน้าสั่งซื้อ (ดรอปชิป)</b> — กล่อง &ldquo;ตั้งค่า&rdquo; ของ ZORT ทั้งกล่อง</li>
          <li><b>ยอดยกมา + สินค้าเข้าที่คลังไหน</b> — ZORT ตั้งจำนวนตั้งต้นให้ได้ตอนสร้าง · ของเราสร้างแล้วยอดเป็น 0 ต้องไปตั้งต่างหาก</li>
          <li><b>สินค้าหลากคุณสมบัติ (สี/ขนาด)</b> — ZORT ผูกได้ตอนสร้าง (จอ <code>/Product/Variantlist</code> ของร้านมี 0 รายการ ⇒ ร้านยังไม่ได้ใช้)</li>
          <li><b>สร้างหมวดหมู่ใหม่ในจอเดียวกัน</b> — ของเราต้องมีหมวดอยู่ก่อน</li>
        </ul>
        <div className="mt-1.5">
          🖼️ ZORT ยังมีจอแยกชื่อ <b>จัดการรูปภาพสินค้า</b> (<code>/Product/AddPicturelist</code>) —
          อัปโหลดรูปหลายรหัสรวดเดียว กรองด้วยรหัส/ชื่อ/ช่วงราคา/หมวดหมู่/คลัง/Tag ·
          หัวจอนับ <b>2,898 รายการ</b> — <b>ตอบได้แล้ว 18 ก.ย. 2569 ว่าต่างกันเพราะอะไร</b>:
          {' '}ZORT นับ<b>สินค้าที่ไม่มีรหัสด้วย</b> ส่วนทะเบียนเราเก็บเฉพาะที่มีรหัส
          {' '}(วัดรุ่นเดียวกัน: ZORT 2,899 · เรา 2,673 · หักที่ไม่มีรหัส 226 ตัว <b>เหลือเศษ 0</b>) ·
          <b>จอเรายังไม่มีจอแบบนั้น</b> ⇒ ตอนนี้รูปที่ยังไม่มีต้องไปใส่ที่ ZORT
        </div>
      </div>
      </ZortLookFold>

      {err && <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mt-3">{err}</div>}
      <WriteResult r={res} />

      {/* 📦 **ข้อความหลังส่งสำเร็จ — เป็นส่วนหนึ่งของความถูกต้อง ไม่ใช่คำอธิบายประกอบ**
          ถ้าไม่มีกล่องนี้ คนจะกลับไปจอสินค้า ไม่เห็นของที่เพิ่งสร้าง แล้วกดสร้างซ้ำ */}
      {locked && res && !res.dryRun && (res.ok || res.duplicate || res.unknown) && (
        <div className="text-[12.5px] text-emerald-950 bg-emerald-50 border border-emerald-300 rounded-md px-3.5 py-3 mt-3 leading-relaxed">
          <b>📦 สินค้าที่เพิ่งสร้าง จะขึ้นในจอ &ldquo;สินค้า&rdquo; หลัง <u>ภาพถ่ายสต็อกรอบถัดไป</u> — ไม่ใช่ว่าสร้างไม่สำเร็จ</b>
          <br />
          จอสินค้าของเราอ่านจาก <b>ภาพถ่ายสต็อกของวัน</b> ไม่ได้อ่านทะเบียนสินค้าตรง ๆ
          {' '}⇒ ของที่สร้างหลังภาพถูกถ่าย จะยังไม่อยู่ในภาพนั้น
          <br />
          ⚠️ <b>ห้ามกดเพิ่มซ้ำเพราะไม่เห็นในรายการ</b> — จะได้สินค้าสองตัวใน ZORT และ
          {' '}<b>ZORT ลบสินค้าผ่าน API ไม่ได้</b>
          <br />
          ✅ กดปุ่มข้างล่างเพื่อ<b>ถ่ายภาพสต็อกรอบใหม่</b>แล้วจะเห็นทันที · หรือเปิด ZORT
          {' '}ค้นด้วยรหัส <code>{f.sku.trim()}</code> (เลขอ้างอิงใบนี้: <code>{ref}</code>)
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              onClick={async () => {
                setSnap('กำลังถ่ายภาพสต็อกรอบใหม่…')
                try {
                  const r = await fetch('/api/web/core?snapshot=1')
                  const d = await r.json()
                  if (!r.ok) throw new Error(`HTTP ${r.status}`)
                  /* ⚠️ บอกเลขที่ได้กลับมาจริง ๆ ไม่ใช่เขียนว่า "เสร็จแล้ว" ลอย ๆ
                     คนต้องเห็นว่าภาพรอบใหม่นับได้กี่รหัส ถึงจะรู้ว่าของตัวเองเข้าหรือยัง */
                  setSnap(`ถ่ายภาพรอบใหม่แล้ว${d?.day ? ` (วันที่ ${d.day}` : ''}${
                    typeof d?.skus === 'number' ? ` · ${d.skus.toLocaleString('th-TH')} รหัส` : ''}${d?.day ? ')' : ''}`
                    + ' — เปิดจอสินค้าแล้วค้นรหัสนี้ได้เลย')
                } catch (e) {
                  setSnap(`ถ่ายภาพไม่สำเร็จ: ${e instanceof Error ? e.message : String(e)} — ลองใหม่ได้ ของที่สร้างไปแล้วไม่หาย`)
                }
              }}
              disabled={snap === 'กำลังถ่ายภาพสต็อกรอบใหม่…'}
              className="text-[12.5px] font-semibold text-emerald-900 bg-white border border-emerald-400 rounded-full px-4 py-1.5 disabled:opacity-50">
              📸 ถ่ายภาพสต็อกเดี๋ยวนี้
            </button>
            {snap && <span className="text-[12.5px] text-emerald-900">{snap}</span>}
          </div>
        </div>
      )}

      {/* 📐 โหมด ZORT (ภาพ 29 พ.ย.): แถวปุ่มท้ายจอ — 'กลับ' ชิดซ้าย · ปุ่มส่งชิดขวา (ปุ่ม/ด่านของเราเดิมทุกอย่าง แตะแค่ตำแหน่ง) */}
      <p data-zone={เหมือนZORT ? 'บรรทัดเตือนส่งแล้ว ZORT เมินช่อง (ZORT ไม่มี · คลาสอนุมัติล่วงหน้า CEO 1206-080900)' : undefined} className={`text-[11.5px] text-gray-400 ${เหมือนZORT ? 'mt-[10px]' : 'mt-3'} mb-1 leading-relaxed`}>{/* 6 ธ.ค.: ย้ายมาเหนือปุ่มบันทึก — อ่านก่อนส่ง และแถบเหลืองที่ลอยเหนือท้ายเว็บไม่ทับ */}{/* ตรวจ 20:01 P2: เห็นเสมอ — หมวดผิดได้สินค้าไม่มีหมวดแบบเงียบ */}
        ⚠️ <b>ZORT เมินช่องที่ไม่รู้จักแบบเงียบ ๆ</b> — ส่งชื่อหมวดที่ไม่มีอยู่จริง มันจะสร้างสินค้าให้
        โดยไม่ใส่หมวด และ<b>ไม่บอกว่าไม่ได้ใส่</b> ⇒ หลังส่งจริงต้องเปิดดูใน ZORT ว่าช่องที่ตั้งใจใส่เข้าครบไหม ·
        ระบบกันส่งซ้ำด้วยเลขอ้างอิง — กดสองครั้งจะไม่ได้สินค้าสองตัว
      </p>
      {เหมือนZORT ? (<>
        {/* CEO 1206-082600 ทาง 2 (ลอกจากหน้า 12 · CEO 1206-083800): ท้ายฟอร์มแบบ ZORT — ทดลองก่อนเสมอ แล้วยืนยันในกล่อง
            ref สร้างครั้งเดียวตอนเปิดจอ (useEffect deps ว่าง) · ล็อกหลังส่งจริง (สำเร็จ/ซ้ำ/ไม่รู้ผล) คงเดิม */}
        <ZortSaveBar backHref="/core/stock" ห่างบน={0} busy={busy || !ref} dryOk={dryOk} ล็อก={locked}
          runDry={() => send(false)} sendReal={() => send(true)} err={err}
          realBlocked={!REAL_SEND_ENABLED ? <><b>ยังไม่เปิดให้ส่งจริง</b> — {เหตุที่ยังไม่เปิด('stock/new')}</> : undefined}
          summary={<>
            <p>รหัส <b>{f.sku.trim() || '—'}</b> · {f.name.trim() || '—'}</p>
            <p className="text-gray-500 mt-1">เลขอ้างอิง (กันส่งซ้ำ): {ref}</p>
            <div className="mt-2"><WriteResult r={res} /></div>
          </>} />
        {locked && (
          <p className="text-[12.5px] text-gray-600 mt-2">
            ส่งใบนี้ไปแล้ว — ปิดการส่งซ้ำไว้ ·{' '}
            <button onClick={() => window.location.reload()} className="text-blue-600 hover:underline">เพิ่มสินค้าตัวถัดไป (เปิดใบใหม่ — จะได้เลขอ้างอิงใหม่)</button>
          </p>
        )}
      </>) : (
      <div className={`flex flex-wrap items-center gap-3 ${เหมือนZORT ? 'mt-[30px] justify-end' : 'mt-4'}`}>
        {เหมือนZORT && <Link href="/core/stock" className="mr-auto ml-[15px] text-[14px] text-[#3e3e3e] hover:underline">กลับ</Link>}
        <button onClick={() => send(false)} disabled={busy || !ref || locked}
          className="text-[14px] font-semibold text-gray-800 bg-white border-2 border-gray-300 rounded-full px-6 py-2 disabled:opacity-50 hover:bg-gray-50">
          {busy ? 'กำลังส่ง…' : '🧪 ทดลองส่ง (ยังไม่เข้า ZORT)'}
        </button>
        {/* 🔴 ส่งจริงไปแล้ว ⇒ **ไม่มีปุ่มให้กดอีก** ไม่ใช่แค่ปุ่มจาง ๆ ที่ยังเล็งกดได้ */}
        {locked ? (
          <span className="text-[12.5px] font-semibold text-emerald-900 bg-emerald-100 border border-emerald-300 rounded-full px-5 py-2">
            ส่งใบนี้ไปแล้ว — ปิดการส่งซ้ำไว้
          </span>
        ) : (
          <PillSend พร้อมส่งจริง={!!ref && dryOk && REAL_SEND_ENABLED} กำลังส่ง={busy}
            onClick={() => send(true)}>ส่งจริงเข้า ZORT</PillSend>
        )}
        {locked
          ? (
            /* ⚠️ ต้อง **โหลดหน้าใหม่จริง ๆ** ไม่ใช่ลิงก์ไปหน้าเดิม
               ลิงก์ไปเส้นทางเดียวกันใน Next จะไม่เกิดใบใหม่ ⇒ เลขอ้างอิงเดิมค้าง
               ⇒ ปุ่มที่กดแล้วไม่มีอะไรเกิดขึ้น = ปุ่มหลอกอีกตัว */
            <button onClick={() => window.location.reload()} className="text-[12.5px] text-blue-600 hover:underline">
              เพิ่มสินค้าตัวถัดไป (เปิดใบใหม่ — จะได้เลขอ้างอิงใหม่)
            </button>
          )
          : !REAL_SEND_ENABLED
            ? <span className="text-[12.5px] text-amber-800"><b>ยังไม่เปิดให้ส่งจริง</b> — {เหตุที่ยังไม่เปิด('stock/new')}</span>
            : !dryOk && <span className="text-[12.5px] text-gray-500">{okDry === '' ? 'ต้องกดทดลองส่งให้ผ่านก่อน' : 'เนื้อหาเปลี่ยนหลังทดลองส่ง — ต้องทดลองใหม่'}</span>}
      </div>
      )}

    </div>
  )
}
