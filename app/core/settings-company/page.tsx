'use client'
// ตั้งค่า → บริษัท/ร้านค้า (ปิดแถว 38)
//
// ✅ **ได้ภาพจริงแล้ว 7 ก.ย. 2569** (`zort-ui/84-85`) — ผัง ZORT คือฟอร์ม 2 ส่วน
//    (ข้อมูลบริษัท/ร้านค้า + ข้อมูลติดต่อ) และมี **เมนูย่อยฝั่งซ้าย 10 รายการ**
//    (บริษัท/ร้านค้า · ตั้งค่าโปรแกรม · เอกสาร · ช่องทางจัดส่ง · ช่องทางการขาย · SMS ·
//     การชำระเงิน · ตรวจสลิปอัตโนมัติ · Tracking & Analytics · รีเซ็ตข้อมูลทั้งหมด)
//    ⇒ ใส่เมนูย่อยตามผังแล้ว — จอย่อยที่ยังไม่มีพาไปหน้า soon ที่บอกตรง ๆ (มีภาพ 87-98 รอลอก)
// ⚠️ **ภาพ 84 มีที่อยู่ร้านจริงในฟอร์ม — ของเราไม่ใส่ตามคำสั่งเจ้าของร้าน**
//    ช่องที่อยู่จึงแสดงเป็นคำอธิบายว่าทำไมไม่แสดง ไม่ใช่ปล่อยว่างให้เดา
//
// 🔴 **ข้อมูลนิติบุคคลมีแหล่งความจริงเดียว: `gucut-web/src/lib/shop.ts` + `licenses.ts`**
//    จอนี้ **ห้ามคัดลอกมาเก็บไว้ฝั่งนี้เด็ดขาด** — ต่ออายุใบอนุญาตทีเดียวจะมีสองที่ให้แก้
//    แล้วตกหล่นแน่นอน (กติกาโปรเจกต์: ห้ามพิมพ์ข้อมูลร้านซ้ำที่อื่น)
//    ⇒ อ่านผ่าน `?shopinfo=1` ซึ่งฝั่งท่ออ่านจากไฟล์ต้นทางให้
//
// ⚠️ **สองนิติบุคคล ห้ามยุบรวมกัน** (กติกาเหล็กของร้าน)
//    ผู้ขาย = บริษัท ศีตกาล เทรดดิ้ง (ออกใบกำกับภาษี) ·
//    ผู้ผลิต/ผู้นำเข้า = หจก. นิวเวฟ ซันไชน์ (ถือใบอนุญาตเลื่อยโซ่ยนต์ทุกฉบับ)
//    ⇒ **ห้ามเขียนว่าร้านถือใบอนุญาตเอง** สิ่งที่เป็นของร้านคือหนังสือแต่งตั้งตัวแทนจำหน่าย
//
// ⚠️ **ไม่มีที่อยู่ทั้งสองนิติบุคคลโดยตั้งใจ** — เจ้าของร้านสั่งไม่ให้ที่อยู่เป็นสาธารณะ
//    ฝั่งท่อไม่ส่งมาให้เลย (ตกลงกัน 6 ก.ย.) ⇒ ส่งมาก็จะไปโผล่ในไฟล์ฝั่งนี้แทน = ย้ายปัญหา
import { StMark } from '@/components/layout/TopBarActions'
import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox from '@/components/ui/ErrorBox'
import { PageHead, BtnGhost, Pill, TableWrap, TH, THR, TD, TDR } from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { SettingsNav } from '@/components/zort/SettingsNav'
import { fmtNum } from '@/lib/format'

/* 🔴 **ชื่อช่องต้องตรงกับ SHOP_DATA ของจริง** (netlify/lib/shop-data.mjs ฝั่งท่อ)
   ใบอนุญาต: no · issued · expires · authority · note
   เครื่องหมายการค้า: mark · regNo · registered · expires · owner · goods
   หนังสือแต่งตั้ง: brand · appointer · appointee · scope · issued · expires
   ⚠️ ร่างแรกเดาชื่อเอง (number/issuedBy/issuedAt/expiresAt) ⇒ ทุกแถวขึ้นขีด
      และป้ายหมดอายุตายทั้งตาราง **โดยจอดูปกติทุกประการ** (จับได้ 7 ก.ย. ตอนทำ fixture
      จากของจริง) — โรคเดียวกับตัวตรวจที่เดาชื่อคีย์ rows/documents/list */
interface Doc {
  kind?: string; no?: string; issued?: string; expires?: string; authority?: string; note?: string
  mark?: string; regNo?: string; registered?: string; owner?: string; goods?: string
  brand?: string; appointer?: string; appointee?: string; scope?: string
}
/** แปลงสามชนิดเอกสารให้เป็นแถวหน้าตาเดียวกัน — ช่องไหนไม่มีจริงปล่อย undefined ให้ขีด */
function normDoc(d: Doc) {
  return {
    number: d.no ?? d.regNo,
    kind: d.kind ?? (d.mark ? `เครื่องหมายการค้า ${d.mark}${d.goods ? ` — ${d.goods}` : ''}` : undefined)
      ?? (d.brand ? `${d.scope ?? 'หนังสือแต่งตั้ง'} (${d.brand})` : d.scope),
    issuedBy: d.authority ?? d.owner ?? d.appointer,
    issuedAt: d.issued ?? d.registered,
    expiresAt: d.expires,
  }
}
interface Party { name?: string; nameEn?: string; taxId?: string; phone?: string; email?: string }
interface Resp {
  seller?: Party
  licensee?: Party
  licenses?: Doc[]
  trademarks?: Doc[]
  distributorships?: Doc[]
  /** 🔴 **รูปร่างจริงไม่ใช่ Record<string,string>** — ตรวจจากต้นทาง gucut-web/src/lib/licenses.ts (18 ก.ย. 2569)
   *  `{ source, checkedAt, entries: [{ no, province, name, role }] }`
   *  ⚠️ ของเดิมจอเขียนว่าเป็นแผนที่ค่าธรรมดาแล้ววนพิมพ์ทุกช่อง ⇒ ถ้าท่อส่งมาจริงจะได้
   *     บรรทัด `entries` เป็น **[object Object]** บนจอ · และ `checkedAt` เป็นปี ค.ศ. ดิบ
   *     (เจอก่อนขึ้นจอเพราะไปอ่านรูปร่างจากต้นทาง ไม่ได้รอเห็นบนจอ) */
  registry?: {
    source?: string
    checkedAt?: string
    entries?: { no?: number; province?: string; name?: string; role?: string }[]
  }
  error?: string
}

