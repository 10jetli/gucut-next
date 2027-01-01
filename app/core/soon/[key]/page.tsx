// หน้าที่เมนูมีแล้วแต่ยังไม่ได้ทำเนื้อหา
//
// เจ้าของร้านสั่ง "ทำเมนูให้ครบ · รายละเอียดจะใส่ทีหลัง" (2 ก.ย. 2569)
// ⚠️ **ห้ามเป็นหน้าเปล่า** — ต้องบอกสามอย่างเสมอ: ยังไม่มีเนื้อหา · จะทำอะไร · ตอนนี้ไปทำที่ไหน
//    หน้าเปล่าทำให้คนใช้นึกว่าระบบพัง แล้วเสียเวลากดซ้ำหรือโทรถาม
import Link from 'next/link'
import { SOON } from '@/lib/zort-menu'
import LedgerScreen from '@/components/zort/LedgerScreen'
import CodReportScreen from '@/components/zort/CodReportScreen'
import { ป๊อปอัปZORT } from '@/lib/zort-popups'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/* 🎯 สามจอที่ ZORT เป็นตารางว่างมีหัวคอลัมน์ (เปิดอ่านจอจริง 29 พ.ย. 2569 · จำนวน 0 รายการทั้งสาม)
   โหมดเหมือน ZORT วาดผังเดียวกัน · เหตุที่ทำไม่ได้ยังอยู่ครบ — กดปุ่มสร้างแล้วเห็นหน้าคำอธิบายเดิม (?why=1) */
const ตารางว่างแบบZORT: Record<string, { cols: string[]; createLabel: string; ว่าง: [string, string]; purpose: string }> = {
  'customer-group': { cols: ['ชื่อกลุ่มลูกค้า', 'ส่วนลดตั้งต้น'], createLabel: 'เพิ่มกลุ่มลูกค้า', ว่าง: ['เพิ่มกลุ่มลูกค้าได้ที่นี่', 'จัดกลุ่มลูกค้าให้ง่ายต่อการจัดการลูกค้า'], purpose: 'จัดกลุ่มลูกค้าเพื่อตั้งราคาหรือส่วนลดต่างกัน' },
  dealer: { cols: ['ชื่อ', 'เบอร์โทรศัพท์', 'อีเมล'], createLabel: 'เพิ่มตัวแทนใหม่', ว่าง: ['เพิ่มตัวแทนจำหน่ายใหม่ได้ที่นี่', 'เพื่อเก็บข้อมูลและจัดการคอมมิชชั่นตัวแทน'], purpose: 'ทะเบียนตัวแทนจำหน่าย' },
  'order-page': { cols: ['ชื่อ', 'ส่วนลดตั้งต้น'], createLabel: 'เพิ่มหน้าสั่งซื้อ', ว่าง: ['เพิ่ม หน้าสั่งซื้อได้ที่นี่', 'เพื่อสร้างหน้าสั่งซื้อ (E-catalog) ให้กับตัวแทน/ลูกค้า'], purpose: 'หน้าสั่งซื้อ (E-catalog) ให้ตัวแทนหรือลูกค้า' },
}

const กว้างZORT: Record<string, number[]> = { 'customer-group': [492, 506], dealer: [146, 418, 210], 'order-page': [242, 690] }
/* 📏 1 ม.ค. c18 ภาพ ZORT ล่าสุด s2200/z38 z39 (VH900): ZORT กลับไปใช้ความกว้างแบบ 30 พ.ย. — กลุ่มลูกค้า # x273 · หัว x332 / x824 ⇒ # 94 · 492 · 506 · ท้าย 88
   ตัวแทน # x266 · ติ๊ก x315–327 · หัว x449 / x595 / x1013 · ปุ่มคอลัมน์ x1223 ⇒ # 80 · ติ๊ก 22 · ว่าง 108 · 146 · 418 · 210 · ท้าย 196 (รวม 1180 เท่าเดิม) */

