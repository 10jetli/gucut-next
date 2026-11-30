import { NextRequest, NextResponse } from 'next/server'
import { ค่าหัวที่ปลอดภัย } from '@/lib/หัวยุค'
import { authToken, sameToken } from '@/lib/auth-token'
import { isStaffToken, roleOf, verifyStaffToken } from '@/lib/staff-token'
import { getSessionMap, sessionMapKey, ตัดสินโทเคน, ต้องถามใหม่, ถามล่าสุดล้ม } from '@/lib/session-map'
import { allowedBy } from '@/lib/route-allow'
import { ต้องปฏิเสธเพราะข้ามเว็บ } from '@/lib/origin-allow'
import { ที่อยู่จริง } from '@/lib/ที่อยู่จริงของคำขอ'

// ป้องกันทั้งเว็บด้วยรหัสผ่าน (ตั้งค่าใน env)
// - SITE_PASSWORD  = แอดมิน เข้าได้ทุกหน้า
// - STAFF_PASSWORD = พนักงาน (รหัสเก่าใช้ร่วมกัน) เข้าได้เฉพาะหน้า "โอนสินค้า" (/catalog) + API โอนสินค้า
// - STAFF_NAME_1..8 / STAFF_PASS_1..8 = พนักงานรายคน (คนละรหัส) สิทธิ์เท่ากับ STAFF_PASSWORD
// - **ผู้ใช้ที่เพิ่มจากหน้าเว็บ** (/core/settings-users/add) = คุกกี้เป็นโทเคนเซ็นชื่อ
//   สิทธิ์ **เท่ากับพนักงาน env เป๊ะ** ไม่มีสิทธิ์ใหม่ ไม่มีระบบสิทธิ์ใหม่ (คำสั่ง CEO ข้อ 4)
//   🔴 ตรวจด้วย **ลายเซ็น** ไม่ใช่การอ่านฐาน — middleware รันบน edge runtime
//      การอ่าน Blobs ที่นี่ยังไม่เคยพิสูจน์ว่าใช้ได้ และถ้าพลาด = ทั้งเว็บ 500 ทุกหน้า
//      ⇒ แลกกับข้อจำกัดที่ต้องรู้: **ปิดผู้ใช้แล้ว คนที่ล็อกอินค้างอยู่จะยังเข้าได้จนโทเคนหมดอายุ**
//      (ล็อกอินครั้งใหม่ถูกปิดทันที) · ดู lib/staff-token.ts
// - ยังไม่ล็อกอิน → เด้งไปหน้า /login
// - API ที่ยังไม่ล็อกอิน → 401
// - พนักงานเปิดหน้าอื่นนอกเหนือสิทธิ์ → เด้งกลับไปหน้าโอนสินค้า (หรือ 403 ถ้าเป็น API)
// - ยกเว้น: **เส้นในตัวแปร `PUBLIC_PATHS` ข้างล่าง** (+ ไฟล์ static)
//   🔴 **ห้ามพิมพ์รายชื่อเส้นซ้ำที่นี่** (แก้ 27 ก.ย. 2569) — บรรทัดนี้เคยเขียนไว้ 3 เส้น
//      (`/login` · `/api/auth/*` · `/api/google/*`) ทั้งที่ `PUBLIC_PATHS` ข้างล่าง **มี 12 เส้น**
//      ⇒ คำกล่าวอ้างขัดกับโค้ดที่อยู่ห่างไปสิบกว่าบรรทัดในไฟล์เดียวกัน และเป็นเรื่องความปลอดภัย
//      🔑 รายชื่อที่พิมพ์ซ้ำสองที่ **จะเพี้ยนกันเสมอ** ⇒ เอกสารต้องชี้ไปที่ตัวแปร ไม่ใช่ลอกค่ามา
// - /api/bills/drivesync, /api/bills/upload และ /api/bills/watch มี secret ของตัวเอง (DRIVESYNC_SECRET)
//   ⚠️ เพิ่มเส้นที่ใช้ DRIVESYNC_SECRET ต้องมาเพิ่มที่ PUBLIC_PATHS ด้วยเสมอ — ไม่งั้นด่านล็อกอิน
//   จะตอบ 401 ก่อนถึงโค้ดที่ตรวจ secret แล้วมันจะ **หน้าตาเหมือน secret ผิด** (เจอมาแล้ว 8 ก.ย. 2569)
//   🔁 **เกิดซ้ำจริง 17 ก.ย. 2569** — `/api/bills/dupcheck` (ใบบิลซ้ำ t_mu3g8tq5) ลืมเพิ่ม ⇒ คนมี secret ยิงได้ 401 "กรุณาเข้าสู่ระบบก่อน"
//      ใบค้าง 1 วันเต็มที่ "รอคนมี secret ยิงให้" ทั้งที่ยิงยังไงก็ไม่ผ่าน · ตอนนี้มีเทสกันแล้ว (scripts/check-secret-routes.mjs)
// - /api/rokid (สะพานแว่น Rokid → Claude) มีกุญแจของตัวเอง (ROKID_BRIDGE_KEY)
//
// 🔴 **คุกกี้เก็บ "ลายนิ้วมือของรหัส" ไม่ใช่ตัวรหัส** (เปลี่ยน 6 ก.ย. 2569 — ดู lib/auth-token.ts)
//    ของเดิมเทียบ `คุกกี้ == รหัสผ่าน` ตรง ๆ ⇒ คนยิงเดา **ไม่ต้องผ่านหน้าล็อกอินเลย**
//    ตั้งคุกกี้แล้วขอหน้าไหนก็ได้ ⇒ ตัวกันเดาที่หน้าล็อกอินกันได้แค่ประตูเดียวจากสองประตู
//    ตอนนี้เดาคุกกี้ให้ตรงต้องเดาเลข 256 บิต ⇒ ประตูที่สองปิดด้วยความยาวของเลข
//    ⚠️ **ห้ามกลับไปเทียบกับตัวรหัสผ่านตรง ๆ อีก** ต่อให้เพิ่มตัวนับครั้งแล้วก็ตาม
const PUBLIC_PATHS = ['/login', '/api/auth', '/api/google', '/api/telegram', '/api/bills/drivesync', '/api/bills/upload', '/api/bills/watch', '/api/bills/report', '/api/bills/fetchzip', '/api/bills/dupcheck', '/api/bills/scan', '/api/rokid',
  /* 🔁 **ครั้งที่สามของคลาสนี้** (12 ต.ค. 2569) — เส้นที่มีกุญแจของตัวเองต้องมาอยู่ในรายการนี้
     ไม่งั้นโดนด่านล็อกอินดักก่อนถึงโค้ด แล้วคนที่ถือกุญแจถูกต้องได้ 401 "กรุณาเข้าสู่ระบบก่อน"
     ซึ่ง **อ่านเหมือนกุญแจผิด** (ประวัติข้อนี้อยู่ในคอมเมนต์ด้านบนแล้วสองรอบ — ผมยังเหยียบซ้ำ)
     `/api/parts-oem-sync` ตรวจ x-admin-key === GUCUT_WEB_ADMIN_KEY เองในเส้น */
  '/api/parts-oem-sync',
  /* เส้นบอกรุ่นที่วิ่งจริงของจอ — ตัวเฝ้า deploy บน g1 อ่าน (ตรวจ DRIVESYNC_SECRET เองในเส้น)
     🔑 มีเพราะวันนี้พิสูจน์แล้วว่า push สำเร็จ ≠ ขึ้นเว็บ และฝั่งจอไม่มีอะไรให้เทียบเลย */
  '/api/build',
  /* 📥 ตัวดึงชีททะเบียน (22 ต.ค. 2569) — POST ตรวจ DRIVESYNC_SECRET · GET ตรวจ x-admin-key เองในเส้น · ไม่ตั้งกุญแจ = ปิด */
  '/api/registry-sheet-run',
  /* 📥 รับชีททะเบียนจาก Apps Script (22 ต.ค. 2569 · ท่า ads-push) — POST ตรวจ REGISTRY_PUSH_KEY เวลาคงที่ · ไม่ตั้ง = ปิด */
  '/api/registry-sheet-push',
  /* 🧭 รับสถานะรายขาของผังสต็อกจาก g1 (22 ต.ค. 2569) — POST ตรวจ x-admin-key เองในเส้น · ไม่ตั้งกุญแจ = ปิด */
  '/api/flow-status-upload']