/** วันหมดอายุผ่านไปแล้วหรือยัง — คิดสด ห้ามให้ท่อคิดแล้วแช่ค่า
 *  (กฎที่ตกลงกัน: ค่าที่เดินตามเวลา จอคิดเอง · ค่าที่ต้องเห็นข้อมูลทั้งชุด ท่อคิดให้) */
function expiryTone(iso?: string): { tone: 'green' | 'orange' | 'red' | 'gray'; text: string } {
  if (!iso || typeof iso !== 'string') return { tone: 'gray', text: 'ไม่ระบุวันหมดอายุ' }
  /* 🔴 **ต้องเทียบกับ "สิ้นวัน" ไม่ใช่ "ต้นวัน"** (แก้ 6 ก.ย. 2569 ตอนยิงเคสขอบ)
     ใบที่เขียนว่าหมดอายุ 6 ก.ย. ยังใช้ได้**ตลอดทั้งวันที่ 6**
     เทียบกับ 00:00 ของวันนั้น = พอผ่านเที่ยงคืนไปนิดเดียว จอจะขึ้น "หมดอายุแล้ว 1 วัน"
     ⇒ **จอบอกว่าใบตายทั้งที่ยังใช้ได้อีกทั้งวัน** — ทำให้คนตกใจและอาจหยุดขายเปล่า ๆ
     (คลาสเดียวกับ "คำเตือนที่ไม่มีเงื่อนไข ทำให้ตัดสินใจผิดทางตื่นตูม")
     ⇒ บวกหนึ่งวันก่อนเทียบ · และแยกข้อความ "หมดอายุวันนี้" ออกมาให้ชัด */
  const end = new Date(`${iso}T00:00:00+07:00`).getTime() + 86400000
  if (!Number.isFinite(end)) return { tone: 'gray', text: 'อ่านวันที่ไม่ออก' }
  const left = end - Date.now()
  if (left <= 0) {
    const gone = Math.ceil(-left / 86400000)
    return { tone: 'red', text: `หมดอายุแล้ว ${gone.toLocaleString('th-TH')} วัน` }
  }
  const days = Math.floor(left / 86400000)
  if (days === 0) return { tone: 'red', text: 'หมดอายุวันนี้ — วันสุดท้ายที่ใช้ได้' }
  if (days <= 60) return { tone: 'orange', text: `เหลือ ${days.toLocaleString('th-TH')} วัน` }
  return { tone: 'green', text: `เหลือ ${Math.round(days / 30).toLocaleString('th-TH')} เดือน` }
}

const thai = (iso?: string) => {
  if (!iso || typeof iso !== 'string') return '—'
  const [y, m, d] = iso.split('-').map(Number)
  const M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
  return m >= 1 && m <= 12 ? `${d} ${M[m - 1]} ${y + 543}` : iso
}

/* ── แถวฟอร์มอ่านอย่างเดียวตามผังภาพ 84/85: ป้ายซ้าย + กล่องค่าขวา ──
   ⚠️ ของ ZORT เป็น input แก้ได้ · ของเราอ่านอย่างเดียวโดยตั้งใจ (แก้ต้องแก้ไฟล์ต้นทาง)
   ⇒ วาดเป็นกล่องเทาไม่ใช่ input ขาว — จะได้ไม่มีใครพยายามคลิกแก้ */
function FormRow({ label, value, muted, mutedWhy }: {
  label: string; value?: string; muted?: string; mutedWhy?: string
}) {
  return (
    <div className="flex items-start gap-3 mb-2.5">
      <span className="w-[150px] shrink-0 text-[12.5px] text-gray-500 pt-1.5">{label}</span>
      {typeof value === 'string' && value ? (
        <span className="flex-1 min-w-0 break-words max-w-[420px] text-[12.5px] text-gray-800 bg-gray-50 border border-gray-200 rounded px-3 py-1.5">
          {value}
        </span>
      ) : (
        <span className="flex-1 min-w-0 break-words max-w-[420px] text-[12.5px] text-gray-400 bg-gray-50/60 border border-dashed border-gray-200 rounded px-3 py-1.5"
          title={mutedWhy}>
          {muted ?? '—'}
        </span>
      )}
    </div>
  )
}

