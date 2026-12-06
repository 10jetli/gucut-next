#!/usr/bin/env node
/* กฎ "คำเตือนต้องเห็นเสมอ" — ตกเมื่อคำเตือน/ข้อผิดพลาดไปอยู่ใน `.zort-note` (display:none ในโหมด ZORT) หรือ `<ZortLookFold>` (พับไว้)
 * (CEO 6 ธ.ค. 2569: กฎนี้โดนติ ~12 รอบใน 3 วัน คนละไฟล์ทุกครั้ง ⇒ กฎที่เขียนไว้ไม่ได้ผล ต้องมีด่าน)
 * ต้นแบบ: /root/claude-shared/ตรวจ/ต้นแบบตัวตรวจ/zn.cjs (จับครบ 3 commit ที่เคยโดนติ)
 *
 * ตกเมื่อ element ที่ซ่อน (className มี zort-note · หรือ <ZortLookFold>):
 *   ① ถูกครอบด้วยเงื่อนไขชื่อแนว ผิด/error/เหตุ/unknown/failed/ไม่รู้ (`{ผิด && <p className="zort-note">…}`)
 *   ② หรือข้างในมี <ErrorBox>/<LoadingState> หรือ `{ผิด && …}` แบบเดียวกัน
 * ข้อยกเว้นรายจุด: scripts/lib/คำเตือนในพับ-ยกเว้น.json  [{ "ไฟล์": "...", "มี": "<ข้อความในบรรทัด>", "เหตุ": "..." }]
 *   (ผูกด้วยข้อความ ไม่ผูกเลขบรรทัด — แก้ไฟล์แล้วไม่หลุด · ข้อยกเว้นที่ไม่เจอแล้ว = แดง กันทะเบียนโกหก)
 *
 * วิธีใช้: node scripts/check-warning-in-note.mjs [--self-test]
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))

const W = '(Err|error|ผิด|เหตุ|unknown|Unk|truncated|[Ff]ailed|ไม่รู้)'
const STATE = new RegExp(`<(ErrorBox|LoadingState)\\b|\\{\\s*\\(?\\s*!?[\\w$.?\\u0E00-\\u0E7F]*${W}[\\w$\\u0E00-\\u0E7F]*[^{}]{0,60}&&`)
const COND = new RegExp(`^\\(?\\s*!?[\\w$.?\\u0E00-\\u0E7F]*${W}`)

/** คืนรายการ { บรรทัด, ข้อความ } ของคำเตือนที่ถูกซ่อน ในซอร์ส TSX หนึ่งไฟล์ */
export function ตรวจซอร์ส(ชื่อ, src) {
  if (!/zort-note|ZortLookFold/.test(src)) return []
  const sf = ts.createSourceFile(ชื่อ, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const ซ่อน = (n) => {
    const op = n.openingElement
    if (op.tagName.getText() === 'ZortLookFold') return true
    const c = op.attributes.properties.find((p) => p.name && p.name.getText() === 'className')
    return !!c && /\bzort-note\b(?!-)/.test(c.getText())
  }
  const ออก = []
  ;(function เดิน(n) {
    if (ts.isJsxElement(n) && ซ่อน(n)) {
      const ตัว = n.getText().replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
      const p = n.parent
      const ครอบด้วยผิด = ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && COND.test(p.left.getText().trim())
      if (ครอบด้วยผิด || STATE.test(ตัว)) {
        const บรรทัด = sf.getLineAndCharacterOfPosition(n.getStart()).line + 1
        ออก.push({ บรรทัด, ข้อความ: src.split('\n')[บรรทัด - 1].trim() })
      }
    }
    ts.forEachChild(n, เดิน)
  })(sf)
  return ออก
}

if (process.argv.includes('--self-test')) {
  const เคส = [
    ['คำเตือนผิดใน zort-note', `const X=()=> <div>{ผิด && <p className="zort-note mt-2">⚠️ อ่านไม่ได้</p>}</div>`, true],
    ['ErrorBox ใน ZortLookFold', `const X=()=> <ZortLookFold สรุป="x"><ErrorBox msg={e} /></ZortLookFold>`, true],
    ['error && ข้างในกล่องพับ', `const X=()=> <div className="zort-note">{error && <span>พัง</span>}</div>`, true],
    ['คำเตือนเห็นได้ (ไม่มี zort-note)', `const X=()=> <div>{ผิด && <p className="mt-2 text-amber-800">⚠️ อ่านไม่ได้</p>}</div>`, false],
    ['zort-note ที่เป็นคำอธิบายเพิ่มเติม', `const X=()=> <p className="zort-note">ที่มาข้อมูล: ท่อ ?list=stock</p>`, false],
    ['zort-note-x (คลาสอื่น) ครอบคำเตือน', `const X=()=> <div>{ผิด && <p className="zort-note-show">⚠️</p>}</div>`, false],
    ['ZortLookFold ที่มีแต่คำอธิบาย', `const X=()=> <ZortLookFold สรุป="เพิ่มเติม"><p>รายละเอียดคอลัมน์</p></ZortLookFold>`, false],
  ]
  let ผิด = 0
  for (const [ชื่อ, src, ควรจับ] of เคส) {
    const ได้ = ตรวจซอร์ส('t.tsx', src).length > 0
    if (ได้ !== ควรจับ) { ผิด++; console.log(`❌ self-test: ${ควรจับ ? 'ควรจับแต่ไม่จับ' : 'ไม่ควรจับแต่จับ'} — ${ชื่อ}`) }
  }
  if (ผิด) process.exit(1)
  console.log(`✅ check-warning-in-note self-test: ${เคส.length} เคส (ควรจับ ${เคส.filter((c) => c[2]).length} · ต้องไม่จับ ${เคส.filter((c) => !c[2]).length}) ผ่านทั้งหมด`)
  process.exit(0)
}

const ไฟล์ทั้งหมด = []
;(function กวาด(d) {
  for (const x of readdirSync(d)) {
    if (x === 'node_modules' || x.startsWith('.')) continue
    const p = join(d, x)
    if (statSync(p).isDirectory()) กวาด(p)
    else if (/\.tsx$/.test(x)) ไฟล์ทั้งหมด.push(p)
  }
})('app'); (function กวาด(d) {
  for (const x of readdirSync(d)) { const p = join(d, x); if (statSync(p).isDirectory()) กวาด(p); else if (/\.tsx$/.test(x)) ไฟล์ทั้งหมด.push(p) }
})('components')

const ทะเบียนไฟล์ = 'scripts/lib/คำเตือนในพับ-ยกเว้น.json'
const ยกเว้น = existsSync(ทะเบียนไฟล์) ? JSON.parse(readFileSync(ทะเบียนไฟล์, 'utf8')) : []
const ใช้แล้ว = new Set()
const เจอ = []
for (const f of ไฟล์ทั้งหมด) {
  for (const h of ตรวจซอร์ส(f, readFileSync(f, 'utf8'))) {
    const i = ยกเว้น.findIndex((e) => e.ไฟล์ === f && h.ข้อความ.includes(e.มี))
    if (i >= 0) { ใช้แล้ว.add(i); continue }
    เจอ.push(`${f}:${h.บรรทัด}  ${h.ข้อความ.slice(0, 140)}`)
  }
}
const ค้าง = ยกเว้น.filter((_, i) => !ใช้แล้ว.has(i))
if (เจอ.length || ค้าง.length) {
  if (เจอ.length) {
    console.log(`❌ check-warning-in-note: คำเตือน/ข้อผิดพลาดถูกซ่อนใน .zort-note หรือ <ZortLookFold> ${เจอ.length} จุด`)
    for (const x of เจอ) console.log('   ' + x)
    console.log('   ทางแก้: ย้ายคำเตือนออกมานอกกล่องซ่อน (ต้องเห็นเสมอ) · ข้อยกเว้นจริงใส่ ' + ทะเบียนไฟล์ + ' พร้อมเหตุ')
  }
  if (ค้าง.length) {
    console.log(`❌ check-warning-in-note: ข้อยกเว้นในทะเบียนที่ไม่เจอแล้ว ${ค้าง.length} รายการ (ลบออกจาก ${ทะเบียนไฟล์})`)
    for (const e of ค้าง) console.log(`   ${e.ไฟล์} · "${e.มี}"`)
  }
  process.exit(1)
}
console.log(`✅ check-warning-in-note: ไม่มีคำเตือนถูกซ่อน (${ไฟล์ทั้งหมด.length} ไฟล์ .tsx · ข้อยกเว้นในทะเบียน ${ยกเว้น.length})`)
