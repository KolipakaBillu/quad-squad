// ===========================
// DATA STORE (LocalStorage)
// ===========================
const STORAGE_KEYS = {
    medicines: 'medminder_medicines',
    schedules: 'medminder_schedules',
    profile: 'medminder_profile',
    takenToday: 'medminder_taken_today',
};

function loadData(key) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    } catch { return null; }
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function getMedicines() {
    return loadData(STORAGE_KEYS.medicines) || [];
}

function saveMedicines(meds) {
    saveData(STORAGE_KEYS.medicines, meds);
}

function getSchedules() {
    return loadData(STORAGE_KEYS.schedules) || [];
}

function saveSchedules(scheds) {
    saveData(STORAGE_KEYS.schedules, scheds);
}

function getTakenToday() {
    const data = loadData(STORAGE_KEYS.takenToday);
    if (data && data.date === getTodayDateStr()) {
        return data.taken || [];
    }
    return [];
}

function saveTakenToday(takenIds) {
    saveData(STORAGE_KEYS.takenToday, {
        date: getTodayDateStr(),
        taken: takenIds
    });
}

function getTodayDateStr() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}

// ===========================
// CLOCK & DATE
// ===========================
function updateClock() {
    const now = new Date();
    let hours = now.getHours();
    const mins = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    const timeStr = `${String(hours).padStart(2, '0')}:${mins} ${ampm}`;

    document.getElementById('live-clock').textContent = timeStr;

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    document.getElementById('live-date').textContent = `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}`;

    // Update greeting
    updateGreeting(now);

    // Update date subtitle
    updateDateSubtitle(now);
}

function updateGreeting(now) {
    const hour = now.getHours();
    const profile = loadData(STORAGE_KEYS.profile) || { name: 'John' };
    let greet = 'Good morning';
    if (hour >= 12 && hour < 17) greet = 'Good afternoon';
    else if (hour >= 17) greet = 'Good evening';
    document.getElementById('greeting-text').textContent = `${greet}, ${profile.name || 'John'}! 👋`;
    document.getElementById('profile-name').textContent = profile.name || 'John';
}

function updateDateSubtitle(now) {
    const daysLong = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const monthsLong = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const day = now.getDate();
    const suffix = getDaySuffix(day);
    document.getElementById('date-subtitle').textContent = `${daysLong[now.getDay()]}, ${monthsLong[now.getMonth()]} ${day}${suffix}, ${now.getFullYear()}`;
}

function getDaySuffix(d) {
    if (d > 3 && d < 21) return 'th';
    switch (d % 10) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
    }
}

// ===========================
// PAGE NAVIGATION
// ===========================
function switchPage(pageName) {
    // Update pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(`page-${pageName}`).classList.add('active');

    // Update top nav
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll(`.nav-tab[data-page="${pageName}"]`).forEach(t => t.classList.add('active'));

    // Update bottom nav
    document.querySelectorAll('.bottom-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll(`.bottom-tab[data-page="${pageName}"]`).forEach(t => t.classList.add('active'));

    // Scroll to top
    document.getElementById('main-content').scrollTop = 0;

    // Refresh content
    if (pageName === 'dashboard') renderDashboard();
    if (pageName === 'medicines') renderMedicines();
    if (pageName === 'schedules') renderSchedules();
}

// ===========================
// MODAL CONTROLS
// ===========================
function openAddMedicineModal() {
    document.getElementById('add-medicine-modal').style.display = 'flex';
    document.getElementById('med-name').value = '';
    document.getElementById('med-dosage').value = '';
    document.getElementById('med-instructions').value = '';
    document.getElementById('med-pillcount').value = '';
    document.getElementById('med-expiry').value = '';
}

function closeAddMedicineModal() {
    document.getElementById('add-medicine-modal').style.display = 'none';
}

function openAddScheduleModal() {
    const meds = getMedicines();
    const select = document.getElementById('sched-medicine');
    select.innerHTML = '<option value="">-- Choose a medicine --</option>';
    meds.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m.id;
        opt.textContent = `${m.name} (${m.dosage})`;
        select.appendChild(opt);
    });
    document.getElementById('sched-time').value = '';
    document.getElementById('sched-frequency').value = 'daily';
    document.getElementById('sched-notes').value = '';
    document.getElementById('add-schedule-modal').style.display = 'flex';
}

