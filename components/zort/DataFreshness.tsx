'use client'
import { useState } from 'react'
import { มิลลิวินาทีจากท่อ } from '@/lib/format'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
// บรรทัด "ข้อมูล ณ เวลา…" — บอกอายุของตัวเลขบนจอ
//
// 🔴 **ทำไมต้องมี** (4 ก.ย. 2569) — ทุกตัวเลขในจอคลังเงานับจากกระจก ไม่ได้ยิง ZORT สด
//    ถ้าตัวซิงก์ตายเงียบไปหนึ่งวัน จอจะยังโชว์เลขเดิมสวยงามโดยไม่มีอะไรฟ้อง
//    พิสูจน์แล้วคืนนั้นว่ากระจกตามหลังได้จริง (เจอ 3 ใบที่ ZORT เปลี่ยนแล้วแต่กระจกยังไม่รู้)
//
// 🔴 **ต้องดู `syncedAt` ไม่ใช่ `changedAt`** — ฝั่งท่อชี้ไว้ และถูก
//    "ครั้งสุดท้ายที่ข้อมูลเปลี่ยน" กับ "ครั้งสุดท้ายที่เราไปดู ZORT" เป็นคนละคำถาม
//    คืนไหนไม่มีออเดอร์ขยับเลย changedAt จะเก่าเป็นชั่วโมงทั้งที่ซิงก์วิ่งปกติทุก 30 นาที
//    ⇒ ดู changedAt แล้วเตือน = เตือนผิดทุกคืนที่ร้านเงียบ แล้วคนจะเลิกเชื่อคำเตือน
//    ตัวที่ตอบว่า "ซิงก์ตายหรือยัง" คือ syncedAt เท่านั้น
//
// ⚠️ ค่าที่ท่อส่งมาเป็น **UTC** (ชื่อลงท้าย Utc) · จอบวก 7 เอง แล้วเขียนกำกับว่าเป็นเวลาไทย
//    ห้ามโชว์ค่าดิบ — คนกรอกตอนเช้าจะเห็นเวลาย้อนไปเมื่อวานแล้วนึกว่าระบบพัง

export interface Freshness {
  /** ครั้งสุดท้ายที่ตัวซิงก์วิ่งจบ — **รวมรอบที่เขียน 0 แถว** ⇒ ใช้ตัวนี้ตัดสินว่าซิงก์ยังวิ่งอยู่ไหม */
  syncedAtUtc?: string | null
  /** ครั้งสุดท้ายที่ข้อมูลเปลี่ยนจริง (ทั้งตาราง) */
  changedAtUtc?: string | null
  /** ครั้งสุดท้ายที่ข้อมูล "ในช่วงที่กรองอยู่" เปลี่ยน */
  rangeChangedAtUtc?: string | null
}

/** "2026-09-04 16:19:38" (UTC) → Date · คืน null ถ้าอ่านไม่ออก (ห้ามโยน error ใส่จอ) */
export function parseUtc(s?: string | null): Date | null {
  const raw = String(s ?? '').trim()
  if (!raw) return null
  /* 🔑 แปลงที่เดียวทั้งระบบ — ท่อส่งเวลามา 3 รูปแบบ (ดู `มิลลิวินาทีจากท่อ` ใน lib/format.ts) */
  const ms = มิลลิวินาทีจากท่อ(raw)
  return ms === null ? null : new Date(ms)
}

/** เวลาไทยแบบ "23:19 น." · บวก 7 เองจากค่า UTC ไม่พึ่ง Intl
 *  (Intl บางรุ่นสร้างแล้ว throw — เคยทำหน้าคนเข้าเว็บพังมาแล้ว) */
function thaiClock(d: Date): string {
  const t = new Date(d.getTime() + 7 * 3600e3)
  const hh = String(t.getUTCHours()).padStart(2, '0')
  const mm = String(t.getUTCMinutes()).padStart(2, '0')
  return `${hh}:${mm} น.`
}

/** "04/09 23:19 น." (เวลาไทย) — ใช้ร่วมกับจออื่นได้ เช่นวันหมดอายุ token */
export function thaiDayTime(d: Date): string {
  const t = new Date(d.getTime() + 7 * 3600e3)
  const dd = String(t.getUTCDate()).padStart(2, '0')
  const mo = String(t.getUTCMonth() + 1).padStart(2, '0')
  return `${dd}/${mo} ${thaiClock(d)}`
}