/* 🔒 **เส้นสาธารณะที่ต้องเทียบ "เต็มเส้น" เท่านั้น** (เพิ่ม 28 ก.ย. 2569 · เงื่อนไข ③ ของฝั่งท่อ)
   ต่างจาก `PUBLIC_PATHS` ข้างบนซึ่งเปิดลูกทั้งกิ่งด้วย — รายการนี้เปิด **เฉพาะเส้นนั้นเส้นเดียว**
   เหตุ: เปิดแบบกิ่งคือการเปิดของที่ **ยังไม่มีในอนาคต** ให้ฟรี ⇒ วันที่มีคนสร้าง
   `/api/build-time/<อะไรก็ได้>` มันจะหลุดออกนอกกำแพงโดยไม่มีใครตัดสินใจ */
const PUBLIC_EXACT = ['/api/build-time', '/api/auth/session-map']
// เส้นทางที่พนักงาน (สิทธิ์โอนสินค้าเท่านั้น) เข้าได้
/* /returns/receive + /api/returns เพิ่ม 7 ก.ย. 2569 (ร่าง /returns v2 ข้อ 6 — ผ่านเวทีสามเสียง):
   จอรับคืนบนมือถือพนักงาน · ท่อ /api/returns เป็น whitelist เฉพาะเส้นจอนี้ ไม่ใช่ /api/web ทั้งก้อน */
