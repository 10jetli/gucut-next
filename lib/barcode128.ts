// สร้างบาร์โค้ด Code 128 ชุด B เองในโปรเจกต์ — ไม่พึ่งไลบรารีนอก ไม่พึ่ง CDN
//
// ทำไมเขียนเอง: หน้าพิมพ์ฉลากต้องใช้แค่ตัวเดียว · เพิ่ม dependency ใหม่ทำให้ build ช้าและ
// ต้องดูแลตลอดไป · ส่วน CDN ใช้ไม่ได้เพราะหลังร้านอยู่หลังกำแพงล็อกอิน
//
// 🔴 **ความเสี่ยงที่แท้จริงของไฟล์นี้: ตารางพิมพ์ผิดหนึ่งตัว = ฉลากที่สแกนได้แต่ได้ค่าผิด**
//    นั่นแย่กว่าฉลากที่สแกนไม่ออก เพราะคนจะไม่รู้ว่าผิด — ตรงกับโรคประจำของโปรเจกต์นี้
//    (ระบบทำงานถูก แต่สื่อสารผิด) ⇒ จึงมี `scripts/check-barcode.mjs` อยู่ใน prebuild
//    ตรวจคุณสมบัติของมาตรฐาน Code 128 สองข้อที่จับ typo ได้แทบทุกแบบ:
//      1. ทุกลาย (ค่า 0–105) กว้างรวม **11 หน่วย** เป๊ะ · ลายปิดท้าย (106) กว้าง 13
//      2. ผลรวมความกว้างของ **แท่งดำ** ในทุกลายเป็น **เลขคู่** เสมอ
//    ⇒ พิมพ์ผิดที่แท่งดำ ⇒ ข้อ 2 (และมักข้อ 1) จับได้ · ผิดที่ช่องขาว ⇒ ข้อ 1 จับได้
//
// ⚠️ **Code 128 ชุด B เข้ารหัสได้แค่ ASCII 32–126** — ภาษาไทยเข้ารหัสไม่ได้เลย
//    ⇒ ฟังก์ชันนี้จะ **ไม่เดา ไม่ตัดอักษรทิ้งเงียบ ๆ** แต่คืน `error` ออกมาให้จอไปบอกคน
//    (ถ้าตัดอักษรทิ้งเอง ฉลากจะสแกนได้ค่าที่ไม่มีในระบบ แล้วไม่มีใครรู้)

/** ลาย 107 แบบของ Code 128 · ตัวเลขคือความกว้างสลับ แท่งดำ-ช่องขาว-แท่งดำ… เริ่มที่แท่งดำ */
export const CODE128_PATTERNS = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312',
  '132212', '221213', '221312', '231212', '112232', '122132', '122231', '113222',
  '123122', '123221', '223211', '221132', '221231', '213212', '223112', '312131',
  '311222', '321122', '321221', '312212', '322112', '322211', '212123', '212321',
  '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121',
  '313121', '211331', '231131', '213113', '213311', '213131', '311123', '311321',
  '331121', '312113', '312311', '332111', '314111', '221411', '431111', '111224',
  '111422', '121124', '121421', '141122', '141221', '112214', '112412', '122114',
  '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112',
  '421211', '212141', '214121', '412121', '111143', '111341', '131141', '114113',
  '114311', '411113', '411311', '113141', '114131', '311141', '411131', '211412',
  '211214', '211232', '2331112',
]

const START_B = 104
const STOP = 106

export interface Barcode {
  /** ความกว้างสลับ แท่งดำ-ช่องขาว-… เริ่มที่แท่งดำ (ยังไม่รวมขอบขาว) */
  bars: number[]
  /** ความกว้างรวมเป็นหน่วยโมดูล (ไว้คำนวณ viewBox) */
  modules: number
  /** ตัวอักษรที่เข้ารหัสจริง — เท่ากับ input เสมอ ถ้าไม่มี error */
  text: string
  /** ❗ เข้ารหัสไม่ได้เพราะอะไร — **ถ้ามีค่า ห้ามพิมพ์ฉลากใบนั้น** */
  error?: string
}

/** ขอบขาวสองข้าง — มาตรฐานบังคับอย่างน้อย 10 โมดูล · ขาดขอบ = เครื่องอ่านหาหัวบาร์โค้ดไม่เจอ */
export const QUIET_ZONE = 10

/**
 * เข้ารหัสข้อความเป็น Code 128 ชุด B
 * @param text ตัวอักษร ASCII 32–126 (ช่องว่างได้ · ภาษาไทยไม่ได้)
 */