export default function DataFreshness(
  { freshness, everyMinutes = 30, scheduleNote = 'นาทีที่ 13 และ 43' }: {
    freshness?: Freshness | null
    /** ตัวซิงก์วิ่งทุกกี่นาที — **เกณฑ์เตือนผูกกับค่านี้ ไม่ใช่ตัวเลขลอย ๆ**
     *  เปลี่ยนรอบซิงก์เมื่อไหร่ ต้องแก้ที่นี่ด้วย ไม่งั้นจอจะเตือนผิดจังหวะแบบเงียบ ๆ */
    everyMinutes?: number
    /* 🔴 **ทำไมต้องมีช่องนี้** (15 ก.ย. 2569) — ข้อความ "นาทีที่ 13 และ 43" เป็นตารางของ
       **ตัวซิงก์คลัง** (`netlify/functions/core-sync.mjs`) เท่านั้น
       พอจอผู้ติดต่อมาใช้ตัวประกอบร่วมตัวนี้ (ซิงก์ทุกชั่วโมง คนละตัว คนละตาราง)
       มันจะ **รับมรดกคำที่เป็นเท็จไปทันทีโดยไม่มีใครแก้** — โรคเดิมที่ `check-inherited` มีไว้จับ
       ⇒ ใครใช้ตัวนี้กับตัวซิงก์อื่น ต้องส่งตารางของตัวเองมา · ค่าตั้งต้นคงของเดิมไว้ ผู้ใช้เก่าไม่กระทบ */
    scheduleNote?: string
  },
) {
  /* จิ้มเวลา ⏱ ในโหมดเหมือน ZORT เพื่อกางคำอธิบายเต็ม — เดิมอยู่แค่ใน title ซึ่งมือถือไม่มี hover (ใบ 12:59) */
  const [กาง, setกาง] = useState(false)
  const synced = parseUtc(freshness?.syncedAtUtc)
  const changed = parseUtc(freshness?.changedAtUtc)
  const rangeChanged = parseUtc(freshness?.rangeChangedAtUtc)

  // ⚠️ ไม่รู้เวลา ≠ ข้อมูลสด — ต้องเขียนบอก ไม่ใช่เงียบไปเฉย ๆ
  if (!synced) {
    return (
      <p className="text-[12.5px] text-gray-400 mb-2">
        ⏱ ไม่รู้ว่าซิงก์ล่าสุดเมื่อไหร่ — ตัวเลขบนจอนี้อาจเก่าโดยไม่มีอะไรฟ้อง
      </p>
    )
  }

  const mins = Math.max(0, Math.round((Date.now() - synced.getTime()) / 60000))
  /* เตือนเมื่อขาดไป 3 รอบติด — รอบเดียวที่หลุดเป็นเรื่องปกติ (deploy · ZORT ช้า)
     เตือนตั้งแต่รอบแรกที่หลุด = เตือนบ่อยจนคนเลิกอ่าน แล้ววันที่ตายจริงก็ไม่มีใครดู
     ⚠️ **+10 นาทีเผื่อ Netlify เลื่อนรอบ** — cron ตั้งไว้นาทีที่ 13 กับ 43 ของทุกชั่วโมง
        (`netlify/functions/core-sync.mjs`) แต่ของจริงเลื่อนได้ไม่กี่นาที
        ไม่เผื่อ = หอนตอนคาบเกี่ยวพอดีทั้งที่ซิงก์ยังวิ่งอยู่ */
  const graceMins = everyMinutes * 3 + 10
  const stale = mins > graceMins

  const tip = [
    `ซิงก์ล่าสุด ${thaiDayTime(synced)} (เวลาไทย)`,
    changed ? `ข้อมูลเปลี่ยนล่าสุด ${thaiDayTime(changed)}` : '',
    rangeChanged ? `ในช่วงที่กรองอยู่ เปลี่ยนล่าสุด ${thaiDayTime(rangeChanged)}` : '',
    `ตัวซิงก์วิ่งทุก ${everyMinutes} นาที${scheduleNote ? ` (${scheduleNote})` : ''} · เตือนเมื่อเงียบเกิน ${graceMins} นาที`,
    'นับจากครั้งที่ไปดู ZORT ไม่ใช่ครั้งที่ข้อมูลเปลี่ยน — คืนที่ร้านเงียบ ข้อมูลไม่เปลี่ยนก็ไม่ได้แปลว่าซิงก์ตาย',
  ].filter(Boolean).join('\n')

  /* 🎯 โหมดเหมือน ZORT — ยุบเหลือเวลาเล็ก ๆ (ZORT ไม่มีบรรทัดนี้เลย)
     🔴 **ยกเว้นตอนข้อมูลเก่าเกิน (stale)** — นั่นคือคำเตือนว่าตัวเลขบนจออาจไม่ใช่ของล่าสุด
        ซ่อนไปด้วยคือทำให้จอโกหกเพื่อให้เหมือนต้นแบบ ซึ่งแย่กว่าไม่เหมือน
     🔑 คำอธิบายเต็มยังอยู่ใน title เหมือนเดิม ⇒ ซ่อน ไม่ใช่ลบ */
  if (เหมือนZORT && !stale && !กาง) {
    return (
      <button type="button" onClick={() => setกาง(true)}
        className="text-[12px] text-gray-400 mb-2 inline-block cursor-help" title={tip}>
        ⏱ {thaiClock(synced)}
      </button>
    )
  }
  return (
    <p
      className={`text-[12.5px] mb-2 ${stale ? 'text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2' : 'text-gray-500'}`}
      title={tip}
      onClick={เหมือนZORT && !stale ? () => setกาง(false) : undefined}
    >
      ⏱ ข้อมูล ณ <b>{thaiClock(synced)}</b> (เวลาไทย)
      {stale
        ? <> — <b>เงียบมาแล้ว {mins.toLocaleString('th-TH')} นาที</b> ทั้งที่ปกติซิงก์ทุก {everyMinutes} นาที
          {' '}⇒ ตัวเลขบนจอนี้อาจไม่ใช่ของล่าสุด</>
        : <span className="text-gray-400"> · {mins <= 1 ? 'เมื่อครู่นี้' : `${mins.toLocaleString('th-TH')} นาทีที่แล้ว`}</span>}
      {เหมือนZORT && !stale && (
        <span className="block text-[11px] text-gray-400 mt-0.5">
          เวลานี้คือรอบซิงก์จาก ZORT ล่าสุด ไม่ใช่เวลาที่ข้อมูลเปลี่ยน · จิ้มอีกทีเพื่อย่อ
        </span>
      )}
    </p>
  )
}

