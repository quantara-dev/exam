// 1. Deteksi Perangkat iOS
function isIOSDevice() {
    return [
        'iPad Simulator',
        'iPhone Simulator',
        'iPod Simulator',
        'iPad',
        'iPhone',
        'iPod'
    ].includes(navigator.platform)
    || (navigator.userAgent.includes("Mac") && "ontouchend" in document);
}

// 2. Fullscreen Management
function requestFullscreen() {
    if (isIOSDevice()) {
        console.log("Perangkat iOS terdeteksi: Menjalankan mode kompatibilitas layar.");
        return;
    }
    
    const doc = document.documentElement;
    if (doc.requestFullscreen) doc.requestFullscreen().catch(() => {});
    else if (doc.webkitRequestFullscreen) doc.webkitRequestFullscreen().catch(() => {});
}

function resumeExamFromWarning() {
    requestFullscreen();
    requestWakeLock();
    stopViolationAlarm();
    document.getElementById('fs-warning').classList.add('hidden');
}

// 3. Audio Alarm Management
function unlockAudio() {
    const audio = document.getElementById('alarmAudio');
    if (audio) {
        audio.play().then(() => {
            audio.pause();
            audio.currentTime = 0;
        }).catch(() => {});
    }
}

function startViolationAlarm() {
    const audio = document.getElementById('alarmAudio');
    if (audio) {
        audio.currentTime = 0;
        audio.play().catch(e => {
            console.warn("Gagal memutar audio alarm:", e);
        });
    }
}

function stopViolationAlarm() {
    const audio = document.getElementById('alarmAudio');
    if (audio) {
        audio.pause();
        audio.currentTime = 0;
    }
}

// 4. Pencatatan Pelanggaran
function recordViolation() {
    const now = Date.now();
    if (now - lastViolationTime < 1200) return;
    
    lastViolationTime = now;
    violations++;
    document.getElementById('violation-count').innerText = violations;

    startViolationAlarm();
}

// 5. Wake Lock API
async function requestWakeLock() {
    if ('wakeLock' in navigator) {
        try {
            wakeLock = await navigator.wakeLock.request('screen');
            wakeLock.addEventListener('release', () => {
                wakeLock = null;
            });
        } catch (err) {
            console.warn(`Gagal mengaktifkan Wake Lock: ${err.message}`);
        }
    }
}

function releaseWakeLock() {
    if (wakeLock !== null) {
        wakeLock.release().then(() => {
            wakeLock = null;
        });
    }
}

// 6. Security Event Listeners
document.addEventListener('fullscreenchange', () => {
    if (isIOSDevice()) return;
    if (examRunning && !document.fullscreenElement) {
        recordViolation();
        document.getElementById('fs-warning').classList.remove('hidden');
    } else if (document.fullscreenElement) {
        document.getElementById('fs-warning').classList.add('hidden');
    }
});

window.addEventListener('blur', () => {
    if (examRunning) {
        recordViolation();
        document.getElementById('fs-warning').classList.remove('hidden');
    }
});

document.addEventListener('visibilitychange', async () => {
    if (examRunning) {
        if (document.visibilityState === 'hidden') {
            recordViolation();
            document.getElementById('fs-warning').classList.remove('hidden');
        } else if (document.visibilityState === 'visible') {
            if (wakeLock === null) {
                await requestWakeLock();
            }
        }
    }
});

window.addEventListener('keydown', (e) => {
    if (examRunning) {
        if (e.key === 'F5' || e.key === 'F12' || 
           (e.ctrlKey && ['r', 'w', 'u', 'i', 'j'].includes(e.key.toLowerCase()))) {
            e.preventDefault();
            return false;
        }
    }
});

window.addEventListener('beforeunload', (e) => {
    if (examRunning) {
        e.preventDefault();
        e.returnValue = 'Ujian sedang berlangsung! Jawaban Anda dapat hilang.';
    }
});
