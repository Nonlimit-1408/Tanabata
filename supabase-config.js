// =========================================================
// supabase-config.js
// ตั้งค่าการเชื่อมต่อ Supabase ของโปรเจกต์นี้
//
// วิธีหาค่า 2 ตัวนี้:
// 1. เข้า https://supabase.com -> เข้าโปรเจกต์ของเรา
// 2. ไปที่เมนู Project Settings -> API
// 3. คัดลอก "Project URL" และ "anon public" key มาใส่ด้านล่าง
//
// หมายเหตุ: anon key เอาไปแปะในโค้ดฝั่ง client (เว็บ) แบบนี้ได้ปกติ
// ไม่ใช่ความลับ เพราะสิทธิ์การเข้าถึงจริงๆ ถูกคุมด้วย
// Row Level Security (RLS) policy ที่ฝั่ง Supabase อีกที (ดูขั้นตอนตั้งค่าใน SKILL/README)
// ห้ามเอา "service_role" key มาใส่ในไฟล์นี้เด็ดขาด (อันนั้นคือคีย์ลับสุด)
// =========================================================

const SUPABASE_URL = "https://lqgjrmuyiojllkdbfnab.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxxZ2pybXV5aW9qbGxrZGJmbmFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM0MTc0MzIsImV4cCI6MjA5ODk5MzQzMn0.JgKWhX_JcT2Nj9755T_Q5uSi9YOdNajnh4Oj_3umsHE";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
