function startTimer() {
    timerInterval = setInterval(() => {
        timerSeconds--;
        const m = Math.floor(timerSeconds / 60);
        const s = timerSeconds % 60;
        document.getElementById('disp-timer').innerText = 
            `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;

        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            alert("Waktu ujian telah habis!");
            finishExam();
        }
    }, 1000);
}

function renderMath() {
    const examArea = document.getElementById('screen-exam');
    const target = (examArea && !examArea.classList.contains('hidden')) ? examArea : document.body;
    
    if (window.renderMathInElement) {
        renderMathInElement(target, {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '\\[', right: '\\]', display: true },
                { left: '\\(', right: '\\)', display: false },
                { left: '$', right: '$', display: false }
            ],
            ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
            throwOnError: false
        });
    }
}

function hasAnswer(qId) {
    const ans = answers[qId];
    if (ans === undefined || ans === null) return false;
    if (Array.isArray(ans)) return ans.length > 0;
    if (typeof ans === 'object') return Object.keys(ans).length > 0;
    return true;
}

function renderNav() {
    const grid = document.getElementById('st-nav-grid');
    grid.innerHTML = '';
    let answeredCount = 0;

    examQuestions.forEach((q, i) => {
        const btn = document.createElement('button');
        const isAnswered = hasAnswer(q.id);
        const isRagu = !!doubtful[q.id];
        const isCurrent = i === currentIdx;

        if (isAnswered) answeredCount++;

        let statusClasses = "bg-white text-slate-700 border-slate-200 hover:bg-slate-50";

        if (isRagu) {
            statusClasses = "bg-amber-400 text-white font-extrabold border-amber-500 shadow-sm";
        } else if (isAnswered) {
            statusClasses = "bg-emerald-500 text-white font-extrabold border-emerald-600 shadow-sm";
        }

        let activeRing = "";
        if (isCurrent) {
            if (!isRagu && !isAnswered) {
                statusClasses = "bg-purple-50 text-purple-700 border-2 border-purple-600 font-extrabold";
            } else {
                activeRing = "ring-2 ring-purple-600 ring-offset-2";
            }
        }

        btn.className = `h-10 w-full rounded-xl text-xs font-bold border flex items-center justify-center transition duration-150 ${statusClasses} ${activeRing}`;
        btn.innerText = i + 1;
        btn.onclick = () => loadQ(i);
        grid.appendChild(btn);
    });

    document.getElementById('nav-answered-counter').innerText = `${answeredCount} / ${examQuestions.length} Terjawab`;
}

function loadQ(idx) {
    currentIdx = idx;
    const q = examQuestions[idx];

    document.getElementById('st-q-number').innerText = `Soal Nomor ${idx + 1} dari ${examQuestions.length}`;
    document.getElementById('st-q-text').innerText = q.text;

    const badge = document.getElementById('st-q-badge');
    if (q.type === 'PG') {
        badge.innerText = 'Pilihan Ganda';
        badge.className = 'px-3 py-1 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-700 uppercase tracking-wide';
    } else if (q.type === 'PGK') {
        badge.innerText = 'PG Kompleks';
        badge.className = 'px-3 py-1 rounded-full text-[10px] font-extrabold bg-purple-100 text-purple-700 uppercase tracking-wide';
    } else if (q.type === 'KAT' || q.type === 'PG Kategori') {
        badge.innerText = 'Benar / Salah';
        badge.className = 'px-3 py-1 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 uppercase tracking-wide';
    }

    const imgBox = document.getElementById('st-q-image-box');
    const img = document.getElementById('st-q-image');
    if (q.image) {
        img.src = q.image;
        imgBox.classList.remove('hidden');
    } else {
        imgBox.classList.add('hidden');
    }

    updateRaguButtonState();

    const optBox = document.getElementById('st-q-options');
    optBox.innerHTML = '';

    if (q.type === 'PG') {
        q.options.forEach((opt, oIdx) => {
            const letter = String.fromCharCode(65 + oIdx);
            const isSel = answers[q.id] === oIdx;

            const label = document.createElement('label');
            label.className = `flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-2xl border cursor-pointer transition ${isSel ? 'border-purple-600 bg-purple-50/80 font-bold shadow-sm' : 'border-slate-200 bg-white/70 hover:bg-white'}`;
            
            label.innerHTML = `
                <div class="flex items-center space-x-3 w-full">
                    <input type="radio" name="st_ans_pg" value="${oIdx}" ${isSel ? 'checked' : ''} onchange="selPG(${oIdx})" class="w-4 h-4 text-purple-600 focus:ring-purple-500">
                    <span class="w-7 h-7 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs shrink-0">${letter}</span>
                    <span class="text-sm text-slate-800 leading-snug">${escapeHtml(opt.text)}</span>
                </div>
                ${opt.image ? `<img src="${opt.image}" onclick="event.stopPropagation(); openImageModal(this.src)" title="Klik untuk memperbesar" class="h-16 w-auto rounded-xl border object-contain mt-2 sm:mt-0 pl-10 sm:pl-0 cursor-zoom-in hover:opacity-90">` : ''}
            `;
            optBox.appendChild(label);
        });

    } else if (q.type === 'PGK') {
        const cur = answers[q.id] || [];
        q.options.forEach((opt, oIdx) => {
            const letter = String.fromCharCode(65 + oIdx);
            const isSel = cur.includes(oIdx);

            const label = document.createElement('label');
            label.className = `flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-2xl border cursor-pointer transition ${isSel ? 'border-purple-600 bg-purple-50/80 font-bold shadow-sm' : 'border-slate-200 bg-white/70 hover:bg-white'}`;
            
            label.innerHTML = `
                <div class="flex items-center space-x-3 w-full">
                    <input type="checkbox" ${isSel ? 'checked' : ''} onchange="togglePGK(${oIdx})" class="w-4 h-4 text-purple-600 rounded focus:ring-purple-500">
                    <span class="w-7 h-7 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs shrink-0">${letter}</span>
                    <span class="text-sm text-slate-800 leading-snug">${escapeHtml(opt.text)}</span>
                </div>
                ${opt.image ? `<img src="${opt.image}" onclick="event.stopPropagation(); openImageModal(this.src)" title="Klik untuk memperbesar" class="h-16 w-auto rounded-xl border object-contain mt-2 sm:mt-0 pl-10 sm:pl-0 cursor-zoom-in hover:opacity-90">` : ''}
            `;
            optBox.appendChild(label);
        });

    } else if (q.type === 'KAT' || q.type === 'PG Kategori') {
        const cur = answers[q.id] || {};
        const lbl1 = (q.catLabels && q.catLabels[0]) || 'Benar';
        const lbl2 = (q.catLabels && q.catLabels[1]) || 'Salah';

        const tableWrap = document.createElement('div');
        tableWrap.className = "overflow-x-auto border border-slate-200 rounded-2xl bg-white/80 shadow-sm";
        tableWrap.innerHTML = `
            <table class="w-full text-left text-sm">
                <thead class="bg-slate-50 text-slate-600 text-xs uppercase font-extrabold border-b">
                    <tr>
                        <th class="p-3.5 w-10 text-center">No</th>
                        <th class="p-3.5">Pernyataan</th>
                        <th class="p-3.5 w-28 text-center text-emerald-700">${escapeHtml(lbl1)}</th>
                        <th class="p-3.5 w-28 text-center text-rose-700">${escapeHtml(lbl2)}</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    ${(q.catRows || []).map((r, rIdx) => `
                        <tr class="hover:bg-purple-50/40 transition">
                            <td class="p-3.5 text-center text-xs font-bold text-slate-400">${rIdx + 1}</td>
                            <td class="p-3.5 text-xs sm:text-sm text-slate-800 font-medium">${escapeHtml(r.text)}</td>
                            <td class="p-3.5 text-center">
                                <input type="radio" name="cat_${r.id}" value="0" ${cur[r.id] === 0 ? 'checked' : ''} onchange="selKAT('${r.id}', 0)" class="w-4 h-4 text-emerald-600 focus:ring-emerald-500">
                            </td>
                            <td class="p-3.5 text-center">
                                <input type="radio" name="cat_${r.id}" value="1" ${cur[r.id] === 1 ? 'checked' : ''} onchange="selKAT('${r.id}', 1)" class="w-4 h-4 text-rose-600 focus:ring-rose-500">
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        optBox.appendChild(tableWrap);
    }

    document.getElementById('btn-st-prev').style.visibility = idx === 0 ? 'hidden' : 'visible';
    const nextLabel = document.getElementById('next-label-text');
    const isLast = idx === examQuestions.length - 1;
    if (nextLabel) {
        nextLabel.innerText = isLast ? 'Selesai' : 'Selanjutnya';
    }

    renderNav();
    setTimeout(renderMath, 15);
}

function selPG(optIdx) {
    answers[examQuestions[currentIdx].id] = optIdx;
    renderNav();
    loadQ(currentIdx);
}

function togglePGK(optIdx) {
    const q = examQuestions[currentIdx];
    let list = answers[q.id] || [];
    if (list.includes(optIdx)) list = list.filter(i => i !== optIdx);
    else { list.push(optIdx); list.sort(); }

    if (list.length === 0) delete answers[q.id];
    else answers[q.id] = list;

    renderNav();
    loadQ(currentIdx);
}

function selKAT(rowId, val) {
    const q = examQuestions[currentIdx];
    let st = answers[q.id] || {};
    st[rowId] = val;
    answers[q.id] = st;
    renderNav();
}

function toggleRaguCurrent() {
    const qId = examQuestions[currentIdx].id;
    doubtful[qId] = !doubtful[qId];
    updateRaguButtonState();
    renderNav();
}

function updateRaguButtonState() {
    const qId = examQuestions[currentIdx].id;
    const isRagu = !!doubtful[qId];
    const btn = document.getElementById('btn-st-ragu');
    const label = document.getElementById('ragu-label');

    if (isRagu) {
        btn.className = "w-full h-12 px-3 rounded-2xl border border-amber-400 text-white bg-amber-400 hover:bg-amber-500 font-bold text-xs sm:text-sm transition flex items-center justify-center space-x-1.5 shadow-sm";
        label.innerText = "Batal Ragu";
    } else {
        btn.className = "w-full h-12 px-3 rounded-2xl border border-amber-300 text-amber-700 bg-amber-50 hover:bg-amber-100 font-bold text-xs sm:text-sm transition flex items-center justify-center space-x-1.5 shadow-sm";
        label.innerText = "Ragu-ragu";
    }
}

function navQuestion(dir) {
    const next = currentIdx + dir;
    if (next >= 0 && next < examQuestions.length) {
        loadQ(next);
    } else if (next >= examQuestions.length) {
        openSubmitModal();
    }
}

function openSubmitModal() {
    let answeredCount = 0;
    let raguCount = 0;

    examQuestions.forEach(q => {
        if (hasAnswer(q.id)) answeredCount++;
        if (doubtful[q.id]) raguCount++;
    });

    document.getElementById('sum-modal-answered').innerText = answeredCount;
    document.getElementById('sum-modal-ragu').innerText = raguCount;
    document.getElementById('sum-modal-empty').innerText = examQuestions.length - answeredCount;

    const raguAlert = document.getElementById('ragu-alert-text');
    if (raguCount > 0) raguAlert.classList.remove('hidden');
    else raguAlert.classList.add('hidden');

    document.getElementById('modal-submit').classList.remove('hidden');
}

function closeSubmitModal() {
    document.getElementById('modal-submit').classList.add('hidden');
}

function openImageModal(imgSrc) {
    if (!imgSrc) return;
    const modal = document.getElementById('image-modal');
    const modalImg = document.getElementById('image-modal-content');
    modalImg.src = imgSrc;
    modal.classList.remove('hidden');
}

function closeImageModal() {
    const modal = document.getElementById('image-modal');
    modal.classList.add('hidden');
    document.getElementById('image-modal-content').src = '';
}

async function finishExam() {
    examRunning = false;
    clearInterval(timerInterval);
    stopViolationAlarm();
    releaseWakeLock();
    closeSubmitModal();

    if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
    }

    document.getElementById('screen-exam').classList.add('hidden');
    document.getElementById('screen-result').classList.remove('hidden');

    let totalScore = 0;
    let maxScore = 0;
    let questionsStatus = {};
    let answeredCount = 0;

    const answersGridEl = document.getElementById('res-answers-grid');
    answersGridEl.innerHTML = '';

    examQuestions.forEach((q, idx) => {
        const pts = q.points || 10;
        maxScore += pts;
        let status = "salah";
        let earnedPoints = 0;
        let studentDisplayAns = "-";

        if (q.type === 'PG') {
            const ans = answers[q.id];
            if (ans !== undefined) {
                studentDisplayAns = String.fromCharCode(65 + ans);
                answeredCount++;
                if (ans === q.correctKey) {
                    status = "benar";
                    earnedPoints = pts;
                }
            }

        } else if (q.type === 'PGK') {
            const ans = answers[q.id] || [];
            const keys = q.correctKeys || [];
            if (ans.length > 0) {
                studentDisplayAns = ans.map(i => String.fromCharCode(65 + i)).join(', ');
                answeredCount++;
            }

            const isAllCorrectSelected = keys.length > 0 && 
                                         ans.length === keys.length && 
                                         ans.every(k => keys.includes(k));

            if (isAllCorrectSelected) {
                status = "benar";
                earnedPoints = pts;
            } else {
                status = "salah";
                earnedPoints = 0;
            }

        } else if (q.type === 'KAT' || q.type === 'PG Kategori') {
            const ans = answers[q.id] || {};
            const rows = q.catRows || [];
            const answeredRows = Object.keys(ans);
            
            if (answeredRows.length > 0) {
                answeredCount++;
                studentDisplayAns = rows.map(r => ans[r.id] !== undefined ? (ans[r.id] === 0 ? 'B' : 'S') : '-').join(', ');
            }

            let rCount = 0;
            rows.forEach(r => {
                if (ans[r.id] === r.key) rCount++;
            });

            if (rCount === rows.length) {
                status = "benar";
                earnedPoints = pts;
            } else if (rCount > 0) {
                status = "sebagian";
                earnedPoints = Math.round((rCount / rows.length) * pts);
            }
        }

        totalScore += earnedPoints;
        questionsStatus[q.id] = { status, score: earnedPoints };

        const itemBox = document.createElement('div');
        itemBox.className = "p-2.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between";
        itemBox.innerHTML = `
            <span class="font-extrabold text-xs text-slate-500">No. ${idx + 1}</span>
            <span class="font-extrabold text-xs text-purple-700 bg-purple-100/70 px-2.5 py-0.5 rounded-lg font-mono">${escapeHtml(studentDisplayAns)}</span>
        `;
        answersGridEl.appendChild(itemBox);
    });

    const finalScaledScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
    
    document.getElementById('res-student-name').innerText = currentStudent.student_name;
    document.getElementById('res-student-nisn').innerText = currentStudent.nisn;
    document.getElementById('res-school-name').innerText = currentStudent.school_name;
    
    const now = new Date();
    document.getElementById('res-timestamp').innerText = now.toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' });
    
    document.getElementById('res-score').innerText = finalScaledScore;
    document.getElementById('res-answered-total').innerText = `${answeredCount} / ${examQuestions.length} Terjawab`;
    document.getElementById('disp-violation-status').innerText = `${violations} Kali`;

    const randomDelay = Math.floor(Math.random() * 3000);
    setTimeout(async () => {
        if (!currentStudent) return;
        try {
            await supabaseClient.from('exam_submissions').insert([
                {
                    npsn: currentStudent.npsn,
                    nisn: currentStudent.nisn,
                    student_name: currentStudent.student_name,
                    score: finalScaledScore,
                    questions_status: questionsStatus,
                    raw_answers: answers,
                    violations_count: violations
                }
            ]);
        } catch (e) {
            console.error("Gagal merekam data ke Supabase:", e);
        }
    }, randomDelay);
}