export default function SoonPage({ params, searchParams }: { params: { key: string }; searchParams?: { why?: string } }) {
  const info = SOON[params.key]
  const ว่าง = ตารางว่างแบบZORT[params.key]

  /* 💰 /Logistics/CODReport — หน้าตาอย่างเดียว ตารางว่าง (ท่านประธานอนุมัติ 21 ธ.ค. 2569 · ไม่ใช่เปิดบริการ COD) · เหตุเต็มยังอยู่ที่ ?why=1 */
  if (เหมือนZORT && info && params.key === 'cod-receive' && !searchParams?.why) {
    return <CodReportScreen title="สรุปยอดเก็บเงินปลายทาง" />
  }

  if (เหมือนZORT && info && ว่าง && !searchParams?.why) {
    return (
      <LedgerScreen
        title={info.title}
        /* ตำแหน่งคอลัมน์วัดจากภาพจอ ZORT (กว้าง 1440) */
        /* 📏 th ของ ZORT วัดตรงที่ 1440 (30 พ.ย. 2569): กลุ่มลูกค้า # 94·492·506·ท้าย 88 · ตัวแทน # 77·ว่าง 132·147·418·206·ท้าย 200 · หน้าสั่งซื้อ # 128·242·690(กลาง)·ท้าย 120 */
        cols={ว่าง.cols.map((label, i) => ({ label, กว้าง: (กว้างZORT[params.key] ?? [])[i], กลาง: params.key === 'order-page' && i === 1, เรียงได้: params.key === 'dealer' && i === 0 }))}
        คอลัมน์ท้ายว่าง={({ 'customer-group': 88, dealer: 196, 'order-page': 120 } as Record<string, number>)[params.key]}
        /* 📏 28 ธ.ค. t1 ภาพ z2812c/z38 กลุ่มลูกค้า (VH900): # x288–294 · หัวคอลัมน์ x360 / x643 ⇒ # 122 · 283 · 687 · ท้าย 88 */
        /* 📏 28 ธ.ค. t1 ภาพ z2812c/z39 (VH900): # x275 · ติ๊ก x334–346 · หัวคอลัมน์ x499/722/946 · ปุ่มคอลัมน์ x1169 ⇒ # 99 · ติ๊ก 22 · ว่าง 139 · 223/224/224 · ท้าย 249 */
        ช่องติ๊กหลังเลข={params.key === 'dealer' ? 22 : undefined}
        ช่องว่างหลังเลข={params.key === 'dealer' ? 108 : undefined}
        ติ๊กก่อนช่องว่าง={params.key === 'dealer'}
        ปุ่มคอลัมน์={params.key === 'dealer'}
        แถบจำนวน16ZORT={params.key === 'dealer'}
        ท้ายหน้าเว้นเพิ่ม={params.key === 'customer-group' || params.key === 'order-page' ? 14 : undefined}
        มีปุ่มส่งออกZORT={params.key === 'dealer'}
        /* ZORT /Contact/Agentlist: ปุ่มนำเข้า + ลิงก์ 'คอมมิชชั่น' ต่อท้ายบรรทัดสรุป (หน้าคอมมิชชั่นของเรามีแล้ว) */
        withImport={params.key === 'dealer' ? 'ปิด' : undefined}
        ลิงก์หัวจอ={params.key === 'dealer' ? [{ label: 'คอมมิชชั่น', href: '/core/commissions' }, { label: 'รูปแบบคอมมิชชั่น', href: '/core/commissions/templates' }] : undefined}
        กว้างเลขลำดับ={({ 'customer-group': 94, dealer: 80, 'order-page': 128 } as Record<string, number>)[params.key]}
        createLabel={ว่าง.createLabel}
        ป๊อปอัปสร้าง={ป๊อปอัปZORT[params.key]}
        ป๊อปอัปนำเข้า={params.key === 'dealer' ? ป๊อปอัปZORT['dealer-import'] : undefined}
        ว่างZORT={ว่าง.ว่าง}
        createHref={`/core/soon/${params.key}?why=1`}
        ไม่มีค้นหาขั้นสูง={params.key === 'customer-group' || params.key === 'order-page'}
        คำต่อหน้า={params.key === 'customer-group' ? 'จำนวนรายการต่อหน้า' : undefined}
        soonKey={params.key}
        sumLabel="จอ ZORT โชว์ 0 รายการ (ZORT ไม่เปิด API ให้นับเอง)"
        sumSeenAt="2026-11-29"
        sumสั้นZORT="0 รายการ"
        zortCols={{ วัดเมื่อ: '29 พ.ย. 2569', ชื่อ: ว่าง.cols }}
        purpose={ว่าง.purpose}
        meanwhile={info.meanwhile ?? 'ต้องดูที่ ZORT'}
      />
    )
  }

  return (
    <div className="p-4 md:p-6">
      <div className="max-w-[620px]">
        <h1 className="text-[26px] leading-tight font-semibold text-gray-900">
          {info?.title ?? 'หน้านี้ยังไม่มีเนื้อหา'}
        </h1>

        <div className="mt-4 bg-white border border-gray-200 rounded-md p-5">
          {/* 🔴 "ทำไม่ได้จริง" กับ "ยังไม่ได้ทำ" ต้องแยกป้ายให้ขาด
              ป้ายเดียวกัน = คนรอของที่ไม่มีวันมา และคนทำงานรอบหน้าไปลองซ้ำที่พิสูจน์แล้วว่าไม่มีทาง */}
          {/* 🔴 **สี่สถานะ ห้ามยุบ** — ยุบทีไรคนอ่านตัดสินใจผิดทุกที
              ① ทำแล้ว (เขียว) ② ทำไม่ได้จริง (แดง) ③ **ทำได้แต่รอคนตัดสิน (ฟ้า)** ④ ยังไม่ได้ทำ (เหลือง)
              ข้อ ③ เพิ่ม 14 ก.ย. 2569 เพราะ `shipping` ตกร่องระหว่างข้อ ② กับ ④:
              เส้นมีจริง (แดงคือโกหก) แต่กดแล้วรถมารับของจริง (เหลืองคือชวนให้คนมาทำต่อแบบไม่รู้ตัว) */}
          <span className={`inline-block text-[11.5px] font-semibold rounded px-2 py-0.5 ${
            info?.builtAt ? 'text-emerald-800 bg-emerald-100'
              : info?.impossible ? 'text-red-800 bg-red-100'
                : info?.awaitingDecision ? 'text-blue-800 bg-blue-100' : 'text-amber-800 bg-amber-100'
          }`}>
            {/* 🔴 **`impossibleScope: 'write'` = อ่านได้ แต่สร้าง/แก้ไม่ได้ — ป้ายต้องไม่พูดเหมาว่า "ทำไม่ได้"**
                   (เจอ 15 ก.ย. 2569 ตอนไล่ตรวจคู่ของ check-inherited)
                   คีย์ product-variant ติดธงนี้ และ **อ่านได้จริง** — จอ /core/variants ดึงข้อมูลสดจาก ZORT อยู่
                   แต่หน้านี้ขึ้นป้ายแดงว่า "ทำไม่ได้" เฉย ๆ ⇒ ขัดกับของที่ใช้งานอยู่จริงในระบบเดียวกัน
                   ⚠️ LedgerScreen อ่าน impossibleScope ถูกมาตั้งแต่แรก แต่หน้านี้ไม่ได้อ่าน
                      — บทเรียนซ้ำ: **บทเรียนที่แก้ไว้ทางหนึ่ง ไม่เดินไปหาพี่น้องของมันเอง** */}
            {info?.builtAt ? 'ทำเสร็จแล้ว — หน้านี้เลิกใช้'
              : info?.impossible
                ? (info.impossibleScope === 'write' ? 'สร้าง/แก้ไม่ได้ — แต่อ่านได้' : 'ทำไม่ได้ — ไม่ใช่ยังไม่ได้ทำ')
                : info?.awaitingDecision ? 'ทำได้ แต่รอท่านประธานตัดสิน — ไม่ใช่ทำไม่ทัน' : 'ยังไม่ได้ทำ'}
          </span>

          {/* ทำเสร็จแล้วต้องพาไปให้ถึง ไม่ใช่แค่บอกว่าเสร็จ — คนมาถึงหน้านี้เพราะกดลิงก์เก่า */}
          {info?.builtAt && (
            <p className="text-[14px] text-gray-800 mt-3 leading-relaxed">
              หน้านี้ทำเสร็จแล้ว ย้ายไปอยู่ที่{' '}
              <Link href={info.builtAt} className="text-blue-600 underline font-semibold">{info.builtAt}</Link>
              {' '}— ถ้ามาถึงหน้านี้แปลว่ายังมีลิงก์เก่าค้างอยู่ที่ไหนสักแห่ง ช่วยแจ้งด้วย
            </p>
          )}

          {info ? (
            <>
              <p className="text-[14px] text-gray-800 mt-3 leading-relaxed">{info.what}</p>
              {/* 🔴 **ประโยค "ต้อง Export Excel" เคยผูกตายตัวไว้กับ `impossible` — ผิด 16 จาก 19 หน้า**
                     (เจอ 14 ก.ย. 2569 ตอนจะติดป้ายปุ่มกลุ่มสินค้าชุด)
                     คีย์ที่มี impossible มี 19 อัน แต่ส่วนใหญ่ **ไม่มีข้อมูลอะไรให้ export**
                     (ล้างข้อมูลทั้งระบบ · เพิ่มสิทธิ์ · ตั้งค่าเอกสาร · วิธีชำระเงิน · Lead Time …)
                     ⇒ จอสั่งงานด่วนที่ไม่มีอยู่จริงให้คนไปทำ และสั่งเหมือนกันหมดทุกหน้า
                     ⇒ ตอนนี้แยกเป็นช่อง `exportByHand` ที่ต้องเขียนว่า **มีอะไรค้างอยู่เท่าไหร่**
                        ไม่มีของค้าง = ไม่มีประโยคนี้ */}
              {info.impossible && (
                <p className="text-[12.5px] text-red-900 bg-red-50 border border-red-200 rounded-md px-3 py-2.5 mt-3 leading-relaxed">
                  <b>{info.impossibleScope === 'write' ? 'สร้าง/แก้ไม่ได้เพราะ:' : 'ทำไม่ได้เพราะ:'}</b> {info.impossible}
                </p>
              )}

              {/* 🔴 **คำเตือนของค้างต้องไม่ผูกกับธง `impossible`** (แก้ 15 ก.ย. 2569)
                  เดิมวางไว้ในกล่องแดง ⇒ พอถอด `impossible` ของคีย์ `files` ออก
                  (เพราะ ZORT มีเส้นอ่านไฟล์แนบจริง) **คำเตือนเรื่องสลิป 376 ใบหายไปด้วยเงียบ ๆ**
                  ⇒ "ทำได้แล้ว" กับ "ยังต้องเซฟด้วยมือ" เป็นคนละคำถาม ห้ามผูกกัน
                     ของที่ยังต่อท่อไม่เสร็จก็ยังต้องเซฟมือก่อนปิดบัญชีอยู่ดี
                  ⚠️ นี่คือบั๊กตระกูลเดียวกับที่ใบนี้เกิดมาแก้ — และผมเพิ่งสร้างมันเองเมื่อกี้ */}
              {info.exportByHand && (
                <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3 py-2.5 mt-3 leading-relaxed">
                  📤 <b>มีของค้างอยู่ใน ZORT: {info.exportByHand}</b>
                  {' '}⇒ ต้อง <b>กด Export Excel ด้วยมือก่อนวันปิดบัญชี ZORT</b> ทำหลังปิดไม่ได้อีก
                </p>
              )}
              {info.awaitingDecision && (
                <p className="text-[12.5px] text-blue-900 bg-blue-50 border border-blue-200 rounded-md px-3 py-2.5 mt-3 leading-relaxed">
                  <b>รอการตัดสิน:</b> {info.awaitingDecision}
                  <br />
                  ⇒ อันนี้ <b>ไม่ต้องไปหาทางทำเพิ่ม</b> — ของพร้อมแล้ว ติดที่ต้องมีคนตัดสินใจ
                </p>
              )}
              {info.meanwhile && (
                <p className="text-[12.5px] text-gray-600 mt-3 leading-relaxed">
                  <b>ระหว่างนี้:</b> {info.meanwhile}
                </p>
              )}
            </>
          ) : (
            <p className="text-[14px] text-gray-700 mt-3 leading-relaxed">
              เมนูนี้มีไว้ให้เห็นภาพว่าระบบจะมีอะไรบ้าง แต่ยังไม่ได้ทำเนื้อหาข้างใน
            </p>
          )}

          <p className="text-[12.5px] text-gray-400 mt-4 leading-relaxed">
            เมนูถูกทำให้ครบตาม ZORT ก่อน เนื้อหาจะทยอยใส่ทีหลัง —
            หน้าที่ใช้ได้จริงแล้วจะไม่มีป้าย &quot;ยังไม่ได้ทำ&quot; และในแถบเมนูจะไม่จาง
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/"
            className="text-[12.5px] font-semibold text-white rounded-full px-5 py-2"
            style={{ background: '#4165ed' }}
          >
            กลับหน้าภาพรวม
          </Link>
          <Link
            href="/core"
            className="text-[12.5px] font-medium text-gray-600 bg-white border border-gray-300 rounded-full px-5 py-2 hover:bg-gray-50"
          >
            ดูความคืบหน้าโครงการแก่น
          </Link>
        </div>
      </div>
    </div>
  )
}