function closeAddScheduleModal() {
    document.getElementById('add-schedule-modal').style.display = 'none';
}

// Close modals on overlay click
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        e.target.style.display = 'none';
    }
});

// ===========================
// ADD MEDICINE
// ===========================
function addMedicine() {
    const name = document.getElementById('med-name').value.trim();
    const dosage = document.getElementById('med-dosage').value.trim();
    const instructions = document.getElementById('med-instructions').value.trim();
    const pillcount = document.getElementById('med-pillcount').value.trim();
    const expiry = document.getElementById('med-expiry').value;

    if (!name) {
        showToast('⚠️ Please enter a medicine name.', 'warning');
        return;
    }
    if (!dosage) {
        showToast('⚠️ Please enter a dosage.', 'warning');
        return;
    }

    const meds = getMedicines();
    meds.push({
        id: Date.now().toString(),
        name,
        dosage,
        instructions,
        pillcount: pillcount ? parseInt(pillcount) : null,
        expiry: expiry || null,
        createdAt: new Date().toISOString()
    });
    saveMedicines(meds);

    closeAddMedicineModal();
    showToast(`✅ ${name} added successfully!`, 'success');
    renderMedicines();
    renderDashboard();
}

function deleteMedicine(id) {
    let meds = getMedicines();
    const med = meds.find(m => m.id === id);
    meds = meds.filter(m => m.id !== id);
    saveMedicines(meds);

    // Also remove associated schedules
    let scheds = getSchedules();
    scheds = scheds.filter(s => s.medicineId !== id);
    saveSchedules(scheds);

    showToast(`🗑️ ${med?.name || 'Medicine'} removed.`, 'info');
    renderMedicines();
    renderSchedules();
    renderDashboard();
}

// ===========================
// ADD SCHEDULE
// ===========================
function addSchedule() {
    const medicineId = document.getElementById('sched-medicine').value;
    const time = document.getElementById('sched-time').value;
    const frequency = document.getElementById('sched-frequency').value;
    const notes = document.getElementById('sched-notes').value.trim();

    if (!medicineId) {
        showToast('⚠️ Please select a medicine.', 'warning');
        return;
    }
    if (!time) {
        showToast('⚠️ Please set a time.', 'warning');
        return;
    }

    const meds = getMedicines();
    const med = meds.find(m => m.id === medicineId);

    const scheds = getSchedules();
    scheds.push({
        id: Date.now().toString(),
        medicineId,
        medicineName: med ? med.name : 'Unknown',
        medicineDosage: med ? med.dosage : '',
        time,
        frequency,
        notes,
        createdAt: new Date().toISOString()
    });
    saveSchedules(scheds);

    closeAddScheduleModal();
    showToast(`✅ Schedule for ${med?.name || 'medicine'} at ${formatTime(time)} added!`, 'success');
    renderSchedules();
    renderDashboard();
}

function deleteSchedule(id) {
    let scheds = getSchedules();
    scheds = scheds.filter(s => s.id !== id);
    saveSchedules(scheds);
    showToast('🗑️ Schedule removed.', 'info');
    renderSchedules();
    renderDashboard();
}

// ===========================
// MARK AS TAKEN
// ===========================
function markAsTaken(scheduleId) {
    const taken = getTakenToday();
    if (!taken.includes(scheduleId)) {
        taken.push(scheduleId);
        saveTakenToday(taken);
    }
    showToast('✅ Medicine marked as taken!', 'success');
    renderDashboard();
    renderSchedules();
}

function unmarkTaken(scheduleId) {
    let taken = getTakenToday();
    taken = taken.filter(id => id !== scheduleId);
    saveTakenToday(taken);
    renderDashboard();
    renderSchedules();
}

