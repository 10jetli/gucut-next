/* 🔐 **ไม่เปิดสาธารณะโดยตั้งใจ:** ไฟล์นี้เป็น scheduled function (`export const config = { schedule }`)
 *    ⇒ Netlify เรียก **ภายใน** ไม่ผ่าน URL สาธารณะ ⇒ ไม่ต้องอยู่ใน `PUBLIC_PATHS`
 * ⚠️ ผลที่ตามมาซึ่งต้องรู้: ด่าน `?secret=` ในไฟล์นี้ **ยิงจากนอกบ้านไม่ถึง** (กำแพงตอบ 307 ก่อน)
 *    ⇒ ทางเรียกด้วยมือที่คอมเมนต์อื่นอาจอ้างถึง **ใช้จริงไม่ได้จากภายนอก**
 *    ⇒ คนที่ยิงถึงคือผู้ที่ **ล็อกอินแล้วและไม่ใช่พนักงาน** (พนักงานถูกกันด้วย STAFF_ALLOWED_PREFIXES)
 * 📌 ด่าน `scripts/check-secret-routes.mjs` เพิ่งเริ่มกวาดกองนี้ 26 ก.ย. 2569 — ก่อนหน้านั้นกวาดแค่ `app/api`
 */
// เก็บบิลจาก Gmail อัตโนมัติทุกวัน — เจ้าของร้านสั่ง 8 ก.ย. 2569
// "เราจะให้มันเข้าไปเก็บบิลทุกวันทำไง"
//
// เดิมบิลจะเข้าระบบก็ต่อเมื่อมีคนเปิดหน้า /bills เท่านั้น (สแกนตอนโหลดหน้า)
// ⇒ ตัวนี้กดเส้น /api/bills/drivesync ให้ครบทุกเจ้า วันละครั้ง ตี 5 ไทย
//    (เส้นนั้นมีอยู่แล้วและอยู่นอกด่านล็อกอินโดยตั้งใจ มีรหัส DRIVESYNC_SECRET ของตัวเอง)
//
// ⚠️ **ยิงทุกเจ้าพร้อมกัน ห้ามเรียงคิว** — Netlify ให้ฟังก์ชันรอผลได้ ~26 วินาที
//    เรียงทีละเจ้า 8 เจ้า = วันที่ Gmail ช้าจะชนเพดานแล้วเจ้าท้าย ๆ ไม่ถูกสแกนเงียบ ๆ
//    ([[time-budget-is-shared]] — งบเวลาเป็นของใช้ร่วมกัน)
// 🔴 **กลับกติกา "วันปกติต้องเงียบ" แล้ว (12 ก.ย. 2569 — CEO สั่ง)**
//    ของเดิมเงียบเมื่อ uploaded=0 และไม่มีเจ้าพัง ⇒ "สแกนครบแต่ไม่มีของใหม่" กับ
//    "งานตามเวลาไม่เคยรัน" หน้าตาเหมือนกันเป๊ะ = เงียบทั้งคู่ ([[nothing-triggers-it]])
//    บิลคือเอกสารบัญชี หายเงียบจะรู้ตอนยื่นภาษี ⇒ ยอมจ่ายวันละหนึ่งบรรทัด
//    **ข้อความวันปกติต้องสั้นบรรทัดเดียว** ยาวเมื่อไหร่คนจะเลิกอ่านตามเหตุผลเดิม
// ⚠️ **เจ้าที่พังต้องมีชื่อโผล่ในข้อความเสมอ** — สรุปแบบ "7/8 สำเร็จ" โดยไม่บอกว่า
//    ตัวไหนหาย = ไม่มีใครรู้ว่าต้องไปดูอะไร (absence must have a row and an owner)

