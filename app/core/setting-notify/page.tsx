'use client'
// ตั้งค่า → การแจ้งเตือน — ผังจาก `zort-ui/55-zort-ตั้งค่า-การแจ้งเตือน.jpg`
//
// ผัง ZORT: ชื่อจอ → แท็บช่องทาง (โปรแกรม/อีเมล/มือถือ) → รายการชนิดแจ้งเตือนซ้าย →
//           แผงตั้งค่าขวา (radio สิทธิ์ + ปุ่มบันทึก)
//
// ⚠️ **จอเราเป็น "แผนที่ของจริง" ไม่ใช่ฟอร์มตั้งค่า — โดยตั้งใจ**
//    ระบบแจ้งเตือนของร้านตั้งค่าด้วย env/โค้ด ไม่มีปุ่มเปิด-ปิดรายตัว
//    ทำ radio + ปุ่มบันทึกแบบ ZORT ตอนนี้ = ฟอร์มหลอกที่กดแล้วไม่เกิดอะไร
//    ⇒ โชว์ผังเดียวกัน (แท็บช่องทาง · รายการซ้าย · รายละเอียดขวา) แต่แผงขวา
//      บอกความจริง: ยิงเมื่อไหร่ · ใครได้ · ตั้งค่าอยู่ที่ไหน
//    การทำปุ่มเปิด-ปิดจริงเป็น "ฟีเจอร์ใหม่ที่ยังไม่ได้สั่ง" (เช็คลิสต์แถว 41 บันทึกไว้)
//
// 🔴 **ข้อมูลในจอนี้คัดจากโค้ดจริงด้วยมือ — ต้องบอกอายุตัวเอง** (กติกาเดียวกับ LedgerScreen)
//    เพิ่ม/ลบตัวแจ้งเตือนเมื่อไหร่ต้องกลับมาแก้ที่นี่ · แต่ละรายการชี้ไฟล์ต้นทางให้ตรวจได้
import { useState } from 'react'
import { PageHead } from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/* 📐 โหมดเหมือน ZORT — วัด DOM /Setting/Notification 18 ต.ค. 2569 (อ่านอย่างเดียว):
   แท็บบน Kanit 16 · เลือกอยู่ rgb(65,101,237) 400 · ไม่ได้เลือก rgb(173,181,189) 300 · ช่องใน 12px 16px
   รายการซ้าย กว้าง 200 · Kanit 16 300 rgb(134,142,150) ช่องใน 12px 20px · เลือกอยู่ 400 น้ำเงินบนพื้น rgb(239,242,249)
   หัวกล่องขวา Boon 16 400 #3e3e3e ช่องใน 12px 30px เส้นล่าง rgb(241,243,245) */
const แท็บZ = "font-['Kanit',sans-serif] text-[16px] px-4 py-3 -mb-px"
const ซ้ายZ = "block w-full text-left font-['Kanit',sans-serif] text-[16px] px-5 py-3"

/** วันที่ไล่ตรวจกับโค้ดจริงล่าสุด — แก้เมื่อกลับมาตรวจใหม่ */
const CHECKED_AT = '6 ก.ย. 2569'

interface Notice {
  id: string
  name: string
  when: string
  who: string
  src: string
  note?: string
}

/** ช่องทางจริงของร้าน — เทียบชั้นกับแท็บ โปรแกรม/อีเมล/มือถือ ของ ZORT
 *  ⚠️ ร้านไม่ใช้อีเมลแจ้งเตือนเลย — ไม่ทำแท็บอีเมลเปล่าให้ดูเหมือนมี */