function PartyCard({ title, role, p, warn }: { title: string; role: string; p?: Party; warn?: string }) {
  return (
    <div className="bg-white border border-gray-200 rounded-md p-4">
      <p className="text-[11.5px] text-gray-400">{role}</p>
      <p className="text-[15px] font-semibold text-gray-900">{title}</p>
      {p ? (
        <dl className="text-[12.5px] mt-2 space-y-1.5">
          <div><dt className="text-gray-400 text-[11.5px]">ชื่อตามทะเบียน</dt><dd className="text-gray-800">{p.name || '—'}</dd></div>
          {p.nameEn && <div><dt className="text-gray-400 text-[11.5px]">ชื่ออังกฤษ</dt><dd className="text-gray-700">{p.nameEn}</dd></div>}
          <div><dt className="text-gray-400 text-[11.5px]">เลขประจำตัวผู้เสียภาษี</dt>
            <dd className="text-gray-800 font-mono">{p.taxId || '—'}</dd></div>
          {p.phone && <div><dt className="text-gray-400 text-[11.5px]">โทร</dt><dd className="text-gray-700">{p.phone}</dd></div>}
          {p.email && <div><dt className="text-gray-400 text-[11.5px]">อีเมล</dt><dd className="text-gray-700">{p.email}</dd></div>}
        </dl>
      ) : (
        <p className="text-[12.5px] text-gray-400 mt-2">ท่อยังไม่ส่งข้อมูลนิติบุคคลนี้มา</p>
      )}
      {warn && (
        <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mt-2 leading-relaxed">
          ⚠️ {warn}
        </p>
      )}
    </div>
  )
}

