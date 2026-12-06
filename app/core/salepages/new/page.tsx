'use client'
// ร้านค้าออนไลน์ → เพิ่มเซลเพจ — ผังจาก ZORT `/SalePage/Create` (ภาพ+DOM ถ่ายใหม่ 5 ธ.ค. 2569 zort-ui/20261205/28.png · อ่านอย่างเดียว)
// ผัง ZORT: ← กลับ · หัว "สร้าง Sale Page" · การ์ดฟอร์มกว้าง 700 (แท็บ สินค้า/โปรโมชั่น/ขนส่ง/ตั้งค่า สูง 56)
//           → คลังสินค้า* · สินค้าคงเหลือ (สวิตช์ติดลบได้) · สินค้า* + เลือกสินค้า · ชื่อ Sale Page* + ลิงก์ shop.zalepage.net · รูป Slideshow* (กล่องลากวาง)
//           · Uploaded Images · ขายแล้ว · ติดต่อร้านค้า (Line ID/Facebook/Instagram/Lazada/Shopee) · รายละเอียด (ปุ่มบล็อก 6 ชนิด · ตัวแก้อักษร · ปุ่ม Call to Action) · บันทึก
//           ขวา: แผง Preview (กล่องรูป · โลโก้+ชื่อบริษัท · ปุ่ม Buy Now)
// 🔴 ZORT ไม่เปิด API เซลเพจ (ดูหัวไฟล์จอรายการ /core/salepages) ⇒ **สร้างจากระบบเราไม่ได้** — ทุกช่องปิด เหตุใน title
//    + บรรทัดเตือนบนจอเห็นเสมอ (ห้ามมีช่องที่กรอกแล้วค่าหายเงียบ ๆ) · ร้านใช้ gucut.com แทนเซลเพจอยู่แล้ว
import Link from 'next/link'
import { useState } from 'react'
import { useCompanyName, ย่อนิติบุคคล } from '@/components/layout/TopBar'

const เหตุ = 'ZORT ไม่เปิด API เซลเพจ — จอนี้สร้างเซลเพจไม่ได้ (สร้างที่ ZORT)'
const ช่อง = 'w-full h-[40px] border border-[#ced4da] rounded-[6px] bg-white px-4 text-[16px] text-[#3e3e3e] placeholder:text-[#adb5bd] cursor-not-allowed'
const ป้าย = "block text-[16px] leading-[24px] font-semibold text-[#3e3e3e] mb-2"
const แท็บ = ['สินค้า', 'โปรโมชั่น', 'ขนส่ง', 'ตั้งค่า'] as const