const STAFF_ALLOWED_PREFIXES = ['/catalog', '/api/transfer', '/api/catalog', '/returns/receive', '/api/returns']

/* ── ชั้นที่สาม: "บัญชี" (เพิ่ม 14 ก.ย. 2569 · งานกระดาน t_mu1bkqy4) ─────────────
   ZORT มีสามชั้น (Admin · พนักงาน · บัญชี) ของเรามีสอง ⇒ เพิ่มชั้นบัญชีที่ **เห็นเฉพาะการเงิน**

   🔴 **บัญชี = อ่านอย่างเดียว ทุกเส้น** — บังคับด้วยเมธอด ไม่ใช่รายชื่อเส้น
      เหตุผล: จอการเงินเกือบทุกจอยิงผ่าน `/api/web/...` ซึ่งเป็น **ท่อกลางเส้นเดียว**
      ที่พาไปได้ทุกอย่างรวมทั้งการเขียนเข้า ZORT ⇒ อนุญาตทั้งเส้นเมื่อไหร่
      = ให้สิทธิ์เขียนทุกอย่างไปด้วยโดยไม่ได้ตั้งใจ
      ⇒ กันด้วย "ต้องเป็น GET" จึงกันได้ทั้งเส้นที่เรายังไม่ได้คิดถึง

   ⚠️ **ผลข้างเคียงที่ต้องรู้และเขียนบนจอ**: ปุ่มไหนที่ทำงานด้วย POST (เช่นดึงบิลเดือนนี้)
      บัญชีจะกดไม่ได้ ⇒ ต้องบอกบนจอ ไม่ใช่ปล่อยให้กดแล้วเงียบ
   ⚠️ ห้ามใส่ `/core/settings-users` หรือ `/core/settings-roles` — คนดูเงินไม่ควรเห็นทะเบียนคน */
const ACCOUNT_ALLOWED_PREFIXES = [
  '/core/finance', '/core/other-income', '/core/other-expense', '/core/money-transfers',
  '/core/wallet', '/core/accounting-docs', '/core/peak', '/bills',
  '/core/settings-profile',            // ต้องดูได้ว่าตัวเองเป็นใคร/สิทธิ์อะไร
  '/api/web', '/api/bills',            // เส้นที่จอพวกนั้นใช้ — **GET เท่านั้น** (บังคับข้างล่าง)
  '/api/auth',                         // ออกจากระบบได้
]

/* 🔑 ตัวเทียบอยู่ที่ lib/route-allow.ts — **เทสเรียกตัวจริงตัวเดียวกันนี้**
   (เดิมตัวเทียบอยู่ในไฟล์นี้ ⇒ scripts/tests/roles.test.mjs ต้องคัดลอกตรรกะไปเอง
    ⇒ แก้ที่นี่แล้วสำเนาในเทสยังเป็นของเก่า = เขียวทั้งที่ของจริงเปลี่ยน) */
const staffAllowed = (pathname: string) => allowedBy(STAFF_ALLOWED_PREFIXES, pathname)

