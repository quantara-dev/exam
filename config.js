// Konfigurasi Supabase
const SUPABASE_URL = "https://nzbuaukqssdaihbpndke.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Be2Kv_M_DIF1BEL7PE-joA_d08eWyCs";
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Global Application State
let schoolList = [];
let examQuestions = [];
let currentIdx = 0;
let answers = {};
let doubtful = {};
let timerSeconds = 75 * 60; // 75 Menit
let timerInterval = null;
let examRunning = false;
let violations = 0;
let currentStudent = null;
let wakeLock = null;

// Global Alarm State
let lastViolationTime = 0;

// Utility Escape HTML
function escapeHtml(text) {
    if (!text) return '';
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