// รายชื่อเจ้าตรงกับ lib/vendors.ts — จงใจไม่ import ไฟล์ .ts (ฟังก์ชัน .mjs import ไม่ได้)
// เจ้าใหม่ต้องเพิ่มสองที่: vendors.ts และที่นี่ · ตัวกันลืมคือแจ้งเตือน "ไม่รู้จัก vendor"
const VENDOR_IDS = ["tiktok", "meta", "google", "shopify", "line", "adobe", "apple", "omise", "netlify", "cloudflare", "anthropic", "lazada"];

import { notify } from "./lib-notify.mjs";
import { วัดเวลางาน, อ่านผลจาก } from "./lib-jobtime.mjs";

const SITE = process.env.URL || "https://admin.gucut.com";


async function งานจริง() {
  const secret = process.env.DRIVESYNC_SECRET;
  const qs = secret ? `&secret=${encodeURIComponent(secret)}` : "";

  // ② ช่วงวันที่ — งานรายวันมองย้อนแค่ 14 วัน (ของเดิมค้นย้อน 1 ปีทุกเช้า ⇒ ชนเพดาน Gmail)
  //    14 วันเผื่องานตายติดกันได้สองสัปดาห์แล้วยังตามเก็บย้อนหลังได้ครบ
  //    วันที่ 1 ของเดือนกวาดลึก 400 วันหนึ่งรอบ = ตาข่ายรับของที่หลุดไปนานกว่านั้น
  //    (วันนั้นคำขอเยอะ แต่ ① ทำให้ใบที่มีอยู่แล้วไม่ต้องโหลดซ้ำ จึงไม่ชนเพดาน)
  const deepDay = new Date(Date.now() + 7 * 3600e3).getUTCDate() === 1;   // วันที่ตามเวลาไทย
  const days = deepDay ? 400 : 14;

  const results = await Promise.allSettled(
    VENDOR_IDS.map(async (v) => {
      const r = await fetch(`${SITE}/api/bills/drivesync?vendor=${v}&days=${days}${qs}`, {
        signal: AbortSignal.timeout(22000),
      });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d || d.error) throw new Error(`${v}: ${d?.error ?? `HTTP ${r.status}`}`);
      return d; // { vendor, name, total, uploaded, skipped, failed, errors }
    })
  );

  let tgResult = null;
  const ok = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
  const dead = results
    // ⚠️ ตัดที่ 80 ตัวอักษรเคยตัดชื่อเพดานทิ้ง — ข้อความจริงคือ
    //    "Quota exceeded for quota metric 'Total Query Cost' and limit 'Units per minute per user'"
    //    แต่ในกลุ่มเห็นแค่ "Quota exceeded for qu" ⇒ ตามต่อไม่ได้ว่าเพดานตัวไหน
    //    **ข้อความที่ตัดจนไม่รู้สาเหตุ = ไม่ได้แจ้งเตือน** ⇒ ให้พื้นที่พอเห็นชื่อเพดานเสมอ
    .map((r, i) => (r.status === "rejected" ? `${VENDOR_IDS[i]} (${String(r.reason?.message ?? r.reason).slice(0, 220)})` : null))
    .filter(Boolean);
  const uploaded = ok.reduce((n, d) => n + (d.uploaded || 0), 0);
  const failedFiles = ok.reduce((n, d) => n + (d.failed || 0), 0);

  const scanned = ok.length;           // เจ้าที่สแกนจบจริง
  const quiet = uploaded === 0 && failedFiles === 0 && dead.length === 0;

  // สามสถานะ ต้องแยกออกจากกันบนจอเสมอ:
  //   ① สแกนครบ ไม่มีของใหม่  ② ได้บิลใหม่  ③ สแกนไม่ได้ / ไฟล์ดึงไม่สำเร็จ
  if (quiet) {
    tgResult = await notify(
      `🧾 เก็บบิลประจำวัน: สแกนสำเร็จครบ ${scanned}/${VENDOR_IDS.length} เจ้า · ไม่มีบิลใหม่${deepDay ? " (กวาดลึกรายเดือน)" : ""}`
    );
  } else {
    const lines = [`🧾 <b>เก็บบิลประจำวัน</b> — ใหม่ ${uploaded} ไฟล์ · สแกนจบ ${scanned}/${VENDOR_IDS.length} เจ้า`];
    for (const d of ok.filter((x) => x.uploaded > 0)) lines.push(`  ✅ ${d.name}: +${d.uploaded}`);
    if (failedFiles > 0)
      lines.push(`  ⚠️ ไฟล์ที่ดึงไม่สำเร็จ ${failedFiles} ใบ: ${ok.filter((x) => x.failed > 0).map((x) => x.name).join(", ")}`);
    if (dead.length) lines.push(`  🔴 เจ้าที่สแกนไม่ได้เลย: ${dead.join(" · ")}`);
    lines.push(`ดูที่ ${SITE}/bills`);
    tgResult = await notify(lines.join("\n"));
  }

  return new Response(
    JSON.stringify({
      ok: dead.length === 0,
      days, deepDay, uploaded, failedFiles,
      alreadyHave: ok.reduce((n, d) => n + (d.alreadyHave || 0), 0),   // ใบที่ไม่ต้องโหลดซ้ำ = คำขอที่ประหยัดได้
      fetched: ok.reduce((n, d) => n + (d.fetched || 0), 0),          // ใบที่โหลดจริงรอบนี้
      vendors: ok.length, dead, telegram: tgResult,
    }),
    { headers: { "content-type": "application/json" } }
  );
}

