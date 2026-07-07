function resizeApp() {
    const wrapper = document.getElementById('scale-wrapper');
    const targetWidth = 1003.3;  // ความกว้างเป้าหมายของหน้า Tanabata
    const targetHeight = 1831.7; // ความสูงเป้าหมายของหน้า Tanabata

    // คำนวณสัดส่วน (คูณ 0.95 เพื่อให้เหลือขอบหายใจนิดนึง ไม่ชิดขอบจอเกินไป)
    let scale = Math.min(
        (window.innerWidth * 0.95) / targetWidth,
        (window.innerHeight * 0.95) / targetHeight
    );

    // สร้าง string ค่า transform
    const transformValue = `translate(-50%, -50%) scale(${scale})`;

    // ยัดค่า scale ที่คำนวณได้กลับเข้าไปใน CSS พร้อมรองรับทุก Browser Engine
    wrapper.style.webkitTransform = transformValue; // สำหรับ Safari/Chrome เก่า
    wrapper.style.MozTransform = transformValue;    // สำหรับ Firefox
    wrapper.style.msTransform = transformValue;     // สำหรับ IE/Edge เก่า
    wrapper.style.OTransform = transformValue;      // สำหรับ Opera
    wrapper.style.transform = transformValue;       // มาตรฐาน
}

// สั่งทำงานตอนเปิดเว็บ และทุกครั้งที่ย่อขยายเบราว์เซอร์
window.addEventListener('resize', resizeApp);

// เพิ่มการตรวจจับการหมุนจอ (Orientation Change) บนมือถือ 
// มีการหน่วงเวลาเล็กน้อยเพื่อให้เบราว์เซอร์อัปเดต window.innerWidth/Height ให้เสร็จก่อน
window.addEventListener('orientationchange', function() {
    setTimeout(resizeApp, 100);
});

// รันครั้งแรกตอนโหลด
resizeApp();

// --- Fix: iPad/iOS Safari clipping bug ---
// Safari บางเวอร์ชันคำนวณ clip mask ของ #scale-wrapper (overflow:hidden + border-radius
// + transform:scale ที่มาจาก JS) จาก state ตอน paint แรกสุด ก่อนรูปภาพพื้นหลัง/ฟอนต์โหลดเสร็จ
// ทำให้พื้นที่แสดงผลถูกตัดเหลือครึ่งเดียว (เป็นบัคที่รู้จักกันดีของ WebKit)
// วิธีแก้: บังคับให้ resizeApp() รันซ้ำอีกหลายจังหวะ (หลัง load, หลัง fonts โหลดเสร็จ,
// และผ่าน requestAnimationFrame) เพื่อบังคับให้ Safari reflow/recompute clip ใหม่
window.addEventListener('load', () => {
    resizeApp();
    requestAnimationFrame(resizeApp);
    setTimeout(resizeApp, 300);
});

if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
        resizeApp();
        requestAnimationFrame(resizeApp);
    });
}

// =========================================================
// resizeWishPreview: หลักการเดียวกับ resizeApp() ด้านบน
// แต่ใช้กับ modal "ส่องดูใบขอพร" (#wp-scale-wrapper) โดยเฉพาะ
// ทำให้ modal นี้ responsive แบบ scale ทั้งกรอบ ไม่ล้นจอ ไม่ว่าจอจะเล็กแค่ไหน
// =========================================================
function resizeWishPreview() {
    const wrapper = document.getElementById('wp-scale-wrapper');
    if (!wrapper) return;

    const targetWidth = 460;  // ต้องตรงกับ .wp-scale-wrapper ใน style.css
    const targetHeight = 860; // ต้องตรงกับ .wp-scale-wrapper ใน style.css

    // คูณ 0.92 เพื่อให้เหลือขอบหายใจนิดนึง ไม่ชิดขอบจอเกินไป
    let scale = Math.min(
        (window.innerWidth * 0.92) / targetWidth,
        (window.innerHeight * 0.92) / targetHeight
    );

    const transformValue = `translate(-50%, -50%) scale(${scale})`;

    wrapper.style.webkitTransform = transformValue;
    wrapper.style.MozTransform = transformValue;
    wrapper.style.msTransform = transformValue;
    wrapper.style.OTransform = transformValue;
    wrapper.style.transform = transformValue;
}

window.addEventListener('resize', resizeWishPreview);
window.addEventListener('orientationchange', function () {
    setTimeout(resizeWishPreview, 100);
});

// รันครั้งแรกตอนโหลด (เผื่อ modalถูกเปิดก่อน resize event แรกจะยิง)
resizeWishPreview();