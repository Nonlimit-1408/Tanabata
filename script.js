// =========================================
// 0. เปิด/ปิด Modal คำอธิษฐาน (เชื่อมปุ่ม "เขียนคำอธิษฐาน" จากหน้าหลัก)
// =========================================
const modalRoot = document.getElementById('modal-root');
const wishButton = document.getElementById('wish-button');
const modalCloseBtn = document.querySelector('#modal-root .close-btn');

wishButton.addEventListener('click', () => {
    modalRoot.classList.remove('hidden');
});

// รีเซ็ต UI ของ modal กลับไปที่ Step 1 เสมอเวลาปิด (กด X)
// หมายเหตุ: อันนี้รีเซ็ตแค่ "หน้าที่แสดง/progress bar" เท่านั้น
// ไม่ได้ล้างข้อมูลที่ผู้ใช้กรอกไปแล้วใน tanzakuData
function resetModalToStep1() {
    document.querySelectorAll('.step-content').forEach(el => el.classList.add('hidden'));
    document.getElementById('step1-content').classList.remove('hidden');

    document.querySelectorAll('.progress-container .step').forEach(el => el.classList.remove('active'));
    document.getElementById('progress-step-1').classList.add('active');
    document.querySelectorAll('.progress-container .line').forEach(el => el.classList.remove('active'));

    // Step 4 จะซ่อน progress bar ไว้ (display:none) ต้องคืนค่ากลับด้วย
    const progressContainer = document.querySelector('.progress-container');
    if (progressContainer) progressContainer.style.display = '';
}

if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', () => {
        modalRoot.classList.add('hidden');
        resetModalToStep1();
    });
}

// =========================================
// 2. ตัวแปร State เก็บข้อมูล (อัปเกรดเพื่อรองรับข้อมูลทุกหน้า)
// =========================================
let tanzakuData = {
    paper_settings: {
        color: "#7db6a6",
        page_count: 1,
        active_tab: 'front',
        front: { layout_type: "standard", topic: "love", has_bottom_text: true, orientation: "vertical" },
        back: { layout_type: "standard", topic: "love", has_bottom_text: true, orientation: "vertical" }
    },
    text_settings: {
        front: {
            main: { text: "", align: "center", bold: false, italic: false, color: "#000000", size: "28" },
            bottom: { text: "", align: "center", bold: false, italic: false, color: "#000000", size: "26" },
            blank: { text: "", align: "center", bold: false, italic: false, color: "#000000", size: "28" }
        },
        back: {
            main: { text: "", align: "center", bold: false, italic: false, color: "#000000", size: "28" },
            bottom: { text: "", align: "center", bold: false, italic: false, color: "#000000", size: "26" },
            blank: { text: "", align: "center", bold: false, italic: false, color: "#000000", size: "28" }
        }
    },
    meta: {
        privacy: "public",
        author_name: "",
        show_date: false,
        // เลขนี้เป็นแค่ "เลขคาดการณ์" ที่ใช้โชว์ระหว่างแก้ไข/พรีวิว (step 1-3) เท่านั้น
        // เพราะเลขจริงจะรู้ได้ก็ต่อเมื่อ insert ลง Supabase สำเร็จแล้ว (ดู submit-final-btn handler)
        // ค่าเริ่มต้นตั้งเป็น 1 ไปก่อน แล้วจะถูกแทนที่ด้วยเลขจริงจาก refreshWishNumberEstimate()
        random_id: 1
    }
};

// =========================================
// 2.1 เลขคำอธิษฐาน #XXXX ให้ตรงกับ Supabase จริง
// วิธีทำงาน:
//   - ระหว่างแก้ไข/พรีวิว (step 1-3) ยังไม่มี id จริงจาก DB (จะได้ตอน insert เสร็จเท่านั้น)
//     เลยดึง count(*) ของตาราง wishes มา +1 ไว้เป็น "เลขคาดการณ์" ให้ใกล้เคียงเลขจริงที่สุด
//   - พอกด "ส่งคำอธิษฐาน" แล้ว insert สำเร็จ จะได้ id จริงจาก Supabase (data.id) กลับมา
//     ให้ใช้เลขนั้นแทนเลขคาดการณ์ทันที (ดูใน submit-final-btn handler)
//   - ใบขอพรที่แขวนอยู่แล้ว (โหลดจาก DB ตอนเปิดเว็บ หรือมาทาง Realtime) ก็ให้ใช้ record.id
//     (primary key จริงจากตาราง) เป็นเลขที่โชว์เสมอ ไม่ใช้ meta.random_id เก่าที่อาจเพี้ยน
// =========================================
async function refreshWishNumberEstimate() {
    const { count, error } = await supabaseClient
        .from('wishes')
        .select('*', { count: 'exact', head: true });

    if (error) {
        console.error("❌ ดึงจำนวนคำอธิษฐานจาก Supabase ไม่สำเร็จ:", error);
        return;
    }
    tanzakuData.meta.random_id = (count || 0) + 1;
    // ถ้า step 3 กำลังเปิดอยู่พอดี ให้รีเฟรชเลขที่โชว์ในพรีวิวด้วย
    if (typeof syncStep3UI === 'function') syncStep3UI();
}
refreshWishNumberEstimate();

// =========================================
// 3. จัดการ Color Pickers
// =========================================
var colorPicker = new iro.ColorPicker('#picker-container', {
    width: 250, color: { h: 173, s: 31, v: 100 },
    layout: [{ component: iro.ui.Wheel }, { component: iro.ui.Slider, options: { sliderType: 'value' } }]
});

document.getElementById('color-box-trigger').addEventListener('click', () => document.getElementById('color-modal-overlay').classList.remove('hidden'));
document.getElementById('close-color-picker').addEventListener('click', () => document.getElementById('color-modal-overlay').classList.add('hidden'));
document.getElementById('done-color-picker').addEventListener('click', () => document.getElementById('color-modal-overlay').classList.add('hidden'));

colorPicker.on('color:change', function (color) {
    const hex = color.hexString.toLowerCase();
    document.getElementById('color-hex').textContent = hex;
    document.getElementById('color-display-box').style.backgroundColor = hex;
    document.getElementById('preview-paper').style.backgroundColor = hex;
    document.getElementById('preview-paper-step2').style.backgroundColor = hex;
    
    const paperStep3 = document.getElementById('preview-paper-step3');
    if (paperStep3) paperStep3.style.backgroundColor = hex;

    tanzakuData.paper_settings.color = hex;
});

var textColorPicker = new iro.ColorPicker('#text-picker-container', {
    width: 250, color: "#000000",
    layout: [{ component: iro.ui.Wheel }, { component: iro.ui.Slider, options: { sliderType: 'value' } }]
});

