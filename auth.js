document.addEventListener('DOMContentLoaded', () => {
    loadSchoolList();
    restoreSavedStudentId();

    if (isIOSDevice()) {
        const resumeBtn = document.querySelector('#fs-warning button');
        if (resumeBtn) resumeBtn.innerText = 'Lanjutkan Ujian';
    }

    document.addEventListener('click', (e) => {
        if (!e.target.closest('#schoolSearchInput') && !e.target.closest('#schoolDropdown')) {
            document.getElementById('schoolDropdown')?.classList.add('hidden');
        }
        if (!e.target.closest('#regSchoolInput') && !e.target.closest('#regSchoolDropdown')) {
            document.getElementById('regSchoolDropdown')?.classList.add('hidden');
        }
    });
});

async function loadSchoolList() {
    try {
        const { data, error } = await supabaseClient
            .from('schools')
            .select('npsn, school_name, exam_token')
            .order('school_name', { ascending: true });
        if (data) {
            schoolList = data;
        }
    } catch (err) {
        console.warn("Gagal memuat list sekolah:", err);
    }
}

function restoreSavedStudentId() {
    const savedNpsn = localStorage.getItem('to_tka_npsn');
    const savedNisn = localStorage.getItem('to_tka_nisn');
    const savedSchoolName = localStorage.getItem('to_tka_school_name');

    if (savedNpsn && savedNisn) {
        document.getElementById('selectedNpsn').value = savedNpsn;
        document.getElementById('inp-nisn').value = savedNisn;
        document.getElementById('schoolSearchInput').value = savedSchoolName || savedNpsn;
        document.getElementById('chk-remember-me').checked = true;
    }
}

function filterSchoolOptions(query) {
    const dropdown = document.getElementById('schoolDropdown');
    const hiddenNpsn = document.getElementById('selectedNpsn');
    dropdown.innerHTML = '';
    
    const q = (query || '').trim().toLowerCase();
    const filtered = q
        ? schoolList.filter(s => 
            String(s.school_name || '').toLowerCase().includes(q) || 
            String(s.npsn || '').toLowerCase().includes(q)
          )
        : schoolList.slice(0, 50);

    if (filtered.length === 0) {
        dropdown.innerHTML = `<div class="p-3 text-slate-400 text-center">Sekolah tidak ditemukan</div>`;
        dropdown.classList.remove('hidden');
        return;
    }

    filtered.forEach(s => {
        const item = document.createElement('div');
        item.className = "p-3 hover:bg-purple-50 cursor-pointer flex justify-between items-center transition border-b border-slate-50 last:border-none";
        item.innerHTML = `<span>${escapeHtml(s.school_name)}</span><span class="text-[10px] font-bold text-purple-600 bg-purple-100 px-2 py-0.5 rounded-full">${s.npsn}</span>`;
        item.onclick = () => {
            document.getElementById('schoolSearchInput').value = s.school_name;
            hiddenNpsn.value = s.npsn;
            dropdown.classList.add('hidden');
        };
        dropdown.appendChild(item);
    });

    dropdown.classList.remove('hidden');
}

function filterRegSchoolOptions(query) {
    const dropdown = document.getElementById('regSchoolDropdown');
    const hiddenNpsn = document.getElementById('regSelectedNpsn');
    dropdown.innerHTML = '';
    
    const q = (query || '').trim().toLowerCase();
    const filtered = q
        ? schoolList.filter(s => 
            String(s.school_name || '').toLowerCase().includes(q) || 
            String(s.npsn || '').toLowerCase().includes(q)
          )
        : schoolList.slice(0, 50);

    if (filtered.length === 0) {
        dropdown.innerHTML = `<div class="p-3 text-slate-400 text-center">Sekolah tidak ditemukan</div>`;
        dropdown.classList.remove('hidden');
        return;
    }

    filtered.forEach(s => {
        const item = document.createElement('div');
        item.className = "p-3 hover:bg-purple-50 cursor-pointer flex justify-between items-center transition border-b border-slate-50 last:border-none";
        item.innerHTML = `<span>${escapeHtml(s.school_name)}</span><span class="text-[10px] font-bold text-purple-600 bg-purple-100 px-2 py-0.5 rounded-full">${s.npsn}</span>`;
        item.onclick = () => {
            document.getElementById('regSchoolInput').value = s.school_name;
            hiddenNpsn.value = s.npsn;
            dropdown.classList.add('hidden');
        };
        dropdown.appendChild(item);
    });

    dropdown.classList.remove('hidden');
}

function toggleFormAuth(view) {
    const boxLogin = document.getElementById('box-login');
    const boxRegister = document.getElementById('box-register');
    
    document.getElementById('reg-error').classList.add('hidden');
    document.getElementById('login-error').classList.add('hidden');
    if (document.getElementById('reg-token')) document.getElementById('reg-token').value = '';
    
    if (view === 'register') {
        boxLogin.classList.add('hidden');
        boxRegister.classList.remove('hidden');
    } else {
        boxRegister.classList.add('hidden');
        boxLogin.classList.remove('hidden');
    }
}