// ===========================
// SCHEDULE STATUS LOGIC
// ===========================
function getScheduleStatus(schedule) {
    const takenToday = getTakenToday();
    const isTaken = takenToday.includes(schedule.id);

    if (isTaken) return 'taken';

    const now = new Date();
    const [schedH, schedM] = schedule.time.split(':').map(Number);
    const schedDate = new Date();
    schedDate.setHours(schedH, schedM, 0, 0);

    const diffMs = now - schedDate;
    const diffMins = diffMs / (1000 * 60);

    if (diffMins > 60) return 'missed';     // More than 60 minutes late = missed
    if (diffMins > 0) return 'late';         // Past time but within 60 min = late/warning
    return 'pending';                        // Future
}

function getMinutesLate(schedule) {
    const now = new Date();
    const [schedH, schedM] = schedule.time.split(':').map(Number);
    const schedDate = new Date();
    schedDate.setHours(schedH, schedM, 0, 0);
    const diffMs = now - schedDate;
    return Math.floor(diffMs / (1000 * 60));
}

function formatTime(timeStr) {
    const [h, m] = timeStr.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, '0')} ${ampm}`;
}

// ===========================
// RENDER DASHBOARD
// ===========================
function renderDashboard() {
    const schedules = getSchedules();
    const takenToday = getTakenToday();

    let total = schedules.length;
    let taken = 0;
    let pending = 0;
    let missed = 0;
    let lateItems = [];

    schedules.forEach(s => {
        const status = getScheduleStatus(s);
        if (status === 'taken') taken++;
        else if (status === 'missed') missed++;
        else if (status === 'late') {
            pending++;
            lateItems.push(s);
        }
        else pending++;
    });

    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-taken').textContent = taken;
    document.getElementById('stat-pending').textContent = pending;
    document.getElementById('stat-missed').textContent = missed;

    // Render late alerts
    renderLateAlerts(lateItems);

    // Render today's schedule on dashboard
    renderDashboardSchedule(schedules);
}

function renderLateAlerts(lateItems) {
    const container = document.getElementById('late-alerts');

    // Also include missed items
    const schedules = getSchedules();
    const missedItems = schedules.filter(s => getScheduleStatus(s) === 'missed');

    if (lateItems.length === 0 && missedItems.length === 0) {
        container.innerHTML = '';
        return;
    }

    let html = '';

    lateItems.forEach(s => {
        const minsLate = getMinutesLate(s);
        html += `
            <div class="late-alert warning">
                <div class="late-alert-icon">⚠️</div>
                <div class="late-alert-content">
                    <div class="late-alert-title">${s.medicineName} is ${minsLate} min late!</div>
                    <div class="late-alert-message">${s.medicineDosage} was scheduled at ${formatTime(s.time)}</div>
                </div>
                <button class="late-alert-action" onclick="markAsTaken('${s.id}')">Take Now</button>
            </div>
        `;
    });

    missedItems.forEach(s => {
        const minsLate = getMinutesLate(s);
        const hoursLate = Math.floor(minsLate / 60);
        const remainMins = minsLate % 60;
        const lateStr = hoursLate > 0 ? `${hoursLate}h ${remainMins}m` : `${remainMins} min`;
        html += `
            <div class="late-alert danger">
                <div class="late-alert-icon">🚨</div>
                <div class="late-alert-content">
                    <div class="late-alert-title">${s.medicineName} — MISSED!</div>
                    <div class="late-alert-message">${s.medicineDosage} was due at ${formatTime(s.time)} (${lateStr} ago)</div>
                </div>
                <button class="late-alert-action" onclick="markAsTaken('${s.id}')">Mark Taken</button>
            </div>
        `;
    });

    container.innerHTML = html;
}

function renderDashboardSchedule(schedules) {
    const container = document.getElementById('dashboard-schedule-list');

    if (schedules.length === 0) {
        container.innerHTML = '<div class="no-schedule-msg">No schedules for today. Add your medicines and schedules first!</div>';
        return;
    }

    // Sort by time
    const sorted = [...schedules].sort((a, b) => a.time.localeCompare(b.time));
    let html = '';

    sorted.forEach(s => {
        const status = getScheduleStatus(s);
        const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
        const minsLate = getMinutesLate(s);

        html += `
            <div class="schedule-card ${status}">
                <div class="schedule-card-left">
                    <div class="schedule-time-badge">${formatTime(s.time)}</div>
                    <div class="schedule-card-info">
                        <h3>${s.medicineName}</h3>
                        <p>${s.medicineDosage}${s.notes ? ' • ' + s.notes : ''}</p>
                    </div>
                </div>
                <div class="schedule-card-status">
                    <span class="status-badge ${status}">
                        ${status === 'taken' ? '✅' : status === 'missed' ? '❌' : status === 'late' ? '⚠️' : '⏳'} ${statusLabel}
                    </span>
                    ${status === 'late' ? `<span class="late-warning-text">⏰ ${minsLate} min overdue!</span>` : ''}
                    ${status === 'missed' ? `<span class="late-warning-text" style="color:#ef4444;">⏰ ${Math.floor(minsLate/60)}h ${minsLate%60}m overdue!</span>` : ''}
                    ${(status === 'pending' || status === 'late') ? `<button class="btn-success" onclick="markAsTaken('${s.id}')">✅ Take</button>` : ''}
                    ${status === 'missed' ? `<button class="btn-success" onclick="markAsTaken('${s.id}')">Mark Taken</button>` : ''}
                    ${status === 'taken' ? `<button class="btn-small btn-outline-danger" onclick="unmarkTaken('${s.id}')">Undo</button>` : ''}
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