let activeTextTarget = 'main';

document.querySelectorAll('.color-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        activeTextTarget = btn.getAttribute('data-target');
        document.getElementById('text-color-modal-overlay').classList.remove('hidden');
    });
});
document.getElementById('close-text-color-picker').addEventListener('click', () => document.getElementById('text-color-modal-overlay').classList.add('hidden'));
document.getElementById('done-text-color-picker').addEventListener('click', () => document.getElementById('text-color-modal-overlay').classList.add('hidden'));

textColorPicker.on('color:change', function (color) {
    const hex = color.hexString.toLowerCase();
    const tab = tanzakuData.paper_settings.active_tab;
    tanzakuData.text_settings[tab][activeTextTarget].color = hex;
    document.getElementById(`color-u-${activeTextTarget}`).style.textDecorationColor = hex;
    renderStep2Preview();
});

// =========================================
// 4. จัดการ Custom Dropdown
// =========================================
const customSelect = document.getElementById('custom-topic-select');
const customOptions = document.getElementById('custom-topic-options');
const selectedText = customSelect.querySelector('.selected-text');

customSelect.addEventListener('click', (e) => { e.stopPropagation(); customOptions.classList.toggle('hidden'); });
document.addEventListener('click', () => customOptions.classList.add('hidden'));

customOptions.querySelectorAll('.option').forEach(opt => {
    opt.addEventListener('click', (e) => {
        selectedText.textContent = e.target.textContent;
        customOptions.classList.add('hidden');
        tanzakuData.paper_settings[tanzakuData.paper_settings.active_tab].topic = e.target.getAttribute('data-value');
    });
});

// =========================================
// 5. ระบบสลับหน้ากระดาษ (รวม Animation Step 3)
// =========================================
function flipPageTo(targetTab) {
    if (tanzakuData.paper_settings.active_tab === targetTab) return;

    // เพิ่มแอนิเมชันให้ครบทุก Step
    document.getElementById('preview-paper').classList.add('flipping');
    document.getElementById('preview-paper-step2').classList.add('flipping');
    if (document.getElementById('preview-paper-step3')) {
        document.getElementById('preview-paper-step3').classList.add('flipping');
    }

    setTimeout(() => {
        tanzakuData.paper_settings.active_tab = targetTab;
        const pSettings = tanzakuData.paper_settings[targetTab];

        document.querySelector(`#layout-toggle button[data-layout="${pSettings.layout_type}"]`).click();
        if (pSettings.layout_type === 'blank') {
            document.querySelector(`#orientation-toggle button[data-orientation="${pSettings.orientation}"]`).click();
        }

        document.querySelectorAll('.tabs-group button').forEach(b => b.classList.remove('active'));
        if (document.querySelector(`#page-tabs button[data-tab="${targetTab}"]`)) {
            document.querySelector(`#page-tabs button[data-tab="${targetTab}"]`).classList.add('active');
        }
        if (document.querySelector(`#page-tabs-step2 button[data-tab="${targetTab}"]`)) {
            document.querySelector(`#page-tabs-step2 button[data-tab="${targetTab}"]`).classList.add('active');
        }

        syncStep2UI();
        if (typeof syncStep3UI === 'function') syncStep3UI();

        // ถอดแอนิเมชันออกให้กระดาษโชว์
        document.getElementById('preview-paper').classList.remove('flipping');
        document.getElementById('preview-paper-step2').classList.remove('flipping');
        if (document.getElementById('preview-paper-step3')) {
            document.getElementById('preview-paper-step3').classList.remove('flipping');
        }
    }, 300);
}

document.getElementById('flip-btn').addEventListener('click', () => flipPageTo(tanzakuData.paper_settings.active_tab === 'front' ? 'back' : 'front'));
document.getElementById('flip-btn-step2').addEventListener('click', () => flipPageTo(tanzakuData.paper_settings.active_tab === 'front' ? 'back' : 'front'));
if (document.getElementById('flip-btn-step3')) {
    document.getElementById('flip-btn-step3').addEventListener('click', () => flipPageTo(tanzakuData.paper_settings.active_tab === 'front' ? 'back' : 'front'));
}

function setupToggleGroup(groupId, callback) {
    const group = document.getElementById(groupId);
    if (!group) return;
    const buttons = group.querySelectorAll('button');
    buttons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            buttons.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            if (callback) callback(e.target);
        });
    });
}

setupToggleGroup('page-toggle', (target) => {
    const pages = parseInt(target.getAttribute('data-page'));
    tanzakuData.paper_settings.page_count = pages;
    if (pages === 2) {
        document.getElementById('page-tabs').classList.remove('hidden');
        document.getElementById('flip-btn').classList.remove('hidden');
    } else {
        document.getElementById('page-tabs').classList.add('hidden');
        document.getElementById('flip-btn').classList.add('hidden');
        if (tanzakuData.paper_settings.active_tab !== 'front') flipPageTo('front');
    }
});

setupToggleGroup('page-tabs', (target) => flipPageTo(target.getAttribute('data-tab')));
setupToggleGroup('page-tabs-step2', (target) => flipPageTo(target.getAttribute('data-tab')));

setupToggleGroup('layout-toggle', (target) => {
    const layout = target.getAttribute('data-layout');
    const activeTab = tanzakuData.paper_settings.active_tab;
    tanzakuData.paper_settings[activeTab].layout_type = layout;

    const mainEl1 = document.getElementById('preview-text-main');

    if (layout === 'standard') {
        document.getElementById('standard-options').classList.remove('hidden');
        document.getElementById('blank-options').classList.add('hidden');
        document.getElementById('bottom-text-check').checked = tanzakuData.paper_settings[activeTab].has_bottom_text;
        document.getElementById('preview-text-bottom').style.display = document.getElementById('bottom-text-check').checked ? 'block' : 'none';
        mainEl1.classList.remove('blank-mode', 'rotated-landscape');
    } else {
        document.getElementById('standard-options').classList.add('hidden');
        document.getElementById('blank-options').classList.remove('hidden');
        document.getElementById('preview-text-bottom').style.display = 'none';
        mainEl1.classList.add('blank-mode');
        if (tanzakuData.paper_settings[activeTab].orientation === 'horizontal') {
            mainEl1.classList.add('rotated-landscape');
        } else {
            mainEl1.classList.remove('rotated-landscape');
        }
    }
});

setupToggleGroup('orientation-toggle', (target) => {
    const orientation = target.getAttribute('data-orientation');
    tanzakuData.paper_settings[tanzakuData.paper_settings.active_tab].orientation = orientation;
    const mainEl1 = document.getElementById('preview-text-main');
    if (orientation === 'horizontal') {
        mainEl1.classList.add('rotated-landscape');
    } else {
        mainEl1.classList.remove('rotated-landscape');
    }
});