/* ── แถบ "ข้อมูล Marketplace เป็นของเก่า" ─────────────────────────────────
   🔴 **ทำไมต้องมี** (7 ก.ย. 2569) — ฝั่งท่อแก้เรื่องจอช้า (คอลัมน์ Marketplace เคยกิน 16.5 วิ
   ตอนแคชหมดอายุ) ด้วยวิธี **คืนของเก่าก่อนแล้วรีเฟรชเบื้องหลัง** (เพดานเก่าสุด 6 ชม.)
   ⇒ จอเร็วขึ้นมาก แต่แลกกับ "โลโก้ที่เห็นอาจเป็นภาพเมื่อหลายชั่วโมงก่อน"
   ⇒ ฝั่งท่อขอไว้ตรง ๆ: **มี stale ต้องขึ้นบนจอว่าเป็นของเก่ากี่นาที ห้ามแสดงเหมือนของสด**

   ชื่อฟิลด์ตามที่ฝั่งท่อยืนยัน (7 ก.ย. 2569 — ยิงถามก่อน ไม่เดา):
   · `marketplacesStale: true`  — มีเฉพาะตอนได้ของเก่า · **ไม่มีฟิลด์ = ของสด** (เช็คด้วยค่า ไม่ใช่การมีช่อง)
   · `marketplacesStaleMs`     — อายุก้อนเป็น ms
   · `marketplacesAt`          — ISO เวลากวาดจริงล่าสุด (มีเสมอ)
   ส่งเฉพาะ `list=stock` กับ `list=bundles` ตอนขอ `marketplaces=1` · อยู่ระดับบนของคำตอบ */
