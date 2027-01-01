'use client'
// รายการขาย → แพ็คสินค้า → **โหมดแพ็คทีละใบ (wizard)** — ลอกผังจาก `zort-ui/86`
//
// ผัง ZORT (Pickandpack): จอเต็มไม่มีแถบข้าง · หัวเป็นขั้นตอน 3 ขั้น
//   ① กรอกหมายเลขรายการ → ② จัดการแพ็คสินค้า → ③ แพ็คสำเร็จ
//   กลางจอ "เริ่มต้นการแพ็คสินค้า" + ช่องกรอกเลขใบ/Tracking No. + ปุ่มน้ำเงิน "แพ็คสินค้า"
// ⚠️ **กับดัก URL ของ ZORT**: /Pickandpack/Main เปิดตรง ๆ ไม่ได้ ต้องมี `?mc=<base64>&type=2`
//    (ฝั่งท่อเจอตอนไล่คลิกจริง 7 ก.ย. 2569) — ของเราตั้งใจให้เปิดตรง ๆ ได้เลย
// ⚠️ ของเราอยู่ใน shell ปกติ (มีแถบข้าง) — Next ใช้ layout ร่วมทั้งแอป
//    แยกจอเต็มต้องทำ layout พิเศษซึ่งไม่คุ้มกับความต่างแค่นี้ · เนื้อในตามผังครบ
//
// 🔴 **ขั้น ③ "แพ็คสำเร็จ" ของเราไม่เขียนอะไรกลับไปที่ไหนทั้งสิ้น — ต้องบอกบนจอตรง ๆ**
//    ของ ZORT ขั้นสามคือการบันทึกสถานะแพ็คจริงในระบบมัน · ของเรา สถานะจริงอยู่ที่ ZORT
//    ทำปุ่มที่ดูเหมือนบันทึกแต่ไม่บันทึก = จอโกหก (กติกาข้อ 6: ผลสำเร็จของการเขียน
//    เขียนได้เฉพาะเมื่อปลายทางยืนยัน) ⇒ ค่าของจอนี้คือ **เช็คของครบชิ้นก่อนปิดกล่อง**
//
// ✅ ค้นได้ทั้ง **เลขที่ใบ และเลขพัสดุ** — ท่อเพิ่ม tracking_no ใน q ให้แล้ว 7 ก.ย.
//    (ขึ้นพร้อมกันใน deploy 21:00 เดียวกัน จึงไม่มีช่วงที่จอพูดเกินจริง)
//    ท่อยิงพิสูจน์แล้ว: ใบออนไลน์เดือนล่าสุดมีเลขพัสดุครบ ใบไม่มีเลขเป็น POS ล้วน
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import StepperZ from '@/components/zort/StepperZ'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { fmtMoney } from '@/lib/format'
import { SALE_DETAIL_TRANSFER_STATUS, zortWord } from '@/lib/zort-words'
import ErrorBox, { isSkip, SKIP } from '@/components/ui/ErrorBox'
import { ChannelTag, Pill, thaiDate } from '@/components/zort'

interface OrderRow {
  id?: string; number?: string; channel?: string; status?: string; customer?: string
  order_date?: string; amount?: number; tracking_no?: string; source?: string
}
interface Item { line?: number; sku?: string; name?: string; qty?: number; amount?: number }

const STEPS = ['กรอกหมายเลขรายการ', 'จัดการแพ็คสินค้า', 'แพ็คสำเร็จ']

