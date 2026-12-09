'use client'

/* รวมแชท — ท่านประธานสั่งเอง 9 ธ.ค. 2569
 *   "จะรวมแชทแบบโปรแกรมนี้ (Duoke)" · "เราจะไม่ใช้ Duoke" · "งานนี้ต้องให้ g1 เปิดบราวเซอร์ทิ้งไว้"
 *   "ต้องพิมตอบโต้ได้" · "เอาเข้า 1.gucut.com เมนู jet >>>รวมแชท"
 *
 * 🔑 ข้อมูลมาจาก Chrome บน g1 (เน็ตบ้าน · ล็อกอินร้านไว้) → บริการ chathub บนเครื่อง shop (:7700) → /api/chathub/*
 *    ⇒ g1 ดับ/เน็ตบ้านหลุด = จอนี้ขึ้นสถานะแดงของแต่ละช่องทาง **ห้ามทำให้ดูเหมือนไม่มีใครทัก**
 * 🔒 ไม่มี AI ตอบเอง — ปุ่มส่งส่งเฉพาะข้อความที่คนพิมพ์
 * ⚠️ คนละหน้ากับ /core/chat (แชทคอมเมิร์ซแบบ ZORT) — ห้ามรวม/ลบ
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

type ห้อง = { p: string; id: string; name: string; text: string; time: number; unread: number }
type สถานะ = { ok: boolean; n?: number; error?: string; off?: boolean; at?: number }
type ข้อความ = { who: 'shop' | 'customer'; text: string; time: number }

const ช่องทาง: Record<string, { ชื่อ: string; สี: string; ย่อ: string }> = {
  shopee: { ชื่อ: 'Shopee', สี: '#EE4D2D', ย่อ: 'S' },
  lazada: { ชื่อ: 'Lazada', สี: '#0F146D', ย่อ: 'L' },
  tiktok: { ชื่อ: 'TikTok', สี: '#111111', ย่อ: 'T' },
  line: { ชื่อ: 'LINE', สี: '#06C755', ย่อ: 'LN' },
  fb: { ชื่อ: 'Facebook', สี: '#1877F2', ย่อ: 'f' },
}
const ลำดับช่อง = ['shopee', 'lazada', 'tiktok', 'line', 'fb']

function เวลา(ms: number) {
  if (!ms) return ''
  const d = new Date(ms), now = new Date()
  const hm = d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' })
  if (d.toDateString() === now.toDateString()) return hm
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' })
}

function ป้าย({ p, ใหญ่ }: { p: string; ใหญ่?: boolean }) {
  const c = ช่องทาง[p] ?? { ชื่อ: p, สี: '#888', ย่อ: '?' }
  return (
    <span
      title={c.ชื่อ}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ${ใหญ่ ? 'h-10 w-10 text-sm' : 'h-5 min-w-5 px-1 text-[10px]'}`}
      style={{ background: c.สี }}
    >
      {c.ย่อ}
    </span>
  )
}

export default function หน้ารวมแชท() {
  const [ห้องทั้งหมด, ตั้งห้อง] = useState<ห้อง[]>([])
  const [สถานะช่อง, ตั้งสถานะ] = useState<Record<string, สถานะ>>({})
  const [กรอง, ตั้งกรอง] = useState<string>('all')
  const [ค้น, ตั้งค้น] = useState('')
  const [เลือก, ตั้งเลือก] = useState<ห้อง | null>(null)
  const [บทสนทนา, ตั้งบทสนทนา] = useState<ข้อความ[]>([])
  const [โหลดห้อง, ตั้งโหลดห้อง] = useState(false)
  const [พิมพ์, ตั้งพิมพ์] = useState('')
  const [กำลังส่ง, ตั้งกำลังส่ง] = useState(false)
  const [แจ้ง, ตั้งแจ้ง] = useState('')
  const [ผิดพลาดรวม, ตั้งผิดพลาดรวม] = useState('')
  const ท้าย = useRef<HTMLDivElement>(null)

  const โหลดรายการ = useCallback(async () => {
    try {
      const r = await fetch('/api/chathub/list', { cache: 'no-store' })
      const j = await r.json()
      if (!r.ok) throw new Error(j?.error || `HTTP ${r.status}`)
      ตั้งห้อง(Array.isArray(j.items) ? j.items : [])
      ตั้งสถานะ(j.status && typeof j.status === 'object' ? j.status : {})
      ตั้งผิดพลาดรวม('')
    } catch (e) {
      ตั้งผิดพลาดรวม(String((e as Error)?.message ?? e))
    }
  }, [])

  useEffect(() => {
    โหลดรายการ()
    const t = setInterval(โหลดรายการ, 4_000)   // 9 ธ.ค. ท่าน "มันต้อง online ไม่มีปุ่มรีเฟรช" ⇒ สดเอง
    return () => clearInterval(t)
  }, [โหลดรายการ])

  const เปิดห้อง = useCallback(async (h: ห้อง) => {
    ตั้งเลือก(h); ตั้งบทสนทนา([]); ตั้งแจ้ง(''); ตั้งโหลดห้อง(true)
    try {
      const r = await fetch(`/api/chathub/thread?p=${encodeURIComponent(h.p)}&id=${encodeURIComponent(h.id)}`, { cache: 'no-store' })
      const j = await r.json()
      ตั้งบทสนทนา(Array.isArray(j.messages) ? j.messages : [])
      if (j.error) ตั้งแจ้ง(`อ่านบทสนทนาไม่ครบ: ${j.error}`)
    } catch (e) {
      ตั้งแจ้ง(`อ่านบทสนทนาไม่ได้: ${String((e as Error)?.message ?? e)}`)
    } finally {
      ตั้งโหลดห้อง(false)
    }
  }, [])

  /* ห้องที่เปิดอยู่: ดึงซ้ำเงียบ ๆ ทุก 4 วิ — ไม่ล้างจอ ไม่ขึ้นตัวหมุน · เปลี่ยนจริงเท่านั้นถึงอัปเดต */
  const ลายเซ็น = useRef('')
  useEffect(() => {
    if (!เลือก) return
    let หยุด = false
    const ดึง = async () => {
      if (document.hidden || กำลังส่ง) return
      try {
        const r = await fetch(`/api/chathub/thread?p=${encodeURIComponent(เลือก.p)}&id=${encodeURIComponent(เลือก.id)}`, { cache: 'no-store' })
        const j = await r.json()
        if (หยุด || !Array.isArray(j.messages) || !j.messages.length) return
        const sig = JSON.stringify(j.messages.map((m: ข้อความ) => [m.who, m.text]))
        if (sig !== ลายเซ็น.current) { ลายเซ็น.current = sig; ตั้งบทสนทนา(j.messages) }
      } catch { /* เน็ตสะดุดชั่วคราว — รอบหน้าลองใหม่ */ }
    }
    const t = setInterval(ดึง, 4_000)
    return () => { หยุด = true; clearInterval(t) }
  }, [เลือก, กำลังส่ง])

  useEffect(() => { ท้าย.current?.scrollIntoView({ block: 'end' }) }, [บทสนทนา])

  const ส่ง = useCallback(async () => {
    const text = พิมพ์.trim()
    if (!เลือก || !text || กำลังส่ง) return
    ตั้งกำลังส่ง(true); ตั้งแจ้ง('')
    try {
      const r = await fetch('/api/chathub/send', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ p: เลือก.p, id: เลือก.id, text }),
      })
      const j = await r.json()
      if (!j.ok) throw new Error(j.error || 'ส่งไม่สำเร็จ')
      ตั้งพิมพ์('')
      ตั้งบทสนทนา(b => [...b, { who: 'shop', text, time: Date.now() }])
    } catch (e) {
      ตั้งแจ้ง(`❌ ส่งไม่สำเร็จ — ลูกค้ายังไม่ได้รับ: ${String((e as Error)?.message ?? e)}`)
    } finally {
      ตั้งกำลังส่ง(false)
    }
  }, [พิมพ์, เลือก, กำลังส่ง, เปิดห้อง])

  const แสดง = useMemo(() => {
    const q = ค้น.trim().toLowerCase()
    return ห้องทั้งหมด.filter(h => (กรอง === 'all' || h.p === กรอง) && (!q || h.name.toLowerCase().includes(q) || h.text.toLowerCase().includes(q)))
  }, [ห้องทั้งหมด, กรอง, ค้น])

  const ยังไม่อ่าน = useMemo(() => {
    const n: Record<string, number> = {}
    for (const h of ห้องทั้งหมด) if (h.unread) n[h.p] = (n[h.p] || 0) + 1
    return n
  }, [ห้องทั้งหมด])

  return (
    <div className="flex h-[calc(100vh-4rem)] min-h-[520px] flex-col gap-2 p-2 md:p-4">
      {/* แถวช่องทาง + สถานะจริงของแต่ละเจ้า */}
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-2 text-lg font-bold">รวมแชท</h1>
        <button onClick={() => ตั้งกรอง('all')} className={`rounded-full border px-3 py-1 text-sm ${กรอง === 'all' ? 'border-gray-900 bg-gray-900 text-white' : 'bg-white'}`}>
          ทั้งหมด
        </button>
        {ลำดับช่อง.map(p => {
          const s = สถานะช่อง[p]
          const จุด = !s ? 'bg-gray-300' : s.ok ? 'bg-emerald-500' : s.off ? 'bg-gray-400' : 'bg-red-500'
          return (
            <button
              key={p}
              onClick={() => ตั้งกรอง(p)}
              title={s?.error || (s?.ok ? `อ่านได้ ${s.n ?? 0} ห้อง` : 'ยังไม่รู้สถานะ')}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${กรอง === p ? 'border-gray-900 bg-gray-100' : 'bg-white'}`}
            >
              <span className={`h-2 w-2 rounded-full ${จุด}`} />
              {ช่องทาง[p].ชื่อ}
              {ยังไม่อ่าน[p] ? <span className="rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">{ยังไม่อ่าน[p]}</span> : null}
            </button>
          )
        })}
      </div>

      {/* ช่องที่ใช้ไม่ได้ ต้องบอกตรง ๆ ห้ามเงียบ */}
      {ลำดับช่อง.filter(p => สถานะช่อง[p] && !สถานะช่อง[p].ok).map(p => (
        <div key={p} className={`rounded-lg px-3 py-1.5 text-xs ${สถานะช่อง[p].off ? 'bg-gray-50 text-gray-600' : 'bg-amber-50 text-amber-900'}`}>
          {ช่องทาง[p].ชื่อ}: {สถานะช่อง[p].error}
        </div>
      ))}
      {ผิดพลาดรวม && <div className="rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-800">🔴 ต่อบริการรวมแชทไม่ได้ — {ผิดพลาดรวม} (ตรวจเครื่อง g1 / gucut-chathub)</div>}

      <div className="flex min-h-0 flex-1 overflow-hidden rounded-xl border bg-white">
        {/* รายชื่อห้อง */}
        <div className={`flex w-full flex-col border-r md:w-80 ${เลือก ? 'hidden md:flex' : 'flex'}`}>
          <div className="border-b p-2">
            <input value={ค้น} onChange={e => ตั้งค้น(e.target.value)} placeholder="ค้นหาชื่อหรือข้อความ" className="w-full rounded-lg border px-3 py-1.5 text-sm" />
          </div>
          <div className="flex-1 overflow-y-auto">
            {แสดง.length === 0 && <div className="p-6 text-center text-sm text-gray-500">{ห้องทั้งหมด.length ? 'ไม่พบห้องที่ตรง' : 'กำลังโหลด…'}</div>}
            {แสดง.map(h => (
              <button
                key={h.p + h.id}
                onClick={() => เปิดห้อง(h)}
                className={`flex w-full items-start gap-2 border-b px-3 py-2.5 text-left hover:bg-gray-50 ${เลือก?.id === h.id && เลือก?.p === h.p ? 'bg-orange-50' : ''}`}
              >
                <ป้าย p={h.p} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`truncate text-sm ${h.unread ? 'font-bold' : 'font-medium'}`}>{h.name || '(ไม่มีชื่อ)'}</span>
                    <span className="ml-auto shrink-0 text-[11px] text-gray-400">{เวลา(h.time)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`truncate text-xs ${h.unread ? 'text-gray-900' : 'text-gray-500'}`}>{h.text}</span>
                    {h.unread ? <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-red-500" /> : null}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* บทสนทนา */}
        <div className={`min-w-0 flex-1 flex-col ${เลือก ? 'flex' : 'hidden md:flex'}`}>
          {!เลือก ? (
            <div className="m-auto text-sm text-gray-400">เลือกห้องทางซ้ายเพื่ออ่านและตอบ</div>
          ) : (
            <>
              <div className="flex items-center gap-2 border-b px-3 py-2">
                <button onClick={() => ตั้งเลือก(null)} className="rounded px-2 py-1 text-lg md:hidden" aria-label="กลับ">‹</button>
                <ป้าย p={เลือก.p} ใหญ่ />
                <div className="min-w-0">
                  <div className="truncate font-semibold">{เลือก.name || '(ไม่มีชื่อ)'}</div>
                  <div className="text-xs text-gray-500">{ช่องทาง[เลือก.p]?.ชื่อ}</div>
                </div>
                <span className="ml-auto flex items-center gap-1 text-xs text-emerald-700"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />สด</span>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto bg-gray-50 p-3">
                {โหลดห้อง && <div className="text-center text-xs text-gray-400">กำลังเปิดห้องบนเครื่อง g1…</div>}
                {!โหลดห้อง && บทสนทนา.length === 0 && <div className="text-center text-xs text-gray-400">ไม่มีข้อความที่อ่านได้</div>}
                {บทสนทนา.map((m, i) => (
                  <div key={i} className={`flex ${m.who === 'shop' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${m.who === 'shop' ? 'bg-orange-700 text-white' : 'border bg-white'}`}>
                      {m.text}
                      {m.time ? <div className={`mt-0.5 text-right text-[10px] ${m.who === 'shop' ? 'text-orange-50' : 'text-gray-400'}`}>{เวลา(m.time)}</div> : null}
                    </div>
                  </div>
                ))}
                <div ref={ท้าย} />
              </div>
              {แจ้ง && <div className="border-t bg-red-50 px-3 py-1.5 text-xs text-red-800">{แจ้ง}</div>}
              {/* เว้นขวาไว้ให้ปุ่มลอย (แชท/ข้อมูล) มุมจอ ไม่ให้บังปุ่มส่ง */}
              <div className="flex items-end gap-2 border-t p-2 pr-20">
                <textarea
                  value={พิมพ์}
                  onChange={e => ตั้งพิมพ์(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ส่ง() } }}
                  rows={2}
                  placeholder={`ตอบใน ${ช่องทาง[เลือก.p]?.ชื่อ ?? ''} (Enter = ส่ง · Shift+Enter = ขึ้นบรรทัด)`}
                  className="min-h-[44px] flex-1 resize-none rounded-xl border px-3 py-2 text-sm"
                />
                <button onClick={ส่ง} disabled={กำลังส่ง || !พิมพ์.trim()} className="h-11 rounded-xl bg-orange-700 px-4 text-sm font-semibold text-white disabled-readable">
                  {กำลังส่ง ? 'กำลังส่ง…' : 'ส่ง'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