document.getElementById('bottom-text-check').addEventListener('change', (e) => {
    tanzakuData.paper_settings[tanzakuData.paper_settings.active_tab].has_bottom_text = e.target.checked;
    document.getElementById('preview-text-bottom').style.display = e.target.checked ? 'block' : 'none';
});

// =========================================
// 6. เปลี่ยนหน้า Step 1 ไป Step 2
// =========================================
document.getElementById('next-step1-btn').addEventListener('click', () => {
    document.getElementById('step1-content').classList.add('hidden');
    document.getElementById('step2-content').classList.remove('hidden');
    document.getElementById('progress-step-2').classList.add('active');
    document.getElementById('progress-line-1').classList.add('active');

    if (tanzakuData.paper_settings.page_count === 2) {
        document.getElementById('page-tabs-step2').classList.remove('hidden');
        document.getElementById('flip-btn-step2').classList.remove('hidden');
    } else {
        document.getElementById('page-tabs-step2').classList.add('hidden');
        document.getElementById('flip-btn-step2').classList.add('hidden');
    }
    syncStep2UI();
});

// =========================================
// 7-8. ระบบซิงค์ข้อมูลและแสดงผลของ Step 2
// =========================================
function syncStep2UI() {
    const tab = tanzakuData.paper_settings.active_tab;
    const pSettings = tanzakuData.paper_settings[tab];
    const tSettings = tanzakuData.text_settings[tab];

    if (pSettings.layout_type === 'standard') {
        document.getElementById('layout-container-standard').classList.remove('hidden');
        document.getElementById('layout-container-blank').classList.add('hidden');
        document.getElementById('wish-bottom-input-container').style.display = pSettings.has_bottom_text ? 'flex' : 'none';
    } else {
        document.getElementById('layout-container-standard').classList.add('hidden');
        document.getElementById('layout-container-blank').classList.remove('hidden');
    }

    document.getElementById('wish-main-textarea').value = tSettings.main.text;
    document.getElementById('wish-bottom-textarea').value = tSettings.bottom.text;
    document.getElementById('wish-blank-textarea').value = tSettings.blank.text;

    updateToolbarUI('main', tSettings.main);
    updateToolbarUI('bottom', tSettings.bottom);
    updateToolbarUI('blank', tSettings.blank);

    renderStep2Preview();
}

function updateToolbarUI(target, config) {
    document.querySelectorAll(`button[data-target="${target}"].align-btn`).forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-value') === config.align) btn.classList.add('active');
    });
    document.querySelector(`button[data-target="${target}"][data-type="bold"]`).classList.toggle('active', config.bold);
    document.querySelector(`button[data-target="${target}"][data-type="italic"]`).classList.toggle('active', config.italic);
    document.getElementById(`color-u-${target}`).style.textDecorationColor = config.color;
    document.querySelector(`select[data-target="${target}"]`).value = config.size;
}

function renderStep2Preview() {
    const tab = tanzakuData.paper_settings.active_tab;
    const pSettings = tanzakuData.paper_settings[tab];
    const tSettings = tanzakuData.text_settings[tab];

    const mainEl = document.getElementById('preview-text-main-step2');
    const bottomEl = document.getElementById('preview-text-bottom-step2');

    if (pSettings.layout_type === 'standard') {
        mainEl.classList.remove('blank-mode', 'rotated-landscape');
        mainEl.textContent = tSettings.main.text || "幸せでありますように";
        applyPreviewStyles(mainEl, tSettings.main, false);

        if (pSettings.has_bottom_text) {
            bottomEl.style.display = 'block';
            bottomEl.innerHTML = (tSettings.bottom.text || "ขอให้<br>มีความสุข").replace(/\n/g, '<br>');
            applyPreviewStyles(bottomEl, tSettings.bottom, true); 
        } else {
            bottomEl.style.display = 'none';
        }
    } else { 
        bottomEl.style.display = 'none';
        mainEl.classList.add('blank-mode');
        if (pSettings.orientation === 'horizontal') {
            mainEl.classList.add('rotated-landscape');
        } else {
            mainEl.classList.remove('rotated-landscape');
        }
        mainEl.textContent = tSettings.blank.text || "ใส่คำอธิษฐาน";
        applyPreviewStyles(mainEl, tSettings.blank, true);
    }
}

function applyPreviewStyles(el, config, isHorizontalMode) {
    el.style.fontWeight = config.bold ? '700' : '400';
    el.style.fontStyle = config.italic ? 'italic' : 'normal';
    el.style.fontSize = `${config.size}px`;
    el.style.color = config.color;

    if (isHorizontalMode) {
        el.style.textAlign = config.align; 
        el.style.alignSelf = 'auto'; 
        if (el.classList.contains('blank-mode')) {
            if (el.classList.contains('rotated-landscape')) {
                // โหมด "เขียนแนวนอน" (กล่องข้อความถูกหมุน 90 องศา ตามเข็มนาฬิกา ทับกระดาษ)
                // แกนที่ตาเรามองว่า "ซ้าย-ขวาของกระดาษ" หลังหมุนแล้ว จริงๆ คือแกนหลัก (main axis)
                // ของ flex-direction:column ก่อนหมุน ต้องคุมด้วย justify-content ไม่ใช่ alignItems
                // (alignItems คุมแกนแนวนอนก่อนหมุน ซึ่งหลังหมุน 90deg (CW) กลายเป็นแกนบน-ล่าง
                //  จึงล็อกไว้ที่ center เสมอ ไม่ผูกกับปุ่ม align)
                //
                // ทิศทางจริงหลังหมุน 90deg ตามเข็มนาฬิกา: บน(local) -> ขวา(จริง), ล่าง(local) -> ซ้าย(จริง)
                // ดังนั้น "ชิดซ้ายจริง" ต้องใช้ justify-content: flex-end (ไม่ใช่ flex-start แบบเดิม)
                // และ "ชิดขวาจริง" ต้องใช้ justify-content: flex-start (ไม่ใช่ flex-end แบบเดิม)
                el.style.alignItems = 'center';
                if (config.align === 'left') el.style.justifyContent = 'flex-end';
                else if (config.align === 'right') el.style.justifyContent = 'flex-start';
                else el.style.justifyContent = 'center';
            } else {
                // โหมดกระดาษเปล่าปกติ (ไม่หมุน): จัดทั้งก้อนข้อความชิดซ้าย/ขวา/กลางของกระดาษตามจริง
                el.style.justifyContent = 'flex-start';
                if (config.align === 'left') el.style.alignItems = 'flex-start';
                else if (config.align === 'right') el.style.alignItems = 'flex-end';
                else el.style.alignItems = 'center';
            }
        }
    } else {
        if (config.align === 'left') el.style.alignSelf = 'flex-start'; 
        else if (config.align === 'right') el.style.alignSelf = 'flex-end'; 
        else el.style.alignSelf = 'center'; 
        el.style.justifyContent = 'center';
        el.style.alignItems = 'center';
    }
}