function DocTable({ title, rows, empty }: { title: string; rows?: Doc[]; empty: string }) {
  const list = Array.isArray(rows) ? rows : []
  return (
    <div className="mb-5">
      <p className="text-[15px] font-semibold text-gray-800 mb-2">{title} {list.length > 0 && <span className="text-gray-400 text-[12.5px]">({list.length})</span>}</p>
      {list.length === 0
        ? <p className="text-[12.5px] text-gray-400">{empty}</p>
        : (
          <div className="border border-gray-200 rounded-md overflow-hidden bg-white overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-white border-b border-gray-200">
                <tr>
                  <th className="text-left font-normal text-[12.5px] text-gray-500 px-3 py-2.5">เลขที่</th>
                  <th className="text-left font-normal text-[12.5px] text-gray-500 px-3 py-2.5">ชนิด / ขอบเขต</th>
                  <th className="text-left font-normal text-[12.5px] text-gray-500 px-3 py-2.5">ออกโดย</th>
                  <th className="text-left font-normal text-[12.5px] text-gray-500 px-3 py-2.5">ออกเมื่อ</th>
                  <th className="text-left font-normal text-[12.5px] text-gray-500 px-3 py-2.5">สถานะ</th>
                </tr>
              </thead>
              <tbody>
                {list.map(normDoc).map((d, i) => {
                  const e = expiryTone(d.expiresAt)
                  return (
                    <tr key={`${d.number ?? i}`} className="border-b border-[#e8ecf8] last:border-0">
                      <td className="px-3 py-3 text-[12.5px] text-gray-900 font-mono">{d.number || '—'}</td>
                      <td className="px-3 py-3 text-[12.5px] text-gray-700">{d.kind || '—'}</td>
                      <td className="px-3 py-3 text-[12.5px] text-gray-600">{d.issuedBy || '—'}</td>
                      <td className="px-3 py-3 text-[12.5px] text-gray-600 whitespace-nowrap">{thai(d.issuedAt)}</td>
                      <td className="px-3 py-3 text-[12.5px] whitespace-nowrap">
                        <Pill tone={e.tone}>{e.text}</Pill>
                        {d.expiresAt && <span className="block text-[11.5px] text-gray-400 mt-0.5">ถึง {thai(d.expiresAt)}</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
    </div>
  )
}

/* 📐 โหมด ZORT: การ์ดฟอร์มตามผัง DOM ZORT /Setting/Detail (วัด 30 พ.ย. 23:15 — เก็บเฉพาะพิกัด/สไตล์ ไม่เก็บค่าในช่อง)
   การ์ด x430 · หัวแถบ 14px · ป้าย Boon 16 กว้าง 182 · ช่อง 334×40 (ที่อยู่ 58) · ระยะแถว 60 (ที่อยู่ 78)
   🔒 ที่อยู่ไม่แสดงเด็ดขาด (เจ้าของร้านสั่ง) · ทุกช่องอ่านอย่างเดียว · ปุ่มบันทึกกดไม่ได้ (แก้ข้อมูลที่ไฟล์ต้นทาง) */
const ช่องZ = "w-full max-w-[334px] xl:w-[334px] border border-[#adb5bd] rounded-[4px] px-3 text-[14px] font-['Boon',sans-serif] text-[#3e3e3e] bg-white placeholder:text-[#adb5bd]"
function แถวZ({ ป้าย, ค่า, ว่าง, สูง = 40 }: { ป้าย: string; ค่า?: string; ว่าง?: string; สูง?: number }) {
  return (
    <div className="flex items-start gap-[15px]" style={{ height: สูง + 20 }}>
      <label className="w-[182px] shrink-0 pt-[9px] pl-[14px] font-['Boon',sans-serif] text-[16px] font-medium text-[#3e3e3e] leading-[23px]">{ป้าย.endsWith(' (English)') ? <>{ป้าย.slice(0, -10)} <span className="text-[12px] font-normal">(English)</span></> : ป้าย}{ว่าง && <span tabIndex={0} role="note" title={ว่าง} aria-label={`ทำไมช่อง${ป้าย}ว่าง: ${ว่าง}`} className="ml-[3px] align-top text-[12px] font-normal text-[#868e96] cursor-help">ⓘ</span>}</label>{/* 1 ม.ค. ส้ม d7f8c748 (วัด3 ตา z56o): คำอธิบายช่องว่างย้ายจาก placeholder ในช่องมาเป็น ⓘ ข้างหัวช่อง ⇒ ตัวช่องว่างแบบ ZORT · ไม่เติมค่าเดา (ท่อ shopinfo ไม่ส่งสาขา/Website/ที่อยู่) */}
      {สูง > 40
        ? <textarea data-zone="ข้อความในช่องกรอก (ข้อมูลบัญชี/ที่อยู่ห้ามแสดง — CEO 23:47 · ตรวจสไตล์ช่องแทน)" data-zone-content="1" data-zone-ink="1" readOnly rows={2} className={`${ช่องZ} py-2 resize-none`} style={{ height: สูง }} value={ค่า ?? ''} aria-label={ว่าง ? `${ป้าย} (ว่าง: ${ว่าง})` : ป้าย} />
        : <input type="text" data-zone="ข้อความในช่องกรอก (ข้อมูลบัญชี/ที่อยู่ห้ามแสดง — CEO 23:47 · ตรวจสไตล์ช่องแทน)" data-zone-content="1" data-zone-ink="1" readOnly className={`${ช่องZ} py-[4px]`} style={{ height: สูง }} value={ค่า ?? ''} aria-label={ว่าง ? `${ป้าย} (ว่าง: ${ว่าง})` : ป้าย} />}
    </div>
  )
}
function การ์ดบริษัทZORT({ d, แถบเตือน }: { d: Resp | null; แถบเตือน?: ReactNode }) {
  const s = d?.seller
  const ไม่แสดงที่อยู่ = 'ไม่แสดง — ร้านสั่งไม่ลงที่อยู่บนระบบ'
  return (
    <div className="flex-1 min-w-0 bg-white">
      <h2 className="px-[30px] py-[12px] text-[14px] leading-[15px] font-normal font-['Kanit',sans-serif] text-[#3e3e3e] border-b border-[#e8ecf8]">บริษัท / ร้านค้า</h2>
      <div className="relative pl-[15px] pr-[30px] pb-[40px]">{/* 📐 ขอบล่างการ์ด y1336 ตาม ZORT (เดิมสั้น 10px) · ปุ่มลบรูป 100×28 ที่ y411 · ฟอร์มหลังเส้นคั่นลง 1px · หัวข้อมูลติดต่อลง 2px */}
        {/* 📐 หัวการ์ดตามพิกเซล ZORT 20261219/42: วง x464 y203 · ตัวหนังสือ x504 y205 · ไอคอนตึกเส้น 16×14 น้ำเงิน (เดิมอีโมจิเทา) · สูงรวมเท่าเดิม 71 */}
        <div className="flex items-center gap-[9px] pt-[23px] pb-[18px] pl-[19px]">
          <span className="w-[30px] h-[30px] rounded-full bg-[#d0daff] grid place-items-center">
            <svg aria-hidden width="16" height="14" viewBox="0 0 16 14" fill="none" stroke="#4165ed" strokeWidth="1.6"><rect x="0.8" y="0.8" width="14.4" height="12.4" /><path d="M4 3.2v1.6M7 3.2v1.6M10 3.2v1.6M4 6v1.6M7 6v1.6M10 6v1.6" /><path d="M6.5 13v-3h3v3" /></svg>
          </span>
          <span className="relative -top-[4px] text-[20px] font-medium font-['Kanit',sans-serif] text-[#3e3e3e]">ข้อมูลบริษัท/ร้านค้า</span>
        </div>
        <แถวZ ป้าย="บริษัท/ร้านค้า" ค่า={s?.name} />
        <แถวZ ป้าย="เลขผู้เสียภาษี" ค่า={s?.taxId} />
        <แถวZ ป้าย="ชื่อสาขาหลัก" ว่าง="ระบบเรายังไม่เก็บช่องนี้" />
        <แถวZ ป้าย="เลขที่สาขาหลัก" ว่าง="ระบบเรายังไม่เก็บช่องนี้" />
        <แถวZ ป้าย="ที่อยู่" ว่าง={ไม่แสดงที่อยู่} สูง={58} />
        <แถวZ ป้าย="ที่อยู่เข้ารับสินค้า" ว่าง={ไม่แสดงที่อยู่} สูง={58} />
        <hr className="border-[#e8ecf8] mt-0 mb-[20px]" />
        <แถวZ ป้าย="บริษัท/ร้านค้า (English)" ค่า={s?.nameEn} />
        <แถวZ ป้าย="ชื่อสาขาหลัก (English)" ว่าง="ระบบเรายังไม่เก็บช่องนี้" />
        <แถวZ ป้าย="ที่อยู่ (English)" ว่าง={ไม่แสดงที่อยู่} สูง={58} />
        <แถวZ ป้าย="ที่อยู่เข้ารับสินค้า (English)" ว่าง={ไม่แสดงที่อยู่} สูง={58} />
        {/* 📐 หัวข้อมูลติดต่อ: วง/ตัวหนังสือแนวเดียวกับหัวบน (x464 · x504 ตามภาพ 20261219/42) · ไอคอนบัตรรายชื่อเส้นน้ำเงิน (เดิมอีโมจิโทรศัพท์) */}
        <div className="flex items-center gap-[10px] pt-[10px] pb-[20px] pl-[19px]">
          <span className="w-[30px] h-[30px] rounded-full bg-[#d0daff] grid place-items-center">
            <svg aria-hidden width="13" height="15" viewBox="0 0 13 15" fill="none" stroke="#4165ed" strokeWidth="1.4"><rect x="0.7" y="0.7" width="11.6" height="13.6" rx="1" /><circle cx="6.5" cy="5.6" r="2" /><path d="M3.2 11.4c.6-1.6 1.8-2.4 3.3-2.4s2.7.8 3.3 2.4" /></svg>
          </span>
          <span className="text-[20px] font-medium font-['Kanit',sans-serif] text-[#3e3e3e]">ข้อมูลติดต่อ</span>
        </div>
        <แถวZ ป้าย="เบอร์โทรศัพท์" ค่า={s?.phone} />
        <แถวZ ป้าย="อีเมล" ค่า={s?.email} />
        <แถวZ ป้าย="โทรสาร (Fax)" ว่าง="ระบบเรายังไม่เก็บช่องนี้" />
        <แถวZ ป้าย="Website" ว่าง="ระบบเรายังไม่เก็บช่องนี้" />
        {/* 📐 แถบเตือนอยู่ข้างปุ่มบันทึก (แถวเดียวกัน สูงไม่เกินปุ่ม 42) ⇒ การ์ดสูงเท่าเดิม · คุณ1 ตัดสินแถว 56 (31 ธ.ค.) */}
        <div className="pl-[15px] pt-[10px] flex items-center gap-[20px]">
          <button type="button" disabled aria-disabled="true" title="จอนี้อ่านอย่างเดียว — ข้อมูลนิติบุคคลแก้ที่ไฟล์ต้นทาง ไม่ใช่ที่นี่"
            className="shrink-0 rounded-full w-[101px] h-[42px] text-[16px] text-white bg-[#4165ed] cursor-not-allowed font-['Kanit',sans-serif]">บันทึก</button>
          {แถบเตือน}
        </div>
        {/* โลโก้ขวาบน — ZORT ป้ายที่ x1124 y251 · กรอบรูปใต้ป้าย */}
        <div className="hidden xl:block absolute left-[666px] top-[71px] w-[200px] text-center">
          <p className="font-['Boon',sans-serif] text-[16px] font-medium text-[#3e3e3e] leading-[23px] px-[38px]">รูปโลโก้บริษัท/ร้านค้า</p>
          <div className="mt-[4px] border border-dashed border-[#ced4da] h-[186px] grid place-items-center">
            <div>
              <div data-zone="รูปโลโก้บริษัท (ของเราไม่มีรูปบัญชี · CEO อนุมัติ 23:47)" className="inline-flex w-[100px] h-[60px] items-center justify-center"><StMark size={60} /></div>
              <div><span aria-disabled="true" title="ระบบเรายังไม่เก็บรูปโลโก้" className="relative top-[16px] inline-block mt-3 w-[100px] h-[28px] leading-[26px] border border-[#adb5bd] rounded text-[12px] text-[#3e3e3e] cursor-not-allowed">ลบรูปภาพ</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function SettingsCompanyPage() {
  const [d, setD] = useState<Resp | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  /* โหมด ZORT: เอกสารตามกฎหมาย + หมายเหตุท้ายหน้า พับไว้ตั้งแต่แรก กาง/พับด้วยปุ่มในแถบเตือนบนการ์ด */
  const [เปิดเอกสาร, setเปิดเอกสาร] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const r = await fetch('/api/web/core?shopinfo=1').then((x) => x.json())
      if (r?.error) throw new Error(r.error)
      setD(r)
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
      setD(null)
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { load() }, [load])

  /* ⚠️ ตัดสินว่า "ท่อพร้อม" จาก **การมีฟิลด์จริง** ไม่ใช่จากวันที่หรือคำบอกเล่า
     ก่อน endpoint ขึ้นเว็บ จะไม่มี seller/licensee ⇒ จอขึ้นสถานะรอ ไม่ใช่พัง
     (บทเรียน orderfacets: ยิงเส้นที่ยังไม่ deploy ได้ 200 พร้อม body คนละชุด) */
  const ready = !!(d?.seller || d?.licensee)
  /* ⚠️ คุณ1 ตัดสินแถว 56 (31 ธ.ค. 2569): โหมด ZORT ย่อกล่องเอกสารหมดอายุเหลือบรรทัดเดียวที่เห็นตลอด + ปุ่ม "ดูรายการ" (ค่าเริ่ม = พับ)
     ห้ามซ่อนคำเตือน ห้ามย้ายไปหลัง ⓘ · จำนวนนับสดจากรายการจริงทุกครั้ง (ไม่มีรายการเลย = "—" พร้อมเหตุ)
     "หมดอายุ" = ผ่านวันสุดท้ายไปแล้ว · "หมดอายุวันนี้"/เหลือ ≤60 วัน นับเป็นใกล้หมดอายุ (ใบยังใช้ได้) */
  const ชุดเอกสาร = [d?.licenses, d?.trademarks, (d as { distributorships?: Doc[] } | null | undefined)?.distributorships]
    .filter((x): x is Doc[] => Array.isArray(x))
  const สถานะเอกสาร = ชุดเอกสาร.flat().map((x) => expiryTone(x.expires))
  const นับหมดอายุ = ชุดเอกสาร.length ? สถานะเอกสาร.filter((t) => t.text.startsWith('หมดอายุแล้ว')).length : null
  const นับใกล้หมด = สถานะเอกสาร.filter((t) => ['red', 'orange'].includes(t.tone) && !t.text.startsWith('หมดอายุแล้ว')).length
  const แถบเตือนZ = (
    <p className="text-[12px] leading-[18px] text-amber-800 font-['Boon',sans-serif]">
      ⚠️ เอกสารหมดอายุ {นับหมดอายุ === null ? <span title="ท่อยังไม่ส่งรายการเอกสารตามกฎหมายมา — นับไม่ได้">—</span> : fmtNum(นับหมดอายุ)} รายการ
      {นับใกล้หมด > 0 && <> · ใกล้หมดอายุ {fmtNum(นับใกล้หมด)} รายการ</>}
      {' · '}ไม่แสดงที่อยู่/ไม่มีปุ่มแก้ โดยตั้งใจ{' '}
      <button type="button" aria-expanded={เปิดเอกสาร} aria-controls="เอกสารตามกฎหมาย" onClick={() => setเปิดเอกสาร((v) => !v)}
        className="underline text-[#4165ed]">{เปิดเอกสาร ? 'ซ่อนรายการ' : 'ดูรายการ'}</button>
    </p>
  )
  /* 🔴 สองนิติบุคคล — ห้ามยุบรวม · ฟอร์มข้างบนคือ "ผู้ขาย" เท่านั้น */
  const เนื้อเอกสาร = (
    <>
          <div className="mb-5">
            <PartyCard
              role="ผู้ผลิต/ผู้นำเข้า · ผู้ถือใบอนุญาตเลื่อยโซ่ยนต์ — คนละนิติบุคคลกับผู้ขายข้างบน"
              title="ผู้ผลิต"
              p={d?.licensee}
              warn="ใบอนุญาตเลื่อยโซ่ยนต์ทุกฉบับออกในนามนิติบุคคลนี้ ไม่ใช่ของร้าน — สิ่งที่เป็นของร้านคือหนังสือแต่งตั้งตัวแทนจำหน่าย ห้ามเขียนสลับกัน"
            />
          </div>

          <DocTable title="ใบอนุญาตเลื่อยโซ่ยนต์ (ของผู้ผลิต)" rows={d?.licenses}
            empty="ท่อยังไม่ส่งรายการใบอนุญาตมา" />
          <DocTable title="เครื่องหมายการค้า" rows={d?.trademarks}
            empty="ท่อยังไม่ส่งรายการเครื่องหมายการค้ามา" />
          <DocTable title="หนังสือแต่งตั้งตัวแทนจำหน่าย (ของร้าน)" rows={d?.distributorships}
            empty="ท่อยังไม่ส่งรายการหนังสือแต่งตั้งมา" />

          {/* ⚠️ **ส่วนนี้ยังไม่เคยขึ้นจอเลยสักครั้ง** (ตรวจ 18 ก.ย. 2569)
              เส้น `shopinfo=1` ส่งมาแค่ `seller · licensee · licenses · trademarks · distributorships`
              (ดู gucut-web/scripts/gen-shop-data.mjs) — **ไม่มีช่อง `registry`**
              ⇒ เก็บโค้ดไว้ได้ แต่ห้ามนับว่า "จอนี้มีบัญชีทะเบียนราชการแล้ว"
                 ของที่มีในโค้ดแต่ไม่มีวันแสดง = ของที่ไม่มีอยู่จริงสำหรับคนใช้
              ⇒ ถ้าอยากได้จริง ต้องขอฝั่งท่อเพิ่มช่องนี้ก่อน แล้วค่อยมาบอกว่าทำเสร็จ */}
          {!!d?.registry?.entries?.length && (
            <div className="bg-white border border-gray-200 rounded-md p-4 mb-4">
              <p className="text-[15px] font-semibold text-gray-800 mb-1">บัญชีทะเบียนราชการ</p>
              {d.registry.source && (
                <p className="text-[11.5px] text-gray-500 mb-2 leading-relaxed">
                  {d.registry.source}
                  {d.registry.checkedAt && <> · ตรวจกับต้นทางล่าสุด {thai(d.registry.checkedAt)}</>}
                </p>
              )}
              <TableWrap>
                <table className="w-full text-[12.5px]">
                  <thead><tr>
                    <th className={THR}>ลำดับ</th><th className={TH}>จังหวัด</th>
                    <th className={TH}>ชื่อผู้ประกอบการ</th><th className={TH}>สถานะ</th>
                  </tr></thead>
                  <tbody>
                    {d.registry.entries.map((r, i) => (
                      <tr key={`${r.no ?? i}-${r.province ?? ''}`} className="border-t border-gray-100">
                        <td className={TDR}>{typeof r.no === 'number' ? fmtNum(r.no) : '—'}</td>
                        <td className={TD}>{r.province || '—'}</td>
                        <td className={TD}>{r.name || '—'}</td>
                        <td className={TD}>{r.role || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
              <p className="text-[11.5px] text-gray-500 mt-2 leading-relaxed">
                ⚠️ รายชื่อนี้เป็น<b>ของทางราชการ</b> — เราคัดมาแสดง ไม่ได้เป็นคนออกให้
                {' '}⇒ ถ้าต้องใช้อ้างอิงจริง ให้ดูจากประกาศต้นทางเสมอ
              </p>
            </div>
          )}
    </>
  )

  return (
    <div className="p-4 md:p-6">
      <PageHead
        title="ข้อมูลบริษัท/ร้านค้า"
        summary={เหมือนZORT ? undefined :
          <>
            ข้อมูลนิติบุคคลและเอกสารตามกฎหมายที่ระบบใช้อ้างอิงจริง
            {' | '}
            <span className="text-gray-400">อ่านจากแหล่งเดียวกับหน้าร้าน ไม่ได้พิมพ์ซ้ำ</span>
          </>
        }
        actions={เหมือนZORT ? undefined : <BtnGhost onClick={load} disabled={loading}>{loading ? 'กำลังโหลด…' : 'รีเฟรช'}</BtnGhost>}  /* ZORT ไม่มีปุ่มรีเฟรชจอนี้ (โหลดหน้าใหม่ได้เหมือนกัน) */
      />

      <div className={เหมือนZORT ? 'flex flex-wrap items-stretch mt-[28px]' : 'flex gap-5 items-start'}>
        <SettingsNav active="company" />
        {เหมือนZORT && ready && <การ์ดบริษัทZORT d={d} แถบเตือน={แถบเตือนZ} />}

        <div className={เหมือนZORT && ready ? `basis-full min-w-0 ${เปิดเอกสาร ? 'mt-[11px]' : ''}` : 'flex-1 min-w-0'}>{/* โหมด ZORT: เนื้อเดิม (เอกสารตามกฎหมาย ฯลฯ) อยู่ใต้การ์ด ไม่ลบ · ห่างการ์ด 11px (การ์ดยาวขึ้น 13px ตาม ZORT ความสูงรวมเท่าเดิม) */}
          {error && <ErrorBox title="ดึงข้อมูลบริษัทไม่ได้">{error}</ErrorBox>}
          {loading && !d && <LoadingState />}
          {!loading && !error && !ready && (
            <div className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5 leading-relaxed">
              ⏳ <b>ท่อยังไม่ส่งข้อมูลนิติบุคคลมา</b> — จอนี้อ่านจาก <code>?shopinfo=1</code> ซึ่งฝั่งท่ออ่าน
              จากไฟล์ต้นทางไฟล์เดียวกับหน้าร้าน · ขึ้นเว็บเมื่อไหร่จอจะแสดงเอง ไม่ต้องแก้จอ
            </div>
          )}
      {ready && (
        <>
          {/* 🔴 **ZORT แบ่งจอนี้เป็น 10 แท็บ ของเรามีแท็บเดียว — ต้องเขียนไว้**
              อ่าน DOM สด `/Setting/Detail` 4 ต.ค. 2569 ได้แท็บจริง 10 อัน:
                บริษัท/ร้านค้า · ตั้งค่าโปรแกรม · ตั้งค่าเอกสาร · ตั้งค่าช่องทางจัดส่ง ·
                ตั้งค่าช่องทางการขาย · ตั้งค่า SMS · ตั้งค่าการชำระเงิน · ตั้งค่าบัญชีธนาคาร ·
                เอกสารทางบัญชี · ตั้งค่าการตรวจสอบสลิปอัตโนมัติ (+ Tracking & Analytics · รีเซ็ตข้อมูลทั้งหมด)
              และในแท็บขนส่งมีตาราง 3 แถว (ช่องทางจัดส่ง · ค่าส่งพื้นฐาน · +ต่อชิ้น/น้ำหนัก ·
              มีเก็บเงินปลายทาง · มูลค่าขั้นต่ำในการส่งฟรี) · แท็บช่องทางการขายมี **16 แถว**
              ⇒ จอของเราครอบแค่แท็บแรก (บริษัท/ร้านค้า) **ซึ่งถูกตามเจตนา** เพราะ
                 แท็บที่เหลือเป็น **จอตั้งค่าที่ต้องกดบันทึก** และเราอ่านอย่างเดียว
              ⚠️ แต่ถ้าไม่เขียน คนเทียบสองจอจะเห็นจอเราสั้นกว่ามาก แล้วสรุปว่า "ยังทำไม่เสร็จ"
                 ทั้งที่เป็นการตัดสินใจ ⇒ ต่างกับ "ลืมทำ" คนละเรื่อง
              📖 สเปกเต็มของ 10 แท็บอยู่ที่ `~/claude-shared/สเปก-ตั้งค่า-ZORT-10แท็บ.md` */}
          <ZortLookFold tone="gray" สรุป="ⓘ แท็บอื่นของ ZORT เราไม่ได้ทำเป็นจอตั้งค่า">
          <p className="text-[11.5px] text-gray-500 mb-3 leading-relaxed">
            ℹ️ <b>ZORT แบ่งจอนี้เป็น 10 แท็บ · จอเราครอบแท็บแรกอย่างเดียว</b> (วัดจอเขา 4 ต.ค. 2569) —
            {' '}แท็บที่เหลือคือ <b>ตั้งค่าโปรแกรม · เอกสาร · ช่องทางจัดส่ง · ช่องทางการขาย · SMS ·
            การชำระเงิน · บัญชีธนาคาร · เอกสารทางบัญชี · ตรวจสอบสลิปอัตโนมัติ</b>
            {' '}⇒ ทุกแท็บนั้นเป็น<b>จอตั้งค่าที่ต้องกดบันทึก</b> ซึ่งจอนี้<b>อ่านอย่างเดียวโดยตั้งใจ</b>
            {' '}· <b>ไม่ใช่ &ldquo;ยังทำไม่เสร็จ&rdquo;</b> — การตั้งค่าตัวจริงยังต้องทำที่ ZORT
            <br />
            {/* 🔴 **สองแท็บนั้นทำไปแล้วเป็นจอแยก แต่ไม่มีลิงก์จากที่นี่**
                ⇒ คนที่เปิดจอนี้เพื่อหา "ตั้งค่า SMS" จะไม่เจอ แล้วสรุปว่าเรายังไม่ได้ทำ
                (เจอ 4 ต.ค. 2569 ตอนเทียบ ZORT — ด่าน check-dead-links พิมพ์ว่ามี 22 หน้าใน
                 /core ที่ไม่มีทางเข้าจากเมนู และสองจอนี้อยู่ในนั้น)
                🔑 จอที่มีอยู่แต่ไม่มีทางเข้า = จอที่ไม่มีอยู่สำหรับคนใช้ */}
            ✅ <b>สองแท็บนั้นเราทำไปแล้วเป็นจอแยก</b> —
            {' '}<a href="/core/setting-sms" className="underline text-blue-700">ตั้งค่า SMS</a>
            {' '}· <a href="/core/setting-tracking" className="underline text-blue-700">Tracking &amp; Analytics</a>
            {' '}(เดิมไม่มีทางเข้าจากจอนี้เลย ⇒ เติมลิงก์ 4 ต.ค. 2569)
          </p>
          </ZortLookFold>
          {/* ── ฟอร์มตามผังภาพ 84/85 — สองส่วน: ข้อมูลบริษัท/ร้านค้า + ข้อมูลติดต่อ ──
              ⚠️ ช่องที่ท่อไม่ส่ง = กล่องเส้นประพร้อมเหตุผล **ห้ามพิมพ์ค่าจาก ZORT ใส่เอง**
                 (สาขา/เบอร์/อีเมล เห็นในภาพ 84 แต่แหล่งความจริงคือไฟล์ต้นทางฝั่งหน้าร้าน)
              ⚠️ ไม่มีปุ่ม "บันทึก" ของ ZORT โดยตั้งใจ — จอนี้อ่านอย่างเดียว (ดูท้ายหน้า) */}
          {!เหมือนZORT && (
          <div className="bg-white border border-gray-200 rounded-md p-4 md:p-5 mb-4">
            <p className="text-[12.5px] font-semibold text-gray-800 mb-3">🏢 ข้อมูลบริษัท/ร้านค้า</p>
            <FormRow label="บริษัท/ร้านค้า" value={d?.seller?.name} />
            <FormRow label="เลขผู้เสียภาษี" value={d?.seller?.taxId} />
            <FormRow label="ชื่อสาขาหลัก" muted="ท่อยังไม่ส่งช่องนี้มา"
              mutedWhy="ยังไม่มีจอไหนใช้ — ต้องการเมื่อไหร่ขอเพิ่มใน ?shopinfo=1 ได้" />
            <FormRow label="เลขที่สาขาหลัก" muted="ท่อยังไม่ส่งช่องนี้มา"
              mutedWhy="ยังไม่มีจอไหนใช้ — ต้องการเมื่อไหร่ขอเพิ่มใน ?shopinfo=1 ได้" />
            <FormRow label="ที่อยู่" muted="ไม่แสดง — เจ้าของร้านสั่งไม่ให้ที่อยู่ร้านอยู่ในระบบเว็บ"
              mutedWhy="ตกลงกัน 6 ก.ย. — ท่อไม่ส่งที่อยู่มาเลย ไม่ใช่ของหาย" />
            <FormRow label="ที่อยู่เข้ารับสินค้า" muted="ไม่แสดง — เหตุผลเดียวกับที่อยู่"
              mutedWhy="ตกลงกัน 6 ก.ย. — ท่อไม่ส่งที่อยู่มาเลย ไม่ใช่ของหาย" />
            <div className="h-2" />
            <FormRow label="บริษัท/ร้านค้า (English)" value={d?.seller?.nameEn} />

            <p className="text-[12.5px] font-semibold text-gray-800 mt-5 mb-3">📞 ข้อมูลติดต่อ</p>
            <FormRow label="เบอร์โทรศัพท์" value={d?.seller?.phone} muted="ท่อยังไม่ส่งช่องนี้มา"
              mutedWhy="ปกติท่อส่งช่องนี้มาให้ (ยืนยัน 14 ก.ย. 2569) — เห็นข้อความนี้แปลว่ารอบนี้ไม่ได้มา ลองกดดึงใหม่ก่อน ถ้ายังไม่มาค่อยแจ้ง" />
            <FormRow label="อีเมล" value={d?.seller?.email} muted="ท่อยังไม่ส่งช่องนี้มา"
              mutedWhy="ปกติท่อส่งช่องนี้มาให้ (ยืนยัน 14 ก.ย. 2569) — เห็นข้อความนี้แปลว่ารอบนี้ไม่ได้มา ลองกดดึงใหม่ก่อน ถ้ายังไม่มาค่อยแจ้ง" />
            <FormRow label="Website" muted="ท่อยังไม่ส่งช่องนี้มา"
              mutedWhy="ที่อยู่เว็บอ่านจาก env ฝั่งหน้าร้าน — ห้ามพิมพ์ตายตัว (กติการ้านต้นแบบ)" />
          </div>
          )}
          {เหมือนZORT ? (เปิดเอกสาร && <div id="เอกสารตามกฎหมาย">{เนื้อเอกสาร}</div>) : เนื้อเอกสาร}
        </>
      )}

        </div>
      </div>

      {/* โหมด ZORT + การ์ดขึ้นแล้ว: หมายเหตุนี้สรุปอยู่ในแถบเตือนบนการ์ด ("ไม่แสดงที่อยู่/ไม่มีปุ่มแก้ โดยตั้งใจ") · กดดูรายการแล้วขึ้นเต็ม */}
      {(!(เหมือนZORT && ready) || เปิดเอกสาร) && (
      <p className="text-[11.5px] text-gray-400 mt-3 leading-relaxed">
        ⚠️ <b>ไม่มีที่อยู่ของทั้งสองนิติบุคคลโดยตั้งใจ</b> — เจ้าของร้านสั่งไม่ให้ที่อยู่เป็นสาธารณะ
        และฝั่งท่อไม่ส่งมาให้เลย (ส่งมาก็จะไปติดในไฟล์ฝั่งนี้แทน = ย้ายปัญหา ไม่ใช่แก้) ·
        <b> สถานะ &ldquo;หมดอายุ/เหลือกี่วัน&rdquo; จอคิดสดจากวันนี้</b> ไม่ได้ให้ท่อคิดแล้วแช่ค่า
        (ค่าที่เดินตามเวลาต้องคิดตอนแสดงเสมอ) · แก้ข้อมูลต้องแก้ที่ไฟล์ต้นทางฝั่งหน้าร้าน
        <b> จอนี้ไม่มีปุ่มแก้โดยตั้งใจ</b> — เอกสารตามกฎหมายไม่ควรแก้ผ่านหน้าเว็บ
      </p>
      )}
    </div>
  )
}