export default function SalePageCreate() {
  const [แท็บที่เปิด, setแท็บ] = useState<(typeof แท็บ)[number]>('สินค้า')
  const บริษัท = useCompanyName()
  return (
    <div className="flex flex-wrap xl:flex-nowrap gap-[44px] xl:pl-[54px] pb-[88px] -mt-[3px]" title={เหตุ}>{/* 5 ธ.ค. DOM ZORT: ฟอร์มเริ่ม x260 · หัว y87 */}
      <div className="w-full max-w-[700px]">
        <Link href="/core/salepages" className="inline-flex items-center gap-1.5 text-[16px] text-[#868e96] hover:underline">← กลับ</Link>
        <div className="flex flex-wrap items-end gap-x-4 mt-[8px]">
          <h1 className="text-[24px] font-semibold text-[#3e3e3e] leading-[36px]">สร้าง Sale Page</h1>
          {/* เห็นเสมอ: จอนี้ไม่ส่งอะไรเข้า ZORT */}
          <p className="text-[12px] text-amber-800 pb-1.5">⚠️ {เหตุ}</p>
        </div>
        <div className="mt-[16px] bg-white rounded-[6px] shadow-[0_1px_3px_#0000001a]">
          <div className="flex bg-[#f8f9fa] rounded-t-[6px]">
            {แท็บ.map((t) => (
              <button key={t} type="button" onClick={() => setแท็บ(t)}
                className={`flex-1 h-[56px] text-[16px] ${แท็บที่เปิด === t ? 'text-[#3e3e3e] font-semibold bg-[#e9ecef]' : 'text-[#868e96]'}`}>{t}</button>
            ))}
          </div>
          {แท็บที่เปิด !== 'สินค้า' ? (
            <p className="px-4 py-10 text-[14px] text-[#868e96]">แท็บ{แท็บที่เปิด}ของ ZORT — {เหตุ}</p>
          ) : (
          <div className="px-4 pt-4 pb-6">
            <label className={ป้าย}>คลังสินค้า <span className="text-red-500">*</span></label>
            <select disabled title={เหตุ} className={`${ช่อง} appearance-auto`}><option>เลือกคลังสินค้า</option></select>
            <p className={ป้าย} style={{ marginTop: 16 }}>สินค้าคงเหลือ</p>
            <span className="flex items-center gap-3 h-[24px] text-[16px] text-[#3e3e3e] cursor-not-allowed" title={เหตุ}>
              <span className="w-[34px] h-[20px] rounded-full bg-[#ced4da] relative" aria-hidden><span className="absolute left-[2px] top-[2px] w-[16px] h-[16px] rounded-full bg-white" /></span>
              สินค้าคงเหลือติดลบได้ (สำหรับสินค้า pre-order)
            </span>
            <label className={ป้าย} style={{ marginTop: 16 }}>สินค้า <span className="text-red-500">*</span></label>
            <input disabled title={เหตุ} placeholder="ชื่อสินค้า" className={ช่อง} />
            <p className="text-[14px] leading-[21px] text-[#3e3e3e]" style={{ marginTop: 12 }}>ใส่ชื่อสินค้า เพื่อเริ่มสร้าง Sale page</p>
            <div className="h-[72px] rounded-[6px] bg-[#f1f3f5] flex items-center justify-end px-4" style={{ marginTop: 5 }}>
              <button type="button" disabled title={เหตุ} className="h-[28px] px-3 text-[12px] bg-white border border-[#ced4da] rounded-[4px] cursor-not-allowed">เลือกสินค้า</button>
            </div>
            <label className={ป้าย} style={{ marginTop: 16 }}>ชื่อ Sale Page <span className="text-red-500">*</span></label>
            <input disabled title={เหตุ} placeholder="ตั้งชื่อ Salepage" className={ช่อง} />
            <div className="flex" style={{ marginTop: 16 }}>
              <span className="h-[40px] px-4 flex items-center bg-[#e9ecef] border border-[#ced4da] rounded-l-[6px] text-[16px] text-[#3e3e3e] whitespace-nowrap">https://shop.zalepage.net/</span>
              <input disabled title={เหตุ} className={`${ช่อง} !rounded-l-none -ml-px`} />
            </div>
            <label className={ป้าย} style={{ marginTop: 32 }}>รูป Slideshow <span className="text-red-500">*</span></label>
            <p className="text-[14px] text-[#3e3e3e] leading-[21px]">แนะนำภาพขนาด 600x600 pixels และเป็นสี่เหลี่ยมจัตุรัส<br />นามสกุลไฟล์ที่ต้องการ jpg, png ขนาดไฟล์ไม่เกิน 1000 kB.<br />ได้ไม่สูงสุด 8 รูป.</p>
            <div style={{ marginTop: 15 }} className="h-[120px] border-2 border-dashed border-[#97aefc] rounded-[6px] bg-[#f8f9ff] flex flex-col items-center justify-center text-[#4165ed] cursor-not-allowed" title={เหตุ}>
              <span className="text-[34px] leading-none">+</span>
              <span className="text-[14px] mt-1">ลาก&amp;วาง รูปของคุณที่นี่ หรือ กดเพื่อ browse...</span>
            </div>
            <p className={`${ป้าย} !mb-0`} style={{ marginTop: 14 }}>Uploaded Images (0)</p>
            <p className="text-[14px] leading-[21px] text-[#868e96]">ลากที่รูปเพื่อเรียงลำดับรูปใน slideshow</p>
            <hr className="border-[#e9ecef]" style={{ marginTop: 24, marginBottom: 23 }} />
            <label className={ป้าย}>ขายแล้ว</label>
            <input disabled title={เหตุ} placeholder="ขายแล้ว" className={ช่อง} />
            <p className={`${ป้าย} !mb-0`} style={{ marginTop: 16 }}>ติดต่อร้านค้า</p>
            <div className="space-y-4" style={{ marginTop: 16 }}>
              {['Line ID', 'Facebook URL', 'Instagram URL', 'Lazada URL', 'Shopee URL'].map((t) => (
                <div key={t} className="flex">
                  <span className="w-[145px] shrink-0 h-[40px] px-4 flex items-center bg-[#e9ecef] border border-[#ced4da] rounded-l-[6px] text-[16px] text-[#3e3e3e]">{t}</span>
                  <input disabled title={เหตุ} aria-label={t} className={`${ช่อง} !rounded-l-none -ml-px`} />
                </div>
              ))}
            </div>
            <hr className="border-[#e9ecef]" style={{ marginTop: 20, marginBottom: 19 }} />
            <p className={`${ป้าย} !mb-4`}>รายละเอียด</p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">{/* ตรวจ 20:38: มือถือ 3 คอลัมน์ ไม่ล้นทับกัน */}
              {['อักษร', 'รูป', 'YouTube Video', 'Marketplace Button', 'Social Button', 'Call to Action'].map((t) => (
                <button key={t} type="button" disabled title={เหตุ} className="h-[56px] px-1 border border-dashed border-[#4165ed] rounded-[6px] bg-[#f8f9ff] text-[12px] text-[#3e3e3e] leading-[18px] cursor-not-allowed">{t}</button>
              ))}
            </div>
            <div className="rounded-[6px] border border-[#e9ecef] overflow-hidden" style={{ marginTop: 16 }}>
              <p className="bg-[#e9ecef] h-[48px] px-4 flex items-center text-[16px] text-[#3e3e3e]">อักษร</p>
              {/* DOM ZORT 6 ธ.ค.: แถบเครื่องมือสองแถว แถวแรก y1675 (Normal 108 · 16 58 · Font 113 สูง 28) */}
              <div className="px-4 pt-[10px] pb-[6px] text-[16px] text-[#3e3e3e] border-b border-[#e9ecef]" aria-hidden>
                <div className="flex items-center gap-x-[18px] h-[28px]">
                  <b>B</b><i className="font-serif">I</i><u>U</u><s>S</s><span>{'{}'}</span><span>x²</span><span>x₂</span>
                  <span className="w-[108px] flex justify-between pr-1">Normal<span>▾</span></span><span className="w-[50px] flex justify-between pr-1">16<span>▾</span></span><span className="w-[105px] flex justify-between pr-1">Font<span>▾</span></span>
                </div>
                <div className="flex items-center gap-x-[18px] h-[28px] text-[15px] text-[#555]">
                  <span>☰</span><span>⒈</span><span>⇤</span><span>⇥</span><span>≡</span><span>≡</span><span>≡</span><span>≡</span><span>✎</span><span>⚲</span><span>⛓</span><span>▦</span><span>☺</span><span>▣</span><span>⌫</span><span>↶</span><span>↷</span>
                </div>
              </div>
              <div className="h-[62px]" />
            </div>
            <div className="rounded-[6px] border border-[#e9ecef]" style={{ marginTop: 16 }}>
              {/* DOM ZORT: หัวการ์ดมีปุ่มเลื่อนขึ้น/ลง 40×40 + ปุ่มลบวงแดง 24 · ช่องค่าตั้งต้นของฟอร์ม ZORT (ไม่ใช่ข้อมูลร้าน) · สีมีกล่องสี 40 ซ้าย · ปุ่มล้าง 20 ขวา */}
              <div className="bg-[#e9ecef] h-[56px] pl-4 pr-[14px] flex items-center gap-3 text-[16px] text-[#3e3e3e]">
                <span className="text-[#4165ed]">☰</span><span className="flex-1">ปุ่ม Call to Action</span>
                <button type="button" disabled title={เหตุ} aria-label="เลื่อนขึ้น" className="w-[40px] h-[40px] text-[#868e96] cursor-not-allowed">⌃</button>
                <button type="button" disabled title={เหตุ} aria-label="เลื่อนลง" className="w-[40px] h-[40px] -ml-2 text-[#868e96] cursor-not-allowed">⌄</button>
                <button type="button" disabled title={เหตุ} aria-label="ลบ" className="w-[24px] h-[24px] ml-2 rounded-full bg-[#f03e3e] text-white text-[14px] leading-none cursor-not-allowed">×</button>
              </div>
              <div className="p-4 space-y-2">
                {[['อักษร', 'Buy Now', ''], ['Link', '', 'https://'], ['Background', '#3821C6', 'สี'], ['สีตัวอักษร', '#FFFFFF', 'สี']].map(([t, v, ph]) => (
                  <div key={t} className="flex relative">
                    <span className="w-[146px] shrink-0 h-[40px] px-3 whitespace-nowrap flex items-center bg-[#e9ecef] border border-[#ced4da] rounded-l-[6px] text-[14px] text-[#3e3e3e]">{t}</span>
                    {ph === 'สี' && <span className="absolute left-[146px] top-0 w-[40px] h-[40px] grid place-items-center" aria-hidden><span className="w-[16px] h-[16px] border border-[#ced4da]" style={{ background: v }} /></span>}
                    <input disabled readOnly title={เหตุ} aria-label={t} value={v} placeholder={ph === 'สี' ? '' : ph}
                      className={`${ช่อง} !rounded-l-none -ml-px !text-[#3e3e3e] ${ph === 'สี' ? '!pl-[44px]' : ''}`} />
                    {v && <span className="absolute right-[10px] top-[10px] w-[20px] h-[20px] rounded-full bg-[#adb5bd] text-white text-[12px] grid place-items-center" aria-hidden>×</span>}
                  </div>
                ))}
              </div>
            </div>
            <button type="button" disabled title={เหตุ} style={{ marginTop: 54 }} className="w-full h-[40px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
          </div>
          )}
        </div>
      </div>
      <aside className="w-full max-w-[426px] bg-white px-4 pt-[55px] min-h-[600px]" aria-label="ตัวอย่างเซลเพจ">
        <div className="flex items-center justify-between h-[40px] border-b border-[#e9ecef]">
          <span className="text-[18px] text-[#3e3e3e]">Preview</span><span className="text-[#868e96]">⌄</span>
        </div>
        <div className="mt-[26px] h-[300px] bg-[#f1f3f5]" />{/* DOM ZORT: กล่องรูป y160–460 · แถบ 472 · โลโก้ 524 · Buy Now 610 */}
        <div className="mt-[12px] h-[10px] bg-[#f1f3f5]" />
        <div className="flex items-center gap-3 mt-[32px] px-2">
          <span className="w-[32px] h-[32px] rounded bg-[#e9ecef] grid place-items-center text-[12px] font-bold text-[#4165ed]">ST</span>
          <span className="text-[14px] text-[#4165ed]">{บริษัท ? ย่อนิติบุคคล(บริษัท) : ''}</span>
        </div>
        <div className="mt-[46px] h-[48px] rounded-[6px] bg-[#3821C6] text-white text-[18px] font-semibold grid place-items-center">Buy Now</div>
      </aside>
    </div>
  )
}