// =========================================
// 9. Event Listener ของ Step 2
// =========================================
function bindInputEvent(id, targetKey) {
    document.getElementById(id).addEventListener('input', (e) => {
        tanzakuData.text_settings[tanzakuData.paper_settings.active_tab][targetKey].text = e.target.value;
        renderStep2Preview();
    });
}
bindInputEvent('wish-main-textarea', 'main');
bindInputEvent('wish-bottom-textarea', 'bottom');
bindInputEvent('wish-blank-textarea', 'blank');

document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        if (btn.classList.contains('color-btn')) return;
        const target = btn.getAttribute('data-target');
        const type = btn.getAttribute('data-type');
        const tab = tanzakuData.paper_settings.active_tab;

        if (type === 'bold' || type === 'italic') {
            btn.classList.toggle('active');
            tanzakuData.text_settings[tab][target][type] = btn.classList.contains('active');
        } else if (btn.classList.contains('align-btn')) {
            btn.parentElement.querySelectorAll('.align-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            tanzakuData.text_settings[tab][target].align = btn.getAttribute('data-value');
        }
        renderStep2Preview();
    });
});

document.querySelectorAll('.font-size-select').forEach(select => {
    select.addEventListener('change', (e) => {
        const target = e.target.getAttribute('data-target');
        tanzakuData.text_settings[tanzakuData.paper_settings.active_tab][target].size = e.target.value;
        renderStep2Preview();
    });
});

document.getElementById('dice-main-btn').addEventListener('click', () => {
    const tab = tanzakuData.paper_settings.active_tab;
    const topic = tanzakuData.paper_settings[tab].topic;

    if (typeof WISH_DATABASE !== 'undefined' && WISH_DATABASE[topic]) {
        const wishes = WISH_DATABASE[topic];
        const randomWish = wishes[Math.floor(Math.random() * wishes.length)];
        tanzakuData.text_settings[tab].main.text = randomWish.jp;
        tanzakuData.text_settings[tab].bottom.text = randomWish.th;
        syncStep2UI();
    }
});

// =========================================
// 10. ระบบของ Step 3 (ก่อนแขวนขอพร)
// =========================================
document.getElementById('next-step2-btn').addEventListener('click', () => {
    document.getElementById('step2-content').classList.add('hidden');
    document.getElementById('step3-content').classList.remove('hidden');
    document.getElementById('progress-step-3').classList.add('active');
    document.getElementById('progress-line-2').classList.add('active');

    // รีเฟรชเลขคาดการณ์ให้ใกล้เคียงจำนวนจริงใน Supabase ณ ตอนที่จะเข้าหน้านี้
    refreshWishNumberEstimate();

    if (tanzakuData.paper_settings.page_count === 2) {
        document.getElementById('flip-btn-step3').classList.remove('hidden');
    } else {
        document.getElementById('flip-btn-step3').classList.add('hidden');
    }

    document.getElementById('author-name-input').placeholder = `สามารถเว้นว่างได้ (ค่าเริ่มต้น: คำอธิษฐานที่ #${tanzakuData.meta.random_id})`;
    syncStep3UI();
});

setupToggleGroup('privacy-toggle', (target) => {
    tanzakuData.meta.privacy = target.getAttribute('data-privacy');
});

['input', 'keyup', 'change'].forEach(evt => {
    document.getElementById('author-name-input').addEventListener(evt, (e) => {
        tanzakuData.meta.author_name = e.target.value;
        renderStep3Preview();
    });
});

document.getElementById('show-date-check').addEventListener('change', (e) => {
    tanzakuData.meta.show_date = e.target.checked;
    renderStep3Preview();
});