export function code128b(text: string): Barcode {
  const empty: Barcode = { bars: [], modules: 0, text }
  if (text === '') return { ...empty, error: 'ไม่มีรหัสให้เข้ารหัส (ค่าว่าง)' }

  /* ⚠️ ต้องเช็คทีละตัวเพื่อ **บอกได้ว่าตัวไหนผิด** — บอกแค่ "เข้ารหัสไม่ได้" คนแก้ไม่ถูก */
  /* ⚠️ ใช้ Array.from ไม่ใช่ [...text] — โปรเจกต์นี้ tsc ไม่ได้ตั้ง target ไว้ (เป็น ES5)
     การกระจายสตริงจะ error · และห้ามใช้ split('') เพราะมันฉีกอักษรนอก BMP เป็นครึ่งตัว
     แล้วข้อความเตือนจะบอกอักษรที่ไม่มีจริง */
  const bad = Array.from(text).filter((c) => {
    const n = c.codePointAt(0) ?? 0
    return n < 32 || n > 126
  })
  if (bad.length) {
    return {
      ...empty,
      error: `Code 128 เข้ารหัสได้แค่ ASCII 32–126 · รหัสนี้มีอักษรที่เข้ารหัสไม่ได้: ${
        Array.from(new Set(bad)).map((c) => (c.trim() === '' ? `(ช่องว่างพิเศษ U+${(c.codePointAt(0) ?? 0).toString(16).toUpperCase()})` : c)).join(' ')
      }`,
    }
  }

  const values = Array.from(text).map((c) => (c.codePointAt(0) ?? 0) - 32)
  /* ตัวตรวจทานของ Code 128: (ค่าเริ่ม + Σ ลำดับ×ค่า) mod 103 · ลำดับเริ่มที่ 1 */
  let sum = START_B
  values.forEach((v, i) => { sum += v * (i + 1) })
  const check = sum % 103

  const seq = [START_B, ...values, check, STOP]
  const bars: number[] = []
  for (const v of seq) for (const d of Array.from(CODE128_PATTERNS[v])) bars.push(Number(d))

  return { bars, modules: bars.reduce((a, b) => a + b, 0), text }
}

/**
 * Code 128 แบบผสม: เลขนำหน้าเป็นคู่ (≥4 หลัก) ใช้ชุด C แล้วสลับเป็นชุด B ต่อ — แบบเดียวกับบาร์โค้ดบนจอ ZORT
 * (ภาพ ZORT /Bundle/Details 00073-20-KK: 40 แท่ง = StartC 00 07 CodeB 3-20-KK ตรวจ ปิด · ชุด B ล้วนได้ 43 แท่ง)
 * สแกนออกเป็นข้อความเดิมทุกตัวอักษร · ตรวจอักษรด้วย code128b ก่อนเสมอ (error เดิม ไม่เงียบ)
 * ใช้เฉพาะจอแสดงผล — หน้าพิมพ์ฉลากยังใช้ code128b เหมือนเดิม
 */
export function code128auto(text: string): Barcode {
  const b = code128b(text)
  if (b.error) return b
  let n = 0
  while (n < text.length && text.charCodeAt(n) >= 48 && text.charCodeAt(n) <= 57) n++
  const lead = n - (n % 2)
  if (lead < 4) return b
  const START_C = 105
  const CODE_B = 100
  const vals: number[] = [START_C]
  for (let i = 0; i < lead; i += 2) vals.push(Number(text.slice(i, i + 2)))
  if (lead < text.length) {
    vals.push(CODE_B)
    for (const c of Array.from(text.slice(lead))) vals.push((c.codePointAt(0) ?? 0) - 32)
  }
  let sum = vals[0]
  for (let i = 1; i < vals.length; i++) sum += vals[i] * i
  const seq = [...vals, sum % 103, STOP]
  const bars: number[] = []
  for (const v of seq) for (const d of Array.from(CODE128_PATTERNS[v])) bars.push(Number(d))
  return { bars, modules: bars.reduce((a, c) => a + c, 0), text }
}

/**
 * แปลงเป็น SVG พร้อมพิมพ์ — ใช้หน่วยเป็น "โมดูล" ใน viewBox แล้วให้ CSS ยืดตามขนาดฉลาก
 * ⚠️ `shapeRendering: crispEdges` สำคัญ — ถ้าเบราว์เซอร์ลบรอยหยัก ขอบแท่งจะเบลอ
 *    แล้วเครื่องอ่านวัดความกว้างพลาดในฉลากเล็ก
 */
export function code128Svg(b: Barcode, heightModules = 30, ขอบขาว = QUIET_ZONE): string {
  if (b.error || !b.bars.length) return ''
  const w = b.modules + ขอบขาว * 2
  let x = ขอบขาว
  const rects: string[] = []
  b.bars.forEach((width, i) => {
    if (i % 2 === 0) rects.push(`<rect x="${x}" y="0" width="${width}" height="${heightModules}"/>`)
    x += width
  })
  return `<svg viewBox="0 0 ${w} ${heightModules}" preserveAspectRatio="none" `
    + `width="100%" height="100%" shape-rendering="crispEdges" fill="#000">${rects.join('')}</svg>`
}