async function handleStudentRegister() {
    let npsn = document.getElementById('regSelectedNpsn').value.trim();
    const schoolText = document.getElementById('regSchoolInput').value.trim();
    const nisn = document.getElementById('reg-nisn').value.trim().toUpperCase();
    const studentName = document.getElementById('reg-name').value.trim();
    const regToken = document.getElementById('reg-token').value.trim().toUpperCase();
    
    const errBox = document.getElementById('reg-error');
    const succBox = document.getElementById('reg-success');
    const btnSpinner = document.getElementById('btn-reg-spinner');
    const btnText = document.getElementById('btn-reg-text');

    errBox.classList.add('hidden');
    succBox.classList.add('hidden');

    if (!npsn && schoolText) {
        const match = schoolList.find(s => String(s.npsn) === schoolText || String(s.school_name).toLowerCase() === schoolText.toLowerCase());
        if (match) npsn = match.npsn;
    }

    if (!npsn) {
        errBox.innerText = 'Silakan pilih Asal Sekolah dari daftar dropdown!';
        errBox.classList.remove('hidden');
        return;
    }
    if (!nisn || !studentName) {
        errBox.innerText = 'NISN dan Nama Lengkap wajib diisi!';
        errBox.classList.remove('hidden');
        return;
    }
    if (!regToken) {
        errBox.innerText = 'Token Sekolah wajib diisi untuk verifikasi pendaftaran!';
        errBox.classList.remove('hidden');
        return;
    }

    const targetSchool = schoolList.find(s => String(s.npsn) === String(npsn));
    const validToken = (targetSchool && targetSchool.exam_token) ? targetSchool.exam_token.trim().toUpperCase() : 'TKASMP';

    if (regToken !== validToken) {
        errBox.innerText = 'Token Sekolah salah! Pastikan Anda memasukkan token resmi dari sekolah yang dipilih.';
        errBox.classList.remove('hidden');
        return;
    }

    btnSpinner.classList.remove('hidden');
    btnText.innerText = 'Menyimpan...';

    try {
        const { data: existingStudent } = await supabaseClient
            .from('students')
            .select('nisn')
            .eq('npsn', npsn)
            .eq('nisn', nisn)
            .maybeSingle();

        if (existingStudent) {
            throw new Error('NISN sudah terdaftar. Silakan langsung masuk di menu utama.');
        }

        const { error: insertErr } = await supabaseClient
            .from('students')
            .insert([{ npsn, nisn, student_name: studentName }]);

        if (insertErr) {
            throw new Error(`Gagal menyimpan data: ${insertErr.message}`);
        }

        succBox.innerText = 'Pendaftaran berhasil diverifikasi! Mengalihkan ke login...';
        succBox.classList.remove('hidden');

        localStorage.setItem('to_tka_npsn', npsn);
        localStorage.setItem('to_tka_nisn', nisn);
        localStorage.setItem('to_tka_school_name', targetSchool ? targetSchool.school_name : schoolText);

        setTimeout(() => {
            window.location.reload();
        }, 1200);

    } catch (err) {
        errBox.innerText = err.message;
        errBox.classList.remove('hidden');
    } finally {
        btnSpinner.classList.add('hidden');
        btnText.innerText = 'Simpan & Daftar';
    }
}

function isCurrentTimeInSlot(examTimeStr) {
    if (!examTimeStr) return true;
    
    const match = examTimeStr.match(/(\d{1,2})[.:](\d{2})\s*(?:-|s\.?d\.?)\s*(\d{1,2})[.:](\d{2})/i);
    if (!match) return true; 

    const startMinutes = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
    const endMinutes = parseInt(match[3], 10) * 60 + parseInt(match[4], 10);

    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    return currentMinutes >= (startMinutes - 15) && currentMinutes <= endMinutes;
}