// ===========================
// RENDER MEDICINES PAGE
// ===========================
function renderMedicines() {
    const meds = getMedicines();
    const container = document.getElementById('medicines-list');
    const emptyState = document.getElementById('empty-medicines');

    if (meds.length === 0) {
        container.innerHTML = '';
        container.appendChild(emptyState);
        emptyState.style.display = 'block';
        return;
    }

    let html = '';
    meds.forEach(m => {
        html += `
            <div class="medicine-card">
                <div class="medicine-card-info">
                    <div class="medicine-card-name">💊 ${m.name}</div>
                    <div class="medicine-card-details">
                        <span>💉 ${m.dosage}</span>
                        ${m.instructions ? `<span>📝 ${m.instructions}</span>` : ''}
                        ${m.pillcount ? `<span>💊 ${m.pillcount} pills</span>` : ''}
                        ${m.expiry ? `<span>📅 Exp: ${m.expiry}</span>` : ''}
                    </div>
                </div>
                <div class="medicine-card-actions">
                    <button class="btn-small btn-outline-danger" onclick="deleteMedicine('${m.id}')">🗑️ Delete</button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

// ===========================
// RENDER SCHEDULES PAGE
// ===========================
function renderSchedules() {
    const scheds = getSchedules();
    const container = document.getElementById('schedules-list');
    const emptyState = document.getElementById('empty-schedules');

    if (scheds.length === 0) {
        container.innerHTML = '';
        container.appendChild(emptyState);
        emptyState.style.display = 'block';
        return;
    }

    const sorted = [...scheds].sort((a, b) => a.time.localeCompare(b.time));
    let html = '';

    sorted.forEach(s => {
        const status = getScheduleStatus(s);
        const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
        const minsLate = getMinutesLate(s);

        html += `
            <div class="schedule-card ${status}">
                <div class="schedule-card-left">
                    <div class="schedule-time-badge">${formatTime(s.time)}</div>
                    <div class="schedule-card-info">
                        <h3>${s.medicineName}</h3>
                        <p>${s.medicineDosage} • ${s.frequency}${s.notes ? ' • ' + s.notes : ''}</p>
                    </div>
                </div>
                <div class="schedule-card-status">
                    <span class="status-badge ${status}">
                        ${status === 'taken' ? '✅' : status === 'missed' ? '❌' : status === 'late' ? '⚠️' : '⏳'} ${statusLabel}
                    </span>
                    ${status === 'late' ? `<span class="late-warning-text">⏰ ${minsLate} min overdue!</span>` : ''}
                    ${status === 'missed' ? `<span class="late-warning-text" style="color:#ef4444;">⏰ ${Math.floor(minsLate/60)}h ${minsLate%60}m overdue!</span>` : ''}
                    ${(status === 'pending' || status === 'late') ? `<button class="btn-success" onclick="markAsTaken('${s.id}')">✅ Take</button>` : ''}
                    ${status === 'missed' ? `<button class="btn-success" onclick="markAsTaken('${s.id}')">Mark Taken</button>` : ''}
                    ${status === 'taken' ? `<button class="btn-small btn-outline-danger" onclick="unmarkTaken('${s.id}')">Undo</button>` : ''}
                    <button class="btn-small btn-outline-danger" onclick="deleteSchedule('${s.id}')" style="margin-top:4px;">🗑️ Remove</button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

// ===========================
// PROFILE
// ===========================
function loadProfile() {
    const profile = loadData(STORAGE_KEYS.profile) || {};
    document.getElementById('profile-fullname').value = profile.name || 'John';
    document.getElementById('profile-age').value = profile.age || '65';
    document.getElementById('profile-emergency').value = profile.emergency || '';
    document.getElementById('profile-notifications').checked = profile.notifications !== false;
    document.getElementById('profile-sound').checked = profile.sound !== false;
}

function saveProfile() {
    const profile = {
        name: document.getElementById('profile-fullname').value.trim() || 'John',
        age: document.getElementById('profile-age').value,
        emergency: document.getElementById('profile-emergency').value,
        notifications: document.getElementById('profile-notifications').checked,
        sound: document.getElementById('profile-sound').checked,
    };
    saveData(STORAGE_KEYS.profile, profile);
    updateGreeting(new Date());
}

// ===========================
// TOAST NOTIFICATIONS
// ===========================
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = 'ℹ️';
    if (type === 'success') icon = '✅';
    if (type === 'warning') icon = '⚠️';
    if (type === 'danger') icon = '🚨';

    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 5000);
}

// ===========================
// LATE MEDICINE CHECK (runs every 30 seconds)
// ===========================
let lastNotifiedSchedules = new Set();

function checkLateMedicines() {
    const schedules = getSchedules();
    const takenToday = getTakenToday();
    const profile = loadData(STORAGE_KEYS.profile) || {};

    if (profile.notifications === false) return;

    schedules.forEach(s => {
        if (takenToday.includes(s.id)) return; // Already taken

        const status = getScheduleStatus(s);
        const minsLate = getMinutesLate(s);

        // Notify at these thresholds: 1min, 5min, 15min, 30min, 60min
        const thresholds = [1, 5, 15, 30, 60];
        thresholds.forEach(threshold => {
            const notifyKey = `${s.id}_${threshold}`;
            if (minsLate >= threshold && !lastNotifiedSchedules.has(notifyKey)) {
                lastNotifiedSchedules.add(notifyKey);

                if (threshold <= 5) {
                    showToast(`⏰ ${s.medicineName} (${s.medicineDosage}) is ${minsLate} minutes late! Please take it now.`, 'warning');
                } else if (threshold <= 30) {
                    showToast(`🚨 WARNING: ${s.medicineName} is ${minsLate} minutes overdue! Scheduled at ${formatTime(s.time)}.`, 'danger');
                } else {
                    showToast(`❌ MISSED: ${s.medicineName} was scheduled at ${formatTime(s.time)} and is over ${minsLate} minutes late!`, 'danger');
                }
            }
        });
    });

    // Also re-render dashboard to update alerts
    if (document.getElementById('page-dashboard').classList.contains('active')) {
        renderDashboard();
    }
}

// ===========================
// INITIALIZATION
// ===========================
function init() {
    updateClock();
    loadProfile();
    renderDashboard();
    renderMedicines();
    renderSchedules();

    // Update clock every second
    setInterval(updateClock, 1000);

    // Check for late medicines every 30 seconds
    setInterval(checkLateMedicines, 30000);

    // Initial late check after 2 seconds
    setTimeout(checkLateMedicines, 2000);
}

// Start the app
document.addEventListener('DOMContentLoaded', init);