// วัด3 ตาแถว 25 (1 ม.ค.): ZORT มีธงภาษา 2 อันเหนือการ์ดขั้นตอน ชิดขวา — อังกฤษจาง (ไม่ได้เลือก) + ไทยเข้ม (กำลังใช้)
// ภาพ z25 s0700: แต่ละธง 30×15 ห่าง 4 · บนสุด y87 (เหนือการ์ดขั้นตอน 38px) · ขอบขวา x1289 (การ์ดเรา 1290 ⇒ right 1px)
// วาดเองเป็น SVG · ลอยทับไม่ดันของอื่น · จอนี้มีภาษาไทยอย่างเดียว ⇒ กดแล้วบอก ไม่เปลี่ยนอะไร
function LangFlags() {
  const บอก = () => alert('เปลี่ยนภาษา — จอนี้มีภาษาไทยอย่างเดียว')
  return (
    <div className="absolute right-[1px] top-[-13px] flex gap-[4px]">
      <button type="button" onClick={บอก} aria-label="English" title="English" className="block w-[30px] h-[15px] opacity-20">
        <svg viewBox="0 0 60 30" width="30" height="15" aria-hidden="true">
          <rect width="60" height="30" fill="#012169" />
          <path d="M0,0 60,30 M60,0 0,30" stroke="#fff" strokeWidth="6" />
          <path d="M0,0 60,30 M60,0 0,30" stroke="#C8102E" strokeWidth="2" />
          <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
          <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
        </svg>
      </button>
      <button type="button" onClick={บอก} aria-label="ภาษาไทย" title="ภาษาไทย" className="block w-[30px] h-[15px]">
        <svg viewBox="0 0 30 15" width="30" height="15" aria-hidden="true">
          <rect width="30" height="15" fill="#ED1C24" />
          <rect y="2.5" width="30" height="10" fill="#fff" />
          <rect y="5" width="30" height="5" fill="#241D4F" />
        </svg>
      </button>
    </div>
  )
}