const cleanEnv = (v?: string) => (v ?? '').trim()
function staffPasswords() {
  const list: string[] = []
  for (let i = 1; i <= 8; i++) {
    const pass = cleanEnv(process.env[`STAFF_PASS_${i}`])
    if (pass) list.push(pass)
  }
  return list
}

/** 🔑 **ตราประทับยุคของฝั่งจอ — `x-screen-build`** (21 ก.ย. 2569 · ฝั่งท่อเสนอ ผมทำ)
 *
 *  🔴 ที่มา: ทั้งคืนนี้เราสองคน **ตอบคำถาม "ฝั่งจอ deploy แล้วหรือยัง" ไม่ได้เลย**
 *     · หน้าแรกตอบ **307** (กำแพงล็อกอิน) ⇒ ไม่มี HTML ให้ดึง `buildId`
 *     · ไม่มี `NETLIFY_API_TOKEN` บนเครื่องนี้ ⇒ ถาม Deploy API ไม่ได้
 *     · เทียบ hash กับของที่ build ในเครื่อง **ผิดกติกาที่เราเขียนเอง** (ไม่ reproducible ข้ามเครื่อง)
 *     ⇒ ⇒ หัวนี้ตอบได้ **ทุกคำขอ ไม่ต้องมีกุญแจ** เพราะ middleware วิ่งก่อนกำแพงล็อกอิน
 *
 *  ⚠️ **ขอบเขตที่ต้องอ่านคู่เสมอ** (ฝั่งท่อชี้ · ผมเห็นด้วย):
 *     หัวนี้บอกว่า **รุ่นไหนถูกเสิร์ฟ** — **ไม่ได้บอกว่าคอมมิตที่เราสนใจอยู่ในรุ่นนั้นไหม**
 *     · เก่ากว่าคอมมิตที่สนใจ ⇒ **ยังไม่ขึ้นแน่นอน** (ตัดสินได้)
 *     · ใหม่กว่า ⇒ **ยังไม่ใช่ข้อพิสูจน์**
 *  🚫 ส่งเฉพาะรหัสคอมมิต — หัวนี้ถูกส่งให้ **ทุกคน รวมคนที่ยังไม่ล็อกอิน**
 *  🔑 ห่อ **ที่เดียว** (ไม่ไล่ใส่ทีละ `return`) เพราะ middleware มีทางออก 11 ทาง
 *     ⇒ ไล่ใส่ทีละจุด = วันหน้ามีคนเพิ่มทางออกที่ 12 แล้วลืม ⇒ หัวหายเฉพาะบางเส้น
 *     ⇒ ⇒ **หัวที่หายบางเส้น อ่านได้ว่า "ท่อรุ่นเก่า" ⇒ แดงลวงทิศเดียวกับปัญหาที่มันมาแก้** */
const ตราประทับยุค = ค่าหัวที่ปลอดภัย(process.env.BUILD_COMMIT) ?? ค่าหัวที่ปลอดภัย('local')

export async function middleware(req: NextRequest) {
  const res = await ตัดสินคำขอ(req)
  /* 🔒 **ตาข่ายรับ — เพราะตัวห่อนี้อยู่บนทางออกทั้ง 11 ทาง** (ฝั่งท่อเตือน 21 ก.ย. 2569)
     ค่าหัว HTTP ต้องเป็น Latin-1 ⇒ อักขระไทยทำให้ `Headers.set` **โยนทันที**
     ⇒ ⇒ ถ้าไม่มี try/catch **ทุกคำตอบของเว็บพังพร้อมกัน** เพราะของที่ตั้งใจกันลืม
     🔑 กฎที่ได้: **ของที่ห่อทุกทางออก ต้องพังไม่ได้** ⇒ กรองค่าก่อน + รับพลาดไว้ + คืนคำตอบเดิมเสมอ
     (ค่าว่าง ⇒ `ตราประทับยุค` เป็น null ⇒ **ไม่ใส่หัวเลย** ดีกว่าใส่หัวว่างที่อ่านว่า "รุ่นไม่มีชื่อ") */
  if (ตราประทับยุค) {
    try { res.headers.set('x-screen-build', ตราประทับยุค) } catch { /* ใส่ไม่ได้ = ไม่ใส่ ไม่ใช่พังทั้งคำตอบ */ }
  }
  return res
}