function getCurrentDateString() {
    const date = new Date();
    const months = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function syncStep3UI() {
    renderStep3Preview();
}

function renderStep3Preview() {
    const paper3 = document.getElementById('preview-paper-step3');
    if (paper3) paper3.style.backgroundColor = tanzakuData.paper_settings.color;
    
    const tab = tanzakuData.paper_settings.active_tab;
    const pSettings = tanzakuData.paper_settings[tab];
    const tSettings = tanzakuData.text_settings[tab];

    const mainEl = document.getElementById('preview-text-main-step3');
    const bottomEl = document.getElementById('preview-text-bottom-step3');
    const authorEl = document.getElementById('preview-text-author-step3');

    if (pSettings.layout_type === 'standard') {
        mainEl.classList.remove('blank-mode', 'rotated-landscape');
        mainEl.textContent = tSettings.main.text || "幸せでありますように";
        applyPreviewStyles(mainEl, tSettings.main, false);

        if (pSettings.has_bottom_text) {
            bottomEl.style.display = 'block';
            bottomEl.innerHTML = (tSettings.bottom.text || "ขอให้<br>มีความสุข").replace(/\n/g, '<br>');
            applyPreviewStyles(bottomEl, tSettings.bottom, true); 
        } else {
            bottomEl.style.display = 'none';
        }
    } else { 
        bottomEl.style.display = 'none';
        mainEl.classList.add('blank-mode');
        if (pSettings.orientation === 'horizontal') {
            mainEl.classList.add('rotated-landscape');
        } else {
            mainEl.classList.remove('rotated-landscape');
        }
        mainEl.textContent = tSettings.blank.text || "ใส่คำอธิษฐาน";
        applyPreviewStyles(mainEl, tSettings.blank, true);
    }

    let authorText = tanzakuData.meta.author_name.trim();
    if (authorText === "") authorText = `คำอธิษฐานที่ #${tanzakuData.meta.random_id}`; 
    if (tanzakuData.meta.show_date) authorText += `<br><span style="font-size: 8px; opacity: 0.7;">${getCurrentDateString()}</span>`;
    authorEl.innerHTML = authorText;
}

// =========================================
// 11. ระบบของหน้าสรุปและแคปรูปภาพ (1080x1920)
// =========================================
const backgrounds = [
    'url("../asset/bg/1.png")',
    'url("../asset/bg/2.png")',
    'url("../asset/bg/3.png")',
    'url("../asset/bg/4.png")',
    'url("../asset/bg/5.png")'
];
let currentBgIndex = 0;

document.getElementById('submit-wish-btn').addEventListener('click', () => {
    document.getElementById('step3-content').classList.add('hidden');
    document.getElementById('step4-content').classList.remove('hidden');
    document.querySelector('.progress-container').style.display = 'none';
    renderFinalPapers();
    currentBgIndex = 0;
    updateExportBackground();
});

document.getElementById('bg-prev-btn').addEventListener('click', () => {
    currentBgIndex = (currentBgIndex - 1 + backgrounds.length) % backgrounds.length;
    updateExportBackground();
});

document.getElementById('bg-next-btn').addEventListener('click', () => {
    currentBgIndex = (currentBgIndex + 1) % backgrounds.length;
    updateExportBackground();
});

function updateExportBackground() {
    const frame = document.getElementById('export-frame');
    const overlay = document.getElementById('frame-overlay');
    if (backgrounds[currentBgIndex] === 'none') {
        frame.style.backgroundImage = 'none';
        frame.style.backgroundColor = '#f2f2f2';
        overlay.classList.remove('active');
    } else {
        frame.style.backgroundImage = backgrounds[currentBgIndex];
        frame.style.backgroundColor = 'transparent';
        overlay.classList.add('active');
    }
}

function createPaperHTML(tabName) {
    const pSettings = tanzakuData.paper_settings[tabName];
    const tSettings = tanzakuData.text_settings[tabName];
    const paperColor = tanzakuData.paper_settings.color;
    
    let mainStyle = `font-weight: ${tSettings.main.bold ? '700' : '400'}; font-style: ${tSettings.main.italic ? 'italic' : 'normal'}; font-size: ${tSettings.main.size}px; color: ${tSettings.main.color};`;
    let mainClass = "text-main";
    let bottomHtml = '';
    let mainText = '';

    if (pSettings.layout_type === 'standard') {
        mainText = tSettings.main.text || "幸せでありますように";
        if (tSettings.main.align === 'left') mainStyle += 'align-self: flex-start;';
        else if (tSettings.main.align === 'right') mainStyle += 'align-self: flex-end;';
        else mainStyle += 'align-self: center;';
        
        if (pSettings.has_bottom_text) {
            const bSettings = tSettings.bottom;
            const bStyle = `font-weight: ${bSettings.bold ? '700' : '400'}; font-style: ${bSettings.italic ? 'italic' : 'normal'}; font-size: ${bSettings.size}px; color: ${bSettings.color}; text-align: ${bSettings.align};`;
            const bText = (bSettings.text || "ขอให้<br>มีความสุข").replace(/\n/g, '<br>');
            bottomHtml = `<div class="text-bottom" style="${bStyle}">${bText}</div>`;
        }
    } else {
        mainClass += " blank-mode";
        if (pSettings.orientation === 'horizontal') mainClass += " rotated-landscape";
        mainText = (tSettings.blank.text || "ใส่คำอธิษฐาน").replace(/\n/g, '<br>');
        
        const bSettings = tSettings.blank;
        mainStyle = `font-weight: ${bSettings.bold ? '700' : '400'}; font-style: ${bSettings.italic ? 'italic' : 'normal'}; font-size: ${bSettings.size}px; color: ${bSettings.color}; text-align: ${bSettings.align};`;
        if (pSettings.orientation === 'horizontal') {
            // หมุน 90 องศา (ตามเข็มนาฬิกา): ใช้ justify-content คุมซ้าย-ขวาจริงบนกระดาษ
            // (บน(local)->ขวา(จริง), ล่าง(local)->ซ้าย(จริง) ดูคำอธิบายเต็มใน applyPreviewStyles)
            mainStyle += 'align-items: center;';
            if (bSettings.align === 'left') mainStyle += 'justify-content: flex-end;';
            else if (bSettings.align === 'right') mainStyle += 'justify-content: flex-start;';
            else mainStyle += 'justify-content: center;';
        } else {
            if (bSettings.align === 'left') mainStyle += 'align-items: flex-start;';
            else if (bSettings.align === 'right') mainStyle += 'align-items: flex-end;';
            else mainStyle += 'align-items: center;';
        }
    }

    let authorText = tanzakuData.meta.author_name.trim();
    if (authorText === "") authorText = `คำอธิษฐานที่ #${tanzakuData.meta.random_id}`;
    if (tanzakuData.meta.show_date) authorText += `<br><span style="font-size: 11px; opacity: 0.7;">${getCurrentDateString()}</span>`;

    return `
        <div class="tanzaku-paper" style="background-color: ${paperColor}; position: relative;">
            <div class="hole"></div>
            <div class="${mainClass}" style="${mainStyle}">${mainText}</div>
            ${bottomHtml}
            <div class="text-author">${authorText}</div>
        </div>
    `;
}

function renderFinalPapers() {
    const wrapper = document.getElementById('final-papers-wrapper');
    let html = createPaperHTML('front');
    if (tanzakuData.paper_settings.page_count === 2) {
        html += createPaperHTML('back');
    }
    wrapper.innerHTML = html;
}

// --- ปุ่มบันทึกเป็นรูปภาพ (อัปเดต: ตัดโค้ดเจาะรูออก ให้ CSS จัดการ) ---
document.getElementById('save-image-btn').addEventListener('click', async () => {
    const saveBtn = document.getElementById('save-image-btn');
    const originalText = saveBtn.innerText;
    saveBtn.innerText = "กำลังประมวลผล...";
    
    try {
        const exportContainer = document.createElement('div');
        exportContainer.style.width = '1080px';
        exportContainer.style.height = '1920px';
        exportContainer.style.position = 'fixed';
        exportContainer.style.left = '-9999px'; 
        exportContainer.style.top = '0';
        exportContainer.style.display = 'flex';
        exportContainer.style.justifyContent = 'center';
        exportContainer.style.alignItems = 'center';
        exportContainer.style.overflow = 'hidden';
        
        // 1. ใส่แบล็กกราวน์
        if (backgrounds[currentBgIndex] === 'none') {
            exportContainer.style.backgroundColor = '#06113C'; 
        } else {
            exportContainer.style.backgroundImage = backgrounds[currentBgIndex];
            exportContainer.style.backgroundSize = 'cover';
            exportContainer.style.backgroundPosition = 'center';
        }

        // 2. Overlay ดรอปแสง 40% ให้กระดาษเด่น
        const overlay = document.createElement('div');
        overlay.style.position = 'absolute';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100%';
        overlay.style.height = '100%';
        overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.4)';
        overlay.style.zIndex = '1';
        exportContainer.appendChild(overlay);

        // 3. Clone กระดาษ
        const papersClone = document.getElementById('final-papers-wrapper').cloneNode(true);
        papersClone.id = '';
        papersClone.style.transform = 'scale(2)'; 
        papersClone.style.gap = '40px'; 
        papersClone.style.zIndex = '2'; 
        papersClone.style.position = 'relative';

        // ไม่ต้องเจาะรูใน JS แล้ว CSS Mask ทำงานให้ตั้งแต่ต้น
        exportContainer.appendChild(papersClone);
        document.body.appendChild(exportContainer);

        await new Promise(resolve => setTimeout(resolve, 500));

        const canvas = await html2canvas(exportContainer, {
            width: 1080,
            height: 1920,
            scale: 1, 
            useCORS: true,
            backgroundColor: null // สำคัญ: ต้องเป็น null เพื่อให้พื้นหลังโปร่งใสทะลุแบล็กกราวน์มาได้
        });

        const link = document.createElement('a');
        link.download = `Tanabata_Wish_${tanzakuData.meta.random_id}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        
        document.body.removeChild(exportContainer);
    } catch (error) {
        console.error("Export Error:", error);
        alert("เกิดข้อผิดพลาดในการบันทึกภาพครับ");
    } finally {
        saveBtn.innerText = originalText;
    }
});

// =========================================
// 12. ระบบแขวนใบขอพรบนราวไผ่ (หน้าหลัก) + จุดเชื่อม Supabase
// =========================================

// พิกัดราวไผ่ 3 แถว (ตามที่ออกแบบไว้: X วิ่งจาก 70px ถึง 740px ทุกแถว)
const HANG_ROWS = [
    { name: 'top', y: 750 },
    { name: 'middle', y: 940 },
    { name: 'bottom', y: 1145 }
];
const HANG_X_START = 120;
const HANG_X_END = 780;

// เว้นระยะห่างจาก "เสา" ที่ยึดหัวท้ายราวไผ่ทั้ง 2 ฝั่ง (นี่คือสาเหตุที่ใบขอพรบางใบไปติดเสา
// เพราะ 70px/740px ที่ออกแบบไว้ ดันตรงกับตำแหน่งเสาเป๊ะๆ พอสุ่มไปตกช่องริมสุดเลยไปทับเสา)
// ถ้าเปิดดูจริงแล้วยังชิดเสาไปหน่อย ปรับตัวเลขนี้เพิ่ม/ลดได้ตามภาพพื้นหลังจริงเลย
const POLE_CLEARANCE = 55;
const HANG_USABLE_X_START = HANG_X_START + POLE_CLEARANCE;
const HANG_USABLE_X_END = HANG_X_END - POLE_CLEARANCE;

// เก็บพิกัดของใบขอพรทุกใบที่แขวนแล้วในเซสชันนี้ (ใช้เช็คว่าใบใหม่ไปทับใบไหนบ้าง
// เพื่อเอาไว้ทำให้ใบที่โดนทับดูจางลง) พอเชื่อม Supabase จริงแล้ว ค่อยเปลี่ยนไปโหลดจาก DB มาใส่แทน
let hungWishPositions = [];

// เก็บข้อมูลใบขอพรทุกใบที่แขวนแล้วในเซสชันนี้ (เรียงตามลำดับที่แขวน)
// index ในอะเรย์นี้แหละที่ใช้อ้างอิงตอนเปิด preview + กดลูกศรซ้าย-ขวา
// พอเชื่อม Supabase จริงแล้ว ค่อยเปลี่ยนไปโหลดจาก DB มาใส่อะเรย์นี้แทน
let hungWishesList = [];

// หมุนเวียนแถวให้ใบขอพรกระจายทั่วราวไผ่ทั้ง 3 แถวสม่ำเสมอ
// ส่วนตำแหน่ง X ปล่อยให้สุ่มอิสระในช่วงที่ใช้ได้ ทำให้บางครั้งใบขอพรวางเหลื่อม/ทับกันได้ตามธรรมชาติ
// (ไม่ต้องกันชนกันแบบเดิมแล้ว เพราะอยากให้ทับกันได้ - ดู updateOverlapGrayOut)
let hangRowCounter = 0;

// สุ่มพิกัดที่จะเอาไปแขวนใบขอพร คืนค่าเป็น { row, x, y }
function getRandomHangPosition() {
    const r = hangRowCounter % HANG_ROWS.length;
    hangRowCounter++;

    const row = HANG_ROWS[r];
    const x = Math.round(HANG_USABLE_X_START + Math.random() * (HANG_USABLE_X_END - HANG_USABLE_X_START));

    return { row: row.name, x, y: row.y };
}

// ระยะห่างขั้นต่ำ (px) ที่ถือว่า "ทับ/เหลื่อมกัน" อ้างอิงจากความกว้างจริงของใบ (.hung-wish-paper กว้าง 44px)
const HANG_OVERLAP_DISTANCE = 34;

// เช็คว่าใบที่เพิ่งแขวนใหม่ไปทับใบเก่าใบไหนในแถวเดียวกันบ้าง
// ถ้าทับ ให้ใบเก่า (ที่อยู่ชั้นล่าง เพราะ DOM ใหม่จะวางทับอยู่ด้านบนอยู่แล้ว) เปลี่ยนเป็นสีเทาจางลง
function updateOverlapGrayOut(position, paperEl) {
    hungWishPositions.forEach(entry => {
        if (entry.row === position.row && Math.abs(entry.x - position.x) < HANG_OVERLAP_DISTANCE) {
            entry.el.classList.add('is-covered');
        }
    });
    hungWishPositions.push({ row: position.row, x: position.x, el: paperEl });
}

// สร้างใบขอพร (สีตามที่ผู้ใช้เลือก) พร้อมเชือกสั้นๆ แขวนไว้ที่พิกัดที่สุ่มได้
// wishIndex คือ index ของใบนี้ใน hungWishesList (ใช้ตอนกดเปิด preview)
function renderHungWish(record, wishIndex, position) {
    const layer = document.getElementById('hung-wishes-layer');
    if (!layer) return;

    const wishEl = document.createElement('div');
    wishEl.className = 'hung-wish';
    wishEl.style.left = `${position.x}px`;
    wishEl.style.top = `${position.y}px`;
    wishEl.style.animationDelay = `${(Math.random() * 2).toFixed(2)}s`; // ให้แกว่งไม่พร้อมกันทุกใบ ดูมีชีวิตชีวาขึ้น

    wishEl.innerHTML = `
        <div class="hung-wish-string"></div>
        <div class="hung-wish-paper" style="background-color: ${record.paper_settings.color};" data-wish-index="${wishIndex}"></div>
    `;

    const paperEl = wishEl.querySelector('.hung-wish-paper');
    paperEl.addEventListener('click', () => handleHungWishClick(wishIndex, paperEl));

    layer.appendChild(wishEl);

    // ใบใหม่ต่อท้าย DOM เสมอ = อยู่ชั้นบนสุดโดยอัตโนมัติ เช็คว่าไปทับใบเก่าใบไหนแล้วทำให้ใบนั้นจางลง
    updateOverlapGrayOut(position, paperEl);

    return wishEl;
}

// จอที่มีเมาส์ (desktop) ให้ hover ขึ้นกรอบอยู่แล้ว กดครั้งเดียวเปิด preview ได้เลย
// จอสัมผัส (มือถือ/แท็บเล็ต) ไม่มี hover ต้องแตะ 2 ครั้ง: ครั้งแรกไฮไลต์ก่อน ครั้งสองค่อยเปิด preview
let lastTappedWishIndex = null;
function handleHungWishClick(wishIndex, paperEl) {
    const isMouseHoverCapable = window.matchMedia('(hover: hover)').matches;

    if (isMouseHoverCapable) {
        openWishPreview(wishIndex);
        return;
    }

    if (lastTappedWishIndex === wishIndex) {
        openWishPreview(wishIndex);
        lastTappedWishIndex = null;
        document.querySelectorAll('.hung-wish-paper.is-selected').forEach(el => el.classList.remove('is-selected'));
    } else {
        document.querySelectorAll('.hung-wish-paper.is-selected').forEach(el => el.classList.remove('is-selected'));
        paperEl.classList.add('is-selected');
        lastTappedWishIndex = wishIndex;
    }
}

// =========================================
// 13. Modal ส่องดูใบขอพร (preview + flip + ลูกศรเลื่อนดูใบอื่น)
// =========================================
let currentPreviewIndex = 0;
let previewActiveTab = 'front';

function openWishPreview(index) {
    if (hungWishesList.length === 0) return;
    // วนลูปแบบ modulo กันกดลูกศรเกินขอบเฉยๆ (ใบแรก <-> ใบสุดท้ายวนหากันได้)
    currentPreviewIndex = ((index % hungWishesList.length) + hungWishesList.length) % hungWishesList.length;
    previewActiveTab = 'front';
    document.getElementById('wish-preview-overlay').classList.remove('hidden');
    if (typeof resizeWishPreview === 'function') resizeWishPreview();
    renderWishPreview();
}

function renderWishPreview() {
    const record = hungWishesList[currentPreviewIndex];
    const paperEl = document.getElementById('wp-paper');
    const secretCard = document.getElementById('wp-secret-card');
    const flipBtn = document.getElementById('wp-flip-btn');
    const counterEl = document.getElementById('wp-counter');

    counterEl.textContent = `ใบที่ ${currentPreviewIndex + 1} / ${hungWishesList.length}`;

    if (record.meta.privacy === 'private') {
        paperEl.classList.add('hidden');
        flipBtn.classList.add('hidden');
        secretCard.classList.remove('hidden');
        return;
    }

    secretCard.classList.add('hidden');
    paperEl.classList.remove('hidden');
    paperEl.classList.remove('flipping');

    const pSettings = record.paper_settings[previewActiveTab];
    const tSettings = record.text_settings[previewActiveTab];
    paperEl.style.backgroundColor = record.paper_settings.color;

    const mainEl = document.getElementById('wp-text-main');
    const bottomEl = document.getElementById('wp-text-bottom');
    const authorEl = document.getElementById('wp-text-author');

    if (pSettings.layout_type === 'standard') {
        mainEl.classList.remove('blank-mode', 'rotated-landscape');
        mainEl.textContent = tSettings.main.text || "幸せでありますように";
        applyPreviewStyles(mainEl, tSettings.main, false);

        if (pSettings.has_bottom_text) {
            bottomEl.style.display = 'block';
            bottomEl.innerHTML = (tSettings.bottom.text || "ขอให้<br>มีความสุข").replace(/\n/g, '<br>');
            applyPreviewStyles(bottomEl, tSettings.bottom, true);
        } else {
            bottomEl.style.display = 'none';
        }
    } else {
        bottomEl.style.display = 'none';
        mainEl.classList.add('blank-mode');
        if (pSettings.orientation === 'horizontal') {
            mainEl.classList.add('rotated-landscape');
        } else {
            mainEl.classList.remove('rotated-landscape');
        }
        mainEl.textContent = tSettings.blank.text || "ใส่คำอธิษฐาน";
        applyPreviewStyles(mainEl, tSettings.blank, true);
    }

    let authorText = record.meta.author_name.trim();
    // ใบที่แขวนอยู่จริง (มาจาก DB แล้ว) ให้ยึด record.id (primary key จริง) เป็นหลักเสมอ
    // แทนที่จะใช้ meta.random_id ซึ่งเป็นแค่เลขคาดการณ์ตอนก่อน insert
    const displayNumber = record.display_id || record.id;
    if (authorText === "") authorText = `คำอธิษฐานที่ #${displayNumber}`;
    if (record.meta.show_date) authorText += `<br><span style="font-size: 11px; opacity: 0.7;">${record.meta.created_date_str || ''}</span>`;
    authorEl.innerHTML = authorText;

    // โชว์ปุ่ม flip เฉพาะใบที่มี 2 หน้า
    flipBtn.classList.toggle('hidden', record.paper_settings.page_count !== 2);
}

document.getElementById('wp-flip-btn').addEventListener('click', () => {
    const paperEl = document.getElementById('wp-paper');
    paperEl.classList.add('flipping');
    setTimeout(() => {
        previewActiveTab = previewActiveTab === 'front' ? 'back' : 'front';
        renderWishPreview();
        paperEl.classList.remove('flipping');
    }, 300);
});

document.getElementById('wp-prev-btn').addEventListener('click', () => openWishPreview(currentPreviewIndex - 1));
document.getElementById('wp-next-btn').addEventListener('click', () => openWishPreview(currentPreviewIndex + 1));
document.getElementById('wp-close-btn').addEventListener('click', () => {
    document.getElementById('wish-preview-overlay').classList.add('hidden');
});

// อัปเดตสถานะปุ่ม "ส่องคำอธิษฐาน": ยังไม่มีใบขอพรเลย -> ปิดปุ่มจริงๆ (disabled) และเป็นสีเทา
// พอมีใบขอพรใบแรกแขวนแล้ว -> กลับมาเป็นปุ่มปกติ กดได้ทันที
function updatePeekButtonState() {
    const btn = document.getElementById('peek-wish-button');
    if (!btn) return;
    btn.disabled = hungWishesList.length === 0;
}

document.getElementById('peek-wish-button').addEventListener('click', () => {
    if (hungWishesList.length === 0) return; // เผื่อไว้กันเหนียว ปกติปุ่มจะถูก disabled ไปแล้ว
    openWishPreview(hungWishesList.length - 1); // เริ่มจากใบล่าสุด
});

// ตั้งสถานะเริ่มต้นตอนโหลดหน้าเว็บ (ตอนนี้ hungWishesList ยังว่าง ปุ่มจะเป็นสีเทาก่อน)
updatePeekButtonState();

document.getElementById('submit-final-btn').addEventListener('click', async () => {
    const submitBtn = document.getElementById('submit-final-btn');
    submitBtn.disabled = true; // กันคนกดรัว insert ซ้ำ

    // 1. สุ่มตำแหน่งที่จะแขวนใบขอพรนี้บนราวไผ่ แล้วเก็บพิกัดไว้ใน meta
    const hangPosition = getRandomHangPosition();
    tanzakuData.meta.hang_position = hangPosition; // { row, x, y }

    // 2. เก็บ "สำเนา" ข้อมูลใบขอพรนี้แบบ deep copy ไว้ใน hungWishesList
    // (deep copy กันปัญหาถ้า tanzakuData ถูกแก้ต่อสำหรับใบถัดไป จะได้ไม่ไปกระทบใบเก่าที่แขวนไปแล้ว)
    const wishRecord = {
        paper_settings: JSON.parse(JSON.stringify(tanzakuData.paper_settings)),
        text_settings: JSON.parse(JSON.stringify(tanzakuData.text_settings)),
        meta: {
            ...JSON.parse(JSON.stringify(tanzakuData.meta)),
            created_date_str: getCurrentDateString() // จำวันที่ ณ ตอนแขวนไว้ ไม่ใช่วันที่ตอนเปิดดู
        }
    };

    // 3. ยิง insert ขึ้น Supabase ตาราง "wishes"
    // โครงสร้างตาราง (ดู supabase-setup.sql) มีคอลัมน์ paper_settings, text_settings, meta
    // เป็นชนิด jsonb ทั้งหมด เก็บ object ตรงๆ ได้เลยไม่ต้อง stringify เอง
    const { data, error } = await supabaseClient
        .from('wishes')
        .insert([{
            paper_settings: wishRecord.paper_settings,
            text_settings: wishRecord.text_settings,
            meta: wishRecord.meta
        }])
        .select()
        .single();

    if (error) {
        console.error("❌ Insert ขึ้น Supabase ไม่สำเร็จ:", error);
        alert("ขออภัย ส่งคำอธิษฐานไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        submitBtn.disabled = false;
        return;
    }

// เก็บ id จริงจาก DB ไว้ใน record (เผื่อใช้ลบ/แก้ทีหลัง)
    wishRecord.id = data.id;
    wishRecord.display_id = data.display_id; // ดึงเลขลำดับที่แท้จริงมาเก็บไว้
    
    // แทนที่เลขคาดการณ์ด้วยเลขจริงจาก Supabase
    wishRecord.meta.random_id = data.display_id || data.id;

    hungWishesList.push(wishRecord);
    const wishIndex = hungWishesList.length - 1;

    // 4. แสดงใบขอพรแขวนบนไผ่ตามพิกัดและสีที่สุ่มได้ทันที
    renderHungWish(wishRecord, wishIndex, hangPosition);

    // 4.5 มีใบขอพรใบแรกแล้ว -> ปลดล็อกปุ่ม "ส่องคำอธิษฐาน" ให้กดได้ปกติ
    updatePeekButtonState();

    // 5. ปิด modal กลับไปหน้าหลัก
    modalRoot.classList.add('hidden');
    resetModalToStep1();
    submitBtn.disabled = false;
});

// =========================================================
// 14. โหลดใบขอพรทั้งหมดจาก Supabase ตอนเปิดหน้าเว็บครั้งแรก
// เพื่อให้ทุกคนที่เข้าเว็บเห็นใบขอพรของคนอื่นๆ ที่เคยส่งไว้แล้วด้วย
// =========================================================
async function loadWishesFromSupabase() {
    const { data, error } = await supabaseClient
        .from('wishes')
        .select('*')
        .order('created_at', { ascending: true });

    if (error) {
        console.error("❌ โหลดใบขอพรจาก Supabase ไม่สำเร็จ:", error);
        return;
    }

    data.forEach(row => {
        // แปลงแถวจาก DB กลับมาเป็นรูปแบบ record ที่โค้ด render ใช้อยู่แล้ว
        const wishRecord = {
            id: row.id,
            display_id: row.display_id,
            paper_settings: row.paper_settings,
            text_settings: row.text_settings,
            meta: row.meta
        };
        hungWishesList.push(wishRecord);
        const wishIndex = hungWishesList.length - 1;

        // ใช้พิกัดแขวนที่เคยสุ่มไว้ตอน insert (เก็บอยู่ใน meta.hang_position)
        // ถ้าแถวเก่าไม่มีค่านี้ (กรณี insert ก่อนมีฟีเจอร์นี้) ให้สุ่มใหม่กันเหนียว
        const hangPosition = wishRecord.meta.hang_position || getRandomHangPosition();
        renderHungWish(wishRecord, wishIndex, hangPosition);
    });

    updatePeekButtonState();
}

loadWishesFromSupabase();

// =========================================================
// 15. ฟังการเปลี่ยนแปลงแบบ Realtime: มีใบขอพรใหม่จากคนอื่นเข้ามา
// ให้ขึ้นบนราวไผ่ทันทีโดยไม่ต้องรีเฟรชหน้าเว็บ
// หมายเหตุ: ต้องไปเปิด Realtime ให้ตาราง wishes ก่อนที่
// Supabase Dashboard -> Database -> Replication
// =========================================================
supabaseClient
    .channel('public:wishes')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'wishes' }, (payload) => {
        const row = payload.new;

        // กันซ้ำ: ถ้า id นี้มีอยู่แล้วใน hungWishesList (เช่น เป็นใบที่เราส่งเองแล้ว
        // ถูก push ไว้ตั้งแต่ตอน insert สำเร็จ) ไม่ต้อง render ซ้ำอีกรอบ
        if (hungWishesList.some(w => w.id === row.id)) return;

        const wishRecord = {
            id: row.id,
            display_id: row.display_id,
            paper_settings: row.paper_settings,
            text_settings: row.text_settings,
            meta: row.meta
        };
        hungWishesList.push(wishRecord);
        const wishIndex = hungWishesList.length - 1;

        const hangPosition = wishRecord.meta.hang_position || getRandomHangPosition();
        renderHungWish(wishRecord, wishIndex, hangPosition);
        updatePeekButtonState();
    })
    .subscribe();