// ตี 5 ไทยทุกวัน (22:00 UTC) — ก่อนร้านเปิด บิลเมื่อวานเข้าครบพอดี
// ⏰ ตี 1 เวลาไทย = 18:00 UTC — ท่านประธานสั่ง 15 ก.ย. 2569 "บอทต้องเข้าไปอับเดต 01.00 น ทุกวัน"
//    เดิมตี 5 (22:00 UTC) · Netlify นับเป็น UTC เสมอ **อย่าเผลอใส่เวลาไทยตรง ๆ**
/* ⏱️ ห่อด้วยตัวจับเวลา — จดลงสมุดเล่มเดียวกับฝั่งท่อ (`POST /api/core?joblog=1`)
   🔑 ตัวจับเวลา **ห้ามเปลี่ยนพฤติกรรมของงานจริง**: คืน Response เดิมทุกประการ
      ส่งสมุดไม่ได้ ⇒ กลืนไว้ · งานจริงโยน error ⇒ จด failed แล้วโยนต่อ */
export default async function handler() {
  /* 🏠 ย้ายไปรันบนเครื่อง Linode แล้ว (28 พ.ย. 2569 · ท่านประธานสั่ง "ย้ายเลย") — timer `gjob-next-bills-daily` รอบเวลาเดิม
     ⇒ ฝั่ง Netlify (รันบน Lambda) ไม่ทำงานซ้ำ: ถ้ารันสองที่ บิลถูกเก็บซ้ำ/รายงานเด้งสองรอบ
     ⚠️ `schedule` ข้างล่างยังคงไว้ = รอบเวลาจริงของงาน (จอ settings-jobs เทียบกับค่านี้) · `ran:false` = ไม่ได้ทำงาน ไม่ใช่ผลของงาน */
  if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return new Response(JSON.stringify({ ok: true, ran: false, moved: "linode" }), { status: 200, headers: { "content-type": "application/json" } });
  }
  const t = await วัดเวลางาน("bills-daily", () => งานจริง(), {
    /* 🔑 ตัดสินจาก **เนื้อคำตอบ** ไม่ใช่จาก HTTP status — และเก็บตัวเลขในคำตอบเป็นหลักฐาน
       ว่ารอบนั้นแตะงานจริง (ใบ S1: `ok` ที่ไม่มีเลขประกอบ = คำรับรอง ไม่ใช่หลักฐาน) */
    อ่านผล: อ่านผลจาก,
  });
  return t.ผลลัพธ์;
}

export const config = { schedule: "0 18 * * *" };