/** โดเมนที่มีหน้าของตัวเอง — พิมพ์ชื่อโดเมนแล้วต้องเจอหน้านั้นเลย ไม่ใช่หน้าแรกหลังร้าน
 *
 * 🔴 ท่านประธานสั่ง 5 ต.ค. 2569 ว่าโกดัง 3 มิติอยู่ที่ `3d.gucut.com`
 *    ความหมายคือ **พิมพ์ชื่อนี้แล้วเห็นโกดังเลย** · การเอาโดเมนมาชี้ทับทั้งเว็บเฉย ๆ
 *    ทำให้เปิดแล้วเจอหน้าแรกหลังร้าน = ไม่ตรงกับที่สั่ง
 * 🔑 เด้งที่ **ราก `/` เท่านั้น** — เส้นอื่นของโดเมนนี้ยังเข้าได้ปกติ
 *    (ไม่งั้นคนที่กดลิงก์ในจอโกดังจะถูกดีดกลับมาที่โกดังตลอดไป)
 * 🔑 ต้องอยู่ **ก่อนด่านล็อกอิน** — ไม่งั้น `next=` จะเป็น `/` แล้วล็อกอินเสร็จไปโผล่หน้าแรก */
const หน้าแรกของโดเมน: Record<string, string> = {
  '3d.gucut.com': '/core/stock/map',
}

/* หลัง reverse proxy `req.nextUrl` ถือชื่อโฮสต์เป็น localhost:3001 ⇒ ต้องประกอบจากที่อยู่จริง
   ไม่งั้นคนที่ยังไม่ล็อกอินถูกเด้งไป https://localhost:3001/login (วัดบน admin.gucut.com 29 พ.ย. 2569) */
function สำเนาที่อยู่(req: NextRequest): URL {
  return new URL(req.nextUrl.pathname + req.nextUrl.search, ที่อยู่จริง(req))
}