const CHANNELS: { id: string; label: string; desc: string; items: Notice[] }[] = [
  {
    id: 'telegram',
    label: 'Telegram (กลุ่มร้าน)',
    desc: 'เด้งเข้ากลุ่ม Telegram เดิมของร้าน — ผู้รับคือทีมงานทุกคนในกลุ่ม',
    items: [
      { id: 'order', name: 'ออเดอร์ใหม่เข้า', when: 'ลูกค้ากดสั่งซื้อบนเว็บ (ทันที)', who: 'กลุ่มร้าน + push มือถือแอดมิน', src: 'netlify/functions/orders.mjs' },
      { id: 'comment', name: 'คอมเมนต์ใหม่ใต้คลิป', when: 'มีคอมเมนต์ใหม่ (ทันที)', who: 'กลุ่มร้าน', src: 'netlify/functions/social.mjs' },
      { id: 'chat', name: 'แชทเว็บข้อความใหม่', when: 'ลูกค้าทักแชทในเว็บ', who: 'กลุ่มร้าน', src: 'netlify/functions/chat.mjs' },
      { id: 'time', name: 'พนักงานเข้า/เลิกงาน', when: 'กดลงเวลาที่ /time/ (เตือน ⚠️ ถ้าสาย/อยู่ไกล เฉพาะตอนเข้างาน)', who: 'กลุ่มร้าน', src: 'netlify/functions/time.mjs' },
      { id: 'sync', name: 'ซิงก์กระจกออเดอร์ล้ม', when: 'งานครึ่งชั่วโมงดึง ZORT ไม่สำเร็จ', who: 'กลุ่มร้าน', src: 'ฝั่งท่อ เพิ่ม 6 ก.ย. 2569', note: 'เกิดจากบทเรียนคืนย้ายฐาน — ของที่ล้มเงียบคือของที่ไม่มีใครรู้ว่าล้ม' },
    ],
  },
  {
    id: 'webpush',
    label: 'Web Push',
    desc: 'เด้งบนเครื่องที่กดรับแจ้งเตือนไว้ — ไม่ต้องล็อกอิน',
    items: [
      { id: 'admin', name: 'ออเดอร์ใหม่ (แอดมิน)', when: 'พร้อมกับ Telegram', who: 'มือถือแอดมินที่ลงทะเบียนไว้', src: 'netlify/lib/push.mjs (store gucut-push)' },
      { id: 'cust-status', name: 'สถานะออเดอร์ (ลูกค้า)', when: 'ได้รับออเดอร์/จ่ายแล้ว · จัดส่งแล้ว (กวาดทุกครึ่งชม.)', who: 'ลูกค้าที่กดปุ่ม 🔔 (ผูกกับออเดอร์/เบอร์)', src: 'order-finalize.mjs · zort-order.mjs', note: 'iPhone ต้องเพิ่มลงหน้าจอโฮมก่อนถึงเด้งได้ — หน้าเว็บบอกวิธีแทนการซ่อน' },
    ],
  },
  {
    id: 'line',
    label: 'LINE (@gucut1)',
    desc: 'ส่งหาลูกค้าที่ล็อกอินเว็บด้วย LINE และเป็นเพื่อน @gucut1',
    items: [
      { id: 'status', name: 'สถานะออเดอร์ (ลูกค้า)', when: 'ได้รับออเดอร์/จ่ายแล้ว · จัดส่งแล้ว', who: 'ลูกค้าที่ผูก LINE', src: 'netlify/lib/notify-customer.mjs' },
      { id: 'remind', name: 'ทวงตะกร้าค้าง + ยอดค้างจ่าย', when: 'ค้างจ่าย 45 นาที–24 ชม. · ตะกร้าแตะล่าสุด 3–24 ชม. — ทวงครั้งเดียวต่อใบ/ชุด', who: 'ลูกค้าที่ผูก LINE (+Web Push)', src: 'netlify/lib/remind.mjs', note: 'ห้ามทวงซ้ำหลายรอบ — โดนบล็อก LINE = เสียช่องทางถาวร' },
    ],
  },
]