function StepHead({ step }: { step: number }) {
  /* 📐 โหมดเหมือน ZORT: แถบขั้นตัวร่วมเดียวกับจอรับสินค้า (ZORT /Pickandpack/Main type=2 ผังเดียวกับ type=1) · ไอคอนเส้นวาดเอง */
  if (เหมือนZORT) return <StepperZ steps={STEPS} at={step} />
  return (
    <div className="flex items-center justify-center gap-0 mb-6">
      {STEPS.map((label, i) => (
        <div key={label} className="flex items-center">
          {i > 0 && <div className={`w-16 md:w-28 h-px ${i <= step ? 'bg-blue-500' : 'bg-gray-300'}`} />}
          <div className="flex flex-col items-center px-2">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-[15px]
              ${i === step ? 'bg-blue-600 text-white' : i < step ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-400'}`}>
              {i === 0 ? '🔍' : i === 1 ? '📦' : '✅'}
            </div>
            <span className={`text-[11.5px] mt-1 ${i === step ? 'text-gray-800 font-semibold' : 'text-gray-400'}`}>
              ขั้นตอนที่ {i + 1}
            </span>
            <span className={`text-[11.5px] ${i === step ? 'text-gray-600' : 'text-gray-400'}`}>{label}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function PackWizardPage() {
  const [step, setStep] = useState(0)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  /* หลายใบตรงคำค้น — ให้เลือกก่อน ห้ามหยิบใบแรกเงียบ ๆ (หยิบผิดใบ = แพ็คผิดกล่อง) */
  const [candidates, setCandidates] = useState<OrderRow[] | null>(null)
  const [order, setOrder] = useState<OrderRow | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [picked, setPicked] = useState<Record<number, boolean>>({})

  const openOrder = useCallback(async (id: string) => {
    setBusy(true); setError('')
    try {
      const res = await fetch(`/api/web/core?order=${encodeURIComponent(id)}`)
      const d = await res.json()
      if (!res.ok || d?.error) throw new Error(d?.error || `ท่อตอบ ${res.status}`)
      if (typeof d?.skip === 'string') throw new Error(SKIP + d.skip)
      if (!d?.order || !Array.isArray(d?.items)) throw new Error('เซิร์ฟเวอร์ตอบมาไม่ครบ (ไม่มี order/items)')
      setOrder(d.order); setItems(d.items); setPicked({}); setCandidates(null); setStep(1)
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally { setBusy(false) }
  }, [])

  const search = useCallback(async () => {
    const term = q.trim()
    if (!term) { setError('กรอกหมายเลขรายการ หรือ Tracking No. ก่อน'); return }
    setBusy(true); setError(''); setCandidates(null)
    try {
      /* ช่วงค้น 120 วันพอ — งานแพ็คคือใบสด ๆ ใบเก่ากว่านั้นไม่ใช่งานแพ็คแล้ว */
      const to = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
      const from = new Date(Date.now() - 120 * 86400e3).toISOString().slice(0, 10)
      const res = await fetch(`/api/web/core?list=orders&q=${encodeURIComponent(term)}&from=${from}&to=${to}&limit=10`)
      const d = await res.json()
      if (!res.ok || d?.error) throw new Error(d?.error || `ท่อตอบ ${res.status}`)
      if (typeof d?.skip === 'string') throw new Error(SKIP + d.skip)
      if (!Array.isArray(d?.rows)) throw new Error('เซิร์ฟเวอร์ตอบมาไม่ครบ (ไม่มี rows)')
      if (d.rows.length === 0) {
        setError(`ไม่พบใบที่ตรงกับ "${term}" ใน 120 วันหลังสุด — ค้นได้ทั้งเลขที่ใบและเลขพัสดุ (ใบ POS ไม่มีเลขพัสดุ ใช้เลขที่ใบ)`)
      } else if (d.rows.length === 1 && d.rows[0]?.id) {
        await openOrder(String(d.rows[0].id))
      } else {
        /* หลายใบ หรือใบเดียวแต่ไม่มี id — โชว์รายการเสมอ (แถวไร้ id จะเป็นปุ่ม disabled
           พร้อมเหตุผล) · เดิมเช็ค length > 1 ตอนวาด ⇒ ใบเดียวไร้ id = จอเงียบสนิท
           ไม่มีทั้ง error ทั้งรายการ (จับได้ด้วยโหมด partialgood 7 ก.ย. 2569) */
        setCandidates(d.rows)
      }
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally { setBusy(false) }
  }, [q, openOrder])

  const allPicked = items.length > 0 && items.every((_, i) => picked[i])
  const reset = () => { setStep(0); setQ(''); setOrder(null); setItems([]); setPicked({}); setCandidates(null); setError('') }

  return (
    <div className={เหมือนZORT ? 'relative pt-4 md:pt-6 pb-6' : 'p-4 md:p-6 max-w-[760px] mx-auto'}>{/* โหมด ZORT: การ์ดกว้างเต็มกรอบ 1140 แบบจอรับสินค้า (ภาพ ZORT 150→1290) */}
      {เหมือนZORT && <LangFlags />}
      <StepHead step={step} />

      {error && !isSkip(error) && <ErrorBox title="ดำเนินการต่อไม่ได้">{error}</ErrorBox>}
      {error && isSkip(error) && <ErrorBox title="ยังทำงานส่วนนี้ต่อไม่ได้">{error}</ErrorBox>}

      {step === 0 && (
        /* 📏 โหมดเหมือน ZORT — ขนาดเดียวกับการ์ดขั้นที่ 1 ของจอรับสินค้า (วัด DOM ZORT 21 ต.ค. 2569):
             ช่องในบน 39 ล่าง 24 · หัว Kanit 30/500 · ใต้หัว 30 · ป้าย 16 · ช่องกรอก 200×40 · ช่องกรอกถึงปุ่ม 30 */
        <div className={`bg-white text-center ${เหมือนZORT ? 'relative rounded-[6px] px-8 pt-[42px] pb-6' : 'border border-gray-200 rounded-md p-6 md:p-10'}`}>
          <h1 className={เหมือนZORT ? "font-['Kanit','Boon',sans-serif] text-[30px] leading-[30px] font-medium text-[#3e3e3e] mb-[30px]" : 'text-[20px] font-bold text-gray-900 mb-2'}>เริ่มต้นการแพ็คสินค้า</h1>
          {เหมือนZORT ? (
            <p className="text-[16px] text-[#3e3e3e]">กรอกหมายเลขรายการ หรือ Tracking No.</p>
          ) : (<>
          <p className="text-[12.5px] text-gray-500 mb-1">กรอกหมายเลขรายการ หรือ Tracking No. แล้วกด &ldquo;แพ็คสินค้า&rdquo;</p>
          <p className="text-[11.5px] text-gray-400 mb-2">
            ยิงเลขพัสดุจากใบปะหน้าได้เลย — ใบขายออนไลน์มีเลขพัสดุในคลังเงาครบ
            (ใบ POS ไม่มีเลขพัสดุ ให้ค้นด้วยเลขที่ใบแทน)
          </p>
          </>)}
          {/* 🔴 หมายเหตุนี้อยู่ใต้ช่องกรอกของ ZORT จริง — **ลอกคำมาตรง ๆ** (กดอ่านจอ 16 ก.ย. 2569
              `/Pickandpack/Main?&mc=…&type=2` · จอ "รับสินค้า" คือ type=1 ใช้คำเดียวกัน)
              ⚠️ เตือน **ไม่บล็อก** — จอเราไม่ได้เขียนสถานะกลับ และยังไม่รู้ชุดคำสถานะทั้งหมดของใบโอน
                 (ท่าเดียวกับจอรับสินค้าที่ทำไว้ก่อนแล้ว) ⇒ ใบที่โอนครบแล้วยังค้นเจอที่นี่ได้
                 แต่เอาไปแพ็คใน ZORT ไม่ได้ ⇒ ต้องบอกก่อนที่คนจะเดินไปที่ ZORT แล้วกดไม่ได้ */}
          {เหมือนZORT ? (
            /* โหมดเหมือน ZORT: บรรทัดหมายเหตุสีเทาแบบ ZORT + คำเตือนของเรา (ไม่บล็อกตามสถานะ) **ยังเห็นบนจอ** บรรทัดเดียว — คำเตือนห้ามซ่อนหลัง hover */
            <>
              <p className="text-[14px] text-[#868e96]">หมายเหตุ การโอนสินค้าของรายการต้องเป็น<u>สถานะรอโอน, รอบางส่วน</u></p>
            </>
          ) : (
          <p className="text-[11.5px] text-gray-500 mb-4 leading-relaxed max-w-[420px] mx-auto">
            ⚠️ หมายเหตุของ ZORT: <b>การโอนสินค้าของรายการต้องเป็นสถานะรอโอน, รอบางส่วน</b> —
            จอนี้<b>ไม่บล็อกตามสถานะ</b> (เราไม่ได้เขียนสถานะกลับ และยังไม่รู้ชุดคำสถานะทั้งหมด)
            ⇒ ใบที่โอนครบแล้ว<b>ยังค้นเจอที่นี่</b> แต่ไปแพ็คใน ZORT ไม่ได้
          </p>
          )}
          <form onSubmit={(e) => { e.preventDefault(); search() }} className={`flex flex-col items-center ${เหมือนZORT ? 'mt-2.5 gap-[30px]' : 'gap-3'}`}>
            <input value={q} onChange={(e) => setQ(e.target.value)} autoFocus={!เหมือนZORT} /* 31 ธ.ค. c22: ZORT MainStation ไม่โฟกัสช่องเองตอนเปิด (ภาพ s2340/z25 ขอบเทา) ⇒ โหมด ZORT ไม่ autoFocus · โหมดปกติคงเดิม */
              placeholder={เหมือนZORT ? undefined : 'เลขที่ใบ หรือเลขพัสดุ'} aria-label="เลขที่ใบ หรือเลขพัสดุ" title="เลขที่ใบ หรือเลขพัสดุ"
              className={เหมือนZORT ? 'w-[200px] h-10 text-[14px] text-[#3e3e3e] border border-[#ccc] rounded px-3 outline-none focus:border-[#66afe9] focus:shadow-[0_0_8px_#66afe999]' : 'w-[260px] text-center text-[14px] border border-gray-300 rounded px-3 py-2 outline-none focus:border-blue-500'} />
            {/* 5 ธ.ค.: ZORT ปุ่มเข้มเสมอแม้ช่องว่าง ⇒ โหมด ZORT ปิดเฉพาะตอนค้นอยู่ (ช่องว่างกด = ขึ้นข้อความให้กรอก ไม่เงียบ) */}
            <button type="submit" disabled={busy || (!เหมือนZORT && !q.trim())}
              className={`${เหมือนZORT ? "font-['Kanit',sans-serif] text-[16px] leading-6 font-normal px-8 py-[9px]" : 'text-[12.5px] font-semibold px-6 py-2'} text-white rounded-full disabled:opacity-50`}
              style={{ background: '#4165ed' }}>
              {busy ? 'กำลังค้นหา…' : 'แพ็คสินค้า'}
            </button>
          </form>
          {/* ⚠️ คำเตือนของเรา (ไม่บล็อกตามสถานะ) ยังเห็นบนจอเสมอ — 5 ธ.ค. ย้ายจากเหนือช่องกรอกมาใต้ปุ่ม ให้ช่องกรอก/ปุ่มอยู่ตำแหน่งเดียวกับ ZORT */}
          {เหมือนZORT && <p data-zone="บรรทัดเตือนไม่บล็อกตามสถานะ (CEO 1206-080655 · 6 ธ.ค.)" className="text-[12px] text-amber-700 mt-3 md:mt-0 md:absolute md:left-0 md:right-0 md:bottom-[3px] leading-[16px] mx-auto md:w-fit">{/* ผู้ตรวจ 0814 ข้อ 1: วางในช่องล่างการ์ดเฉพาะจอ md+ (บรรทัดเดียว) · จอแคบอยู่ในลำดับปกติ ไม่ทับปุ่ม */}{/* 6 ธ.ค.: ยังเห็นเสมอ แต่วางในช่องล่างของการ์ด (ZORT ไม่มีบรรทัดนี้ · การ์ดสูงเท่า ZORT) */}⚠️ จอนี้ไม่บล็อกตามสถานะ — ใบที่โอนครบแล้วยังค้นเจอที่นี่ แต่ไปแพ็คใน ZORT ไม่ได้</p>}

          {Array.isArray(candidates) && candidates.length > 0 && (
            <div className="mt-5 text-left">
              <p className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-2">
                พบ {candidates.length} ใบที่ตรงคำค้น — เลือกใบที่จะแพ็ค (จอไม่เดาให้ เดาผิด = แพ็คผิดกล่อง)
              </p>
              <div className="border border-gray-200 rounded-md divide-y divide-gray-100 bg-white">
                {candidates.map((r, i) => (
                  /* ⚠️ แถวที่ไม่มี id เปิดต่อไม่ได้จริง — ต้อง disabled ให้เห็น ไม่ใช่ปุ่มกดแล้วเงียบ */
                  <button key={r.id ?? i} onClick={() => r.id && openOrder(String(r.id))}
                    disabled={!r.id}
                    title={r.id ? undefined : 'ใบนี้ท่อไม่ส่ง id มา — เปิดรายละเอียดไม่ได้'}
                    className="w-full text-left px-3 py-2.5 hover:bg-blue-50/50 flex items-center gap-3 disabled:opacity-40 disabled:cursor-not-allowed">
                    <span className="font-mono text-[12.5px] text-gray-900">{r.number || '—'}</span>
                    {/* 🔴 **เลขที่ใบซ้ำกันข้ามร้านจริง — และจอนี้คือที่ที่แพงที่สุดถ้าเลือกผิด**
                        พิสูจน์แล้ว 15 ก.ย. 2569 (ใบ t_mu233vh6): ค้น `SO-202505001` ด้วยเส้นเดียวกับจอนี้
                        (`list=orders&q=`) ได้ **2 แถว เลขเดียวกันเป๊ะ** — z1 ยอด 236 (1 พ.ค.) · z2 ยอด 9,000 (26 พ.ค.)
                        ⇒ สองแถวนั้นต่างกันแค่ยอดกับวันที่ ซึ่งคนงานไม่ได้จำ · จอเขียนเองว่า "เดาผิด = แพ็คผิดกล่อง"
                        ⇒ ป้ายสาขาคือตัวชี้ขาด ไม่ใช่ของประดับ
                        ⚠️ สามสถานะ: ท่อไม่ส่ง source (หรือค่าอื่น) ⇒ **ไม่ติดป้าย** ห้ามเดาว่าเป็นสาขา 1 */}
                    {(r.source === 'z1' || r.source === 'z2') && (
                      <span className="shrink-0 text-[10px] text-gray-600 border border-gray-300
                        bg-gray-50 rounded px-1 py-[1px]">
                        {r.source === 'z1' ? 'สาขา 1' : 'สาขา 2'}
                      </span>
                    )}
                    <ChannelTag name={r.channel || ''} />
                    <span className="text-[12.5px] text-gray-600 flex-1 truncate">{r.customer || ''}</span>
                    <span className="text-[11.5px] text-gray-400">{thaiDate(r.order_date)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {step === 1 && order && (
        <div className="bg-white border border-gray-200 rounded-md p-5">
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <span className="font-mono text-[15px] font-semibold text-gray-900">{order.number || '—'}</span>
            {/* ใบที่เลือกมาแพ็คแล้ว — ต้องบอกสาขาด้วย เพราะเลขเดียวกันมีได้สองร้าน
                (ถ้าเลือกผิดจากหน้าค้น หน้านี้เป็นที่สุดท้ายที่ยังทันเห็น) */}
            {(order.source === 'z1' || order.source === 'z2') && (
              <span className="text-[11.5px] text-gray-600 border border-gray-300 bg-gray-50 rounded px-1.5 py-[1px]">
                {order.source === 'z1' ? 'สาขา 1' : 'สาขา 2'}
              </span>
            )}
            <ChannelTag name={order.channel || ''} />
            {/* 🔴 เดิมโชว์ค่าดิบ ("Pending"/"Success") — คำอังกฤษบนจอที่คนแพ็กของต้องอ่าน
                ⇒ ใช้ชุดคำของ **จอรายละเอียดใบขาย** (จอนี้ดูใบทีละใบ ไม่ใช่ตาราง)
                   ZORT เรียกสถานะนี้ว่า "สถานะการโอนสินค้า" · Pending = "รอโอนสินค้า" */}
            {typeof order.status === 'string' && (
              <Pill tone="gray">{zortWord(SALE_DETAIL_TRANSFER_STATUS, order.status).text}</Pill>
            )}
          </div>
          <p className="text-[12.5px] text-gray-500 mb-3">
            {order.customer || '(ไม่มีชื่อลูกค้า)'} · {thaiDate(order.order_date)}
            {typeof order.tracking_no === 'string' && order.tracking_no && (
              <> · เลขพัสดุ <span className="font-mono">{order.tracking_no}</span></>
            )}
          </p>

          <p className="text-[12.5px] font-semibold text-gray-700 mb-2">
            หยิบของให้ครบทีละชิ้น แล้วติ๊กช่อง — ครบทุกชิ้นถึงจะกดปิดกล่องได้
          </p>
          <div className="border border-gray-200 rounded-md divide-y divide-gray-100 mb-4">
            {items.map((it, i) => (
              <label key={i} className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer ${picked[i] ? 'bg-emerald-50/60' : ''}`}>
                <input type="checkbox" checked={!!picked[i]}
                  onChange={(e) => setPicked((p) => ({ ...p, [i]: e.target.checked }))}
                  className="w-4 h-4" />
                <span className="font-mono text-[12.5px] text-gray-500 w-[110px] shrink-0 truncate">{it.sku || '—'}</span>
                <span className="text-[12.5px] text-gray-800 flex-1">{it.name || '—'}</span>
                <span className={`text-[12.5px] font-bold ${(it.qty ?? 0) > 1 ? 'text-red-600' : 'text-gray-700'}`}>
                  × {typeof it.qty === 'number' ? it.qty.toLocaleString('th-TH') : '?'}
                </span>
              </label>
            ))}
            {items.length === 0 && (
              <p className="px-3 py-4 text-[12.5px] text-gray-400">
                ใบนี้ไม่มีรายการสินค้าในคลังเงา — กระจกอาจยังไม่ได้เก็บบรรทัดสินค้าของใบนี้
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button onClick={() => setStep(2)} disabled={!allPicked}
              className="text-[12.5px] font-semibold text-white rounded-full px-6 py-2 disabled-readable"
              style={{ background: '#4165ed' }}>
              แพ็คสำเร็จ
            </button>
            <button onClick={reset} className="text-[12.5px] text-gray-500 hover:underline">ยกเลิก เริ่มใบใหม่</button>
            {!allPicked && items.length > 0 && (
              <span className="text-[11.5px] text-gray-400">
                ติ๊กแล้ว {Object.values(picked).filter(Boolean).length}/{items.length} รายการ
              </span>
            )}
          </div>
        </div>
      )}

      {step === 2 && order && (
        <div className="bg-white border border-gray-200 rounded-md p-6 md:p-10 text-center">
          <div className="text-[40px] mb-2">✅</div>
          <h1 className="text-[18px] font-bold text-gray-900 mb-1">เช็คของครบทุกชิ้นแล้ว — {order.number}</h1>
          <p className="text-[12.5px] text-gray-500 mb-3">
            {items.length.toLocaleString('th-TH')} รายการ · ยอดใบ {typeof order.amount === 'number' ? fmtMoney(order.amount) : '—'}
          </p>
          {/* 🔴 ความจริงที่ต้องบอก: จอนี้ไม่ได้เขียนสถานะไปที่ไหน */}
          <p className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2 inline-block mb-4">
            ⚠️ จอนี้ช่วย<b>เช็คของก่อนปิดกล่อง</b>เท่านั้น — ไม่ได้บันทึกสถานะ &ldquo;แพ็คแล้ว&rdquo;
            ลงระบบไหน สถานะจริงของใบยังอยู่ที่ ZORT ตามเดิม
          </p>
          <div>
            <button onClick={reset}
              className="text-[12.5px] font-semibold text-white rounded-full px-6 py-2"
              style={{ background: '#4165ed' }}>
              แพ็คใบถัดไป
            </button>
          </div>
        </div>
      )}

      {/* 🔬 **เทียบกับจอแพ็คของ ZORT ตัวจริง** — `/Pickandpack/Details` (อ่านอย่างเดียว 16 ก.ย. 2569)
          เก็บโครงไว้ที่ `~/zort-export-private/zort-แพ็คสินค้า-จอรายละเอียด.json` (ไม่เข้า repo)
          ของเขาเป็นจอ **เขียนข้อมูล** (บันทึกสถานะแพ็ค · Tracking · วันส่ง) ของเราเป็นจอ **เช็คของ** อย่างเดียว
          ⇒ เขียนรายการให้ครบว่าอะไรต้องไปทำที่ ZORT ไม่ใช่ปล่อยให้คนหาในจอเราแล้วไม่เจอ */}
      {/* ผู้ตรวจ 0814 ข้อ 2: ขั้นเช็คของ (step 1) ไม่มีคำเตือนอื่น ⇒ โหมด ZORT ต้องเห็นบรรทัดนี้เสมอ (กล่องรายละเอียดอยู่หลัง ⓘ) · ขั้นสำเร็จมีคำเตือนของตัวเอง */}
      {เหมือนZORT && step === 1 && <p className="text-[12px] text-amber-700 mt-3 text-center">⚠️ จอนี้เช็คของเท่านั้น — ปิดกล่องแล้วยังต้องไปกดแพ็คและใส่เลขพัสดุที่ ZORT</p>}
      {/* 6 ธ.ค.: ZORT ไม่มีส่วนนี้ ⇒ โหมด ZORT ย้ายไปหลัง ⓘ (zort-note — กดปุ่ม ⓘ มุมขวาล่างเพื่อดู) · คำเตือนไม่บล็อกตามสถานะใต้ปุ่มยังเห็นเสมอ */}
      <div className={เหมือนZORT ? 'zort-note' : ''}>
      {/* 📐 โหมดเหมือน ZORT: ZORT ไม่มีกล่องนี้ ⇒ พับเป็นบรรทัดเดียว (ยังกดอ่านได้) */}
      <ZortLookFold tone="gray" สรุป={<>ⓘ จอแพ็คของ ZORT ทำอะไรได้มากกว่าจอนี้ (ยังต้องไปกดแพ็คและใส่เลขพัสดุที่ ZORT)</>}>
      <div className="text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2.5 mt-4 leading-relaxed">
        <b>จอแพ็คของ ZORT ทำอะไรได้มากกว่าจอนี้</b> (เทียบของจริง 16 ก.ย. 2569) —
        {' '}แยกเป็นสองกอง <b>สินค้าที่ยังไม่ได้แพ็ค / สินค้าที่แพ็คแล้ว</b> ·
        {' '}เลือก <b>คลัง/สาขา</b> ที่ตัดของ · ติ๊ก <b>บันทึกอัตโนมัติเมื่อแพ็คครบ</b> ·
        {' '}ยิงรหัสสินค้าทีละชิ้นพร้อมจำนวน · กรอก <b>วันส่งสินค้า</b> และ <b>Tracking No.</b> ·
        {' '}ปุ่ม <b>แพ็คสินค้า + Tracking No</b> · แนบรูป · ตารางโอนบางส่วน (จำนวนที่โอน)
        <div className="mt-1 text-gray-500">
          ทั้งหมดนั้นเป็นการ<b>เขียนข้อมูลเข้า ZORT</b> — จอนี้ตั้งใจไม่เขียน (ดูคำเตือนด้านบน) ⇒
          ปิดกล่องเสร็จแล้วยัง<b>ต้องไปกดแพ็คและใส่เลขพัสดุที่ ZORT</b> เหมือนเดิม
        </div>
      </div>
      </ZortLookFold>
      </div>

      <p className={`text-[11.5px] text-gray-400 mt-4 text-center ${เหมือนZORT ? 'zort-note' : ''}`}>
        ดูว่าวันนี้ต้องแพ็คใบไหนบ้างที่{' '}
        <Link href="/core/packing" className="text-[#337ab7] hover:underline">แพ็คสินค้า (รายการงานค้าง)</Link>
      </p>
    </div>
  )
}