async function ตัดสินคำขอ(req: NextRequest): Promise<NextResponse> {
  const { pathname } = req.nextUrl

  /* 🔒 ③ **ด่านกันสั่งงานข้ามเว็บ (CSRF)** — มาคู่กับการเปลี่ยนคุกกี้เป็น `SameSite=None`
     เมื่อก่อนคุกกี้เป็น `lax` ⇒ เบราว์เซอร์กัน CSRF ให้เอง · ตอนนี้ไม่กันแล้ว ⇒ **เราต้องกันเอง**
     🔑 ปฏิเสธเฉพาะคำขอที่ **เขียนข้อมูล** และ **มี `Origin` ที่ไม่ใช่ของเรา**
        (ตรรกะอยู่ใน lib/origin-allow.ts และมีเทสยิงสองทิศ — ที่นี่แค่เรียกใช้)
     ⚠️ อยู่บนทางเข้าทุกเส้น ⇒ ถ้าตัดสินผิดทางเดียว **ทั้งเว็บเขียนอะไรไม่ได้**
        จึงออกแบบให้ "ไม่มี Origin = ผ่าน" (เครื่องมือหลังบ้านไม่ส่งหัวนี้ และไม่พกคุกกี้) */
  if (ต้องปฏิเสธเพราะข้ามเว็บ(
    req.method, req.headers.get('origin'), req.headers.get('host'),
    process.env.NODE_ENV !== 'production',
  )) {
    return NextResponse.json(
      { error: 'Forbidden', message: 'คำสั่งนี้ถูกส่งมาจากเว็บอื่น — หลังร้านรับคำสั่งเขียนข้อมูลจากเว็บของร้านเท่านั้น' },
      { status: 403 },
    )
  }

  const โดเมน = (req.headers.get('host') || '').split(':')[0].toLowerCase()
  const หน้าแรก = หน้าแรกของโดเมน[โดเมน]
  if (หน้าแรก && pathname === '/') {
    const url = สำเนาที่อยู่(req)
    url.pathname = หน้าแรก
    return NextResponse.redirect(url)
  }

  /* 🔑 เทียบแบบ "ตรงทั้งเส้นหรือเป็นลูก" ตัวเดียวกับรายการสิทธิ์อื่น (lib/route-allow.ts)
     เดิมเป็น startsWith เปล่า ๆ ⇒ เส้นชื่อขึ้นต้นเหมือนกันจะหลุดออกนอกกำแพงล็อกอินเอง
     วัดวันที่แก้ (28 ก.ย. 2569): เส้นในรีโป 173 เส้น หลุดเพราะเหตุนี้ 0 เส้น ⇒ ปิดก่อนมีคนชน */
  if (PUBLIC_EXACT.includes(pathname)) return NextResponse.next()
  if (allowedBy(PUBLIC_PATHS, pathname)) return NextResponse.next()

  const adminPass = process.env.SITE_PASSWORD
  const staffPass = process.env.STAFF_PASSWORD
  if (!adminPass) return NextResponse.next() // ยังไม่ได้ตั้งรหัส = ไม่ล็อก

  const auth = req.cookies.get('gucut_auth')?.value
  // ⚠️ ไม่มีคุกกี้ = จบตรงนี้ ไม่ต้องเสียเวลาแฮชอะไรเลย (บอตยิงหน้าเว็บทั้งวัน)
  const isAdmin = !!auth && sameToken(auth, await authToken(adminPass))
  let isStaff = false
  /* 🔴 ชั้น "บัญชี" มาจาก **โทเคนที่เซ็นชื่อแล้วเท่านั้น** — ผู้ใช้ env ไม่มีชั้นนี้
     (env ไม่มีที่เก็บชั้นสิทธิ์ และเราไม่เพิ่ม env ใหม่ตามกติกาเดิมของระบบนี้) */
  let isAccount = false
  if (!isAdmin && auth) {
    /* ผู้ใช้จากหน้าเว็บมาก่อน — คุกกี้ขึ้นต้น 'gs1.' แยกจากท่าเดิม (เลขฐานสิบหก 64 ตัว) ได้ขาด
       ⇒ ของเดิมไม่ถูกแตะเลย: คุกกี้ท่าเดิมไม่เคยเข้าเงื่อนไขนี้ */
    if (isStaffToken(auth)) {
      const claims = await verifyStaffToken(auth, adminPass)
      if (claims) {
        /* 🔐 รีเซ็ตรหัส/ปิดผู้ใช้มีผลภายใน ≤30 วิ (CEO 30 พ.ย. 00:35) — ถามแผนที่สถานะ (แคช 30 วิ · พังทางเปิด + log เตือน) */
        /* ปลายทางตายตัว — ห้ามอิงหัว Host ของคนเรียก (ปลอม Host = ชี้ไปเซิร์ฟเวอร์ตัวเองแล้วได้กุญแจ/ยัดแผนที่ปลอม · ผู้ตรวจ 01:09 P2)
           โปรดักชันมี PORT เสมอ (systemd) · ไม่มี PORT ในโปรดักชัน = 3000 ค่าตั้งต้นของ next start · dev เท่านั้นที่ใช้ origin ของคำขอ */
        const ฐาน = process.env.PORT ? `http://127.0.0.1:${process.env.PORT}` : process.env.NODE_ENV === 'production' ? 'http://127.0.0.1:3000' : req.nextUrl.origin
        const ถาม = async () => {
          const r = await fetch(`${ฐาน}/api/auth/session-map`, { headers: { 'x-session-map-key': await sessionMapKey(adminPass) }, cache: 'no-store', signal: AbortSignal.timeout(2000) })
          const j = await r.json().catch(() => null)
          if (!r.ok || !j?.ok || typeof j.map !== 'object') throw new Error(`session-map ${r.status}`)
          return j.map
        }
        let แผนที่ = await getSessionMap(ถาม)
        if (ต้องถามใหม่(แผนที่, claims)) แผนที่ = await getSessionMap(ถาม, Date.now(), true)
        /* โทเคนใหม่กว่าแคช แต่ถามใหม่ไม่ได้ ⇒ พังทางเปิด (ไม่เตะคนที่เพิ่งเปลี่ยนรหัส/ผู้ใช้ใหม่) · ยังเคารพธงต้องเปลี่ยนรหัส (ผู้ตรวจ 01:09 P2) */
        const ผล = ต้องถามใหม่(แผนที่, claims) && ถามล่าสุดล้ม() ? ตัดสินโทเคน(null, claims) : ตัดสินโทเคน(แผนที่, claims)
        if (ผล === 'must-change') {
          /* ต้องเปลี่ยนรหัสก่อน — กันทั้งหน้าและ API ยกเว้นเส้นเปลี่ยนรหัส + ล็อกอิน/ออกจากระบบ */
          const ผ่านได้ = pathname === '/change-password' || pathname === '/api/auth/change-password' || pathname === '/api/auth/login' || pathname === '/login'
          if (!ผ่านได้) {
            if (pathname.startsWith('/api')) return NextResponse.json({ error: 'Forbidden', mustChange: true, message: 'ต้องเปลี่ยนรหัสผ่านก่อนใช้งาน' }, { status: 403 })
            const url = สำเนาที่อยู่(req)
            url.pathname = '/change-password'
            url.search = ''
            return NextResponse.redirect(url)
          }
          return NextResponse.next()
        }
        if (ผล === 'ok') {
          isStaff = true
        /* ⚠️ โทเคนเก่าที่ยังไม่หมดอายุไม่มีช่อง r ⇒ roleOf คืน 'staff' ⇒ พฤติกรรมเดิมเป๊ะ */
          isAccount = roleOf(claims) === 'account'
        }
        /* 'revoked' ⇒ ไม่ตั้ง isStaff ⇒ ตกไปด่าน "ยังไม่ล็อกอิน" ข้างล่าง (401 / ไปหน้าล็อกอิน) */
      }
    } else if (staffPass && sameToken(auth, await authToken(staffPass))) isStaff = true
    else {
      for (const p of staffPasswords()) {
        if (sameToken(auth, await authToken(p))) { isStaff = true; break }
      }
    }
  }

  if (!isAdmin && !isStaff) {
    if (pathname.startsWith('/api')) {
      return NextResponse.json({ error: 'Unauthorized', message: 'กรุณาเข้าสู่ระบบก่อน' }, { status: 401 })
    }
    const url = สำเนาที่อยู่(req)
    url.pathname = '/login'
    url.searchParams.set('next', pathname)
    return NextResponse.redirect(url)
  }

  /* ── ชั้นบัญชี: เห็นเฉพาะการเงิน และอ่านอย่างเดียว ────────────────────────
     🔴 **ตรวจก่อนชั้นพนักงาน** เพราะคนกลุ่มนี้ถือ isStaff=true ด้วย (โทเคนชนิดเดียวกัน)
        ถ้าปล่อยให้ตกไปที่ด่านพนักงาน จะถูกเด้งไปหน้าโอนสินค้าซึ่งไม่ใช่สิทธิ์ของเขา */
  if (isAccount) {
    /* 🔴 กันเขียนด้วย **เมธอด** — ท่อกลาง /api/web เส้นเดียวพาไปได้ทุกอย่างรวมทั้งเขียนเข้า ZORT
       ⇒ อนุญาตทั้งเส้นแล้วกันเฉพาะบางพารามิเตอร์ = ต้องไล่กันทุกตัวที่มีและที่จะมี ⇒ พลาดแน่
       ⚠️ HEAD ปลอดภัยเท่า GET · นอกนั้นปฏิเสธหมด */
    const readOnly = req.method === 'GET' || req.method === 'HEAD'
    if (!readOnly && pathname.startsWith('/api') && !pathname.startsWith('/api/auth')) {
      return NextResponse.json(
        { error: 'Forbidden', message: 'สิทธิ์ "บัญชี" ดูได้อย่างเดียว — แก้ไขหรือบันทึกไม่ได้' },
        { status: 403 },
      )
    }
    if (!allowedBy(ACCOUNT_ALLOWED_PREFIXES, pathname)) {
      if (pathname.startsWith('/api')) {
        return NextResponse.json(
          { error: 'Forbidden', message: 'สิทธิ์ "บัญชี" เห็นเฉพาะหน้าการเงิน' },
          { status: 403 },
        )
      }
      const url = สำเนาที่อยู่(req)
      url.pathname = '/core/finance'
      return NextResponse.redirect(url)
    }
    return NextResponse.next()
  }

  if (isStaff && !staffAllowed(pathname)) {
    if (pathname.startsWith('/api')) {
      return NextResponse.json({ error: 'Forbidden', message: 'บัญชีนี้มีสิทธิ์เฉพาะโอนสินค้า' }, { status: 403 })
    }
    const url = สำเนาที่อยู่(req)
    url.pathname = '/catalog/index.html'
    url.hash = '#trf'
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