async function handleStudentLogin() {
    unlockAudio();

    let npsn = document.getElementById('selectedNpsn').value.trim();
    const schoolSearchText = document.getElementById('schoolSearchInput').value.trim();
    const nisn = document.getElementById('inp-nisn').value.trim().toUpperCase();
    const rememberMe = document.getElementById('chk-remember-me').checked;
    
    const errBox = document.getElementById('login-error');
    const btnSpinner = document.getElementById('btn-login-spinner');
    const btnText = document.getElementById('btn-login-text');

    errBox.classList.add('hidden');

    if (!npsn && schoolSearchText) {
        const match = schoolList.find(s => String(s.npsn) === schoolSearchText || String(s.school_name).toLowerCase() === schoolSearchText.toLowerCase());
        if (match) npsn = match.npsn;
        else npsn = schoolSearchText;
    }

    if (!npsn || !nisn) {
        errBox.innerText = 'Pilih Asal Sekolah dan masukkan NISN Anda!';
        errBox.classList.remove('hidden');
        return;
    }

    btnSpinner.classList.remove('hidden');
    btnText.innerText = 'Memverifikasi...';

    try {
        const { data: studentData, error: studentErr } = await supabaseClient
            .from('students')
            .select('*')
            .eq('npsn', npsn)
            .eq('nisn', nisn)
            .maybeSingle();

        if (studentErr) throw new Error(`Koneksi database bermasalah: ${studentErr.message}`);
        if (!studentData) {
            throw new Error('Data peserta tidak ditemukan. Pastikan asal sekolah dan NISN sudah tepat.');
        }

        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const todayDateStr = `${year}-${month}-${day}`;

        const { data: schedules, error: schedErr } = await supabaseClient
            .from('school_schedules')
            .select('*')
            .eq('npsn', npsn)
            .eq('exam_date', todayDateStr);

        if (schedErr) throw new Error(`Gagal membaca jadwal: ${schedErr.message}`);

        if (!schedules || schedules.length === 0) {
            throw new Error(`Tidak ada jadwal ujian untuk sekolah Anda pada hari ini (${todayDateStr}).`);
        }

        const activeSlot = schedules.find(s => isCurrentTimeInSlot(s.exam_time));

        if (!activeSlot) {
            const daftarSesi = schedules.map(s => s.exam_time).join(', ');
            throw new Error(`Belum masuk jam sesi ujian atau sesi telah selesai. Jadwal hari ini: ${daftarSesi}`);
        }

        const schoolObj = schoolList.find(s => String(s.npsn) === String(npsn));
        currentStudent = {
            ...studentData,
            school_name: schoolObj ? schoolObj.school_name : npsn,
            exam_token: (schoolObj && schoolObj.exam_token) ? schoolObj.exam_token.trim().toUpperCase() : 'TKASMP',
            active_schedule_text: `${activeSlot.exam_date} | ${activeSlot.exam_time}`,
            
            // ---> DIPERBAIKI: Mengambil nama file soal secara dinamis dari database (simulasi / utama)
            question_file: (activeSlot.question_file) ? activeSlot.question_file.trim() : './soal.json'
        };

        if (rememberMe) {
            localStorage.setItem('to_tka_npsn', npsn);
            localStorage.setItem('to_tka_nisn', nisn);
            localStorage.setItem('to_tka_school_name', currentStudent.school_name);
        } else {
            localStorage.removeItem('to_tka_npsn');
            localStorage.removeItem('to_tka_nisn');
            localStorage.removeItem('to_tka_school_name');
        }

        document.getElementById('conf-student-name').innerText = currentStudent.student_name;
        document.getElementById('conf-student-nisn').innerText = currentStudent.nisn;
        document.getElementById('conf-school-name').innerText = currentStudent.school_name;
        document.getElementById('conf-exam-schedule').innerText = currentStudent.active_schedule_text;

        document.getElementById('screen-login').classList.add('hidden');
        document.getElementById('screen-confirm').classList.remove('hidden');

    } catch (err) {
        errBox.innerText = err.message;
        errBox.classList.remove('hidden');
    } finally {
        btnSpinner.classList.add('hidden');
        btnText.innerText = 'Verifikasi Identitas';
    }
}

function cancelToLogin() {
    currentStudent = null;
    document.getElementById('inp-token').value = '';
    document.getElementById('token-error').classList.add('hidden');
    document.getElementById('screen-confirm').classList.add('hidden');
    document.getElementById('screen-login').classList.remove('hidden');
    
    document.getElementById('inp-nisn').value = '';
    localStorage.removeItem('to_tka_nisn');
}

async function validateTokenAndStartExam() {
    unlockAudio();

    const inputToken = document.getElementById('inp-token').value.trim().toUpperCase();
    const tokenErr = document.getElementById('token-error');
    tokenErr.classList.add('hidden');

    if (!inputToken) {
        tokenErr.innerText = 'Masukkan Token Ujian terlebih dahulu!';
        tokenErr.classList.remove('hidden');
        return;
    }

    if (inputToken !== currentStudent.exam_token) {
        tokenErr.innerText = 'Token ujian tidak valid atau belum dirilis untuk sesi ini!';
        tokenErr.classList.remove('hidden');
        return;
    }

    try {
        if (examQuestions.length === 0) {
            // ---> DIPERBAIKI: Membaca file JSON secara dinamis sesuai variabel yang disimpan saat login
            const jsonPath = (currentStudent && currentStudent.question_file) ? currentStudent.question_file : './soal.json';
            const res = await fetch(jsonPath);
            
            if (!res.ok) throw new Error(`Gagal memuat berkas soal ujian (${jsonPath}).`);
            examQuestions = await res.json();
        }

        document.getElementById('disp-s-name').innerText = currentStudent.student_name;
        document.getElementById('disp-s-identity').innerText = `${currentStudent.school_name} | NISN: ${currentStudent.nisn}`;

        requestFullscreen();
        document.getElementById('screen-confirm').classList.add('hidden');
        document.getElementById('screen-exam').classList.remove('hidden');

        examRunning = true;
        renderNav();
        loadQ(0);
        startTimer();
        requestWakeLock();

    } catch (err) {
        tokenErr.innerText = err.message;
        tokenErr.classList.add('hidden');
    }
}