export default function SettingNotifyPage() {
  const [chan, setChan] = useState(CHANNELS[0].id)
  const [แท็บZORT, setแท็บZORT] = useState('program')  // โหมด ZORT: แท็บ ZORT 3 แท็บ + 'gucut' = ช่องแจ้งเตือนจริงของร้าน
  const [ชนิด, setชนิด] = useState(0)
  const [เลือกดู, setเลือกดู] = useState('ค่าเริ่มต้น (Admin)')  // โหมดดูตัวอย่าง: เลือกได้ในจอ ไม่ส่งไปไหน (ปุ่มบันทึกปิด)
  const [sel, setSel] = useState(CHANNELS[0].items[0].id)
  const active = CHANNELS.find((c) => c.id === chan) ?? CHANNELS[0]
  const item = active.items.find((i) => i.id === sel) ?? active.items[0]

  /** ป้าย "จอนี้อ่านอย่างเดียว" — ตัวเดียว วางสองที่ตามโหมด (ต้องอยู่ก่อนเนื้อหาเสมอ) */
  const ป้ายอ่านอย่างเดียว = (
      <ZortLookFold tone="gray" สรุป={<>ℹ️ จอนี้อ่านอย่างเดียว — ปุ่มเปิด-ปิดรายตัวยังไม่ได้ทำ · การแจ้งเตือนที่ระบบส่งอยู่จริง คัดจากโค้ด ตรวจล่าสุด {CHECKED_AT}</>}>
      <div className="bg-blue-50 border border-blue-100 rounded-md px-3.5 py-2.5 mb-4 text-[12.5px] text-blue-900 leading-relaxed">
        ℹ️ จอนี้<b>อ่านอย่างเดียว</b> — บอกว่าระบบแจ้งเตือนอะไร ให้ใคร เมื่อไหร่ และตั้งค่าอยู่ที่ไฟล์ไหน ·
        ZORT รุ่นเต็มมีปุ่มเปิด-ปิดรายตัว ของเรา<b>ยังไม่ได้ทำ ไม่ใช่ทำไม่ได้</b>
        (ตอนนี้เปิด-ปิดที่ env/โค้ด — สั่งเมื่อไหร่ค่อยทำปุ่มจริง ไม่ทำปุ่มหลอก)
      </div>
      </ZortLookFold>
  )

  const เนื้อเดิม = (
    <div className="p-4 md:p-6">
      <PageHead
        title="ตั้งค่าการแจ้งเตือน"
        summary={เหมือนZORT ? undefined : (
          <>
            การแจ้งเตือนที่ระบบส่งอยู่จริง แยกตามช่องทาง
            {' | '}
            <span className="text-gray-400">คัดจากโค้ดจริง · ตรวจล่าสุด {CHECKED_AT}</span>
          </>
        )}
      />

      {/* ⚠️ ป้ายต้องมาก่อนเนื้อหา — จอ ZORT เป็นฟอร์มตั้งค่า ของเราเป็นแผนที่ของจริง
          ไม่บอก = คนหาปุ่มเปิด-ปิดแล้วนึกว่าจอพัง */}
      {/* โหมดเหมือน ZORT: พับ แต่บรรทัดสรุปยังบอกว่าอ่านอย่างเดียว (ไม่บอก = คนหาปุ่มแล้วนึกว่าจอพัง) */}
      {!เหมือนZORT && ป้ายอ่านอย่างเดียว}

      {/* แท็บช่องทาง — ชั้นเดียวกับแท็บ โปรแกรม/อีเมล/มือถือ ของ ZORT
          ⚠️ ร้านไม่ใช้อีเมลแจ้งเตือน — ไม่ทำแท็บเปล่า */}
      {/* 📏 วัด DOM ที่หน้าต่าง 1280 (20 ต.ค. 2569): แท็บ ZORT top 140 · ของเรา 129 · เมนูซ้าย ZORT 216 · ของเรา 197
           ⇒ โหมด ZORT แถบแท็บลงอีก 11 และเว้นจากแท็บถึงกล่อง 24 (เดิม 16) */}
      {/* ⚠️ รอบแรกใช้ mt-[11px] — วัดหลัง deploy แท็บยัง 129 (margin ยุบรวมกับของข้างบน) ⇒ ใช้ pt แทน (padding ไม่ยุบ) */}
      <div className={`flex flex-wrap items-center border-b border-gray-200 ${เหมือนZORT ? 'gap-0 pt-[11px] mb-6' : 'gap-6 px-1 mb-4'}`}>
        {CHANNELS.map((c) => (
          <button key={c.id}
            onClick={() => { setChan(c.id); setSel(c.items[0].id) }}
            title={เหมือนZORT ? c.desc : undefined}
            className={เหมือนZORT
              ? `${แท็บZ} ${c.id === chan ? 'text-[rgb(65,101,237)] font-normal border-b-2 border-[rgb(65,101,237)]' : 'text-[rgb(173,181,189)] font-light hover:text-gray-600'}`
              : `text-[12.5px] pb-2 -mb-px ${c.id === chan
              ? 'text-blue-600 border-b-2 border-blue-600 font-medium'
              : 'text-gray-500 hover:text-gray-700'}`} aria-pressed={chan === c.id}>
            {c.label}
          </button>
        ))}
        {/* 📐 โหมดเหมือน ZORT: ป้าย "อ่านอย่างเดียว" อยู่ท้ายแถบแท็บ — ยังอยู่ **ก่อนเนื้อหา** ตามกติกาของป้ายนี้ แต่ไม่ดันแถบแท็บลง */}
        {เหมือนZORT && <div className="ml-auto min-w-0 max-w-[520px] pt-2">{ป้ายอ่านอย่างเดียว}</div>}
      </div>

      {/* โหมดเหมือน ZORT: คำอธิบายช่องทางย้ายไปอยู่ใน title ของแท็บ (ZORT ไม่มีบรรทัดนี้) */}
      {!เหมือนZORT && <p className="text-[12.5px] text-gray-500 mb-3">{active.desc}</p>}

      {/* ผัง ZORT: รายการซ้าย · รายละเอียดขวา */}
      {/* 📐 โหมดเหมือน ZORT: กล่องสูงอย่างน้อย 426 ตามภาพ /Setting/Notification 19 ต.ค. 2569 */}
      <div className={`grid grid-cols-1 ${เหมือนZORT ? 'md:grid-cols-[200px_1fr] md:min-h-[426px]' : 'md:grid-cols-[260px_1fr]'} gap-0 border border-gray-200 rounded-md overflow-hidden bg-white`}>
        <div className="border-b md:border-b-0 md:border-r border-gray-200">
          {active.items.map((i) => (
            <button key={i.id} onClick={() => setSel(i.id)}
              className={เหมือนZORT
                ? `${ซ้ายZ} ${i.id === item.id ? 'bg-[rgb(239,242,249)] text-[rgb(65,101,237)] font-normal border-l-4 border-l-[rgb(65,101,237)]' : 'text-[rgb(134,142,150)] font-light hover:bg-gray-50'}`
                : `block w-full text-left px-4 py-3 text-[12.5px] border-b border-gray-100 last:border-0 ${
                i.id === item.id ? 'bg-blue-50 text-blue-700 font-medium border-l-2 border-l-blue-600' : 'text-gray-700 hover:bg-gray-50'}`} aria-current={sel === i.id ? 'true' : undefined}>
              {i.name}
            </button>
          ))}
        </div>
        <div className={เหมือนZORT ? '' : 'p-5'}>
          {เหมือนZORT
            ? <p className="text-[16px] text-[#3e3e3e] px-[30px] py-3 border-b border-[rgb(241,243,245)] mb-3">{item.name}</p>
            : <p className="text-[15px] font-semibold text-gray-900 mb-3">{item.name}</p>}
          <dl className={`text-[12.5px] space-y-2.5 ${เหมือนZORT ? 'px-[30px] pb-5' : ''}`}>
            <div><dt className="text-gray-400 text-[11.5px]">ยิงเมื่อ</dt><dd className="text-gray-800">{item.when}</dd></div>
            <div><dt className="text-gray-400 text-[11.5px]">ใครได้รับ</dt><dd className="text-gray-800">{item.who}</dd></div>
            <div><dt className="text-gray-400 text-[11.5px]">โค้ดที่ยิง (ตรวจได้)</dt>
              <dd className="text-gray-600 font-mono text-[12.5px]">{item.src}</dd></div>
            {item.note && (
              <div className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2 leading-relaxed">
                ⚠️ {item.note}
              </div>
            )}
          </dl>
        </div>
      </div>

      <ZortLookFold tone="gray" สรุป="ⓘ ที่มาของรายการ และเรื่องที่ ZORT แจ้งเทียบกับของเรา">
      <p className="text-[11.5px] text-gray-400 mt-3 leading-relaxed">
        ⚠️ รายการนี้คัดจากโค้ดด้วยมือ (ตรวจล่าสุด {CHECKED_AT}) — เพิ่ม/ลบตัวแจ้งเตือนแล้วต้องกลับมาแก้จอนี้ ·
        แต่ละรายการชี้ไฟล์ต้นทางไว้ให้ตรวจย้อนได้
      </p>

      {/* ── ของ ZORT ในจอเดียวกัน — **กดอ่านจากจอจริง 16 ก.ย. 2569** ไม่ได้จำมาจากภาพ ──
          แท็บช่องทางของเขา: โปรแกรม · อีเมล · แอปพลิเคชันมือถือ
          เรื่องที่แจ้ง 7 เรื่อง + ตัวเลือกผู้รับ 5 แบบ (ทั้งหมด · ตามสิทธิ์การใช้งาน · กำหนดเอง ·
          ค่าเริ่มต้น (Admin) · ปิดการแจ้งเตือน)
          🔴 เขียนเป็นตารางเทียบ **เพราะคนที่ชิน ZORT จะหาของพวกนี้** ถ้าไม่บอกจะคิดว่าเราลืม
             และต้องบอกด้วยว่าอันไหน "ยังไม่ได้ทำ" อันไหน "ทำไม่ได้เพราะต้นทางไม่มีข้อมูล" */}
      <div className="bg-white border border-gray-200 rounded-md p-4 mt-4">
        <p className="text-[12.5px] font-semibold text-gray-800 mb-1">📋 แจ้งเตือนที่ ZORT มีในจอนี้ — ของเราอยู่ตรงไหน</p>
        <p className="text-[11.5px] text-gray-500 mb-2.5">
          อ่านจากจอ ZORT จริง 16 ก.ย. 2569 · ช่องทางของเขาคือ <b>โปรแกรม · อีเมล · แอปพลิเคชันมือถือ</b>
          {' '}(ของเราคือ Telegram · Web Push · LINE) · เขาตั้งผู้รับได้ 5 แบบ
          {' '}(ทั้งหมด · ตามสิทธิ์การใช้งาน · กำหนดเอง · ค่าเริ่มต้น (Admin) · ปิดการแจ้งเตือน)
          {' '}— <b>ของเราตั้งที่ env/โค้ด ไม่มีปุ่มเลือกผู้รับ</b>
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-[12.5px]">
            <thead className="border-b border-gray-200">
              <tr>
                <th className="text-left font-normal text-[11.5px] text-gray-500 px-2 py-1.5">เรื่องที่ ZORT แจ้ง</th>
                <th className="text-left font-normal text-[11.5px] text-gray-500 px-2 py-1.5">ของเรา</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['ยอดขายประจำวัน', 'ไม่ได้ส่งสรุปตามเวลา — ดูได้ตลอดที่ รายงาน → ยอดขาย (ยังไม่ได้ทำ ไม่ใช่ทำไม่ได้)'],
                ['ยอดขายประจำเดือน', 'เหมือนข้างบน — จอรายงานมีมุมมองรายเดือนอยู่แล้ว'],
                ['สินค้าใกล้หมด', 'ทำไม่ได้แบบเขา — ZORT คิดจากกลุ่ม Lead Time ซึ่งร้านยังไม่ได้ตั้งสักกลุ่ม (ยืนยันสด 16 ก.ย.)'],
                ['สินค้าหมดแล้ว', 'มีตัวเลขบนจอ (รายงาน → สินค้า) แต่ยังไม่ส่งแจ้งเตือน'],
                ['แจ้งการชำระเงิน', 'มีฝั่งลูกค้า (ทวงยอดค้างทาง LINE/Push) — ยังไม่มีแจ้งทีมเมื่อเงินเข้า'],
                ['มีลูกค้าที่สินค้าใกล้หมด', 'ยังไม่มี — ต้องรู้ "ใกล้หมด" ก่อน (ติดข้อเดียวกับด้านบน)'],
                ['อนุมัติใบเสนอราคา', 'ยังไม่มี — จอใบเสนอราคาอ่านอย่างเดียว ยังไม่มีขั้นอนุมัติในระบบเรา'],
              ].map(([zort, ours]) => (
                <tr key={zort} className="border-b border-gray-100 last:border-0">
                  <td className="px-2 py-1.5 text-gray-800 align-top whitespace-nowrap">{zort}</td>
                  <td className="px-2 py-1.5 text-gray-600 leading-relaxed">{ours}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </ZortLookFold>
    </div>
  )
  if (!เหมือนZORT) return เนื้อเดิม

  /* 📐 โหมด ZORT (CEO ตัดสิน 30 พ.ย. 18:37 ข้อ ก): ผังตั้งค่าแจ้งเตือนของ ZORT ครบ (วัด DOM /Setting/Notification 30 พ.ย.)
     · ZORT ไม่มี API ตั้งค่านี้ ⇒ บันทึกกดไม่ได้ + ป้ายบอก · ช่องแจ้งเตือนจริงของร้านอยู่แท็บที่ 4 (เนื้อเดิมครบ ไม่ลบ · data-zone) */
  if (แท็บZORT === 'gucut') return (
    <div>
      <div className="px-[30px] pt-6"><แถบแท็บZORT แท็บ={แท็บZORT} ตั้ง={setแท็บZORT} /></div>
      {เนื้อเดิม}
    </div>
  )
  return (
    <div className="px-[24px] pt-[24px] pb-[46px] font-['Kanit','Boon',sans-serif]">
      <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mb-[28px]">ตั้งค่าการแจ้งเตือน</h1>
      {/* 1 ม.ค. c7 แถว 59 (ตาส้ม s2340): ZORT ไม่มีแท็บที่ 4 ⇒ จอหลักโหมด ZORT ไม่วาดแท็บ "+เรา" · ทางเข้าย้ายไปปุ่ม ⓘ ข้างปุ่มบันทึก (ฟังก์ชันคงเดิม) */}
      <แถบแท็บZORT แท็บ={แท็บZORT} ตั้ง={setแท็บZORT} มีแท็บเรา={false} />
      <div className="flex bg-white rounded-[6px] shadow-sm mt-[28px] min-h-[427px]">
        <div className="w-[200px] shrink-0 border-r border-[#e8ecf8] py-0">
          {ชนิดZORT.map((x, i) => (
            <button key={x} type="button" onClick={() => { setชนิด(i); setเลือกดู('ค่าเริ่มต้น (Admin)') }}
              className={`block w-full text-left h-[44px] px-[20px] text-[16px] ${i === ชนิด ? 'pl-[17px] text-[#4165ed] font-normal border-l-[3px] border-[#4165ed] bg-[#f4f6fe]' : 'text-[#868e96] font-light'}`}>{x}</button>
          ))}
        </div>
        {/* 📏 แผงขวาของ ZORT: หัวแถบเส้นคั่น · ตัวหนังสือ Boon · radio ห่าง 39 · ช่องเลือกห่างป้าย 17 (วัด DOM 30 พ.ย.) */}
        <div className="flex-1 text-[#3e3e3e] font-['Boon',sans-serif]">
          <h2 className="text-[14px] font-normal px-[30px] h-[40px] flex items-center border-b border-[#e8ecf8]">{ชนิดZORT[ชนิด]}</h2>
          <div key={ชนิด} className="pl-[30px] pt-[22px] pr-6 pb-6">{/* key = ชนิด: สลับชนิดแล้วค่าที่เลือกดู (radio/ช่องเลือก) ไม่ตามไป (ผู้ตรวจ 20:38) */}
          <p className="text-[16px] leading-[23px] mb-[8px]">กำหนดสิทธิ์การใช้งาน</p>
          {[['ทั้งหมด'], ['ตามสิทธิ์การใช้งาน', 'select'], ['กำหนดเอง'], ['ค่าเริ่มต้น (Admin)', 'on'], ['ปิดการแจ้งเตือน']].map(([ป้าย, แบบ]) => (
            <div key={ป้าย} className={แบบ === 'select' ? 'mb-[12px]' : 'mb-[16px]'}>
              <label className="flex items-center gap-[12px] text-[16px] font-medium leading-[23px]"><input type="radio" name="zort-noti-preview" checked={เลือกดู === ป้าย} onChange={() => setเลือกดู(ป้าย)} className="w-[13px] h-[13px]" />{ป้าย}</label>
              {แบบ === 'select' && <select aria-label="สิทธิ์ (ดูตัวอย่าง ไม่บันทึก)" className="ml-[25px] mt-[4px] h-[40px] w-[107px] border border-[#ced4da] rounded px-2 text-[14px] bg-[#eeeeee]"><option>Admin</option><option>พนักงาน</option><option>บัญชี</option></select>}
            </div>
          ))}
          <div className="flex items-center gap-3 mt-[33px]">
            <button type="button" disabled title="ZORT ไม่มี API ตั้งค่าการแจ้งเตือน — ยังไม่บันทึกเข้า ZORT" className="rounded-full w-[101px] h-[42px] text-[16px] text-white bg-[#4165ed] cursor-not-allowed">บันทึก</button>
            <span data-zone="ป้ายโหมดดูตัวอย่าง (CEO สั่งให้บอกว่ายังไม่บันทึกเข้า ZORT — อนุมัติโซน 20:26)" className="text-[12px] text-amber-800">โหมดดูตัวอย่าง ยังไม่บันทึกเข้า ZORT (ZORT ไม่มี API ตั้งค่านี้)</span>
            {/* ทางเข้าช่องแจ้งเตือนจริงของร้าน (Telegram · Web Push · LINE) ย้ายจากแท็บ "+เรา" มาเป็น ⓘ — กดแล้วเปิดแท็บเดิม (CEO อนุมัติโซน 18:37) */}
            <button type="button" data-zone="แท็บช่องแจ้งเตือนของร้าน (เสริมของ GUCUT)" onClick={() => setแท็บZORT('gucut')}
              title="ช่องแจ้งเตือนของร้าน (GUCUT) — Telegram · Web Push · LINE ของเราเอง ZORT ไม่มี" aria-label="ช่องแจ้งเตือนของร้าน (GUCUT) — Telegram · Web Push · LINE ของเราเอง ZORT ไม่มี"
              className="text-[14px] leading-[20px] text-[#337ab7] cursor-pointer">ⓘ</button>
          </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const ชนิดZORT = ['ยอดขายประจำวัน', 'ยอดขายประจำเดือน', 'สินค้าใกล้หมด', 'สินค้าหมดแล้ว', 'แจ้งการชำระเงิน', 'มีลูกค้าที่สินค้าใกล้หมด', 'อนุมัติใบเสนอราคา']
function แถบแท็บZORT({ แท็บ, ตั้ง, มีแท็บเรา = true }: { แท็บ: string; ตั้ง: (v: string) => void; มีแท็บเรา?: boolean }) {
  const ล = [['program', 'โปรแกรม'], ['email', 'อีเมล'], ['app', 'แอปพลิเคชันมือถือ']] as const
  return (
    <div className="flex items-end border-b border-[#dee2e6] text-[16px]">
      {ล.map(([id, ป้าย]) => (
        <button key={id} type="button" onClick={() => ตั้ง(id)}
          className={`h-[47px] px-[16px] ${แท็บ === id ? 'text-[#4165ed] border-b-2 border-[#4165ed]' : 'text-[#adb5bd] font-light'}`}>{ป้าย}</button>
      ))}
      {/* ช่องแจ้งเตือนจริงของร้าน (Telegram · Web Push · LINE) — ของเราเอง ZORT ไม่มี ⇒ data-zone (CEO อนุมัติ 18:37) */}
      {มีแท็บเรา && <button type="button" data-zone="แท็บช่องแจ้งเตือนของร้าน (เสริมของ GUCUT)" onClick={() => ตั้ง('gucut')}
        title="ช่องแจ้งเตือนของร้าน (GUCUT) — Telegram · Web Push · LINE ของเราเอง ZORT ไม่มี" aria-label="ช่องแจ้งเตือนของร้าน (GUCUT) — ของเราเอง ZORT ไม่มี"
        className={`ml-auto h-[47px] px-[16px] text-[14px] ${แท็บ === 'gucut' ? 'text-[#4165ed] border-b-2 border-[#4165ed]' : 'text-[#337ab7]'}`}>+เรา</button>}{/* 31 ธ.ค. c7 แถว 59 (ตาส้ม s2200): ป้ายยาวเกินภาพ ZORT ⇒ ย่อเหลือ "+เรา" ชื่อเต็มอยู่ใน title + aria-label (ไม่ลบแท็บ ไม่ซ่อน) */}
    </div>
  )
}