export function MarketStaleBar({ stale, staleMs, at }: {
  stale?: boolean
  staleMs?: number
  at?: string | null
}) {
  // ⚠️ เช็คด้วย `=== true` — ฟิลด์นี้ "มีเฉพาะตอนเก่า" ตามสัญญา ท่อรุ่นเก่า/ของสดจะไม่มีมาเลย
  if (stale !== true) return null

  // อายุ: ใช้ staleMs ก่อน (ตรงสุด) · ไม่มีก็คิดจาก at · ไม่มีทั้งคู่ = บอกว่าไม่รู้อายุ ห้ามเดา
  const atDate = parseUtc(at)
  const ms = typeof staleMs === 'number' && Number.isFinite(staleMs) && staleMs >= 0
    ? staleMs
    : atDate ? Math.max(0, Date.now() - atDate.getTime()) : null
  const mins = ms === null ? null : Math.round(ms / 60000)
  const age = mins === null ? null
    : mins < 1 ? 'ไม่ถึงนาที'
      : mins < 60 ? `${mins.toLocaleString('th-TH')} นาที`
        : `${Math.floor(mins / 60)} ชม. ${mins % 60} นาที`

  /* 📐 โหมดเหมือน ZORT: แถบนี้โผล่เป็นช่วง ๆ (ตอนกวาดคอลัมน์ Marketplace ค้าง) แล้วดันตารางลง ~70px ⇒ จอสินค้า/ชุดเลขกระโดด (เจอ 19 ต.ค. 2569)
     ⇒ บรรทัดเดียว: คำเตือนหลัก (ภาพเก่า + อายุ + กำลังกวาด) อยู่บนจอ · ประโยคผลกระทบอยู่ใน title */
  /* 📐 8 ธ.ค. ถ่ายคู่ /Product/list 17:03: แถบนี้ดันตารางลง ~30px ทั้งที่ ZORT ไม่มี ⇒ ยกขึ้นไปวางในแถวแท็บฝั่งขวา (ที่ว่างของ ZORT)
        ยังเห็นเต็มบนจอ ไม่พับ · ไม่ดันตาราง · กล่อง = ตัวบรรทัด (โซนคำเตือนคลาสอนุมัติล่วงหน้า CEO 1206-080900) */
  if (เหมือนZORT) return (
    <div className="relative h-0"><p data-zone="แถบคอลัมน์ Marketplace ภาพเก่า (ZORT ไม่มี · คลาสอนุมัติล่วงหน้า CEO 1206-080900)" className="absolute right-[52px] -top-[44px] max-w-[52%] text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-1 truncate"
      title={`สินค้าที่เพิ่งลง/เพิ่งถอดจากมาร์เก็ตเพลสในช่วงนี้ อาจยังไม่สะท้อนในโลโก้ที่เห็น${atDate ? ` · กวาดจริงล่าสุด ${thaiDayTime(atDate)} เวลาไทย` : ''}`}>
      🕰 <b>คอลัมน์ Marketplace เป็นภาพเก่า{age ? ` ${age}` : ' (ไม่รู้ว่าเก่าแค่ไหน)'}</b> — ระบบกำลังกวาดรอบใหม่ รีเฟรชอีกครั้งในสักครู่จะได้ของสด
    </p></div>
  )
  return (
    <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-2 leading-relaxed">
      🕰 <b>คอลัมน์ Marketplace เป็นภาพเก่า{age ? ` ${age}` : ''}</b>
      {atDate && <> (กวาดจริงล่าสุด {thaiDayTime(atDate)} เวลาไทย)</>}
      {age === null && <> — เก่าแค่ไหนไม่รู้ (เซิร์ฟเวอร์ไม่ได้บอกอายุ)</>}
      {' '}— ระบบกำลังกวาดรอบใหม่ให้เบื้องหลัง <b>รีเฟรชอีกครั้งในสักครู่จะได้ของสด</b>
      <br />
      <span className="text-amber-800">
        สินค้าที่เพิ่งลง/เพิ่งถอดจากมาร์เก็ตเพลสในช่วงนี้ อาจยังไม่สะท้อนในโลโก้ที่เห็น
      </span>
    </p>
  )
}
