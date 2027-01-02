'use strict';

const PRESETS = {
  'Toán': { p1: 12, p2: 4, p3: 6, p1Point: 0.25, p2Point: 1, p3Point: 0.5, minutes: 90 },
  'Vật lí': { p1: 18, p2: 4, p3: 6, p1Point: 0.25, p2Point: 1, p3Point: 0.25, minutes: 50 },
  'Hóa học': { p1: 18, p2: 4, p3: 6, p1Point: 0.25, p2Point: 1, p3Point: 0.25, minutes: 50 },
  'Sinh học': { p1: 18, p2: 4, p3: 6, p1Point: 0.25, p2Point: 1, p3Point: 0.25, minutes: 50 },
  'Địa lí': { p1: 18, p2: 4, p3: 6, p1Point: 0.25, p2Point: 1, p3Point: 0.25, minutes: 50 },
  'Lịch sử': { p1: 24, p2: 4, p3: 0, p1Point: 0.25, p2Point: 1, p3Point: 0.25, minutes: 50 },
  'Giáo dục kinh tế - pháp luật': { p1: 24, p2: 4, p3: 0, p1Point: 0.25, p2Point: 1, p3Point: 0.25, minutes: 50 },
  'Tin học': { p1: 24, p2: 6, p3: 0, p1Point: 0.25, p2Point: 1, p3Point: 0.25, minutes: 50 },
  'Công nghệ công nghiệp': { p1: 24, p2: 4, p3: 0, p1Point: 0.25, p2Point: 1, p3Point: 0.25, minutes: 50 },
  'Công nghệ nông nghiệp': { p1: 24, p2: 4, p3: 0, p1Point: 0.25, p2Point: 1, p3Point: 0.25, minutes: 50 },
  'Ngoại ngữ': { p1: 40, p2: 0, p3: 0, p1Point: 0.25, p2Point: 1, p3Point: 0.25, minutes: 50 }
};
const STORE_KEY = 'omr_teacher_app_v1';
const SCAN_SBD_PREF_KEY = 'cham_tn_scan_sbd_required_v1';
const FORM_TYPES = { 'BGD-HTK-NEW': 'Phiếu BGD-HTK (mẫu mới)', 'BGD-HTK': 'Phiếu BGD-HTK (mẫu cũ)', 'BGD-TVL': 'Phiếu BGD-TVL' };
const isHTKFormType = value => String(value || '').startsWith('BGD-HTK');
const DB_NAME = 'omr_teacher_images_v1';
const DB_STORE = 'images';
const $ = (id) => document.getElementById(id);
const clone = (v) => JSON.parse(JSON.stringify(v));
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const normalizeText = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]/g, '');
const normalizeCode = (v) => {
  const digits = String(v ?? '').trim().replace(/\D/g, '');
  return digits ? digits.slice(-4).padStart(4, '0') : '';
};
const defaultConfig = () => ({ subject: 'Toán', ...clone(PRESETS['Toán']), custom: false });
const emptyKey = () => ({ p1: Array(40).fill(''), p2: Array.from({ length: 8 }, () => Array(4).fill('')), p3: Array(6).fill('') });
const emptyCodeExceptions = () => ({ p1: {}, p2: {}, p3: {} });

function normalizeCodeExceptions(raw) {
  const out = emptyCodeExceptions();
  if (!raw || typeof raw !== 'object') return out;
  for (const [q, item] of Object.entries(raw.p1 || {})) {
    const index = Number(q);
    if (!Number.isInteger(index) || index < 0 || index >= 40 || !item || typeof item !== 'object') continue;
    if (item.mode === 'full') out.p1[index] = { mode: 'full' };
    else if (item.mode === 'multi') {
      const accepted = [...new Set((Array.isArray(item.accepted) ? item.accepted : []).map(v => String(v).trim().toUpperCase()).filter(v => ['A','B','C','D'].includes(v)))];
      if (accepted.length) out.p1[index] = { mode: 'multi', accepted };
    }
  }
  for (const [q, item] of Object.entries(raw.p2 || {})) {
    const index = Number(q);
    if (!Number.isInteger(index) || index < 0 || index >= 8 || !item || typeof item !== 'object') continue;
    if (item.mode === 'full') out.p2[index] = { mode: 'full' };
    else {
      const alwaysCorrectItems = [...new Set((Array.isArray(item.alwaysCorrectItems) ? item.alwaysCorrectItems : []).map(Number).filter(v => Number.isInteger(v) && v >= 0 && v < 4))];
      if (alwaysCorrectItems.length) out.p2[index] = { mode: 'items', alwaysCorrectItems };
    }
  }
  for (const [q, item] of Object.entries(raw.p3 || {})) {
    const index = Number(q);
    if (Number.isInteger(index) && index >= 0 && index < 6 && item?.mode === 'full') out.p3[index] = { mode: 'full' };
  }
  return out;
}

function normalizeSessionExceptions(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [code, value] of Object.entries(raw)) {
    const normalized = normalizeCode(code);
    if (/^\d{4}$/.test(normalized)) {
      const clean = normalizeCodeExceptions(value);
      if (Object.keys(clean.p1).length || Object.keys(clean.p2).length || Object.keys(clean.p3).length) out[normalized] = clean;
    }
  }
  return out;
}

let config = defaultConfig();
let answerKeys = { '0001': emptyKey() };
let scoringExceptions = {};
let exceptionTab = 'p1';
let exceptionPanelOpen = false;
let rosterSbd = [];
let rosterEntries = []; // {stt, sbd, name, className, room, score, note}
let scanContext = { room: '', className: '', mode: 'room' };
let activeFormType = 'BGD-HTK';
let scanGroupMode = 'room';
let savedScanGroupsBySession = {}; // { [sessionId]: { room: string[], class: string[] } }
let activeCode = '0001';
let keyTab = 'p1';
let records = [];
let sessions = [];
let activeSessionId = '';
let currentEditId = null;
let cameraStream = null;
let qualityTimer = null;
let qualityBusy = false;
let stableSince = 0;
let badQualityFrames = 0;
let autoLocked = false;
let scanBusy = false;
let worker = null;
let workerSeq = 0;
const workerPending = new Map();
let dbPromise = null;
let audioCtx = null;
let toastTimer = null;
let resultImageObjectUrl = null;
let lastScanRecordId = null;
let lastCameraIdentityRejected = false;
let cameraResultTimer = null;
let manualAnswerDraftSnapshot = null;
let manualAnswerDraftActive = false;
let sessionDetailsOpenId = null;
// Shared stability gate: inspect 3 consecutive camera samples, accept at least
// 2 valid detections spanning 800 ms. A 400 ms sampling interval gives the
// 3-sample window enough time while remaining responsive on mobile devices.
const CAMERA_STABILITY_WINDOW = 3;
const CAMERA_STABILITY_MIN_VALID = 2;
const CAMERA_STABILITY_MIN_AGE_MS = 800;
const CAMERA_STABILITY_MOTION_PX = 4.2;
const CAMERA_QUALITY_INTERVAL_MS = 400;
const SCAN_NEXT_DELAY_STORAGE_KEY = 'cham_tn_next_scan_delay_seconds_v1';
const SCAN_NEXT_DELAY_OPTIONS = [0, 1, 2, 3, 5, 8, 10];
function getNextScanDelaySeconds() {
  try {
    const raw = localStorage.getItem(SCAN_NEXT_DELAY_STORAGE_KEY);
    if (raw == null || raw === '') return 5;
    const saved = Number(raw);
    return SCAN_NEXT_DELAY_OPTIONS.includes(saved) ? saved : 5;
  } catch (_) { return 5; }
}
function getNextScanDelayMs() { return getNextScanDelaySeconds() * 1000; }
function initializeNextScanDelayControl() {
  const select = $('nextScanDelaySeconds');
  if (!select) return;
  select.value = String(getNextScanDelaySeconds());
  select.addEventListener('change', () => {
    const seconds = Number(select.value);
    const safeSeconds = SCAN_NEXT_DELAY_OPTIONS.includes(seconds) ? seconds : 5;
    select.value = String(safeSeconds);
    try { localStorage.setItem(SCAN_NEXT_DELAY_STORAGE_KEY, String(safeSeconds)); } catch (_) {}
    toast(safeSeconds === 0
      ? 'Đã đặt thời gian chờ 0 giây · có thể quét phiếu tiếp theo ngay khi sẵn sàng.'
      : `Đã đặt thời gian chờ ${safeSeconds} giây giữa hai phiếu.`);
  });
}
let cameraStabilitySamples = [];
let cameraStableReady = false;
let autoCaptureBlockedUntil = 0;
// After a completed camera scan, apply the delay selected on the pre-camera screen.
// The camera never waits for the previous sheet to disappear.
let cameraPostScanReadyAt = 0;
let cameraCandidates = [];
let selectedCameraCandidateCenter = null;
let latestCameraCandidate = null;

function makeSessionId() {
  return `SES-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`;
}

function getActiveSession() {
  return sessions.find(s => s.id === activeSessionId) || null;
}

function getActiveFormType() {
  const session = getActiveSession();
  const value = session?.formType || activeFormType;
  return Object.prototype.hasOwnProperty.call(FORM_TYPES, value) ? value : 'BGD-HTK';
}

function getRecordSession(record) {
  return sessions.find(s => s.id === record?.sessionId) || null;
}

function getRecordConfig(record) {
  const session = getRecordSession(record);
  if (session?.config) return session.config;
  return config;
}

function getRecordAnswerKeys(record) {
  const session = getRecordSession(record);
  return session?.answerKeys || answerKeys;
}

function normalizeSessionObject(session) {
  const subject = session.subject || session.config?.subject || 'Toán';
  const formType = Object.prototype.hasOwnProperty.call(FORM_TYPES, session.formType) ? session.formType : 'BGD-TVL';
  const base = PRESETS[subject] ? clone(PRESETS[subject]) : {
    subject: 'Môn khác', p1: 40, p2: 0, p3: 0,
    p1Point: 0.25, p2Point: 1, p3Point: 0.25, minutes: 50, custom: true
  };
  const cfg = { ...base, ...(session.config || {}), subject };
  cfg.custom = subject === 'Môn khác' || !!cfg.custom;
  cfg.p1Point = Number.isFinite(Number(cfg.p1Point)) ? Number(cfg.p1Point) : 0.25;
  cfg.p2Point = Number.isFinite(Number(cfg.p2Point)) ? Number(cfg.p2Point) : 1;
  cfg.p3Point = Number.isFinite(Number(cfg.p3Point)) ? Number(cfg.p3Point) : 0.25;
  delete cfg.reviewThreshold; // V1.4 no longer uses low-score review status.
  return {
    id: session.id || makeSessionId(), name: session.name || `Phiên ${subject}`,
    subject, formType, config: cfg,
    answerKeys: session.answerKeys && Object.keys(session.answerKeys).length ? session.answerKeys : { '0001': emptyKey() },
    scoringExceptions: normalizeSessionExceptions(session.scoringExceptions),
    rosterSbd: Array.isArray(session.rosterSbd) ? session.rosterSbd : [],
    rosterEntries: normalizeRosterEntries(session.rosterEntries || session.rosterSbd || []),
    activeCode: session.activeCode || '0001', createdAt: session.createdAt || new Date().toISOString()
  };
}

function persistActiveSession() {
  const session = getActiveSession();
  if (!session) return;
  session.subject = config.subject;
  session.formType = activeFormType;
  session.config = clone(config);
  session.answerKeys = clone(answerKeys);
  session.scoringExceptions = clone(scoringExceptions);
  session.rosterSbd = [...rosterSbd];
  session.rosterEntries = clone(rosterEntries);
  session.activeCode = activeCode;
}

function applySession(session) {
  if (!session) return;
  activeFormType = Object.prototype.hasOwnProperty.call(FORM_TYPES, session.formType) ? session.formType : 'BGD-TVL';
  config = clone(session.config || defaultConfig());
  answerKeys = clone(session.answerKeys || { '0001': emptyKey() });
  scoringExceptions = normalizeSessionExceptions(session.scoringExceptions);
  rosterEntries = normalizeRosterEntries(session.rosterEntries || session.rosterSbd || []);
  rosterSbd = rosterEntries.map(x => x.sbd).filter(Boolean);
  activeCode = answerKeys[session.activeCode] ? session.activeCode : Object.keys(answerKeys)[0] || '0001';
  if (!Object.keys(answerKeys).length) answerKeys = { '0001': emptyKey() };
}

function normalizeSavedScanGroups(raw) {
  const output = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return output;
  for (const [sessionId, groups] of Object.entries(raw)) {
    if (!sessionId || !groups || typeof groups !== 'object') continue;
    const normalized = { room: [], class: [] };
    for (const mode of ['room', 'class']) {
      const source = Array.isArray(groups[mode]) ? groups[mode] : [];
      const seen = new Set();
      for (const item of source) {
        const value = String(item ?? '').trim().slice(0, 40);
        const key = normalizeText(value);
        if (!value || !key || seen.has(key)) continue;
        seen.add(key);
        normalized[mode].push(value);
        if (normalized[mode].length >= 100) break;
      }
    }
    output[sessionId] = normalized;
  }
  return output;
}

function getActiveSessionSavedGroups() {
  if (!activeSessionId) return { room: [], class: [] };
  if (!savedScanGroupsBySession[activeSessionId]) savedScanGroupsBySession[activeSessionId] = { room: [], class: [] };
  return savedScanGroupsBySession[activeSessionId];
}

function restoreLastSavedScanGroupForActiveSession() {
  const mode = scanGroupMode === 'class' ? 'class' : 'room';
  const value = getActiveSessionSavedGroups()[mode]?.[0] || '';
  $('scanGroupValue').value = value;
  scanContext = { room: '', className: '', mode };
  if (mode === 'room') scanContext.room = value;
  else scanContext.className = value;
  $('scanRoom').value = scanContext.room;
  $('scanClass').value = scanContext.className;
  renderSavedScanGroups(value);
  updateScanGroupDisplay();
}

function renderSavedScanGroups(preferValue = '') {
  const select = $('scanGroupSavedSelect');
  if (!select) return;
  const mode = scanGroupMode === 'class' ? 'class' : 'room';
  const title = mode === 'room' ? 'Phòng đã nhập' : 'Lớp đã nhập';
  const placeholder = mode === 'room' ? 'Chọn phòng đã nhập' : 'Chọn lớp đã nhập';
  const label = $('scanGroupSavedLabel');
  if (label && label.childNodes.length) label.childNodes[0].textContent = title + '\n                ';
  const list = getActiveSessionSavedGroups()[mode] || [];
  select.innerHTML = `<option value="">${placeholder}</option>` + list.map(value =>
    `<option value="${encodeURIComponent(value)}">${escapeHtml(value)}</option>`
  ).join('');
  const target = String(preferValue || $('scanGroupValue')?.value || '').trim();
  const matched = list.find(value => normalizeText(value) === normalizeText(target));
  select.value = matched ? encodeURIComponent(matched) : '';
  const del = $('deleteScanGroupSavedBtn');
  if (del) {
    del.disabled = !matched;
    del.title = mode === 'room' ? 'Xóa phòng đã chọn khỏi danh sách gợi ý' : 'Xóa lớp đã chọn khỏi danh sách gợi ý';
    del.setAttribute('aria-label', mode === 'room' ? 'Xóa phòng đã lưu' : 'Xóa lớp đã lưu');
  }
}

function rememberScanGroupValue(mode = scanGroupMode) {
  const value = String($('scanGroupValue')?.value || '').trim().slice(0, 40);
  if (!value || !activeSessionId) return false;
  const normalizedMode = mode === 'class' ? 'class' : 'room';
  const bucket = getActiveSessionSavedGroups()[normalizedMode];
  const existing = bucket.find(item => normalizeText(item) === normalizeText(value));
  if (existing) {
    renderSavedScanGroups(existing);
    return false;
  }
  bucket.unshift(value);
  if (bucket.length > 100) bucket.length = 100;
  if (normalizedMode === scanGroupMode) renderSavedScanGroups(value);
  saveState();
  return true;
}

function deleteSelectedSavedScanGroup() {
  const select = $('scanGroupSavedSelect');
  const selectedValue = String(select?.value || '');
  if (!selectedValue) return;
  let value = '';
  try { value = decodeURIComponent(selectedValue); } catch (_) { value = selectedValue; }
  const mode = scanGroupMode === 'class' ? 'class' : 'room';
  const bucket = getActiveSessionSavedGroups()[mode];
  const index = bucket.findIndex(item => normalizeText(item) === normalizeText(value));
  if (index < 0) return;
  bucket.splice(index, 1);
  if (normalizeText($('scanGroupValue')?.value || '') === normalizeText(value)) {
    $('scanGroupValue').value = '';
    updateScanGroupValue();
  }
  renderSavedScanGroups();
  saveState();
  toast(`Đã xóa ${mode === 'room' ? 'phòng' : 'lớp'} “${value}” khỏi danh sách gợi ý. Phiếu đã chấm không bị xóa.`);
}

function selectSavedScanGroup() {
  const selectedValue = String($('scanGroupSavedSelect')?.value || '');
  if (!selectedValue) { renderSavedScanGroups(); return; }
  let value = '';
  try { value = decodeURIComponent(selectedValue); } catch (_) { value = selectedValue; }
  $('scanGroupValue').value = value;
  updateScanGroupValue();
  renderSavedScanGroups(value);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      const id = makeSessionId();
      sessions = [normalizeSessionObject({ id, name: 'Phiên làm việc 1', subject: config.subject, config, answerKeys, activeCode })];
      activeSessionId = id;
      return;
    }
    const saved = JSON.parse(raw);
    savedScanGroupsBySession = normalizeSavedScanGroups(saved.savedScanGroupsBySession);
    records = Array.isArray(saved.records) ? saved.records : [];
    if (Array.isArray(saved.sessions) && saved.sessions.length) {
      sessions = saved.sessions.map(normalizeSessionObject);
      activeSessionId = sessions.some(s => s.id === saved.activeSessionId) ? saved.activeSessionId : sessions[0].id;
      applySession(getActiveSession());
      records = records.map(r => {
        const sessionId = r.sessionId || activeSessionId;
        const session = sessions.find(s => s.id === sessionId);
        return { ...r, sessionId, subject: r.subject || session?.subject || config.subject, formType: r.formType || session?.formType || 'BGD-TVL' };
      });
    } else {
      if (saved.config) {
        const subject = saved.config.subject || 'Toán';
        config = { ...(PRESETS[subject] ? clone(PRESETS[subject]) : defaultConfig()), ...saved.config, subject };
        config.custom = subject === 'Môn khác' || !!config.custom;
      }
      if (saved.answerKeys && typeof saved.answerKeys === 'object') answerKeys = saved.answerKeys;
      rosterEntries = normalizeRosterEntries(saved.rosterEntries || saved.rosterSbd || []);
      rosterSbd = rosterEntries.map(x => x.sbd).filter(Boolean);
      if (saved.scanContext && typeof saved.scanContext === 'object') scanContext = {
        room: String(saved.scanContext.room || ''), className: String(saved.scanContext.className || ''), mode: saved.scanContext.mode === 'class' ? 'class' : (saved.scanContext.mode === 'room' ? 'room' : (saved.scanContext.className ? 'class' : 'room'))
      };
      if (!Object.keys(answerKeys).length) answerKeys = { '0001': emptyKey() };
      activeCode = answerKeys[saved.activeCode] ? saved.activeCode : Object.keys(answerKeys)[0];
      activeSessionId = makeSessionId();
      sessions = [normalizeSessionObject({ id: activeSessionId, name: 'Phiên làm việc cũ', subject: config.subject, config, answerKeys, rosterSbd, rosterEntries, activeCode })];
      records = records.map(r => ({ ...r, sessionId: activeSessionId, subject: r.subject || config.subject, formType: r.formType || 'BGD-TVL' }));
    }
    if (saved.scanContext && typeof saved.scanContext === 'object') scanContext = {
      room: String(saved.scanContext.room || ''), className: String(saved.scanContext.className || ''), mode: saved.scanContext.mode === 'class' ? 'class' : (saved.scanContext.mode === 'room' ? 'room' : (saved.scanContext.className ? 'class' : 'room'))
    };
    persistActiveSession();
  } catch (err) {
    console.warn('Không đọc được dữ liệu đã lưu:', err);
    if (!sessions.length) {
      activeSessionId = makeSessionId();
      sessions = [normalizeSessionObject({ id: activeSessionId, name: 'Phiên làm việc 1', subject: config.subject, config, answerKeys })];
    }
  }
}

function saveState() {
  if (manualAnswerDraftActive) return; // Manual-answer modal is transactional until the user presses Save.
  try {
    persistActiveSession();
    localStorage.setItem(STORE_KEY, JSON.stringify({
      config, answerKeys, rosterSbd, rosterEntries, scanContext, activeCode, records,
      sessions, activeSessionId, savedScanGroupsBySession
    }));
  } catch (err) {
    console.warn('Không thể lưu đầy đủ vào localStorage:', err);
    toast('Bộ nhớ trình duyệt gần đầy. Hãy xuất Excel và ảnh để sao lưu.');
  }
}

function updateScanGroupDisplay() {
  const mode = scanContext?.mode === 'class' ? 'class' : (scanGroupMode === 'class' ? 'class' : 'room');
  const value = mode === 'class'
    ? String(scanContext?.className || $('scanGroupValue')?.value || '').trim()
    : String(scanContext?.room || $('scanGroupValue')?.value || '').trim();
  const label = $('scanGroupDisplayLabel');
  const display = $('scanGroupDisplayValue');
  if (label) label.textContent = mode === 'class' ? 'LỚP ĐANG CHẤM' : 'PHÒNG ĐANG CHẤM';
  if (display) {
    display.textContent = value || (mode === 'class' ? 'Chưa chọn lớp' : 'Chưa chọn phòng');
    display.title = value;
  }
}

function setScanGroupControlsLocked(locked) {
  ['scanGroupMode', 'scanGroupValue', 'scanGroupSavedSelect', 'deleteScanGroupSavedBtn'].forEach(id => {
    const control = $(id);
    if (control) control.disabled = !!locked;
  });
  if (!locked) renderSavedScanGroups();
}

function renderSessionSelect() {
  const select = $('sessionSelect');
  if (!select) return;
  select.innerHTML = sessions.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
  select.value = activeSessionId;
  const activeSession = getActiveSession();
  const answerNote = $('answerSessionNote');
  if (answerNote) answerNote.textContent = `Đáp án được lưu riêng theo phiên: ${activeSession?.name || 'chưa chọn'}.`;
  // Keep the session's stored template as the single source of truth.
  activeFormType = Object.prototype.hasOwnProperty.call(FORM_TYPES, activeSession?.formType)
    ? activeSession.formType : 'BGD-TVL';
  const activeFormSelect = $('activeSessionFormSelect');
  if (activeFormSelect) activeFormSelect.value = activeFormType;
  $('activeSessionSummary').innerHTML = `<b>${escapeHtml(activeSession?.name || 'Phiên làm việc')}</b><span>${escapeHtml(config.subject)} · ${escapeHtml(FORM_TYPES[activeFormType])} · ${records.filter(r => r.sessionId === activeSessionId).length} phiếu đã chấm</span>`;
  document.body.dataset.formType = activeFormType;
  // Keep the active session and subject visible on the scan screen.
  const scanSessionName = $('scanSessionName');
  const scanSubjectName = $('scanSubjectName');
  const scanTemplateName = $('scanTemplateName');
  const sessionNameText = activeSession?.name || 'Chưa chọn phiên';
  const subjectText = config.subject || activeSession?.subject || 'Chưa chọn môn';
  if (scanSessionName) { scanSessionName.textContent = sessionNameText; scanSessionName.title = sessionNameText; }
  if (scanSubjectName) { scanSubjectName.textContent = subjectText; scanSubjectName.title = subjectText; }
  if (scanTemplateName) { scanTemplateName.textContent = FORM_TYPES[activeFormType] || FORM_TYPES['BGD-TVL']; scanTemplateName.title = scanTemplateName.textContent; }
  renderSavedScanGroups();
  updateScanGroupDisplay();
}

function getGuideCornerContainment(candidate) {
  const boxes = candidate?.cornerBoxes;
  const stage = $('cameraStage');
  const video = $('cameraVideo');
  const guides = [...document.querySelectorAll('.guide-corner')];
  const empty = { count: 0, matches: [false, false, false, false] };
  if (!Array.isArray(boxes) || boxes.length !== 4 || !stage || !video
      || !video.videoWidth || !video.videoHeight || guides.length !== 4) return empty;

  // The guide rectangles are positioned over the live preview. Map each
  // detected large corner-square bounding box through the same contain-fit
  // transform used to display the native camera frame.
  const stageRect = stage.getBoundingClientRect();
  const sw = stage.clientWidth, sh = stage.clientHeight;
  const scale = Math.min(sw / video.videoWidth, sh / video.videoHeight);
  const contentW = video.videoWidth * scale;
  const contentH = video.videoHeight * scale;
  const contentLeft = (sw - contentW) / 2;
  const contentTop = (sh - contentH) / 2;
  const tolerance = 1.5; // allow small sub-pixel rounding at rectangle edges

  const matches = boxes.map((box, index) => {
    if (![box?.x, box?.y, box?.w, box?.h].every(Number.isFinite)) return false;
    const left = stageRect.left + contentLeft + box.x * contentW;
    const top = stageRect.top + contentTop + box.y * contentH;
    const right = left + box.w * contentW;
    const bottom = top + box.h * contentH;
    const guide = guides[index].getBoundingClientRect();
    // Require the detected black square's complete bounding box to be inside
    // its corresponding guide rectangle, not merely its center point.
    return left >= guide.left - tolerance && top >= guide.top - tolerance
      && right <= guide.right + tolerance && bottom <= guide.bottom + tolerance;
  });
  return { count: matches.filter(Boolean).length, matches };
}

function resetHTKStability() {
  cameraStabilitySamples = [];
  cameraStableReady = false;
}

function getCandidateMotionPx(previous, current, frameWidth = 720, frameHeight = 720) {
  if (!previous || !current) return Infinity;
  const deltas = [];
  const prevPoints = new Map((previous.stabilityPoints || []).map(point => [point.index, point]));
  for (const point of current.stabilityPoints || []) {
    const old = prevPoints.get(point.index);
    if (old) deltas.push(Math.hypot((point.x - old.x) * frameWidth, (point.y - old.y) * frameHeight));
  }
  if (deltas.length < 4 && previous.corners?.length === 4 && current.corners?.length === 4) {
    for (let i = 0; i < 4; i++) deltas.push(Math.hypot(
      (current.corners[i].x - previous.corners[i].x) * frameWidth,
      (current.corners[i].y - previous.corners[i].y) * frameHeight));
  }
  if (!deltas.length) return Infinity;
  deltas.sort((a, b) => a - b);
  return deltas[Math.floor(deltas.length / 2)];
}

function updateHTKStabilityGate(result) {
  const now = Date.now();
  const candidate = result.selectedCandidate;
  const geometryValid = !!result.geometryOk && !result.ambiguous && !result.selectedLost
    && Array.isArray(candidate?.corners) && candidate.corners.length === 4
    && (Number(result.matchedCornerCount) || 0) === 4
    && (Number(result.fiducialCount) || 0) >= (Number(result.minimumFiducials) || 5);
  // Guide rectangles are visual alignment aids only. They no longer gate
  // capture; the actual four-corner geometry and fiducial validation remain mandatory.
  const guideFit = geometryValid ? getGuideCornerContainment(candidate) : { count: 0, matches: [false, false, false, false] };

  if (!geometryValid) {
    cameraStabilitySamples.push({ valid: false, time: now, reason: result.reason || '' });
    if (cameraStabilitySamples.length > CAMERA_STABILITY_WINDOW) cameraStabilitySamples.shift();
    cameraStableReady = false;
    let consecutiveMisses = 0;
    for (let i = cameraStabilitySamples.length - 1; i >= 0 && !cameraStabilitySamples[i].valid; i--) consecutiveMisses++;
    if (consecutiveMisses >= 2) {
      resetHTKStability();
      autoLocked = false;
    }
    const reason = result.reason || 'Đang nhận diện đủ 4 góc và mốc định vị của phiếu';
    return { ready: false, reason, guideFit };
  }

  const sample = {
    valid: true, time: now,
    corners: candidate.corners.map(point => ({ x: point.x, y: point.y })),
    stabilityPoints: Array.isArray(result.stabilityPoints) ? result.stabilityPoints.map(point => ({ ...point })) : [],
    center: candidate.center ? { ...candidate.center } : null
  };
  const previousValid = [...cameraStabilitySamples].reverse().find(item => item.valid);
  if (previousValid) {
    const motion = getCandidateMotionPx(previousValid, sample,
      Number(result.frameWidth) || 720, Number(result.frameHeight) || 720);
    if (motion > CAMERA_STABILITY_MOTION_PX) {
      cameraStabilitySamples = [];
      cameraStableReady = false;
      cameraStabilitySamples.push(sample);
      return { ready: false, reason: `Phiếu đang dịch chuyển (${motion.toFixed(1)} px) · giữ điện thoại và phiếu chắc hơn.` };
    }
  }

  cameraStabilitySamples.push(sample);
  if (cameraStabilitySamples.length > CAMERA_STABILITY_WINDOW) cameraStabilitySamples.shift();
  const validSamples = cameraStabilitySamples.filter(item => item.valid);
  const latestIsValid = cameraStabilitySamples[cameraStabilitySamples.length - 1]?.valid === true;
  const span = cameraStabilitySamples.length >= 2
    ? cameraStabilitySamples[cameraStabilitySamples.length - 1].time - cameraStabilitySamples[0].time : 0;
  cameraStableReady = cameraStabilitySamples.length === CAMERA_STABILITY_WINDOW
    && latestIsValid && validSamples.length >= CAMERA_STABILITY_MIN_VALID
    && span >= CAMERA_STABILITY_MIN_AGE_MS;

  if (cameraStableReady) {
    return { ready: true, reason: `Phiếu ổn định · đã nhận đủ 4/4 góc và mốc định vị · ${validSamples.length}/3 lần kiểm tra đạt · sẵn sàng chụp`, guideFit };
  }
  return { ready: false, reason: `Đã nhận đủ 4/4 góc và mốc định vị · đang giữ ổn định (${validSamples.length}/3 lần kiểm tra)`, guideFit };
}

function showWorkflowModal(id) {
  const modal = $(id);
  if (!modal) return;
  modal.classList.add('show');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('workflow-modal-open');
}

function hideWorkflowModal(id) {
  const modal = $(id);
  if (!modal) return;
  modal.classList.remove('show');
  modal.setAttribute('aria-hidden', 'true');
  if (!document.querySelector('.workflow-modal.show')) document.body.classList.remove('workflow-modal-open');
}

function openCreateSessionModal() {
  $('newSessionName').value = '';
  $('newSessionSubjectSelect').value = PRESETS[config.subject] ? config.subject : 'Môn khác';
  $('newSessionFormSelect').value = 'BGD-HTK-NEW';
  renderNewSessionFields();
  showWorkflowModal('createSessionModal');
  setTimeout(() => $('newSessionName').focus(), 50);
}

function closeCreateSessionModal() { hideWorkflowModal('createSessionModal'); }

function fillSessionEditorFields(session) {
  $('editSessionName').value = session.name || '';
  const subjectSelect = $('editSessionSubjectSelect');
  subjectSelect.value = [...Object.keys(PRESETS), 'Môn khác'].includes(session.subject) ? session.subject : 'Môn khác';
  $('editSessionFormSelect').value = session.formType || 'BGD-TVL';
  const cfg = session.config || defaultConfig();
  $('editCountP1').value = cfg.p1 ?? 0;
  $('editCountP2').value = cfg.p2 ?? 0;
  $('editCountP3').value = cfg.p3 ?? 0;
  $('editP1Point').value = cfg.p1Point ?? 0.25;
  $('editP2Point').value = cfg.p2Point ?? 1;
  $('editP3Point').value = cfg.p3Point ?? 0.25;
  $('sessionDetailsMeta').textContent = `${records.filter(record => record.sessionId === session.id).length} phiếu đã chấm · ${Object.keys(session.answerKeys || {}).length} mã đề đã có`;
}

function resetSessionEditorToPreset() {
  const subject = $('editSessionSubjectSelect').value;
  const defaults = PRESETS[subject] || { p1: 40, p2: 0, p3: 0, p1Point: 0.25, p2Point: 1, p3Point: 0.25 };
  $('editCountP1').value = defaults.p1;
  $('editCountP2').value = defaults.p2;
  $('editCountP3').value = defaults.p3;
  $('editP1Point').value = defaults.p1Point;
  $('editP2Point').value = defaults.p2Point;
  $('editP3Point').value = defaults.p3Point;
}

function openSessionDetailsModal() {
  const session = getActiveSession();
  if (!session) { toast('Chưa có phiên làm việc.'); return; }
  sessionDetailsOpenId = session.id;
  // Ensure the subject list exists for the edit form.
  const select = $('editSessionSubjectSelect');
  if (!select.options.length) select.innerHTML = [...Object.keys(PRESETS), 'Môn khác'].map(subject => `<option value="${escapeHtml(subject)}">${escapeHtml(subject)}</option>`).join('');
  fillSessionEditorFields(session);
  showWorkflowModal('sessionDetailsModal');
}

function closeSessionDetailsModal() {
  sessionDetailsOpenId = null;
  hideWorkflowModal('sessionDetailsModal');
}

function saveSessionDetails() {
  const session = sessions.find(item => item.id === sessionDetailsOpenId);
  if (!session) { closeSessionDetailsModal(); return; }
  const name = $('editSessionName').value.trim();
  if (!name) { toast('Vui lòng nhập tên phiên làm việc.'); $('editSessionName').focus(); return; }
  const subject = $('editSessionSubjectSelect').value;
  const base = PRESETS[subject] || { minutes: 50 };
  const readCount = (id, max) => Math.max(0, Math.min(max, Math.floor(Number($(id).value) || 0)));
  const readPoint = id => Math.max(0, Math.min(10, Number($(id).value) || 0));
  const previousForm = session.formType;
  session.name = name;
  session.subject = subject;
  session.formType = Object.prototype.hasOwnProperty.call(FORM_TYPES, $('editSessionFormSelect').value)
    ? $('editSessionFormSelect').value : 'BGD-TVL';
  session.config = {
    ...(session.config || {}), subject, custom: subject === 'Môn khác',
    p1: readCount('editCountP1', 40), p2: readCount('editCountP2', 8), p3: readCount('editCountP3', 6),
    p1Point: readPoint('editP1Point'), p2Point: readPoint('editP2Point'), p3Point: readPoint('editP3Point'),
    minutes: base.minutes || session.config?.minutes || 50
  };
  if (session.id === activeSessionId) {
    applySession(session);
    renderConfig(); updateKeyCodeSelect(); renderKeyEditor(); renderRosterSummary();
    recalculateAll();
    if (previousForm !== session.formType) {
      stableSince = 0; autoLocked = false; selectedCameraCandidateCenter = null; latestCameraCandidate = null; cameraCandidates = [];
      resetHTKStability(); if (cameraStream) layoutCameraGuide();
    }
  }
  saveState(); renderSessionSelect(); updateResultsUI();
  closeSessionDetailsModal();
  toast(`Đã lưu thay đổi của phiên “${session.name}”.`);
}

function openManualAnswerModal() {
  if (manualAnswerDraftActive) return;
  manualAnswerDraftSnapshot = { answerKeys: clone(answerKeys), scoringExceptions: clone(scoringExceptions), activeCode };
  manualAnswerDraftActive = true;
  exceptionPanelOpen = false;
  $('scoringExceptionsPanel').hidden = true;
  $('toggleScoringExceptionsBtn').textContent = '＋ Thiết lập ngoại lệ chấm điểm';
  $('toggleScoringExceptionsBtn').setAttribute('aria-expanded', 'false');
  updateKeyCodeSelect(); renderKeyEditor();
  $('toggleManualAnswerBtn')?.setAttribute('aria-expanded', 'true');
  showWorkflowModal('manualAnswerModal');
}

function validateScoringExceptionsBeforeSave() {
  for (const [code, raw] of Object.entries(scoringExceptions)) {
    for (const [q, item] of Object.entries(raw?.p1 || {})) {
      if (item?.mode === 'multi' && (!Array.isArray(item.accepted) || !item.accepted.length)) {
        activeCode = code; keyTab = 'p1'; exceptionTab = 'p1'; exceptionPanelOpen = true;
        updateKeyCodeSelect(); renderKeyEditor();
        $('scoringExceptionsPanel').hidden = false;
        $('toggleScoringExceptionsBtn').textContent = '－ Ẩn thiết lập ngoại lệ chấm điểm';
        $('toggleScoringExceptionsBtn').setAttribute('aria-expanded', 'true');
        toast(`Mã đề ${code}, câu ${Number(q) + 1}: hãy chọn ít nhất một đáp án được chấp nhận.`);
        return false;
      }
    }
  }
  return true;
}

function closeManualAnswerModal(commit = false) {
  if (!manualAnswerDraftActive) { hideWorkflowModal('manualAnswerModal'); return; }
  if (commit) {
    if (!validateScoringExceptionsBeforeSave()) return;
    manualAnswerDraftActive = false;
    manualAnswerDraftSnapshot = null;
    exceptionPanelOpen = false;
    $('scoringExceptionsPanel').hidden = true;
    saveState(); recalculateAll();
    hideWorkflowModal('manualAnswerModal');
    $('toggleManualAnswerBtn')?.setAttribute('aria-expanded', 'false');
    toast(`Đã lưu đáp án cho phiên “${getActiveSession()?.name || ''}”.`);
    return;
  }
  if (manualAnswerDraftSnapshot) {
    answerKeys = manualAnswerDraftSnapshot.answerKeys;
    scoringExceptions = normalizeSessionExceptions(manualAnswerDraftSnapshot.scoringExceptions);
    activeCode = manualAnswerDraftSnapshot.activeCode;
  }
  manualAnswerDraftActive = false;
  manualAnswerDraftSnapshot = null;
  exceptionPanelOpen = false;
  $('scoringExceptionsPanel').hidden = true;
  updateKeyCodeSelect(); renderConfig(); renderKeyEditor();
  hideWorkflowModal('manualAnswerModal');
  $('toggleManualAnswerBtn')?.setAttribute('aria-expanded', 'false');
  recalculateAll();
  toast('Đã đóng phần nhập đáp án, không lưu thay đổi.');
}

function setActiveSessionFormType(formType) {
  const session = getActiveSession();
  if (!session) return;
  const next = Object.prototype.hasOwnProperty.call(FORM_TYPES, formType) ? formType : 'BGD-TVL';
  if (session.formType === next && activeFormType === next) return;
  // Persist the selected geometry profile on the active session itself.
  session.formType = next;
  activeFormType = next;
  saveState();
  renderSessionSelect();
  // Refresh both the visual guide and quality gate with the newly selected
  // geometry. This also handles changing the form while the camera is open.
  stableSince = 0;
  autoLocked = false;
  selectedCameraCandidateCenter = null; latestCameraCandidate = null; cameraCandidates = [];
  resetHTKStability();
  if (cameraStream) layoutCameraGuide();
  if ($('cameraSubline')) $('cameraSubline').textContent = cameraStream
    ? `Đang nhận dạng theo ${FORM_TYPES[next]} · nguồn camera nguyên bản`
    : `Mẫu phiếu đang chọn: ${FORM_TYPES[next]}`;
  toast(`Đã chọn ${FORM_TYPES[next]} cho phiên “${session.name}”.`);
}

function switchSession(sessionId) {
  if (!sessions.some(s => s.id === sessionId) || sessionId === activeSessionId) return;
  rememberScanGroupValue(scanGroupMode);
  persistActiveSession();
  activeSessionId = sessionId;
  applySession(getActiveSession());
  restoreLastSavedScanGroupForActiveSession();
  renderSessionSelect();
  renderConfig();
  updateKeyCodeSelect();
  renderKeyEditor();
  renderRosterSummary();
  recalculateAll();
  saveState();
  stableSince = 0;
  autoLocked = false;
  selectedCameraCandidateCenter = null; latestCameraCandidate = null; cameraCandidates = [];
  resetHTKStability();
  if (cameraStream) layoutCameraGuide();
  toast(`Đã chuyển sang ${getActiveSession()?.name || 'phiên làm việc'}.`);
}

async function deleteSelectedSession() {
  const session = getActiveSession();
  if (!session) return;
  const sessionRecords = records.filter(record => record.sessionId === session.id);
  const recordCount = sessionRecords.length;
  const details = recordCount
    ? ` Cùng với phiên này, ${recordCount} phiếu đã chấm và ảnh lưu tương ứng cũng sẽ bị xóa.`
    : '';
  if (!confirm(`Bạn có chắc muốn xóa phiên “${session.name}”?${details} Các phiên khác sẽ được giữ nguyên. Thao tác này không thể hoàn tác.`)) return;

  // Save the currently edited session before removing it, then remove only
  // records and image blobs that belong to this session.
  persistActiveSession();
  const removedIds = sessionRecords.map(record => record.id);
  sessions = sessions.filter(item => item.id !== session.id);
  records = records.filter(record => record.sessionId !== session.id);
  delete savedScanGroupsBySession[session.id];

  if (activeSessionId === session.id) {
    if (sessions.length) {
      activeSessionId = sessions[0].id;
      applySession(getActiveSession());
    } else {
      const id = makeSessionId();
      const freshConfig = defaultConfig();
      const freshSession = normalizeSessionObject({
        id,
        name: 'Phiên làm việc 1',
        subject: freshConfig.subject,
        config: freshConfig,
        formType: 'BGD-TVL',
        answerKeys: { '0001': emptyKey() },
        activeCode: '0001'
      });
      sessions = [freshSession];
      activeSessionId = id;
      applySession(freshSession);
    }
  }

  // Clear any preview that might still point to an image from the deleted session.
  const oldPreview = $('lastScanCard')?.querySelector('img');
  if (oldPreview?.dataset.objectUrl) URL.revokeObjectURL(oldPreview.dataset.objectUrl);
  lastScanRecordId = null;
  if ($('lastScanCard')) {
    $('lastScanCard').className = 'last-scan empty-state';
    $('lastScanCard').innerHTML = '<div class="empty-icon">▧</div><b>Chưa có phiếu</b><span>Ảnh và kết quả sẽ xuất hiện tại đây.</span>';
  }

  restoreLastSavedScanGroupForActiveSession();
  renderSessionSelect();
  renderConfig();
  updateKeyCodeSelect();
  renderKeyEditor();
  renderRosterSummary();
  recalculateAll();
  saveState();

  if (removedIds.length) {
    const deletions = await Promise.allSettled(removedIds.map(id => deleteImage(id)));
    const failed = deletions.filter(result => result.status === 'rejected').length;
    if (failed) console.warn(`Không xóa được ${failed} ảnh trong IndexedDB của phiên đã xóa.`);
  }
  updateResultsUI();
  await restoreLastScan();
  toast(`Đã xóa phiên “${session.name}”${recordCount ? ` cùng ${recordCount} phiếu đã chấm` : ''}.`);
}

function createNewSession() {
  const name = $('newSessionName').value.trim();
  if (!name) { toast('Vui lòng nhập tên phiên làm việc.'); $('newSessionName').focus(); return; }
  persistActiveSession();
  const subject = $('newSessionSubjectSelect').value;
  const selectedFormType = $('newSessionFormSelect')?.value;
  const formType = Object.prototype.hasOwnProperty.call(FORM_TYPES, selectedFormType) ? selectedFormType : 'BGD-HTK-NEW';
  const base = PRESETS[subject] ? clone(PRESETS[subject]) : {
    p1: 40, p2: 0, p3: 0, p1Point: 0.25, p2Point: 1, p3Point: 0.25, minutes: 50
  };
  const readCount = (id, max) => Math.max(0, Math.min(max, Math.floor(Number($(id).value) || 0)));
  const readPoint = id => Math.max(0, Math.min(10, Number($(id).value) || 0));
  const nextConfig = {
    subject, custom: subject === 'Môn khác',
    p1: readCount('newCountP1', 40), p2: readCount('newCountP2', 8), p3: readCount('newCountP3', 6),
    p1Point: readPoint('newP1Point'), p2Point: readPoint('newP2Point'), p3Point: readPoint('newP3Point'),
    minutes: base.minutes || 50
  };
  const id = makeSessionId();
  const session = normalizeSessionObject({ id, name, subject, formType, config: nextConfig, answerKeys: { '0001': emptyKey() }, activeCode: '0001' });
  rememberScanGroupValue(scanGroupMode);
  sessions.push(session);
  activeSessionId = id;
  applySession(session);
  restoreLastSavedScanGroupForActiveSession();
  renderSessionSelect(); renderConfig(); updateKeyCodeSelect(); renderKeyEditor(); renderRosterSummary();
  saveState(); updateResultsUI();
  closeCreateSessionModal();
  toast(`Đã tạo ${name}. Hãy nhập đáp án cho phiên này.`);
}
function ensureKey(code) {
  const normalized = normalizeCode(code) || '0001';
  if (!answerKeys[normalized]) answerKeys[normalized] = emptyKey();
  const k = answerKeys[normalized];
  k.p1 ||= Array(40).fill(''); k.p2 ||= Array.from({ length: 8 }, () => Array(4).fill('')); k.p3 ||= Array(6).fill('');
  k.p1 = [...k.p1, ...Array(Math.max(0, 40 - k.p1.length)).fill('')].slice(0, 40);
  k.p2 = [...k.p2, ...Array.from({ length: Math.max(0, 8 - k.p2.length) }, () => Array(4).fill(''))].slice(0, 8).map(row => [...(row || []), ...Array(Math.max(0, 4 - (row || []).length)).fill('')].slice(0, 4));
  k.p3 = [...k.p3, ...Array(Math.max(0, 6 - k.p3.length)).fill('')].slice(0, 6);
  return k;
}

function initWorker() {
  if (worker) return worker;
  try {
    worker = new Worker('./scanner.worker.js?v=1.1.056');
    worker.onmessage = (event) => {
      const { id, result, error, type, stage } = event.data || {};
      const pending = workerPending.get(id);
      if (!pending) return;
      if (error) {
        workerPending.delete(id);
        pending.reject(new Error(error));
        return;
      }
      if (stage === 'recognized') {
        // Keep the request pending: the worker is still rendering/encoding
        // the annotated and warped images. Let the app score immediately.
        try { pending.onProgress?.(result); }
        catch (progressError) { console.error('Recognition progress handler:', progressError); }
        return;
      }
      workerPending.delete(id);
      pending.resolve({ type, result });
    };
    worker.onerror = (event) => {
      console.error('Scanner worker error:', event.message);
      for (const pending of workerPending.values()) pending.reject(new Error('Bộ xử lý ảnh gặp lỗi.'));
      workerPending.clear();
    };
    return worker;
  } catch (err) {
    toast('Trình duyệt không khởi tạo được Web Worker. Hãy mở ứng dụng qua máy chủ web.');
    throw err;
  }
}

function askWorker(type, bitmap, extra = {}, onProgress = null) {
  initWorker();
  const id = ++workerSeq;
  return new Promise((resolve, reject) => {
    workerPending.set(id, { resolve, reject, onProgress });
    worker.postMessage({ id, type, bitmap, ...extra }, [bitmap]);
  }).then(v => v.result);
}

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) { reject(new Error('Trình duyệt không hỗ trợ lưu ảnh cục bộ.')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Không mở được kho ảnh.'));
  });
  return dbPromise;
}

async function putImage(id, original, overlay, warped, filename, formType = 'BGD-TVL') {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).put({ id, original, overlay, warped, filename, formType, savedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getImage(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

// Add a score summary in the blank "Điểm" box at the upper-left of the
// supplied TLTN form. The source overlay is already perspective-corrected
// (1100 x 1598); all coordinates below are scaled proportionally so the same
// function also works if a future template renderer changes output size.
function overlayScoreText(value, notApplicable = false) {
  if (notApplicable) return '—';
  if (value == null || !Number.isFinite(Number(value))) return '—';
  return Number(value).toFixed(2).replace('.', ',');
}


async function addScoreSummaryOverlay(sourceBlob, record) {
  if (!sourceBlob || !record || record.scanValid === false) return sourceBlob;
  const formType = record.formType || getRecordSession(record)?.formType || 'BGD-TVL';
  let bitmap;
  try { bitmap = await createImageBitmap(sourceBlob); }
  catch (error) { console.warn('Không thể tạo ảnh để ghi điểm lên overlay:', error); return sourceBlob; }

  try {
    const width = bitmap.width, height = bitmap.height;
    const cfg = getRecordConfig(record);
    const total = overlayScoreText(record.score);
    const p1 = overlayScoreText(record.p1Score, Number(cfg.p1) === 0);
    const p2 = overlayScoreText(record.p2Score, Number(cfg.p2) === 0);
    const p3 = overlayScoreText(record.p3Score, Number(cfg.p3) === 0);
    const red = '#c62828';
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return sourceBlob;

    const fitText = (text, centerX, centerY, maxWidth, baseSize, weight = 800) => {
      let size = baseSize;
      ctx.font = `${weight} ${size}px Arial, sans-serif`;
      while (ctx.measureText(text).width > maxWidth && size > 8) {
        size -= 1;
        ctx.font = `${weight} ${size}px Arial, sans-serif`;
      }
      ctx.fillText(text, centerX, centerY, maxWidth);
    };

    if (isHTKFormType(formType)) {
      // BGD-HTK has no printed score box. Put an added strip above the sheet,
      // never over the printed signature fields or answer bubbles. If an
      // overlay already has the strip, crop it before drawing the updated one.
      const scale = width / 1100;
      const baseHeight = Math.round(1571 * scale);
      const bannerHeight = Math.round(124 * scale);
      const alreadyHasBanner = Math.abs(height - (baseHeight + bannerHeight)) <= 2;
      if (!alreadyHasBanner && Math.abs(height - baseHeight) > 36) return sourceBlob;
      canvas.width = width;
      canvas.height = baseHeight + bannerHeight;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, alreadyHasBanner ? bannerHeight : 0, width, baseHeight, 0, bannerHeight, width, baseHeight);
      ctx.save();
      ctx.fillStyle = '#fffafa';
      ctx.fillRect(0, 0, width, bannerHeight);
      ctx.strokeStyle = 'rgba(198,40,40,.65)';
      ctx.lineWidth = Math.max(1, 1.5 * scale);
      ctx.strokeRect(8 * scale, 8 * scale, width - 16 * scale, bannerHeight - 16 * scale);
      ctx.fillStyle = red;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitText('TỔNG ĐIỂM', width / 2, 28 * scale, width - 44 * scale, 16 * scale, 900);
      fitText(total, width / 2, 63 * scale, width - 44 * scale, 34 * scale, 900);
      fitText(`PHẦN I: ${p1}     PHẦN II: ${p2}     PHẦN III: ${p3}`, width / 2, 101 * scale, width - 34 * scale, 15 * scale, 850);
      ctx.restore();
    } else {
      // Original BGD-TVL score box in the upper-left of the answer sheet.
      if (width / Math.max(1, height) < 0.64 || width / Math.max(1, height) > 0.73) return sourceBlob;
      canvas.width = width; canvas.height = height;
      ctx.drawImage(bitmap, 0, 0, width, height);
      const sx = width / 1100, sy = height / 1598;
      const x = 63 * sx, y = 198 * sy, boxW = 214 * sx, boxH = 80 * sy;
      const cx = x + boxW / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.97)';
      ctx.fillRect(x, y, boxW, boxH);
      ctx.strokeStyle = 'rgba(198,40,40,0.55)';
      ctx.lineWidth = Math.max(1, 1.15 * Math.min(sx, sy));
      ctx.strokeRect(x + 1 * sx, y + 1 * sy, boxW - 2 * sx, boxH - 2 * sy);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = red;
      fitText('TỔNG ĐIỂM', cx, y + 11 * sy, boxW - 12 * sx, 10.5 * sy, 900);
      fitText(total, cx, y + 38 * sy, boxW - 12 * sx, 27 * sy, 900);
      fitText(`I: ${p1}   II: ${p2}   III: ${p3}`, cx, y + 68 * sy, boxW - 12 * sx, 10.5 * sy, 800);
      ctx.restore();
    }
    const output = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    return output || sourceBlob;
  } catch (error) {
    console.warn('Không thể chèn điểm lên ảnh phiếu:', error);
    return sourceBlob;
  } finally {
    bitmap.close?.();
  }
}

async function getAllImages() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function deleteImage(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).delete(id);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function clearImageStore() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).clear();
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

function toast(message, duration = 2800) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}

function goToStep(step) {
  const n = String(step);
  document.querySelectorAll('.step-panel').forEach(el => el.classList.toggle('active', el.id === `step${n}`));
  document.querySelectorAll('.step[data-step]').forEach(el => {
    const s = Number(el.dataset.step);
    const isCurrent = s === Number(n);
    el.classList.toggle('active', isCurrent);
    el.classList.toggle('done', s < Number(n));
    if (isCurrent) el.setAttribute('aria-current', 'step');
    else el.removeAttribute('aria-current');
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (n === '3') updateResultsUI();
}

function fillSubjectSelect() {
  const select = $('newSessionSubjectSelect');
  select.innerHTML = [...Object.keys(PRESETS), 'Môn khác'].map(subject => `<option value="${escapeHtml(subject)}">${escapeHtml(subject)}</option>`).join('');
  select.value = 'Toán';
  renderNewSessionFields();
  renderSessionSelect();
  renderConfig();
}

function renderNewSessionFields() {
  const subject = $('newSessionSubjectSelect')?.value || 'Toán';
  const defaults = PRESETS[subject] ? PRESETS[subject] : { p1: 40, p2: 0, p3: 0, p1Point: 0.25, p2Point: 1, p3Point: 0.25 };
  const fields = {
    newCountP1: defaults.p1, newCountP2: defaults.p2, newCountP3: defaults.p3,
    newP1Point: defaults.p1Point, newP2Point: defaults.p2Point, newP3Point: defaults.p3Point
  };
  Object.entries(fields).forEach(([id, value]) => { const input = $(id); if (input) input.value = value; });
  $('newCustomFields').hidden = false;
}

function renderConfig() {
  $('countP1').value = config.p1;
  $('countP2').value = config.p2;
  $('countP3').value = config.p3;
  $('subjectSummary').innerHTML = `<b>${escapeHtml(config.subject)}</b> · ${config.minutes || 50} phút<br><small>Phần I: ${config.p1} câu · Phần II: ${config.p2} câu · Phần III: ${config.p3} câu. Cấu hình này được khóa theo phiên.</small>`;
  $('scoringNote').textContent = config.subject === 'Tin học'
    ? 'Tin học: Phần II chỉ tính 2 câu chung và 2 câu theo một định hướng.'
    : `Điểm tối đa/câu: Phần I ${config.p1Point ?? 0.25}; Phần II ${config.p2Point ?? 1}; Phần III ${config.p3Point ?? 0.25}.`;
  const activeCodeLabel = $('activeCodeLabel');
  if (activeCodeLabel) activeCodeLabel.textContent = activeCode;
  renderSessionSelect();
}


function updateKeyCodeSelect() {
  if (!answerKeys[activeCode]) ensureKey(activeCode);
  const codes = Object.keys(answerKeys).sort();
  $('keyCodeSelect').innerHTML = codes.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  $('keyCodeSelect').value = activeCode;
  const activeCodeLabel = $('activeCodeLabel');
  if (activeCodeLabel) activeCodeLabel.textContent = activeCode;
  $('removeCodeBtn').disabled = codes.length <= 1;
}

function selectedOptions(value, opts) {
  return `<option value="">—</option>` + opts.map(o => `<option value="${escapeHtml(o.value)}" ${String(o.value) === String(value) ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('');
}

function getCodeExceptions(code = activeCode, create = true) {
  if (!scoringExceptions[code] && create) scoringExceptions[code] = emptyCodeExceptions();
  return scoringExceptions[code] || emptyCodeExceptions();
}

function renderKeyEditor() {
  const key = ensureKey(activeCode);
  const exceptions = getCodeExceptions(activeCode);
  const host = $('keyEditor');
  if (keyTab === 'p1') {
    let html = '<div class="answer-grid">';
    for (let i = 0; i < config.p1; i++) {
      const ex = exceptions.p1[i];
      const disabled = ex?.mode === 'full' || ex?.mode === 'multi' ? 'disabled' : '';
      const note = ex?.mode === 'full' ? '<small class="key-exception-hint">Toàn bộ điểm</small>' : ex?.mode === 'multi' ? `<small class="key-exception-hint">Chấp nhận: ${escapeHtml((ex.accepted || []).join(' / '))}</small>` : '';
      html += `<div class="answer-cell"><label>Câu ${i + 1}${note}</label><select data-p1="${i}" ${disabled}>${selectedOptions(key.p1[i], ['A','B','C','D'].map(v => ({ value: v, label: v })))}</select></div>`;
    }
    html += '</div>';
    host.innerHTML = html;
    host.querySelectorAll('[data-p1]').forEach(el => el.addEventListener('change', () => { key.p1[Number(el.dataset.p1)] = el.value; updateKeyCompleteness(); saveState(); }));
  } else if (keyTab === 'p2') {
    let html = '<div class="tf-grid">';
    for (let q = 0; q < config.p2; q++) {
      const ex = exceptions.p2[q];
      html += `<div class="tf-card"><b>Câu ${q + 1}${ex?.mode === 'full' ? ' · Toàn bộ điểm' : ''}</b><div class="tf-parts">`;
      for (let j = 0; j < 4; j++) {
        const disabled = ex?.mode === 'full' || ex?.alwaysCorrectItems?.includes(j) ? 'disabled' : '';
        html += `<label>${'abcd'[j]}<select data-p2="${q}" data-part="${j}" ${disabled}>${selectedOptions(key.p2[q][j], [{ value: 'Đ', label: 'Đúng' }, { value: 'S', label: 'Sai' }])}</select></label>`;
      }
      html += '</div></div>';
    }
    html += '</div>';
    host.innerHTML = html;
    host.querySelectorAll('[data-p2]').forEach(el => el.addEventListener('change', () => { key.p2[Number(el.dataset.p2)][Number(el.dataset.part)] = el.value; updateKeyCompleteness(); saveState(); }));
  } else {
    let html = '<div class="answer-grid">';
    for (let i = 0; i < config.p3; i++) {
      const ex = exceptions.p3[i];
      html += `<div class="answer-cell"><label>Câu ${i + 1}${ex?.mode === 'full' ? '<small class="key-exception-hint">Toàn bộ điểm</small>' : ''}</label><input data-p3="${i}" ${ex?.mode === 'full' ? 'disabled' : ''} type="text" inputmode="decimal" maxlength="4" placeholder="VD: 7,5 / -7,5 / 1234" value="${escapeHtml(key.p3[i])}"></div>`;
    }
    html += '</div><p class="scoring-note">Mỗi cột chỉ chọn một ô: số 0–9 hoặc dấu đặc biệt cùng cột. Dấu trừ ở cột 1; dấu phẩy ở cột 2 hoặc 3. Tối đa 4 ký tự, tô từ trái sang phải. Ví dụ: 7,5 · -7,5 · 75,2 · 1234.</p>';
    host.innerHTML = html;
    host.querySelectorAll('[data-p3]').forEach(el => el.addEventListener('input', () => { key.p3[Number(el.dataset.p3)] = el.value.trim(); el.classList.toggle('invalid-answer', !!el.value.trim() && parseDecimal(el.value) == null); el.title = el.classList.contains('invalid-answer') ? 'Đáp án tối đa 4 ký tự/cột; dấu trừ ở cột 1, dấu phẩy ở cột 2 hoặc 3.' : ''; updateKeyCompleteness(); saveState(); }));
  }
  document.querySelectorAll('.key-tab').forEach(el => el.classList.toggle('active', el.dataset.keytab === keyTab));
  updateKeyCompleteness();
  if (exceptionPanelOpen) renderScoringExceptionEditor();
}

function renderScoringExceptionEditor() {
  const host = $('scoringExceptionsEditor');
  if (!host) return;
  const ex = getCodeExceptions(activeCode);
  $('exceptionCodeLabel').textContent = activeCode;
  document.querySelectorAll('.exception-tab').forEach(el => el.classList.toggle('active', el.dataset.exceptionTab === exceptionTab));
  if (exceptionTab === 'p1') {
    let html = '<div class="exception-table">';
    for (let q = 0; q < config.p1; q++) {
      const item = ex.p1[q] || { mode: 'normal' };
      html += `<div class="exception-row p1-exception-row"><div class="exception-question">Câu ${q + 1}</div><select class="control exception-mode" data-ex-p1-mode="${q}"><option value="normal" ${item.mode !== 'multi' && item.mode !== 'full' ? 'selected' : ''}>Chấm bình thường</option><option value="multi" ${item.mode === 'multi' ? 'selected' : ''}>Nhiều đáp án được chấp nhận</option><option value="full" ${item.mode === 'full' ? 'selected' : ''}>Cho toàn bộ điểm câu</option></select>`;
      if (item.mode === 'multi') {
        html += `<div class="exception-options">${['A','B','C','D'].map(v => `<label><input type="checkbox" data-ex-p1-accepted="${q}" value="${v}" ${(item.accepted || []).includes(v) ? 'checked' : ''}>${v}</label>`).join('')}</div>`;
      }
      html += '</div>';
    }
    html += '</div>';
    host.innerHTML = html;
    host.querySelectorAll('[data-ex-p1-mode]').forEach(el => el.addEventListener('change', () => {
      const q = Number(el.dataset.exP1Mode), mode = el.value;
      if (mode === 'normal') delete ex.p1[q];
      else if (mode === 'full') ex.p1[q] = { mode: 'full' };
      else ex.p1[q] = { mode: 'multi', accepted: [] };
      renderScoringExceptionEditor(); renderKeyEditor();
    }));
    host.querySelectorAll('[data-ex-p1-accepted]').forEach(el => el.addEventListener('change', () => {
      const q = Number(el.dataset.exP1Accepted);
      const current = ex.p1[q] || { mode: 'multi', accepted: [] };
      const accepted = new Set(current.accepted || []);
      if (el.checked) accepted.add(el.value); else accepted.delete(el.value);
      ex.p1[q] = { mode: 'multi', accepted: [...accepted].sort() };
      updateKeyCompleteness();
      const note = document.querySelector(`[data-p1="${q}"]`)?.closest('.answer-cell')?.querySelector('.key-exception-hint');
      if (note) note.textContent = `Chấp nhận: ${ex.p1[q].accepted.join(' / ')}`;
    }));
  } else if (exceptionTab === 'p2') {
    let html = '<div class="exception-table">';
    for (let q = 0; q < config.p2; q++) {
      const item = ex.p2[q] || {};
      html += `<div class="exception-row p2-exception-row"><div class="exception-question">Câu ${q + 1}</div><label class="exception-full-label"><input type="checkbox" data-ex-p2-full="${q}" ${item.mode === 'full' ? 'checked' : ''}> Cho toàn bộ điểm câu</label><div class="exception-item-options">${['a','b','c','d'].map((letter,j) => `<label><input type="checkbox" data-ex-p2-item="${q}" data-item="${j}" ${item.mode !== 'full' && (item.alwaysCorrectItems || []).includes(j) ? 'checked' : ''} ${item.mode === 'full' ? 'disabled' : ''}> Ý ${letter} luôn tính đúng</label>`).join('')}</div></div>`;
    }
    html += '</div>';
    host.innerHTML = html;
    host.querySelectorAll('[data-ex-p2-full]').forEach(el => el.addEventListener('change', () => {
      const q = Number(el.dataset.exP2Full);
      if (el.checked) ex.p2[q] = { mode: 'full' };
      else delete ex.p2[q];
      renderScoringExceptionEditor(); renderKeyEditor();
    }));
    host.querySelectorAll('[data-ex-p2-item]').forEach(el => el.addEventListener('change', () => {
      const q = Number(el.dataset.exP2Item), j = Number(el.dataset.item);
      const current = ex.p2[q]?.mode === 'items' ? ex.p2[q] : { mode: 'items', alwaysCorrectItems: [] };
      const items = new Set(current.alwaysCorrectItems || []);
      if (el.checked) items.add(j); else items.delete(j);
      if (items.size) ex.p2[q] = { mode: 'items', alwaysCorrectItems: [...items].sort() };
      else delete ex.p2[q];
      renderKeyEditor();
    }));
  } else {
    let html = '<div class="exception-table">';
    for (let q = 0; q < config.p3; q++) {
      html += `<div class="exception-row p3-exception-row"><div class="exception-question">Câu ${q + 1}</div><label class="exception-full-label"><input type="checkbox" data-ex-p3-full="${q}" ${ex.p3[q]?.mode === 'full' ? 'checked' : ''}> Cho toàn bộ điểm câu (không phụ thuộc có tô hay không)</label></div>`;
    }
    html += '</div>';
    host.innerHTML = html;
    host.querySelectorAll('[data-ex-p3-full]').forEach(el => el.addEventListener('change', () => {
      const q = Number(el.dataset.exP3Full);
      if (el.checked) ex.p3[q] = { mode: 'full' }; else delete ex.p3[q];
      renderKeyEditor(); renderScoringExceptionEditor();
    }));
  }
}

function updateKeyCompleteness() {
  const key = ensureKey(activeCode);
  const ex = getCodeExceptions(activeCode);
  const filledP1 = Array.from({ length: config.p1 }, (_,q) => key.p1[q] || ex.p1[q]?.mode === 'full' || (ex.p1[q]?.mode === 'multi' && ex.p1[q]?.accepted?.length)).filter(Boolean).length;
  const filledP2 = Array.from({ length: config.p2 }, (_,q) => {
    const item = ex.p2[q];
    return item?.mode === 'full' ? 4 : (key.p2[q] || []).filter(Boolean).length + (item?.alwaysCorrectItems || []).filter(j => !key.p2[q]?.[j]).length;
  }).reduce((a,b) => a+b,0);
  const filledP3 = Array.from({ length: config.p3 }, (_,q) => parseDecimal(key.p3[q]) != null || ex.p3[q]?.mode === 'full').filter(Boolean).length;
  const total = config.p1 + config.p2 * 4 + config.p3;
  const done = filledP1 + filledP2 + filledP3;
  const completeness = total
    ? `Đã nhập ${done}/${total} ý · P.I ${filledP1}/${config.p1} · P.II ${filledP2}/${config.p2 * 4} · P.III ${filledP3}/${config.p3}`
    : 'Môn này không sử dụng phần câu hỏi nào trên phiếu';
  $('keyCompleteness').textContent = completeness;
  const summary = $('keyCompletenessSummary');
  if (summary) summary.textContent = completeness;
}

function changeKeyCode(code) {
  activeCode = normalizeCode(code);
  ensureKey(activeCode);
  updateKeyCodeSelect(); renderConfig(); renderKeyEditor(); saveState();
}

function addExamCode() {
  const raw = prompt('Nhập mã đề (4 chữ số):', '0002');
  if (raw == null) return;
  const code = normalizeCode(raw);
  if (!code) { toast('Mã đề phải có chữ số.'); return; }
  if (answerKeys[code]) { toast('Mã đề này đã tồn tại.'); changeKeyCode(code); return; }
  answerKeys[code] = emptyKey(); changeKeyCode(code); toast(`Đã tạo mã đề ${code}.`);
}

function removeExamCode() {
  if (Object.keys(answerKeys).length <= 1) return;
  if (!confirm(`Xóa đáp án mã đề ${activeCode}?`)) return;
  delete answerKeys[activeCode]; delete scoringExceptions[activeCode]; activeCode = Object.keys(answerKeys).sort()[0];
  updateKeyCodeSelect(); renderKeyEditor(); renderConfig(); saveState();
}

function keyTemplateRows() {
  const codes = Object.keys(answerKeys).sort();
  const rows = [['Phần', 'Câu', ...codes]];
  for (let q = 1; q <= config.p1; q++) rows.push(['Phần I', q, ...codes.map(code => ensureKey(code).p1[q - 1] || '')]);
  for (let q = 1; q <= config.p2; q++) rows.push(['Phần II', q, ...codes.map(code => {
    const values = ensureKey(code).p2[q - 1] || [];
    return values.every(Boolean) ? values.join('-') : values.map(v => v || '').join('-');
  })]);
  for (let q = 1; q <= config.p3; q++) rows.push(['Phần III', q, ...codes.map(code => ensureKey(code).p3[q - 1] || '')]);
  return rows;
}

function downloadKeyTemplate() {
  if (!window.XLSX) { toast('Không tải được thư viện Excel. Hãy kiểm tra kết nối mạng.'); return; }
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(keyTemplateRows());
  ws['!cols'] = [{ wch: 14 }, { wch: 8 }, ...Object.keys(answerKeys).map(() => ({ wch: 18 }))];
  XLSX.utils.book_append_sheet(wb, ws, 'DapAn');
  const exceptions = XLSX.utils.aoa_to_sheet([
    ['Mã đề', 'Phần', 'Câu', 'Ý', 'Chế độ chấm', 'Đáp án được chấp nhận'],
    ['', '', '', '', '', '']
  ]);
  exceptions['!cols'] = [{ wch: 12 }, { wch: 14 }, { wch: 8 }, { wch: 8 }, { wch: 28 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(wb, exceptions, 'NgoaiLe');
  const guide = XLSX.utils.aoa_to_sheet([
    ['HƯỚNG DẪN NHẬP ĐÁP ÁN VÀ NGOẠI LỆ'],
    ['Sheet DapAn: Cột A là Phần; cột B là số câu; từ cột C trở đi là đáp án theo từng mã đề.'],
    ['Phần I: nhập một đáp án A, B, C hoặc D trong mỗi ô.'],
    ['Phần II: nhập đủ 4 ý theo thứ tự a-b-c-d, ví dụ Đ-S-Đ-S (có thể viết ĐSĐS).'],
    ['Phần III: nhập số trả lời ngắn, ví dụ 1,25 hoặc -0,5.'],
    ['Sheet NgoaiLe là tùy chọn. Mỗi dòng thiết lập một ngoại lệ theo mã đề, phần và câu.'],
    ['Phần I: Chế độ chấm = Nhiều đáp án; cột Đáp án được chấp nhận nhập A;C hoặc A,C.'],
    ['Phần I: Chế độ chấm = Toàn bộ điểm; không cần nhập đáp án được chấp nhận.'],
    ['Phần II: Chế độ chấm = Luôn tính đúng; cột Ý nhập a, b, c hoặc d. Học sinh phải có tô một trong hai lựa chọn Đúng/Sai để được tính ý đó.'],
    ['Phần II: Chế độ chấm = Toàn bộ điểm; bỏ trống cột Ý. Cả câu được tính điểm tối đa.'],
    ['Phần III: Chế độ chấm = Toàn bộ điểm; không cần nhập cột Ý hoặc đáp án.'],
    ['Tên sheet NgoaiLe phải giữ nguyên. Mã đề gồm 4 chữ số; số câu bắt đầu từ 1.']
  ]);
  XLSX.utils.book_append_sheet(wb, guide, 'HuongDan');
  XLSX.writeFile(wb, `Mau_dap_an_${normalizeText(config.subject)}.xlsx`);
}

function readFirstValue(row, keys) {
  for (const wanted of keys) {
    const match = Object.keys(row).find(k => normalizeText(k) === wanted);
    if (match != null) return row[match];
  }
  return undefined;
}

function importLongRows(rows, imported) {
  let recognized = false;
  for (const row of rows) {
    const codeVal = readFirstValue(row, ['made', 'madethi', 'examcode', 'code']);
    const typeVal = readFirstValue(row, ['loai', 'phan', 'type', 'part']);
    const qVal = readFirstValue(row, ['cau', 'cauhoi', 'question', 'stt']);
    const yVal = readFirstValue(row, ['y', 'menhde', 'subpart', 'item']);
    const answer = readFirstValue(row, ['dapan', 'answer', 'key']);
    if (codeVal === undefined || typeVal === undefined || qVal === undefined || answer === undefined) continue;
    const code = normalizeCode(codeVal);
    const typeText = normalizeText(typeVal);
    const type = typeText === 'p1' || typeText.includes('phan1') || typeText === 'mc' ? 'p1'
      : typeText === 'p2' || typeText.includes('phan2') || typeText.includes('dungsai') || typeText === 'tf' ? 'p2'
      : typeText === 'p3' || typeText.includes('phan3') || typeText.includes('traloingan') || typeText === 'sa' ? 'p3' : null;
    if (!type) continue;
    const q = Number(String(qVal).match(/\d+/)?.[0]);
    if (!q || q < 1) continue;
    const k = imported[code] || (imported[code] = emptyKey());
    if (type === 'p1' && q <= 40) k.p1[q - 1] = String(answer).trim().toUpperCase();
    if (type === 'p2' && q <= 8) {
      const part = String(yVal ?? '').trim().toLowerCase().replace(/[()]/g, '');
      const idx = 'abcd'.indexOf(part[0]);
      if (idx >= 0) k.p2[q - 1][idx] = normalizeTF(answer);
    }
    if (type === 'p3' && q <= 6) k.p3[q - 1] = String(answer).trim();
    recognized = true;
  }
  return recognized;
}

function importWideRows(rows, imported) {
  let recognized = false;
  for (const row of rows) {
    const codeVal = readFirstValue(row, ['made', 'madethi', 'examcode', 'code']);
    if (codeVal === undefined) continue;
    const code = normalizeCode(codeVal);
    const key = imported[code] || (imported[code] = emptyKey());
    const entries = Object.entries(row);
    for (const [header, value] of entries) {
      if (value === '' || value == null) continue;
      const h = normalizeText(header);
      let m = h.match(/^(?:p1|phan1|i)cau?(\d+)$/);
      if (m) { const q = Number(m[1]); if (q >= 1 && q <= 40) key.p1[q - 1] = String(value).trim().toUpperCase(); recognized = true; continue; }
      m = h.match(/^(?:p2|phan2|ii)cau?(\d+)([abcd])$/);
      if (m) { const q = Number(m[1]); if (q >= 1 && q <= 8) key.p2[q - 1]['abcd'.indexOf(m[2])] = normalizeTF(value); recognized = true; continue; }
      m = h.match(/^(?:p3|phan3|iii)cau?(\d+)$/);
      if (m) { const q = Number(m[1]); if (q >= 1 && q <= 6) key.p3[q - 1] = String(value).trim(); recognized = true; }
    }
  }
  return recognized;
}

function normalizePart(value) {
  const s = normalizeText(value);
  if (['p1', 'i', '1', 'phan1', 'phani'].includes(s) || s.includes('phan1')) return 'p1';
  if (['p2', 'ii', '2', 'phan2', 'phanii'].includes(s) || s.includes('phan2')) return 'p2';
  if (['p3', 'iii', '3', 'phan3', 'phaniii'].includes(s) || s.includes('phan3')) return 'p3';
  return '';
}

function parseFourTF(value) {
  if (value == null || String(value).trim() === '') return null;
  const raw = String(value).trim().toUpperCase();
  let tokens = raw.split(/[\s,;|./\\-]+/).filter(Boolean);
  if (tokens.length === 1) {
    const compact = raw.replace(/[\s,;|./\\-]+/g, '');
    if (compact.length === 4) tokens = Array.from(compact);
  }
  if (tokens.length !== 4) return null;
  const values = tokens.map(normalizeTF);
  return values.every(v => v === 'Đ' || v === 'S') ? values : null;
}

function importMatrixRows(matrix, imported) {
  if (!Array.isArray(matrix) || matrix.length < 2) return false;
  const header = (matrix[0] || []).map(v => String(v ?? '').trim());
  if (normalizeText(header[0]) !== 'phan' || normalizeText(header[1]) !== 'cau') return false;
  const codeColumns = header.map((h, i) => ({ code: normalizeCode(h), index: i }))
    .filter(x => x.index >= 2 && x.code);
  if (!codeColumns.length) return false;
  let recognized = false;
  for (const row of matrix.slice(1)) {
    const type = normalizePart(row?.[0]);
    const question = Number(String(row?.[1] ?? '').match(/\d+/)?.[0]);
    if (!type || !question || question < 1) continue;
    for (const column of codeColumns) {
      const value = row?.[column.index];
      if (value == null || String(value).trim() === '') continue;
      const key = imported[column.code] || (imported[column.code] = emptyKey());
      if (type === 'p1' && question <= 40) {
        const answer = String(value).trim().toUpperCase();
        if (/^[ABCD]$/.test(answer)) { key.p1[question - 1] = answer; recognized = true; }
      } else if (type === 'p2' && question <= 8) {
        const answers = parseFourTF(value);
        if (answers) { key.p2[question - 1] = answers; recognized = true; }
      } else if (type === 'p3' && question <= 6) {
        key.p3[question - 1] = String(value).trim(); recognized = true;
      }
    }
  }
  return recognized;
}

function setScanGroupMode(mode, preserveValue = false) {
  const nextMode = mode === 'class' ? 'class' : 'room';
  if (!preserveValue && scanGroupMode !== nextMode) rememberScanGroupValue(scanGroupMode);
  const value = preserveValue ? String($('scanGroupValue')?.value || '').trim() : '';
  scanGroupMode = nextMode;
  scanContext = { room: '', className: '', mode: nextMode };
  if (nextMode === 'room') scanContext.room = value;
  else scanContext.className = value;
  if ($('scanGroupMode')) $('scanGroupMode').value = nextMode;
  if ($('scanGroupLabel')) {
    $('scanGroupLabel').childNodes[0].textContent = nextMode === 'room' ? 'Số phòng' : 'Tên lớp';
  }
  if ($('scanGroupValue')) $('scanGroupValue').placeholder = nextMode === 'room' ? 'VD: 101 hoặc P.01' : 'VD: 12A1';
  $('scanRoom').value = scanContext.room;
  $('scanClass').value = scanContext.className;
  if ($('scanGroupValue') && !preserveValue) $('scanGroupValue').value = '';
  renderSavedScanGroups(preserveValue ? value : '');
  updateScanGroupDisplay();
  saveState();
}

function updateScanGroupValue() {
  const value = String($('scanGroupValue')?.value || '').trim();
  scanContext = { room: '', className: '', mode: scanGroupMode };
  if (scanGroupMode === 'room') scanContext.room = value;
  else scanContext.className = value;
  $('scanRoom').value = scanContext.room;
  $('scanClass').value = scanContext.className;
  renderSavedScanGroups(value);
  updateScanGroupDisplay();
  saveState();
}

function normalizeSbd(value) {
  const digits = String(value ?? '').trim().replace(/\D/g, '');
  return digits.length > 0 && digits.length <= 8 ? digits.padStart(8, '0') : '';
}

function normalizeRosterEntries(source) {
  if (!Array.isArray(source)) return [];
  const seen = new Set();
  const out = [];
  for (const [index, raw] of source.entries()) {
    const item = typeof raw === 'string' ? { sbd: raw } : (raw || {});
    const sbd = normalizeSbd(item.sbd ?? item.SBD ?? item['Số báo danh']);
    if (!sbd || seen.has(sbd)) continue;
    seen.add(sbd);
    out.push({
      stt: Number(item.stt ?? item.STT ?? item['Số thứ tự']) || out.length + 1,
      sbd,
      name: String(item.name ?? item.hoTen ?? item['Họ tên'] ?? item['Họ và tên'] ?? '').trim(),
      className: String(item.className ?? item.lop ?? item['Lớp'] ?? '').trim(),
      room: String(item.room ?? item.phong ?? item['Phòng'] ?? item['Phòng thi'] ?? '').trim(),
      score: item.score ?? item.diem ?? item['Điểm'] ?? '',
      note: String(item.note ?? item.ghiChu ?? item['Ghi chú'] ?? '').trim()
    });
  }
  return out.map((item, index) => ({ ...item, stt: index + 1 }));
}

function getSessionRosterEntries(session) {
  if (!session) return [];
  return normalizeRosterEntries(session.rosterEntries || session.rosterSbd || []);
}

function getRecordRosterSbdSet(record) {
  const session = getRecordSession(record);
  const entries = getSessionRosterEntries(session);
  return new Set(entries.map(x => x.sbd));
}

function renderRosterSummary() {
  const el = $('rosterSummary');
  if (!el) return;
  el.textContent = rosterEntries.length
    ? `Đã nạp ${rosterEntries.length} thí sinh (Họ tên, SBD, Lớp, Phòng)`
    : 'Chưa nạp Danh sách Họ tên, SBD, Lớp, Phòng · Không bắt buộc';
}

function downloadRosterTemplate() {
  if (!window.XLSX) { toast('Không tải được thư viện Excel.'); return; }
  const wb = XLSX.utils.book_new();
  // Room and class are stored with each student so unscanned students can be
  // included in the correct export group for the selected session.
  const ws = XLSX.utils.aoa_to_sheet([
    ['STT', 'Họ và tên', 'SBD', 'Lớp', 'Phòng'],
    [1, '', '', '', '']
  ]);
  ws['!cols'] = [{ wch: 10 }, { wch: 32 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
  ws['!freeze'] = { xSplit: 0, ySplit: 1 };
  XLSX.utils.book_append_sheet(wb, ws, 'Danh_sach');
  const guide = XLSX.utils.aoa_to_sheet([
    ['HƯỚNG DẪN DANH SÁCH HỌ VÀ TÊN, SBD, LỚP, PHÒNG'],
    ['Cấu trúc theo mẫu: STT | Họ và tên | SBD | Lớp | Phòng.'],
    ['STT: có thể để trống; ứng dụng tự đánh số theo thứ tự dòng.'],
    ['Họ và tên: nên nhập đầy đủ để hiển thị trên bảng tổng hợp điểm; có thể để trống.'],
    ['SBD: bắt buộc; tối đa 8 chữ số. SBD ngắn sẽ tự thêm số 0 ở đầu.'],
    ['Lớp và Phòng: nên nhập để lọc/xuất kết quả theo từng lớp hoặc phòng; có thể để trống nếu không áp dụng.'],
    ['Ứng dụng vẫn hỗ trợ các mẫu Excel cũ có STT, Họ tên, SBD, Lớp, Điểm, Ghi chú; cột Phòng không bắt buộc.']
  ]);
  guide['!cols'] = [{ wch: 130 }];
  XLSX.utils.book_append_sheet(wb, guide, 'HuongDan');
  XLSX.writeFile(wb, 'Mau_Danh_sach_STT_Ho_va_ten_SBD_Lop_Phong.xlsx');
}
async function importRosterExcel(file) {
  if (!window.XLSX) { toast('Không tải được thư viện Excel.'); return; }
  try {
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: false });
    let imported = [];
    for (const sheetName of wb.SheetNames) {
      const ws = wb.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
      if (!rows.length) continue;
      let headerIndex = -1;
      let dataStart = 1;
      let cols = {};
      for (let r = 0; r < Math.min(rows.length, 8); r++) {
        const header = (rows[r] || []).map(normalizeText);
        const sbdCol = header.findIndex(h => ['sbd', 'sobd', 'sobaodanh', 'studentid', 'mahocsinh'].includes(h));
        if (sbdCol >= 0) {
          headerIndex = r;
          dataStart = r + 1;
          cols = {
            stt: header.findIndex(h => ['stt', 'so thu tu', 'sothutu'].includes(h)),
            sbd: sbdCol,
            name: header.findIndex(h => ['hoten', 'hovaten', 'tenhoc sinh', 'tenhocsinh', 'name', 'fullname'].includes(h)),
            className: header.findIndex(h => ['lop', 'class', 'classname'].includes(h)),
            room: header.findIndex(h => ['phong', 'phongthi', 'room', 'roomnumber'].includes(h)),
            score: header.findIndex(h => ['diem', 'score', 'tongdiem'].includes(h)),
            note: header.findIndex(h => ['ghichu', 'note', 'remark'].includes(h))
          };
          break;
        }
      }
      if (headerIndex < 0) {
        // Backward compatibility: legacy files may contain only SBD in column A.
        headerIndex = 0;
        cols = { stt: -1, sbd: 0, name: -1, className: -1, room: -1, score: -1, note: -1 };
        const firstCell = String(rows[0]?.[0] ?? '').trim();
        dataStart = /^\d{1,8}$/.test(firstCell) ? 0 : 1;
      }
      for (const row of rows.slice(dataStart)) {
        const rawSbd = String(row?.[cols.sbd] ?? '').trim();
        const sbd = /^\d{1,8}$/.test(rawSbd) ? normalizeSbd(rawSbd) : '';
        if (!sbd) continue;
        imported.push({
          stt: cols.stt >= 0 ? row?.[cols.stt] : imported.length + 1,
          sbd,
          name: cols.name >= 0 ? row?.[cols.name] : '',
          className: cols.className >= 0 ? row?.[cols.className] : '',
          room: cols.room >= 0 ? row?.[cols.room] : '',
          score: cols.score >= 0 ? row?.[cols.score] : '',
          note: cols.note >= 0 ? row?.[cols.note] : ''
        });
      }
    }
    rosterEntries = normalizeRosterEntries(imported);
    if (!rosterEntries.length) { toast('Không tìm thấy SBD hợp lệ. Hãy dùng cột SBD; tối đa 8 chữ số.'); return; }
    rosterSbd = rosterEntries.map(x => x.sbd);
    saveState(); renderRosterSummary(); recalculateAll();
    toast(`Đã nạp ${rosterEntries.length} thí sinh (Họ tên, SBD, Lớp, Phòng).`);
  } catch (err) {
    console.error(err); toast('Không đọc được Danh sách Họ và tên, SBD: ' + err.message);
  }
}

function clearRoster() {
  rosterSbd = [];
  rosterEntries = [];
  saveState(); renderRosterSummary(); recalculateAll();
  toast('Đã xóa Danh sách Họ và tên, SBD.');
}

function normalizeTF(value) {
  const s = normalizeText(value);
  if (['d', 'dung', 'true', 't', '1', 'yes'].includes(s)) return 'Đ';
  if (['s', 'sai', 'false', 'f', '0', 'no'].includes(s)) return 'S';
  return String(value ?? '').trim().toUpperCase();
}

function parseExceptionSheet(matrix) {
  if (!Array.isArray(matrix) || !matrix.length) return {};
  const headers = (matrix[0] || []).map(normalizeText);
  const find = (...names) => headers.findIndex(h => names.includes(h));
  const col = {
    code: find('made', 'examcode', 'mãđề'),
    part: find('phan', 'part'),
    question: find('cau', 'question'),
    item: find('y', 'item'),
    mode: find('chedoc ham', 'chedocham', 'mode', 'chedo'),
    accepted: find('dapand uocchapnhan', 'dapanduocchapnhan', 'accepted', 'dap an')
  };
  // The normalized Vietnamese headers are accent-free; match the exact forms too.
  if (col.code < 0) col.code = headers.findIndex(h => h.includes('made'));
  if (col.part < 0) col.part = headers.findIndex(h => h.includes('phan'));
  if (col.question < 0) col.question = headers.findIndex(h => h.includes('cau'));
  if (col.item < 0) col.item = headers.findIndex(h => h === 'y' || h === 'item');
  if (col.mode < 0) col.mode = headers.findIndex(h => h.includes('chedo') || h === 'mode');
  if (col.accepted < 0) col.accepted = headers.findIndex(h => h.includes('dapanduocchapnhan') || h === 'accepted');
  if (col.code < 0 || col.part < 0 || col.question < 0 || col.mode < 0) return {};
  const output = {};
  for (const row of matrix.slice(1)) {
    const code = normalizeCode(row[col.code]);
    const question = Number(String(row[col.question] ?? '').match(/\d+/)?.[0]);
    const partText = normalizeText(row[col.part]);
    const modeText = normalizeText(row[col.mode]);
    const itemText = String(col.item >= 0 ? row[col.item] ?? '' : '').trim().toLowerCase();
    const acceptedText = String(col.accepted >= 0 ? row[col.accepted] ?? '' : '').toUpperCase();
    if (!/^\d{4}$/.test(code) || !Number.isInteger(question) || question < 1) continue;
    const target = output[code] || (output[code] = emptyCodeExceptions());
    const q = question - 1;
    const isFull = modeText.includes('toanbodiem') || modeText.includes('mien diem') || modeText === 'full';
    if (partText === 'phani' || partText === 'p1' || partText === '1') {
      if (isFull) target.p1[q] = { mode: 'full' };
      else if (modeText.includes('nhieudapan') || modeText.includes('chapnhannhieu') || modeText === 'multi') {
        const accepted = [...new Set([...(target.p1[q]?.mode === 'multi' ? target.p1[q].accepted : []), ...acceptedText.split(/[;,|/\s]+/).map(v => v.trim()).filter(v => ['A','B','C','D'].includes(v))])];
        if (accepted.length) target.p1[q] = { mode: 'multi', accepted };
      }
    } else if (partText === 'phanii' || partText === 'p2' || partText === '2') {
      if (isFull) target.p2[q] = { mode: 'full' };
      else if (modeText.includes('luontinhdung') || modeText.includes('luondung') || modeText === 'alwayscorrect') {
        const itemIndex = ['a','b','c','d'].indexOf(itemText.replace(/[^abcd]/g, '').slice(0,1));
        if (itemIndex >= 0 && target.p2[q]?.mode !== 'full') {
          const existing = target.p2[q]?.alwaysCorrectItems || [];
          target.p2[q] = { mode: 'items', alwaysCorrectItems: [...new Set([...existing, itemIndex])] };
        }
      }
    } else if (partText === 'phaniii' || partText === 'p3' || partText === '3') {
      if (isFull) target.p3[q] = { mode: 'full' };
    }
  }
  return Object.fromEntries(Object.entries(output).flatMap(([code, value]) => {
    const clean = normalizeCodeExceptions(value);
    return Object.keys(clean.p1).length || Object.keys(clean.p2).length || Object.keys(clean.p3).length ? [[code, clean]] : [];
  }));
}

function mergeCodeExceptions(base, incoming) {
  const result = { ...(base || {}) };
  for (const [code, value] of Object.entries(incoming || {})) {
    const current = normalizeCodeExceptions(result[code]);
    const next = normalizeCodeExceptions(value);
    for (const part of ['p1','p2','p3']) current[part] = { ...current[part], ...next[part] };
    if (Object.keys(current.p1).length || Object.keys(current.p2).length || Object.keys(current.p3).length) result[code] = current;
  }
  return normalizeSessionExceptions(result);
}

async function importAnswerExcel(file) {
  if (!window.XLSX) { toast('Không tải được thư viện Excel.'); return; }
  try {
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: false });
    const imported = {};
    let importedExceptions = {};
    let sawExceptionSheet = false;
    let recognized = false;
    for (const name of wb.SheetNames) {
      const ws = wb.Sheets[name];
      const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true });
      const normalizedSheetName = normalizeText(name);
      if (normalizedSheetName === 'ngoaile' || normalizedSheetName === 'scoringexceptions' || normalizedSheetName === 'exceptions') {
        importedExceptions = mergeCodeExceptions(importedExceptions, parseExceptionSheet(matrix));
        sawExceptionSheet = true;
        continue;
      }
      recognized = importMatrixRows(matrix, imported) || recognized;
      if (recognized) continue;
      const rows = XLSX.utils.sheet_to_json(ws, { defval: '', raw: false });
      recognized = importLongRows(rows, imported) || recognized;
      if (!recognized) recognized = importWideRows(rows, imported) || recognized;
      else importWideRows(rows, imported);
    }
    const hasImportedExceptions = Object.keys(importedExceptions).length > 0;
    if ((!recognized || !Object.keys(imported).length) && !hasImportedExceptions) {
      toast('Không nhận ra cấu trúc file. Hãy dùng mẫu Excel của ứng dụng.'); return;
    }
    if (Object.keys(imported).length) {
      answerKeys = { ...answerKeys, ...imported };
      activeCode = Object.keys(imported).sort()[0];
    }
    if (hasImportedExceptions) {
      scoringExceptions = mergeCodeExceptions(scoringExceptions, importedExceptions);
      for (const code of Object.keys(importedExceptions)) if (!answerKeys[code]) answerKeys[code] = emptyKey();
    }
    updateKeyCodeSelect(); renderConfig(); renderKeyEditor(); recalculateAll(); saveState();
    const importedCodes = Object.keys(imported);
    const p3Valid = importedCodes.reduce((sum, code) => sum + imported[code].p3.slice(0, config.p3).filter(v => parseDecimal(v) != null).length, 0);
    const p3Expected = importedCodes.length * config.p3;
    const p3Note = config.p3 && importedCodes.length ? ` Phần III: ${p3Valid}/${p3Expected} đáp án số hợp lệ.` : '';
    const exceptionNote = hasImportedExceptions ? ` Đã nạp ngoại lệ cho ${Object.keys(importedExceptions).length} mã đề.` : '';
    toast(`${importedCodes.length ? `Đã nạp ${importedCodes.length} mã đề từ Excel.` : 'Đã nhập ngoại lệ chấm điểm.'}${p3Note}${exceptionNote}`, 4800);
  } catch (err) {
    console.error(err); toast('Không đọc được file Excel. Kiểm tra định dạng và thử lại.');
  } finally { $('keyFileInput').value = ''; }
}

function parseDecimal(value) {
  if (value == null || String(value).trim() === '') return null;
  // Part III has four unified columns. Each column can contain one digit,
  // or the printed minus/comma option occupying that same column.
  let s = String(value).trim()
    .replace(/[−–—﹣]/g, '-')
    .replace(/[＋]/g, '+')
    .replace(/[٫]/g, ',')
    .replace(/\s/g, '');
  if (s.length < 1 || s.length > 4) return null;
  const match = s.match(/^(-?)(\d{1,4})(?:[.,](\d{1,2}))?$/);
  if (!match) return null;
  const integerDigits = match[2];
  const fractionDigits = match[3] || '';
  const digitCount = integerDigits.length + fractionDigits.length;
  if (digitCount < 1 || digitCount > 4) return null;
  if (fractionDigits && ![1, 2].includes(integerDigits.length)) return null;
  const normalized = `${match[1]}${integerDigits}${fractionDigits ? '.' + fractionDigits : ''}`;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

function applyIdentityReviewStatus(record, warnings, _sessionRoster, codeProblem) {
  // Keep review focused on an invalid/missing exam code. Duplicate-sheet
  // fingerprinting/signature checks have been removed as requested.
  const reasons = [];
  if (codeProblem) reasons.push('wrong-code');
  record.reviewReasons = reasons;
  record.needsReview = reasons.length > 0;
  record.reviewReason = reasons[0] || '';
}

function reviewStatusLabel(record) {
  const labels = { 'wrong-code': 'Sai mã đề' };
  const reasons = Array.isArray(record.reviewReasons) && record.reviewReasons.length
    ? record.reviewReasons : (record.reviewReason ? [record.reviewReason] : []);
  return reasons.map(reason => labels[reason]).filter(Boolean).join(' · ') || (record.score == null ? 'Chưa tính' : 'Đã chấm');
}

function scoreRecord(record, addRuntimeWarnings = true) {
  const session = getRecordSession(record);
  const cfg = session?.config || config;
  const keys = session?.answerKeys || answerKeys;
  const sessionRoster = session?.rosterSbd || [];
  const subject = record.subject || session?.subject || cfg.subject;
  const warnings = [...(record.baseWarnings || [])].filter(w => !/(?:Số báo danh sai định dạng|Số báo danh không có trong danh sách|Trùng số báo danh)/i.test(String(w)));
  const rawCode = String(record.examCode ?? '').trim();
  // Missing, malformed or unconfigured exam codes are the only code-related
  // condition that triggers the review status.
  const code = /^[0-9]{4}$/.test(rawCode) ? rawCode : '';
  const key = code ? keys[code] : null;
  const codeProblem = !code || !key;
  applyIdentityReviewStatus(record, warnings, sessionRoster, codeProblem);

  if (record.scanValid === false) {
    record.p1Score = record.p2Score = record.p3Score = null;
    record.score = null;
    addWarningUnique(warnings, 'Ảnh chưa được căn chỉnh/nhận dạng đầy đủ; chưa tính điểm tự động.');
    record.warnings = warnings;
    applyIdentityReviewStatus(record, warnings, sessionRoster, codeProblem);
    return record;
  }
  if (!code) {
    record.p1Score = record.p2Score = record.p3Score = null;
    record.score = null;
    addWarningUnique(warnings, 'Mã đề chưa đọc đủ đúng 4 chữ số; chưa tính điểm tự động.');
    record.warnings = warnings;
    applyIdentityReviewStatus(record, warnings, sessionRoster, true);
    return record;
  }
  if (!key) {
    record.p1Score = record.p2Score = record.p3Score = null;
    record.score = null;
    addWarningUnique(warnings, `Không có đáp án cho mã đề ${code} trong phiên làm việc này.`);
    record.warnings = warnings;
    applyIdentityReviewStatus(record, warnings, sessionRoster, true);
    return record;
  }

  const exceptions = normalizeCodeExceptions(session?.scoringExceptions?.[code]);

  let p1Correct = 0, p1Available = 0;
  const p1Breakdown = [];
  for (let q = 0; q < cfg.p1; q++) {
    const expected = key.p1[q];
    const exception = exceptions.p1[q];
    const got = String(record.p1?.[q] || '').toUpperCase();
    let correct = false, mode = 'normal';
    if (exception?.mode === 'full') {
      correct = true; mode = 'full'; p1Available++;
    } else if (exception?.mode === 'multi' && Array.isArray(exception.accepted) && exception.accepted.length) {
      mode = 'multi'; p1Available++;
      correct = !!got && exception.accepted.includes(got);
    } else {
      if (!expected) { p1Breakdown.push({ question: q + 1, correct: false, available: false, mode }); continue; }
      p1Available++;
      correct = !!got && got === String(expected).toUpperCase();
    }
    if (correct) p1Correct++;
    p1Breakdown.push({ question: q + 1, correct, available: true, mode });
  }

  let p2Score = 0, p2Available = 0;
  const p2Breakdown = [];
  const p2Points = [0, 0.1, 0.25, 0.5, 1];
  let p2ScoredQuestions = new Set(Array.from({ length: cfg.p2 }, (_, i) => i));
  let p2Direction = '';
  if (subject === 'Tin học' && cfg.p2 >= 6) {
    const hasResponse = q => (record.p2?.[q] || []).some(v => v === true || v === false);
    const hasComputerScience = [2, 3].some(hasResponse);
    const hasApplications = [4, 5].some(hasResponse);
    if (hasComputerScience && hasApplications) {
      p2Direction = 'Cả hai định hướng';
      p2ScoredQuestions = new Set([0, 1]);
      addWarningUnique(warnings, 'Tin học: có tô ở cả hai nhóm định hướng; không tính điểm các câu Phần II thuộc hai nhóm riêng.');
    } else if (hasComputerScience) {
      p2Direction = 'Khoa học máy tính';
      p2ScoredQuestions = new Set([0, 1, 2, 3]);
    } else if (hasApplications) {
      p2Direction = 'Tin học ứng dụng';
      p2ScoredQuestions = new Set([0, 1, 4, 5]);
    } else {
      p2Direction = 'Chưa nhận diện';
      p2ScoredQuestions = new Set([0, 1]);
    }
  }
  for (let q = 0; q < cfg.p2; q++) {
    const expectedRow = key.p2[q] || [];
    const exception = exceptions.p2[q] || {};
    const scored = p2ScoredQuestions.has(q);
    let correct = 0, complete = true, points = 0;
    if (exception.mode === 'full') {
      // Full-question exception: ignore the answer key and the student's marks.
      correct = 4; complete = true; p2Available += 4;
      points = scored ? p2Points[4] * Number(cfg.p2Point ?? 1) : 0;
    } else {
      const forcedItems = new Set(exception.alwaysCorrectItems || []);
      for (let j = 0; j < 4; j++) {
        const got = record.p2?.[q]?.[j];
        if (forcedItems.has(j)) {
          // This item is accepted as correct only when the student marked either Đúng or Sai.
          // A blank item is not credited, but it does not require a key entry.
          p2Available++;
          if (got === true || got === false) correct++;
          continue;
        }
        const exp = normalizeTF(expectedRow[j]);
        if (!['Đ', 'S'].includes(exp)) { complete = false; continue; }
        p2Available++;
        if (got === (exp === 'Đ')) correct++;
      }
      points = complete && scored ? p2Points[correct] * Number(cfg.p2Point ?? 1) : 0;
    }
    if (complete && scored) p2Score += points;
    p2Breakdown.push({ correct, complete, scored, points, mode: exception.mode === 'full' ? 'full' : (exception.alwaysCorrectItems?.length ? 'items' : 'normal'), alwaysCorrectItems: exception.alwaysCorrectItems || [] });
  }
  record.p2Direction = p2Direction;

  let p3Correct = 0, p3Available = 0;
  const p3Details = [], missingP3Keys = [];
  for (let q = 0; q < cfg.p3; q++) {
    const expectedRaw = String(key.p3?.[q] ?? '').trim();
    const scannedRaw = String(record.p3?.[q] ?? '').trim();
    const expected = parseDecimal(expectedRaw);
    const got = parseDecimal(scannedRaw);
    const exception = exceptions.p3[q];
    let result = 'KEY_MISSING';
    if (exception?.mode === 'full') {
      p3Available++; p3Correct++; result = 'EXEMPT_FULL';
    } else if (expected == null) {
      missingP3Keys.push(q + 1);
    } else {
      p3Available++;
      if (got == null) result = 'NO_READ';
      else if (Math.abs(got - expected) < 1e-8) { p3Correct++; result = 'CORRECT'; }
      else result = 'WRONG';
    }
    p3Details.push({ question: q + 1, scannedRaw, scanned: got, expectedRaw, expected, result,
      digitsByColumn: record.p3Meta?.[q]?.digitsByColumn || [],
      candidateDigitsByColumn: record.p3Meta?.[q]?.candidateDigitsByColumn || record.p3Meta?.[q]?.digitsByColumn || [],
      tokensByColumn: record.p3Meta?.[q]?.tokensByColumn || [], candidateTokensByColumn: record.p3Meta?.[q]?.candidateTokensByColumn || [], columnStatuses: record.p3Meta?.[q]?.columnStatuses || [],
      candidateAnswer: record.p3Meta?.[q]?.candidateAnswer || '',
      digitStatuses: record.p3Meta?.[q]?.digitStatuses || [],
      digitConfidenceByColumn: record.p3Meta?.[q]?.digitConfidenceByColumn || [],
      decimalPosition: record.p3Meta?.[q]?.decimalPosition ?? null,
      signSelected: !!record.p3Meta?.[q]?.signSelected });
  }
  if (missingP3Keys.length) addWarningUnique(warnings, `Chưa nhập đáp án Phần III câu ${missingP3Keys.join(', ')} cho mã đề ${code}.`);
  const unreadP3 = p3Details.filter(x => x.result === 'NO_READ').map(x => x.question);
  if (unreadP3.length) addWarningUnique(warnings, `Phần III chưa nhận diện được đáp án câu ${unreadP3.join(', ')}.`);

  const p1Point = Number(cfg.p1Point ?? 0.25);
  const p2Point = Number(cfg.p2Point ?? 1);
  const p3Point = Number(cfg.p3Point ?? 0.25);
  const p1Score = p1Correct * p1Point;
  const p3Score = p3Correct * p3Point;
  record.p1Correct = p1Correct; record.p1Available = p1Available; record.p1Breakdown = p1Breakdown;
  record.p2Breakdown = p2Breakdown; record.p3Correct = p3Correct; record.p3Available = p3Available;
  record.p3KeyCount = p3Available; record.p3Details = p3Details;
  record.p1Score = round2(p1Score); record.p2Score = round2(p2Score); record.p3Score = round2(p3Score);
  const allPartsAvailable = (cfg.p1 === 0 || p1Available === cfg.p1)
    && (cfg.p2 === 0 || p2Breakdown.every(x => x.complete))
    && (cfg.p3 === 0 || p3Available === cfg.p3);
  if (!allPartsAvailable) addWarningUnique(warnings, 'Đáp án phiên/mã đề chưa nhập đủ; điểm hiện tại có thể chưa hoàn chỉnh.');
  record.maxScore = round2(cfg.p1 * p1Point + p2ScoredQuestions.size * p2Point + cfg.p3 * p3Point);
  record.score = round2(p1Score + p2Score + p3Score);

  // Review status focuses on a wrong or missing exam code.
  applyIdentityReviewStatus(record, warnings, sessionRoster, codeProblem);
  record.warnings = warnings;
  return record;
}

function addWarningUnique(arr, value) { if (!arr.includes(value)) arr.push(value); }
function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }

function resultFromScan(scan, id, filename, context = {}) {
  const answers = scan.answers || {};
  const record = {
    id, filename, createdAt: new Date().toISOString(), sessionId: context.sessionId || activeSessionId, subject: context.subject || config.subject, formType: context.formType || activeFormType || 'BGD-TVL',
    room: String(context.room || ''), className: String(context.className || ''),
    sbd: answers.sbd || '', sbdRequired: context.sbdRequired !== false, examCode: answers.examCode || '', scanValid: !!scan.valid,
    p1: answers.p1 || Array(40).fill(null), p1Status: answers.p1Status || [],
    p2: answers.p2 || Array.from({ length: 8 }, () => Array(4).fill(null)), p2Status: answers.p2Status || [],
    // Keep every decoded short answer as a string all the way into scoreRecord.
    p3: Array.from({ length: 6 }, (_, q) => String(answers.p3?.[q] ?? '').trim()),
    p3Status: answers.p3Status || [],
    p3Meta: Array.from({ length: 6 }, (_, q) => answers.p3Meta?.[q] || null),
    diagnostics: answers.diagnostics || {},
    baseWarnings: [...(scan.warnings || [])], warnings: [],
    manualEdited: false
  };
  if (!scan.valid) addWarningUnique(record.baseWarnings, 'Ảnh không được hiệu chỉnh tự động đầy đủ.');
  return scoreRecord(record);
}

function recordId() { return `OMR-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`; }

function hideCameraResultBanner() {
  clearTimeout(cameraResultTimer);
  cameraResultTimer = null;
  const banner = $('cameraResultBanner');
  if (banner) { banner.hidden = true; banner.classList.remove('is-error'); }
  $('cameraResultUnit')?.removeAttribute('hidden');
  $('cameraResultParts')?.removeAttribute('hidden');
  document.body.classList.remove('camera-result-visible');
}

function formatCameraScore(value) {
  return Number.isFinite(Number(value)) && value != null
    ? Number(value).toFixed(2).replace('.', ',')
    : '—';
}

function showCameraResultBanner(record, options = {}) {
  if (!cameraStream || !document.body.classList.contains('camera-live')) return;
  const banner = $('cameraResultBanner');
  if (!banner) return;
  clearTimeout(cameraResultTimer);
  banner.classList.remove('is-error');
  $('cameraResultUnit').hidden = false;
  $('cameraResultParts').hidden = false;
  const scored = record.score != null && Number.isFinite(Number(record.score));
  $('cameraResultKicker').textContent = scored ? 'ĐÃ CHẤM XONG' : 'ĐÃ LƯU PHIẾU';
  $('cameraResultTotal').textContent = scored ? formatCameraScore(record.score) : '—';
  $('cameraResultUnit').textContent = scored ? 'ĐIỂM' : 'CHƯA TÍNH ĐIỂM';
  const cfg = getRecordConfig(record);
  const part = (label, value, count) => Number(count) > 0 ? `${label}: ${formatCameraScore(value)}` : `${label}: —`;
  $('cameraResultParts').textContent = [
    part('Phần I', record.p1Score, cfg.p1),
    part('Phần II', record.p2Score, cfg.p2),
    part('Phần III', record.p3Score, cfg.p3)
  ].join('  ·  ');
  banner.hidden = false;
  document.body.classList.add('camera-result-visible');
  banner.classList.remove('is-visible');
  requestAnimationFrame(() => banner.classList.add('is-visible'));
  // During the early-result phase, keep the score visible until image saving
  // finishes. The final call restarts the normal 5-second display timer.
  if (options.holdUntilFinalized) return;
  cameraResultTimer = setTimeout(() => {
    banner.classList.remove('is-visible');
    setTimeout(() => {
      if (banner) banner.hidden = true;
      document.body.classList.remove('camera-result-visible');
    }, 240);
  }, 5000);
}

function isReadableIdentityDigits(value, expectedLength, states = []) {
  const digits = String(value ?? '').trim();
  if (!new RegExp(`^\\d{${expectedLength}}$`).test(digits)) return false;
  return !states.some(state => ['EMPTY', 'DOUBLE', 'UNCERTAIN'].includes(String(state || '').toUpperCase()));
}

function hasAnyScoringKeyData(key, exceptionRaw) {
  if (!key || typeof key !== 'object') return false;
  const p1Has = Array.isArray(key.p1) && key.p1.some(value => ['A', 'B', 'C', 'D'].includes(String(value ?? '').trim().toUpperCase()));
  const p2Has = Array.isArray(key.p2) && key.p2.some(row => Array.isArray(row) && row.some(value => ['Đ', 'S'].includes(normalizeTF(value))));
  const p3Has = Array.isArray(key.p3) && key.p3.some(value => parseDecimal(value) != null);
  const exceptions = normalizeCodeExceptions(exceptionRaw);
  const hasException = Object.values(exceptions).some(section => Object.keys(section || {}).length > 0);
  return p1Has || p2Has || p3Has || hasException;
}

function getScanRefusalMessage(scan, answerKeyMap, exceptionMap, readSbd = true) {
  if (!scan?.valid) {
    const qualityReason = (scan?.warnings || []).find(message => /Ảnh chưa đủ rõ tại/.test(String(message)));
    return qualityReason || 'Chưa nhận diện được phiếu đầy đủ 4 góc. Kiểm tra và quét lại!';
  }
  const answers = scan.answers || {};
  const states = answers.idStates || {};
  const codeReadable = isReadableIdentityDigits(answers.examCode, 4, states.code || []);
  const sbdReadable = !readSbd || isReadableIdentityDigits(answers.sbd, 8, states.sbd || []);
  const issues = [];

  if (readSbd && !sbdReadable) issues.push('Chưa quét được SBD');
  if (!codeReadable) {
    issues.push('Chưa quét được Mã đề');
  } else {
    const code = normalizeCode(answers.examCode);
    const key = answerKeyMap && Object.prototype.hasOwnProperty.call(answerKeyMap, code) ? answerKeyMap[code] : null;
    if (!key) issues.push(`Mã đề ${code} không có trong đáp án của phiên này`);
    else if (!hasAnyScoringKeyData(key, exceptionMap?.[code])) issues.push(`Chưa có đáp án cho mã đề ${code}`);
  }

  if (!issues.length) return '';
  return `${issues.join('; ')}. Kiểm tra và quét lại!`;
}

function showCameraIdentityError(message = 'Chưa quét được Mã đề. Kiểm tra và quét lại!') {
  if (!cameraStream || !document.body.classList.contains('camera-live')) return;
  const banner = $('cameraResultBanner');
  if (!banner) return;
  clearTimeout(cameraResultTimer);
  banner.classList.add('is-error');
  $('cameraResultKicker').textContent = 'TỪ CHỐI CHẤM';
  $('cameraResultTotal').textContent = String(message || 'Thông tin phiếu chưa hợp lệ. Kiểm tra và quét lại!');
  $('cameraResultUnit').hidden = true;
  $('cameraResultParts').hidden = true;
  banner.hidden = false;
  document.body.classList.add('camera-result-visible');
  banner.classList.remove('is-visible');
  requestAnimationFrame(() => banner.classList.add('is-visible'));
  cameraResultTimer = setTimeout(() => {
    banner.classList.remove('is-visible');
    setTimeout(() => {
      if (banner) banner.hidden = true;
      document.body.classList.remove('camera-result-visible');
    }, 240);
  }, 5200);
}

function loadScanSbdPreference() {
  const toggle = $('scanSbdMode');
  if (!toggle) return;
  try {
    const saved = localStorage.getItem(SCAN_SBD_PREF_KEY);
    toggle.checked = saved == null ? true : saved === 'true';
  } catch (_) { toggle.checked = true; }
}

async function processPhoto(bitmap, originalBlob, filename, options = {}) {
  if (scanBusy) { bitmap.close?.(); toast('Đang xử lý phiếu trước.'); return null; }
  scanBusy = true;
  hideCameraResultBanner();
  const processStartedAt = performance.now();
  let recognizedScan = null;
  let earlyRecord = null;
  let earlyRefusalMessage = '';
  let pointWasShown = false;
  let pointPresentedAt = null;
  let scoreMs = null;
  let frozenContext = null;
  let frozenId = options.id || recordId();
  let frozenFormType = options.formType || activeFormType || 'BGD-TVL';
  let usageEventSent = false;
  const trackScanEvent = (eventType) => {
    if (usageEventSent) return;
    usageEventSent = true;
    try { window.ChamTNStats?.track(eventType, { formType: frozenFormType }); } catch (_) { /* Statistics must never affect grading. */ }
  };
  $('qualityStatus').innerHTML = '<span class="status-dot"></span><span>Đang căn chỉnh và đọc ô…</span>';

  const upsertRecordWithoutRecalculation = (record) => {
    const previousIndex = records.findIndex(item => item.id === record.id);
    if (previousIndex >= 0) records[previousIndex] = record;
    else records.push(record);
    // A newly scanned record has already been scored exactly once by
    // resultFromScan(). Do not call recalculateAll(), which re-scores every
    // historical record and rebuilds the whole results table during scanning.
    const saveStartedAt = performance.now();
    saveState();
    const stateSaveMs = performance.now() - saveStartedAt;
    updateScanCounters();
    if ($('step3')?.classList.contains('active')) updateResultsUI();
    return stateSaveMs;
  };

  const fallbackCommitAfterImageFailure = async (error) => {
    if (!earlyRecord || !recognizedScan) return null;
    const record = earlyRecord;
    addWarningUnique(record.baseWarnings, 'Đã đọc và tính điểm nhưng không hoàn tất được ảnh đánh dấu; ảnh gốc được giữ để tránh mất kết quả.');
    addWarningUnique(record.warnings, 'Đã đọc và tính điểm nhưng không hoàn tất được ảnh đánh dấu; ảnh gốc được giữ để tránh mất kết quả.');
    const stateSaveMs = upsertRecordWithoutRecalculation(record);
    try { await putImage(frozenId, originalBlob, null, null, filename || 'phieu.jpg', frozenFormType); }
    catch (storageError) { console.warn('Không lưu được ảnh gốc dự phòng:', storageError); }
    await renderLastScan(record, originalBlob).catch(() => {});
    showCameraResultBanner(record);
    const totalMs = performance.now() - processStartedAt;
    updateScanPerformanceDisplay({
      toScoreMs: pointPresentedAt == null ? null : pointPresentedAt - processStartedAt,
      recognitionMs: recognizedScan.perf?.recognitionMs ?? null,
      scoreMs,
      imageFinalizeMs: null,
      imageStoreMs: null,
      stateSaveMs,
      totalMs,
      fallback: true
    });
    console.error('Đã giữ kết quả chấm dù bước hoàn thiện ảnh lỗi:', error);
    $('qualityStatus').classList.add('good');
    $('qualityStatus').innerHTML = '<span class="status-dot"></span><span>Đã có điểm · ảnh đánh dấu chưa hoàn tất</span>';
    toast(`Đã giữ kết quả ${record.sbd || 'chưa rõ SBD'} · ${record.score == null ? 'chưa đủ dữ liệu tính điểm' : `${record.score.toFixed(2)} điểm`}; ảnh đánh dấu gặp lỗi.` , 5200);
    return record;
  };

  try {
    const previousRecord = records.find(r => r.id === frozenId);
    // Freeze the exact session + form profile before awaiting the worker. This
    // prevents a UI/session change from mixing form geometry and score context.
    const sessionForScan = previousRecord ? getRecordSession(previousRecord) : getActiveSession();
    const sessionIdForScan = previousRecord?.sessionId || sessionForScan?.id || activeSessionId;
    const requestedFormType = options.formType || previousRecord?.formType || sessionForScan?.formType || activeFormType || 'BGD-TVL';
    frozenFormType = Object.prototype.hasOwnProperty.call(FORM_TYPES, requestedFormType) ? requestedFormType : 'BGD-TVL';
    const formType = frozenFormType;
    const scanConfig = sessionForScan?.config || config;
    const scanKeys = sessionForScan?.answerKeys || answerKeys;
    const scanSubject = previousRecord?.subject || sessionForScan?.subject || scanConfig.subject || config.subject;
    const readSbd = options.cameraCapture
      ? options.readSbd !== false
      : (options.preserveContext && previousRecord
          ? (previousRecord.sbdRequired !== undefined ? previousRecord.sbdRequired !== false : !!previousRecord.sbd)
          : true);
    frozenContext = options.preserveContext && previousRecord
      ? { room: previousRecord.room, className: previousRecord.className, formType, sbdRequired: readSbd,
          sessionId: sessionIdForScan, subject: scanSubject }
      : { room: $('scanRoom')?.value.trim() || '', className: $('scanClass')?.value.trim() || '', formType,
          sessionId: sessionIdForScan, subject: scanSubject, sbdRequired: readSbd };

    const scan = await askWorker('scan', bitmap, {
      ...(Number.isInteger(options.orientation) ? { orientation: options.orientation } : {}),
      ...(options.selectedCandidate?.corners?.length === 4 ? { selectedCandidate: options.selectedCandidate } : {}),
      activeCounts: { p1: scanConfig.p1, p2: scanConfig.p2, p3: scanConfig.p3 },
      answerKeys: clone(scanKeys), formType, readSbd
    }, (partialScan) => {
      recognizedScan = partialScan;
      const refusal = getScanRefusalMessage(partialScan, scanKeys, sessionForScan?.scoringExceptions || scoringExceptions, readSbd);
      if (refusal) {
        earlyRefusalMessage = refusal;
        trackScanEvent('scan_rejected');
        if (options.cameraCapture) {
          lastCameraIdentityRejected = true;
          showCameraIdentityError(refusal);
          $('qualityStatus').classList.remove('good');
          $('qualityStatus').innerHTML = `<span class="status-dot"></span><span>${escapeHtml(refusal)} · chưa lưu kết quả</span>`;
        }
        return;
      }

      // Decode has finished. Score this record now, before image annotation and
      // PNG/JPEG encoding continue in the worker.
      const scoreStartedAt = performance.now();
      earlyRecord = resultFromScan(partialScan, frozenId, filename || 'phieu.jpg', frozenContext);
      trackScanEvent('scan_success');
      if (options.cameraCapture && options.readSbd === false) earlyRecord.sbd = '';
      // scoreRecord() already applies the session's SBD review rules, so do
      // not repeat that validation here.
      scoreMs = performance.now() - scoreStartedAt;
      if (options.cameraCapture) {
        showCameraResultBanner(earlyRecord, { holdUntilFinalized: true });
        $('qualityStatus').classList.add('good');
        $('qualityStatus').innerHTML = '<span class="status-dot"></span><span>Đã đọc và tính điểm · đang hoàn thiện ảnh…</span>';
        pointWasShown = true;
        pointPresentedAt = performance.now();
        playBeep();
      }
    });

    let refusalMessage = earlyRefusalMessage || getScanRefusalMessage(
      scan, scanKeys, sessionForScan?.scoringExceptions || scoringExceptions, readSbd
    );
    if (refusalMessage) {
      trackScanEvent('scan_rejected');
      if (options.cameraCapture) {
        lastCameraIdentityRejected = true;
        showCameraIdentityError(refusalMessage);
        $('qualityStatus').classList.remove('good');
        $('qualityStatus').innerHTML = `<span class="status-dot"></span><span>${escapeHtml(refusalMessage)} · chưa lưu kết quả</span>`;
      } else {
        toast(refusalMessage, 5200);
      }
      return null;
    }

    // Reuse the already-scored record from the early recognition event.
    // This avoids calling scoreRecord a second time after image generation.
    const record = earlyRecord || resultFromScan(scan, frozenId, filename || 'phieu.jpg', frozenContext);
    if (options.cameraCapture && options.readSbd === false) record.sbd = '';
    if (options.cameraCapture && !pointWasShown) {
      showCameraResultBanner(record);
      pointWasShown = true;
      pointPresentedAt = performance.now();
      playBeep();
    }

    const imageFinalizeStartedAt = performance.now();
    const baseOverlayBlob = scan.overlayBlob || scan.warpedBlob || originalBlob;
    const overlayBlob = await addScoreSummaryOverlay(baseOverlayBlob, record);
    const imageFinalizeMs = performance.now() - imageFinalizeStartedAt;

    let imageStoreMs = null;
    let imageStoreError = null;
    const imageStoreStartedAt = performance.now();
    try {
      await putImage(frozenId, originalBlob, overlayBlob, scan.warpedBlob || null, filename || 'phieu.jpg', formType);
    } catch (storageError) {
      imageStoreError = storageError;
      console.warn('Không lưu được ảnh phiếu:', storageError);
    }
    imageStoreMs = performance.now() - imageStoreStartedAt;

    const stateSaveMs = upsertRecordWithoutRecalculation(record);
    await renderLastScan(record, overlayBlob || originalBlob);
    const totalMs = performance.now() - processStartedAt;
    updateScanPerformanceDisplay({
      toScoreMs: pointPresentedAt == null ? null : pointPresentedAt - processStartedAt,
      recognitionMs: scan.perf?.recognitionMs ?? recognizedScan?.perf?.recognitionMs ?? null,
      scoreMs,
      overlayRenderMs: scan.perf?.overlayRenderMs ?? null,
      overlayEncodeMs: scan.perf?.overlayEncodeMs ?? null,
      warpedEncodeMs: scan.perf?.warpedEncodeMs ?? null,
      imageFinalizeMs, imageStoreMs, stateSaveMs, totalMs,
      imageStoreFailed: !!imageStoreError
    });
    $('qualityStatus').classList.add('good');
    $('qualityStatus').innerHTML = '<span class="status-dot"></span><span>Đã chấm xong</span>';
    showCameraResultBanner(record);
    if (imageStoreError) toast('Đã tính điểm nhưng không lưu được ảnh. Hãy kiểm tra dung lượng bộ nhớ trình duyệt.', 5200);
    else toast(record.score == null ? (record.needsReview ? `Đã lưu ảnh ${filename || ''}; kiểm tra thông tin phiếu.` : `Đã lưu ảnh ${filename || ''}; chưa đủ dữ liệu để tính điểm.`) : `Đã chấm ${record.sbd || 'chưa rõ SBD'} · ${record.score.toFixed(2)} điểm${record.needsReview ? ` · ${reviewStatusLabel(record)}` : ''}.`);
    return record;
  } catch (err) {
    if (earlyRecord && recognizedScan) return await fallbackCommitAfterImageFailure(err);
    trackScanEvent('scan_error');
    console.error(err);
    toast('Không xử lý được ảnh: ' + err.message);
    $('qualityStatus').innerHTML = '<span class="status-dot"></span><span>Lỗi xử lý ảnh</span>';
    return null;
  } finally {
    scanBusy = false;
  }
}

function updateScanPerformanceDisplay(perf = {}) {
  const el = $('scanPerf');
  if (!el) return;
  const fmt = value => value == null || value === '' || !Number.isFinite(Number(value)) ? '—' : `${Math.round(Number(value))} ms`;
  const parts = [
    `Hiện điểm ${fmt(perf.toScoreMs)}`,
    `Nhận dạng ${fmt(perf.recognitionMs)}`,
    `Tính điểm ${fmt(perf.scoreMs)}`,
    `Ảnh ${fmt(perf.imageFinalizeMs)}`,
    `Lưu ${fmt(perf.imageStoreMs)}`,
    `Lưu dữ liệu ${fmt(perf.stateSaveMs)}`
  ];
  el.textContent = parts.join(' · ');
  el.title = [
    `Worker vẽ overlay: ${fmt(perf.overlayRenderMs)}`,
    `Mã hóa overlay: ${fmt(perf.overlayEncodeMs)}`,
    `Mã hóa ảnh đã nắn: ${fmt(perf.warpedEncodeMs)}`,
    `Tổng thời gian: ${fmt(perf.totalMs)}`,
    perf.fallback ? 'Đã dùng ảnh gốc dự phòng do lỗi hoàn thiện ảnh.' : '',
    perf.imageStoreFailed ? 'Không lưu được ảnh vào IndexedDB.' : ''
  ].filter(Boolean).join('\n');
}

function recordsForLastScanPreview(record) {
  const sessionId = record?.sessionId || activeSessionId;
  return records
    .filter(r => r.sessionId === sessionId)
    .slice()
    .sort((a, b) => {
      const ta = Date.parse(a.createdAt || '') || 0;
      const tb = Date.parse(b.createdAt || '') || 0;
      return ta - tb;
    });
}

async function navigateLastScan(direction) {
  const current = records.find(r => r.id === lastScanRecordId);
  if (!current) return;
  const list = recordsForLastScanPreview(current);
  const currentIndex = list.findIndex(r => r.id === current.id);
  const next = list[currentIndex + direction];
  if (!next) return;
  try {
    const image = await getImage(next.id);
    const baseBlob = image?.overlay || image?.warped || image?.original || null;
    const blob = await addScoreSummaryOverlay(baseBlob, next);
    if (image && blob && blob !== baseBlob) await putImage(next.id, image.original, blob, image.warped, image.filename, next.formType || image.formType || 'BGD-TVL');
    await renderLastScan(next, blob);
  } catch (error) {
    console.error(error);
    toast('Không mở được ảnh phiếu đã lưu.');
  }
}

async function renderLastScan(record, blob) {
  const host = $('lastScanCard');
  if (!record) {
    lastScanRecordId = null;
    host.className = 'last-scan empty-state';
    host.innerHTML = '<div class="empty-icon">▧</div><b>Chưa có phiếu</b>';
    return;
  }

  lastScanRecordId = record.id;
  const list = recordsForLastScanPreview(record);
  const currentIndex = Math.max(0, list.findIndex(r => r.id === record.id));
  const old = host.querySelector('img');
  if (old?.dataset.objectUrl) URL.revokeObjectURL(old.dataset.objectUrl);
  const url = blob ? URL.createObjectURL(blob) : '';
  host.className = 'last-scan';

  const scoreText = Number.isFinite(Number(record.score)) && record.score != null
    ? Number(record.score).toFixed(2)
    : '—';
  const imageMarkup = url
    ? `<img alt="Ảnh phiếu đã chấm" src="${url}" data-object-url="${url}">`
    : '<div class="last-scan-no-image">Không còn ảnh lưu cho phiếu này</div>';

  host.innerHTML = `
    <div class="last-scan-nav" aria-label="Điều hướng phiếu đã chấm">
      <button class="last-scan-nav-btn" id="lastScanPrevBtn" type="button" ${currentIndex <= 0 ? 'disabled' : ''}>‹ Phiếu trước</button>
      <span class="last-scan-position">${list.length ? currentIndex + 1 : 0}/${list.length}</span>
      <button class="last-scan-nav-btn" id="lastScanNextBtn" type="button" ${currentIndex >= list.length - 1 ? 'disabled' : ''}>Phiếu sau ›</button>
    </div>
    ${imageMarkup}
    <div class="last-scan-meta">
      <div class="last-scan-meta-item"><small>SBD</small><b>${escapeHtml(record.sbd || '—')}</b></div>
      <div class="last-scan-meta-item"><small>MÃ ĐỀ</small><b>${escapeHtml(record.examCode || '—')}</b></div>
      <div class="last-scan-meta-item last-scan-score"><small>ĐIỂM</small><b>${scoreText}</b></div>
    </div>
    <button class="button button-primary last-scan-edit" id="editLastScanBtn" type="button">Sửa kết quả phiếu này</button>`;

  $('lastScanPrevBtn')?.addEventListener('click', () => navigateLastScan(-1));
  $('lastScanNextBtn')?.addEventListener('click', () => navigateLastScan(1));
  $('editLastScanBtn')?.addEventListener('click', () => openEdit(record.id));
}

function updateScanCounters() {
  const activeRecords = records.filter(r => r.sessionId === activeSessionId);
  $('scanCount').textContent = activeRecords.length;
  $('reviewCount').textContent = activeRecords.filter(r => r.needsReview).length;
}

function updateQualityUI(result) {
  cameraCandidates = Array.isArray(result.candidates) ? result.candidates : [];
  latestCameraCandidate = result.selectedCandidate || null;
  renderSheetCandidateOverlay();
  const guideCenter = $('guideCenter');
  if (guideCenter) guideCenter.style.display = result.ambiguous ? 'none' : '';
  const el = $('qualityStatus');
  el.classList.toggle('good', !!result.ok);
  el.innerHTML = `<span class="status-dot"></span><span>${escapeHtml(result.reason || (result.ok ? 'Phiếu sẵn sàng' : 'Đang tìm phiếu'))}</span>`;
  const guideFit = getGuideCornerContainment(result.selectedCandidate || latestCameraCandidate);
  const cornerMatches = guideFit.matches;
  document.querySelectorAll('.guide-corner').forEach((node, index) => {
    node.classList.toggle('matched', !!cornerMatches[index]);
    node.setAttribute('aria-label', `${['Trên trái', 'Trên phải', 'Dưới phải', 'Dưới trái'][index]} ${cornerMatches[index] ? 'đã nằm trong vùng căn chỉnh' : 'chưa nằm trong vùng căn chỉnh'}`);
  });
  $('guideCenter')?.classList.toggle('is-ready', !!result.ok);
  const captureCooldownActive = Date.now() < Math.max(cameraPostScanReadyAt, autoCaptureBlockedUntil);
  $('captureBtn').disabled = !cameraStream || !result.ok || scanBusy || captureCooldownActive;
  const expectedMarkers = Number(result.expectedFiducials) || (isHTKFormType(result.formType) ? 10 : 8);
  $('markerQuality').textContent = result.fiducialCount ? `${result.fiducialCount}/${expectedMarkers} mốc ngoài · ${result.formLabel || FORM_TYPES[result.formType] || FORM_TYPES[getActiveFormType()]}` : result.markerCount ? `${result.markerCount} ứng viên · ${FORM_TYPES[result.formType] || FORM_TYPES[getActiveFormType()]}` : `Chưa thấy mốc · ${FORM_TYPES[result.formType] || FORM_TYPES[getActiveFormType()]}`;
  $('sharpnessQuality').textContent = result.sharpness ? `${result.sharpness} · ảnh xem trước` : 'Chưa có';
  const matched = Number(result.matchedCornerCount ?? (result.selectedCandidate ? 4 : 0));
  $('alignQuality').textContent = `${matched}/4 góc thực tế · ${guideFit.count}/4 khung trùng (tham khảo)`;
  // Camera input remains in the native orientation supplied by the device.
}

function renderSheetCandidateOverlay() {
  const stage = $('cameraStage'), svg = $('sheetCandidateOverlay'), video = $('cameraVideo');
  if (!stage || !svg || !video || !video.videoWidth || !video.videoHeight) return;
  const sw = stage.clientWidth, sh = stage.clientHeight;
  const scale = Math.min(sw / video.videoWidth, sh / video.videoHeight);
  const contentW = video.videoWidth * scale, contentH = video.videoHeight * scale;
  const left = (sw - contentW) / 2, top = (sh - contentH) / 2;
  svg.setAttribute('viewBox', `0 0 ${sw} ${sh}`);
  svg.setAttribute('width', String(sw)); svg.setAttribute('height', String(sh));
  svg.innerHTML = '';
  const ns = 'http://www.w3.org/2000/svg';
  // Highlight the currently accepted candidate (automatic or user-selected).
  // Candidate points are normalized to the native camera frame, so map them
  // through the same object-fit:contain geometry used by the live video.
  const activeCenter = selectedCameraCandidateCenter || latestCameraCandidate?.center || null;
  const selectedMatch = activeCenter ? cameraCandidates.map((candidate, index) => ({ index,
    d: Math.hypot(candidate.center.x - activeCenter.x, candidate.center.y - activeCenter.y) }))
    .sort((a, b) => a.d - b.d)[0] : null;
  const isSelected = (_candidate, index) => !!selectedMatch && selectedMatch.index === index && selectedMatch.d < 0.20;
  const addLine = (x1, y1, x2, y2, className) => {
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', String(x1)); line.setAttribute('y1', String(y1));
    line.setAttribute('x2', String(x2)); line.setAttribute('y2', String(y2));
    line.setAttribute('class', className);
    line.setAttribute('aria-hidden', 'true');
    svg.appendChild(line);
  };
  cameraCandidates.forEach((candidate, index) => {
    const points = candidate.corners.map(p => ({ x: left + p.x * contentW, y: top + p.y * contentH }));
    const pts = points.map(p => `${p.x},${p.y}`).join(' ');
    const selected = isSelected(candidate, index);
    const polygon = document.createElementNS(ns, 'polygon');
    polygon.setAttribute('points', pts);
    polygon.setAttribute('class', `sheet-candidate-polygon${selected ? ' selected' : ''}`);
    polygon.setAttribute('tabindex', '0');
    polygon.setAttribute('role', 'button');
    polygon.setAttribute('aria-label', `Chọn phiếu ${index + 1}, điểm khớp ${candidate.score}`);
    polygon.dataset.candidateIndex = String(index);
    polygon.addEventListener('click', () => selectCameraCandidate(index));
    polygon.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectCameraCandidate(index); }
    });
    svg.appendChild(polygon);

    // Add a high-contrast X exactly at each detected sheet corner. A dark
    // under-stroke keeps the neon-green marker visible over both paper and
    // dark surroundings. The markers are visual only and never alter scan data.
    const crossHalf = selected ? 9 : 8;
    points.forEach(point => {
      const x = point.x, y = point.y, h = crossHalf;
      addLine(x - h, y - h, x + h, y + h, 'sheet-candidate-cross-shadow');
      addLine(x - h, y + h, x + h, y - h, 'sheet-candidate-cross-shadow');
      addLine(x - h, y - h, x + h, y + h, `sheet-candidate-cross${selected ? ' selected' : ''}`);
      addLine(x - h, y + h, x + h, y - h, `sheet-candidate-cross${selected ? ' selected' : ''}`);
    });

    const cx = left + candidate.center.x * contentW;
    const cy = top + candidate.center.y * contentH;
    const label = document.createElementNS(ns, 'text');
    label.setAttribute('x', String(cx)); label.setAttribute('y', String(cy));
    label.setAttribute('class', `sheet-candidate-label${selected ? ' selected' : ''}`);
    label.textContent = `Phiếu ${index + 1}`;
    svg.appendChild(label);
  });
  svg.classList.toggle('visible', cameraCandidates.length > 0 && !!cameraStream);
}

function selectCameraCandidate(index) {
  const candidate = cameraCandidates[index];
  if (!candidate) return;
  selectedCameraCandidateCenter = { x: candidate.center.x, y: candidate.center.y, corners: candidate.corners.map(p => ({ x: p.x, y: p.y })) };
  latestCameraCandidate = null;
  autoLocked = false;
  stableSince = 0;
  badQualityFrames = 0;
  resetHTKStability();
  renderSheetCandidateOverlay();
  toast(`Đã chọn Phiếu ${index + 1}. Giữ phiếu yên để camera xác nhận đủ 4 góc.`);
}

function layoutCameraGuide() {
  const stage = $('cameraStage'), video = $('cameraVideo'), guide = $('cameraGuide');
  if (!stage || !video || !guide || !video.videoWidth || !video.videoHeight) return;

  // Native camera preview: no canvas preview, no CSS rotation, no forced
  // portrait/landscape constraints. The browser's video frame is displayed
  // with its original width, height and pixel order.
  const sw = stage.clientWidth, sh = stage.clientHeight;
  const scale = Math.min(sw / video.videoWidth, sh / video.videoHeight);
  const contentW = video.videoWidth * scale;
  const contentH = video.videoHeight * scale;
  const contentLeft = (sw - contentW) / 2;
  const contentTop = (sh - contentH) / 2;

  video.style.position = 'absolute';
  video.style.inset = '0';
  video.style.width = '100%';
  video.style.height = '100%';
  video.style.transform = 'none';
  video.style.objectFit = 'contain';
  video.style.objectPosition = 'center center';

  const formType = getActiveFormType();
  const sheetRatio = isHTKFormType(formType) ? (2048 / 2924) : (1863 / 2705);
  // HTK's outer fiducials are nearer to the paper edge than TVL's. Keep this
  // visual guide in sync with the worker's profile-specific target geometry.
  const guideScale = isHTKFormType(formType) ? 0.98 : 0.90;
  const guideW = Math.min(contentW * guideScale, contentH * guideScale * sheetRatio);
  const guideH = guideW / sheetRatio;
  guide.style.width = `${guideW}px`;
  guide.style.height = `${guideH}px`;
  // Prevent CSS max-width rules from shrinking the guide after its dimensions
  // have been calculated. Worker corner targets use the same 98% HTK geometry.
  guide.style.maxWidth = 'none';
  guide.style.left = `${contentLeft + (contentW - guideW) / 2}px`;
  guide.style.top = `${contentTop + (contentH - guideH) / 2}px`;

  $('cameraSubline').textContent = `${FORM_TYPES[formType] || 'Phiếu đang chọn'} · nguồn ${video.videoWidth}×${video.videoHeight} · nhận dạng tối đa 1800 px`;
  renderSheetCandidateOverlay();
}

async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    toast('Camera cần HTTPS hoặc localhost và trình duyệt hỗ trợ getUserMedia.'); return;
  }
  try {
    initWorker();
    const cameraVideo = $('cameraVideo');
    const cameraStage = $('cameraStage');
    // Keep the preview area out of the layout until the user actually opens
    // the camera. Reveal it only after getUserMedia has returned a live stream.
    // This avoids a large empty black panel on the pre-camera screen.
    // Prefer a higher native capture resolution while keeping every constraint
    // optional. Devices that cannot provide it may return their best available
    // mode; never upscale a low-resolution stream in software.
    cameraStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1920 }, height: { ideal: 1440 },
        frameRate: { ideal: 30, max: 30 }
      }
    });
    cameraVideo.srcObject = cameraStream;
    cameraVideo.playsInline = true;
    if (cameraStage) cameraStage.hidden = false;
    await cameraVideo.play();
    if (!cameraVideo.videoWidth || !cameraVideo.videoHeight) {
      await new Promise(resolve => cameraVideo.addEventListener('loadedmetadata', resolve, { once: true }));
    }
    selectedCameraCandidateCenter = null;
    latestCameraCandidate = null;
    cameraCandidates = [];
    updateScanGroupDisplay();
    setScanGroupControlsLocked(true);
    document.body.classList.add('camera-live');
    layoutCameraGuide();
    $('cameraSubline').textContent = `Đang nhận dạng theo ${FORM_TYPES[getActiveFormType()]} · nguồn ${cameraVideo.videoWidth}×${cameraVideo.videoHeight} · nhận dạng tối đa 1800 px`;
    $('startCameraBtn').disabled = true;
    $('stopCameraBtn').disabled = false;
    $('captureBtn').disabled = true;
    try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); await audioCtx.resume(); } catch (_) {}
    autoLocked = false; stableSince = 0; badQualityFrames = 0;
    cameraPostScanReadyAt = 0; autoCaptureBlockedUntil = 0;
    resetHTKStability();
    clearTimeout(qualityTimer);
    pollCameraQuality();
    toast('Camera đã mở. Hình ảnh giữ nguyên theo nguồn thiết bị.');
  } catch (err) {
    console.error(err);
    // A failed camera start must not leave a blank preview panel or a live
    // media track behind on Android browsers.
    try { if (cameraStream) cameraStream.getTracks().forEach(track => track.stop()); } catch (_) {}
    cameraStream = null;
    $('cameraStage').hidden = true;
    document.body.classList.remove('camera-live');
    $('cameraVideo').pause();
    $('cameraVideo').srcObject = null;
    $('startCameraBtn').disabled = false;
    $('stopCameraBtn').disabled = true;
    $('captureBtn').disabled = true;
    toast('Không mở được camera. Hãy cấp quyền camera hoặc dùng HTTPS.');
  }
}

async function pollCameraQuality() {
  if (!cameraStream || !$('cameraVideo').videoWidth) return;
  if (qualityBusy || scanBusy) { qualityTimer = setTimeout(pollCameraQuality, 90); return; }
  qualityBusy = true;
  try {
    const bitmap = await createImageBitmap($('cameraVideo'));
    const formType = getActiveFormType();
    const result = await askWorker('quality', bitmap, { formType,
      ...(selectedCameraCandidateCenter ? { selectedCenter: selectedCameraCandidateCenter } : {}) });

    const gate = updateHTKStabilityGate(result);
    const now = Date.now();
    const cooldownRemaining = Math.max(0, cameraPostScanReadyAt - now);
    const retryRemaining = Math.max(0, autoCaptureBlockedUntil - now);

    // The post-scan lock is time-only. It never waits for the previous sheet
    // to disappear, and the same camera view can be evaluated again after the selected delay.
    if (cameraPostScanReadyAt && cooldownRemaining === 0) {
      cameraPostScanReadyAt = 0;
      autoLocked = false;
      stableSince = 0;
    }

    let displayResult;
    if (cooldownRemaining > 0) {
      displayResult = { ...result, ok: false, reason: `Đã chấm xong · tạm khóa chụp ${Math.ceil(cooldownRemaining / 1000)} giây` };
    } else if (retryRemaining > 0) {
      displayResult = { ...result, ok: false, reason: `Ảnh vừa chụp chưa đạt · thử lại sau ${Math.ceil(retryRemaining / 1000)} giây` };
    } else {
      displayResult = { ...result, ok: gate.ready, reason: gate.reason || result.reason };
    }
    updateQualityUI(displayResult);

    if (cooldownRemaining > 0 || retryRemaining > 0) {
      $('captureBtn').disabled = true;
    } else if (gate.ready) {
      badQualityFrames = 0;
      if ($('autoMode').checked && !autoLocked && !scanBusy) {
        autoLocked = true;
        await captureAndScan(true);
      }
    } else {
      stableSince = 0;
      badQualityFrames++;
      if (badQualityFrames >= 2 && autoLocked) autoLocked = false;
    }
  } catch (err) {
    console.warn('Quality loop:', err);
  } finally {
    qualityBusy = false;
    if (cameraStream) qualityTimer = setTimeout(pollCameraQuality, CAMERA_QUALITY_INTERVAL_MS);
  }
}

function stopCamera() {
  clearTimeout(qualityTimer);
  if (cameraStream) cameraStream.getTracks().forEach(t => t.stop());
  cameraStream = null;
  cameraCandidates = []; selectedCameraCandidateCenter = null; latestCameraCandidate = null;
  $('sheetCandidateOverlay')?.classList.remove('visible');
  if ($('sheetCandidateOverlay')) $('sheetCandidateOverlay').innerHTML = '';
  $('cameraStage').hidden = true;
  resetHTKStability();
  cameraPostScanReadyAt = 0; autoCaptureBlockedUntil = 0;
  hideCameraResultBanner();
  document.body.classList.remove('camera-live');
  setScanGroupControlsLocked(false);
  updateScanGroupDisplay();
  const video = $('cameraVideo');
  video.pause();
  video.srcObject = null;
  video.removeAttribute('style');
  $('startCameraBtn').disabled = false;
  $('stopCameraBtn').disabled = true;
  $('captureBtn').disabled = true;
  $('cameraSubline').textContent = 'Chưa kết nối camera';
  $('qualityStatus').classList.remove('good');
  $('qualityStatus').innerHTML = '<span class="status-dot"></span><span>Camera đã đóng</span>';
  document.querySelectorAll('.guide-corner').forEach(node => node.classList.remove('matched'));
}

async function captureBestCameraFrame(video, canvas, formType, selectedCenter, frameCount = 3) {
  if (!video?.videoWidth || !video?.videoHeight) throw new Error('Camera chưa có khung hình hợp lệ.');
  let best = null;
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  for (let index = 0; index < frameCount; index++) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Không khởi tạo được vùng sao chép ảnh camera.');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => {
      try { canvas.toBlob(resolve, 'image/jpeg', 0.94); }
      catch (_) { resolve(null); }
    });
    if (blob) {
      try {
        const qualityBitmap = await createImageBitmap(blob);
        const quality = await askWorker('captureQuality', qualityBitmap, { formType, selectedCenter });
        const identityQuality = quality?.identityQuality || {};
        const identitySharpness = Math.min(
          Number(identityQuality.sbd?.sharpness) || 0,
          Number(identityQuality.code?.sharpness) || 0
        );
        const identityGlare = Math.max(
          Number(identityQuality.sbd?.clippedFraction) || 0,
          Number(identityQuality.code?.clippedFraction) || 0
        );
        // Prefer a frame where both ID areas are legible, not merely a frame
        // whose answer area or page border happens to be sharper. Glare is a
        // ranking penalty only; it does not erase or invent image information.
        const score = (quality?.geometryOk ? 100000 : 0)
          + (Number(quality?.fiducialCount) || 0) * 20
          + (Number(quality?.sharpness) || 0) * 35
          + identitySharpness * 180
          - Math.max(0, identityGlare - 0.72) * 1200
          + (Number(quality?.selectedCandidate?.score) || 0);
        if (!best || score > best.score) best = { blob, quality, score, frameIndex: index };
      } catch (error) {
        console.warn('Không đánh giá được một khung hình trong loạt chụp:', error);
      }
    }
    if (index < frameCount - 1) await delay(85);
  }
  return best;
}

async function captureAndScan(fromAuto = false) {
  if (!cameraStream || scanBusy) return;
  const cooldownRemaining = Math.max(0, cameraPostScanReadyAt - Date.now());
  const retryRemaining = Math.max(0, autoCaptureBlockedUntil - Date.now());
  if (cooldownRemaining > 0) { toast(`Camera tạm khóa · vui lòng chờ ${Math.ceil(cooldownRemaining / 1000)} giây.`); return; }
  if (retryRemaining > 0) { toast(`Vui lòng chờ ${Math.ceil(retryRemaining / 1000)} giây rồi thử lại.`); return; }
  if (!cameraStableReady) {
    toast('Phiếu chưa ổn định đủ 2/3 lần kiểm tra trong ít nhất 800 ms. Hãy giữ máy và phiếu yên thêm một chút.');
    return;
  }
  rememberScanGroupValue();
  const video = $('cameraVideo');
  const canvas = $('cameraCanvas');
  const liveCandidate = latestCameraCandidate?.corners?.length === 4 ? latestCameraCandidate : null;
  if (!liveCandidate) { toast('Chưa xác nhận được đủ 4 góc của phiếu. Chọn phiếu hoặc căn chỉnh lại.'); return; }
  const liveCorners = liveCandidate.corners.map(point => ({ x: point.x, y: point.y }));
  const selectedCenter = {
    x: liveCandidate.center?.x ?? liveCorners.reduce((sum, point) => sum + point.x, 0) / 4,
    y: liveCandidate.center?.y ?? liveCorners.reduce((sum, point) => sum + point.y, 0) / 4,
    corners: liveCorners
  };
  $('captureBtn').disabled = true;
  $('qualityStatus').innerHTML = '<span class="status-dot"></span><span>Đang chọn ảnh rõ nhất trong 3 khung hình…</span>';
  let bestFrame = null;
  try {
    bestFrame = await captureBestCameraFrame(video, canvas, getActiveFormType(), selectedCenter, 3);
  } catch (error) {
    console.warn('Không hoàn tất được loạt chụp camera:', error);
  }
  if (!bestFrame?.blob) {
    autoLocked = false;
    autoCaptureBlockedUntil = Date.now() + 900;
    resetHTKStability();
    $('captureBtn').disabled = true;
    $('qualityStatus').classList.remove('good');
    $('qualityStatus').innerHTML = '<span class="status-dot"></span><span>Không tạo được ảnh · camera sẽ thử lại</span>';
    toast('Không tạo được ảnh từ camera. Hãy giữ máy ổn định rồi thử lại.');
    return;
  }
  const finalQuality = bestFrame.quality;
  if (!finalQuality?.ok) {
    const finalReason = finalQuality?.reason || 'Ảnh chụp chưa đạt chất lượng';
    autoLocked = false;
    autoCaptureBlockedUntil = Date.now() + 1200;
    resetHTKStability();
    $('captureBtn').disabled = true;
    $('qualityStatus').classList.remove('good');
    $('qualityStatus').innerHTML = `<span class="status-dot"></span><span>${escapeHtml(finalReason)}</span>`;
    $('sharpnessQuality').textContent = `${finalQuality?.sharpness || 0} · tốt nhất trong 3 ảnh`;
    toast(finalReason, 4200);
    return;
  }
  const blob = bestFrame.blob;
  const candidateCorners = finalQuality.selectedCandidate?.corners?.length === 4
    ? finalQuality.selectedCandidate.corners : liveCorners;
  const candidateForScan = { corners: candidateCorners.map(point => ({ x: point.x, y: point.y })) };
  let bitmap;
  try { bitmap = await createImageBitmap(blob); }
  catch (error) {
    console.warn('Không mở được ảnh camera đã chọn:', error);
    autoLocked = false;
    autoCaptureBlockedUntil = Date.now() + 900;
    resetHTKStability();
    $('captureBtn').disabled = true;
    $('qualityStatus').classList.remove('good');
    $('qualityStatus').innerHTML = '<span class="status-dot"></span><span>Ảnh camera không đọc được · hãy thử lại</span>';
    toast('Không mở được ảnh camera. Vui lòng thử lại.');
    return;
  }
  $('sharpnessQuality').textContent = `${finalQuality.sharpness || 0} · chọn ảnh ${bestFrame.frameIndex + 1}/3`;
  selectedCameraCandidateCenter = null;
  latestCameraCandidate = null;
  cameraCandidates = [];
  renderSheetCandidateOverlay();
  $('captureBtn').disabled = true;
  if (fromAuto) $('qualityStatus').innerHTML = '<span class="status-dot"></span><span>Ảnh chụp đạt chất lượng · đang chấm…</span>';
  lastCameraIdentityRejected = false;
  const scannedRecord = await processPhoto(bitmap, blob, `camera_${new Date().toISOString().replace(/[:.]/g, '-')}.jpg`, {
    orientation: 0, selectedCandidate: candidateForScan, cameraCapture: true,
    readSbd: $('scanSbdMode')?.checked !== false
  });
  autoLocked = true;
  stableSince = 0;
  resetHTKStability();
  if (lastCameraIdentityRejected) {
    // Do not immediately repeat the same failed identity scan. The teacher can
    // reposition/reacquire the sheet before the next scan attempt.
    autoLocked = true;
    badQualityFrames = 0;
    autoCaptureBlockedUntil = 0;
    $('captureBtn').disabled = true;
    return;
  }
  if (scannedRecord) {
    cameraPostScanReadyAt = Date.now() + getNextScanDelayMs();
    autoCaptureBlockedUntil = 0;
    autoLocked = true;
    $('captureBtn').disabled = true;
    $('qualityStatus').classList.add('good');
    const nextDelaySeconds = getNextScanDelaySeconds();
    $('qualityStatus').innerHTML = `<span class="status-dot"></span><span>${nextDelaySeconds > 0 ? `Đã chấm xong · tạm khóa chụp ${nextDelaySeconds} giây` : 'Đã chấm xong · sẵn sàng quét phiếu tiếp theo'}</span>`;
  } else {
    autoLocked = false;
    autoCaptureBlockedUntil = Date.now() + 1400;
  }
}

async function processImageFiles(fileList, replaceAll = false) {
  const files = Array.from(fileList || []).filter(f => f.type.startsWith('image/'));
  if (!files.length) { toast('Chưa chọn tệp ảnh hợp lệ.'); return; }
  if (replaceAll && !confirm('Chấm lại bộ ảnh đã chọn và thay thế danh sách kết quả hiện tại?')) return;
  if (replaceAll) {
    records = [];
    await clearImageStore();
    saveState();
    updateResultsUI();
  }
  goToStep(2);
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    try {
      const bitmap = await createImageBitmap(file);
      await processPhoto(bitmap, file, file.name);
    } catch (err) {
      console.error(err); toast(`Không mở được ảnh ${file.name}.`);
    }
  }
  toast(`Đã xử lý xong ${files.length} ảnh.`, 3800);
}

async function rescanSavedImages() {
  let images;
  try {
    const allImages = await getAllImages();
    const activeIds = new Set(records.filter(r => r.sessionId === activeSessionId).map(r => r.id));
    images = allImages.filter(item => activeIds.has(item.id));
  } catch (err) { toast(err.message); return; }
  if (!images.length) { toast('Phiên hiện tại chưa có ảnh gốc để chấm lại.'); return; }
  if (!confirm(`Chấm lại ${images.length} ảnh gốc của phiên hiện tại bằng đáp án đang mở? Điểm cũ sẽ được cập nhật.`)) return;
  goToStep(2);
  for (let i = 0; i < images.length; i++) {
    const item = images[i];
    if (!item.original) continue;
    try {
      const bitmap = await createImageBitmap(item.original);
      await processPhoto(bitmap, item.original, item.filename || `rescan_${i + 1}.jpg`, { id: item.id, preserveContext: true });
    } catch (err) { console.error(err); }
  }
  toast('Đã chấm lại bộ ảnh gốc.', 3500);
}

function playBeep() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const notes = [988, 1318, 1760, 1318, 1760];
    notes.forEach((hz, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle'; osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, audioCtx.currentTime + i * 0.19);
      gain.gain.exponentialRampToValueAtTime(0.72, audioCtx.currentTime + i * 0.19 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + i * 0.19 + 0.17);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(audioCtx.currentTime + i * 0.19); osc.stop(audioCtx.currentTime + i * 0.19 + 0.18);
    });
  } catch (_) { /* Audio may be blocked until the next user gesture. */ }
  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setTimeout(() => {
        const spoken = new SpeechSynthesisUtterance('Đã chấm xong. Mời đặt phiếu tiếp theo.');
        spoken.lang = 'vi-VN'; spoken.rate = 1.02; spoken.volume = 1;
        window.speechSynthesis.speak(spoken);
      }, 1050);
    }
  } catch (_) { /* Speech synthesis is optional. */ }
}

function sessionName(sessionId) {
  return sessions.find(s => s.id === sessionId)?.name || 'Phiên cũ';
}

function getSelectedResultSessionId() {
  return String($('resultSessionSelect')?.value || '');
}

function getSelectedResultGroup() {
  const raw = String($('resultGroupSelect')?.value || '__all__');
  if (raw === '__all__' || raw === '__unassigned__') return { mode: raw, field: '', value: '' };
  const divider = raw.indexOf('|');
  if (divider < 0) return { mode: '__all__', field: '', value: '' };
  let value = raw.slice(divider + 1);
  try { value = decodeURIComponent(value); } catch (_) {}
  return { mode: 'group', field: raw.slice(0, divider), value };
}

function getRecordGroupValue(record, field, rosterBySbd = null) {
  const sessionRoster = rosterBySbd || new Map(getSessionRosterEntries(getRecordSession(record)).map(item => [item.sbd, item]));
  const rosterValue = String(sessionRoster.get(normalizeSbd(record?.sbd))?.[field] || '').trim();
  if (rosterValue) return rosterValue;
  return String(record?.[field] || '').trim();
}

function getSessionGroupOptions(sessionId) {
  const session = sessions.find(item => item.id === sessionId);
  const roster = getSessionRosterEntries(session);
  const rosterBySbd = new Map(roster.map(item => [item.sbd, item]));
  const sessionRecords = records.filter(record => record.sessionId === sessionId);
  const rooms = new Set();
  const classes = new Set();
  const recordsBySbd = new Map(sessionRecords.map(record => [normalizeSbd(record.sbd), record]));
  let hasUngrouped = false;
  roster.forEach(student => {
    const linkedRecord = recordsBySbd.get(student.sbd);
    const room = String(student.room || linkedRecord?.room || '').trim();
    const className = String(student.className || linkedRecord?.className || '').trim();
    if (room) rooms.add(room);
    if (className) classes.add(className);
    if (!room && !className) hasUngrouped = true;
  });
  sessionRecords.forEach(record => {
    const room = getRecordGroupValue(record, 'room', rosterBySbd);
    const className = getRecordGroupValue(record, 'className', rosterBySbd);
    if (room) rooms.add(room);
    if (className) classes.add(className);
    if (!rosterBySbd.has(normalizeSbd(record.sbd)) && !room && !className) hasUngrouped = true;
  });
  const sortVi = (a, b) => a.localeCompare(b, 'vi', { numeric: true, sensitivity: 'base' });
  return { rooms: [...rooms].sort(sortVi), classes: [...classes].sort(sortVi), hasUngrouped };
}

function refreshScopeChoices() {
  const sessionEl = $('resultSessionSelect');
  const groupEl = $('resultGroupSelect');
  if (!sessionEl || !groupEl) return;

  const previousSession = sessionEl.value;
  const sessionOptions = sessions.map(session => ({ value: session.id, label: `${session.name} · ${session.subject}` }));
  const selectedSession = sessionOptions.some(option => option.value === previousSession)
    ? previousSession
    : (sessionOptions.some(option => option.value === activeSessionId) ? activeSessionId : (sessionOptions[0]?.value || ''));

  sessionEl.innerHTML = '<option value="">Chọn phiên làm việc</option>' +
    sessionOptions.map(option => `<option value="${escapeHtml(option.value)}">${escapeHtml(option.label)}</option>`).join('');
  sessionEl.value = selectedSession;

  const previousGroup = groupEl.value || '__all__';
  if (!selectedSession) {
    groupEl.innerHTML = '<option value="__all__">Tất cả phòng/lớp trong phiên</option>';
    groupEl.value = '__all__';
    groupEl.disabled = true;
    return;
  }

  const choices = getSessionGroupOptions(selectedSession);
  let optionsHtml = '<option value="__all__">Tất cả phòng/lớp trong phiên</option>';
  if (choices.rooms.length) optionsHtml += `<optgroup label="PHÒNG THI">${choices.rooms.map(value => `<option value="room|${encodeURIComponent(value)}">Phòng ${escapeHtml(value)}</option>`).join('')}</optgroup>`;
  if (choices.classes.length) optionsHtml += `<optgroup label="LỚP">${choices.classes.map(value => `<option value="className|${encodeURIComponent(value)}">Lớp ${escapeHtml(value)}</option>`).join('')}</optgroup>`;
  if (choices.hasUngrouped) optionsHtml += '<optgroup label="KHÁC"><option value="__unassigned__">Chưa phân phòng/lớp</option></optgroup>';
  groupEl.innerHTML = optionsHtml;
  const validValues = ['__all__', ...(choices.hasUngrouped ? ['__unassigned__'] : []), ...choices.rooms.map(value => `room|${encodeURIComponent(value)}`), ...choices.classes.map(value => `className|${encodeURIComponent(value)}`)];
  groupEl.value = validValues.includes(previousGroup) ? previousGroup : '__all__';
  groupEl.disabled = false;
}

function recordMatchesSelectedGroup(record, selection, rosterBySbd = null) {
  if (selection.mode === '__all__') return true;
  const room = getRecordGroupValue(record, 'room', rosterBySbd);
  const className = getRecordGroupValue(record, 'className', rosterBySbd);
  if (selection.mode === '__unassigned__') return !room && !className;
  return String(getRecordGroupValue(record, selection.field, rosterBySbd)) === selection.value;
}

function getScopedRecords() {
  const sessionId = getSelectedResultSessionId();
  if (!sessionId) return [];
  const selection = getSelectedResultGroup();
  const session = sessions.find(item => item.id === sessionId);
  const rosterBySbd = new Map(getSessionRosterEntries(session).map(item => [item.sbd, item]));
  return records.filter(record => record.sessionId === sessionId && recordMatchesSelectedGroup(record, selection, rosterBySbd));
}

function currentScopeLabel() {
  const sessionId = getSelectedResultSessionId();
  const session = sessions.find(item => item.id === sessionId);
  const group = getSelectedResultGroup();
  const sessionPart = normalizeText(session?.name || 'phien');
  let groupPart = 'tat_ca_phong_lop';
  if (group.mode === '__unassigned__') groupPart = 'chua_phan_phong_lop';
  else if (group.mode === 'group') groupPart = `${group.field === 'room' ? 'phong' : 'lop'}_${normalizeText(group.value)}`;
  return `${sessionPart}_${groupPart}`;
}
function updateClearResultsButton() {
  const button = $('clearResultsBtn');
  if (!button) return;
  const sessionId = getSelectedResultSessionId();
  const selection = getSelectedResultGroup();
  const canDeleteGroup = !!sessionId && (selection.mode === 'group' || selection.mode === '__unassigned__');
  const count = canDeleteGroup ? getScopedRecords().length : 0;
  button.disabled = !canDeleteGroup || count === 0;
  button.textContent = selection.mode === '__unassigned__'
    ? 'Xóa kết quả chưa phân nhóm'
    : 'Xóa kết quả phòng/lớp này';
  button.title = !sessionId
    ? 'Hãy chọn phiên trước.'
    : selection.mode === '__all__'
      ? 'Hãy chọn một phòng hoặc lớp cụ thể để tránh xóa toàn bộ phiên.'
      : count === 0 ? 'Phòng/lớp đang chọn chưa có kết quả.' : `Xóa ${count} kết quả thuộc phạm vi đang chọn.`;
}

function updateResultsUI() {
  refreshScopeChoices();
  updateClearResultsButton();
  const scoped = getScopedRecords();
  const search = normalizeText($('resultSearch')?.value || '');
  const filtered = scoped.filter(r => !search
    || normalizeText(r.sbd).includes(search)
    || normalizeText(r.examCode).includes(search)
    || normalizeText(getRecordGroupValue(r, 'room')).includes(search)
    || normalizeText(getRecordGroupValue(r, 'className')).includes(search)
    || normalizeText(r.subject || '').includes(search)
    || normalizeText(sessionName(r.sessionId)).includes(search));
  $('resultsBody').innerHTML = filtered.length ? filtered.map((r) => {
    const state = r.needsReview ? 'bad' : r.score == null ? 'pending' : 'ok';
    const label = reviewStatusLabel(r);
    const scoreText = Number.isFinite(Number(r.score)) && r.score != null
      ? Number(r.score).toFixed(2)
      : '—';
    return `<tr data-record="${escapeHtml(r.id)}" aria-label="Mở chỉnh sửa phiếu SBD ${escapeHtml(r.sbd || 'chưa rõ')}">
      <td class="result-sbd"><b>${escapeHtml(r.sbd || '—')}</b></td>
      <td class="result-score">${scoreText === '—' ? '—' : `<span class="score-chip">${scoreText}</span>`}</td>
      <td class="result-status"><span class="status-chip ${state}">${escapeHtml(label)}</span></td>
      <td class="result-image"><div class="result-row-actions"><button class="view-image-btn" type="button" data-view-image="${escapeHtml(r.id)}" aria-label="Xem ảnh đã chấm phiếu ${escapeHtml(r.sbd || '')}">▧ Xem</button><button class="delete-record-btn" type="button" data-delete-record="${escapeHtml(r.id)}" aria-label="Xóa phiếu ${escapeHtml(r.sbd || '')}" title="Xóa riêng phiếu này">× Xóa</button></div></td>
    </tr>`;
  }).join('') : '<tr><td colspan="4" class="table-empty">Chưa có dữ liệu phù hợp.</td></tr>';
  $('resultsBody').querySelectorAll('[data-record]').forEach(tr => tr.addEventListener('click', (event) => {
    if (event.target.closest('[data-view-image], [data-delete-record]')) return;
    openEdit(tr.dataset.record);
  }));
  $('resultsBody').querySelectorAll('[data-view-image]').forEach(button => button.addEventListener('click', event => {
    event.preventDefault(); event.stopPropagation(); viewScannedImage(button.dataset.viewImage);
  }));
  $('resultsBody').querySelectorAll('[data-delete-record]').forEach(button => button.addEventListener('click', event => {
    event.preventDefault(); event.stopPropagation(); deleteSingleRecord(button.dataset.deleteRecord);
  }));
  const scored = scoped.filter(r => Number.isFinite(r.score));
  const avg = scored.length ? scored.reduce((sum, r) => sum + r.score, 0) / scored.length : null;
  $('sumTotal').textContent = scoped.length;
  $('sumAverage').textContent = avg == null ? '—' : avg.toFixed(2);
  $('sumPass').textContent = scored.filter(r => r.score >= Number(r.maxScore || 10) / 2).length;
  $('sumReview').textContent = scoped.filter(r => r.needsReview).length;
  $('resultCountTag').textContent = `${scoped.length} phiếu`;
  $('tableFootText').textContent = `Hiển thị ${filtered.length}/${scoped.length} phiếu · Tổng lưu trữ: ${records.length}.`;
  updateScanCounters();
}

function recalculateAll() {
  persistActiveSession();
  records = records.map(r => scoreRecord(r, false));
  saveState(); updateResultsUI();
}

async function viewScannedImage(recordId) {
  const record = records.find(r => r.id === recordId);
  if (!record) { toast('Không tìm thấy phiếu được chọn.'); return; }
  try {
    const item = await getImage(recordId);
    const baseBlob = item?.overlay || item?.warped || item?.original;
    if (!baseBlob) { toast('Phiếu này không còn ảnh lưu trong bộ nhớ.'); return; }
    const blob = await addScoreSummaryOverlay(baseBlob, record);
    if (item && blob !== baseBlob) await putImage(recordId, item.original, blob, item.warped, item.filename, record.formType || item.formType || 'BGD-TVL');
    const view = $('resultImageModal');
    const img = $('resultImagePreview');
    const title = $('resultImageTitle');
    const note = $('resultImageNote');
    if (resultImageObjectUrl) URL.revokeObjectURL(resultImageObjectUrl);
    resultImageObjectUrl = URL.createObjectURL(blob);
    img.src = resultImageObjectUrl;
    title.textContent = `Ảnh đã chấm · ${FORM_TYPES[record.formType || 'BGD-TVL']} · SBD ${record.sbd || 'chưa rõ'} · Mã đề ${record.examCode || 'chưa rõ'}`;
    note.textContent = item?.overlay ? `Điểm: ${record.score == null ? 'chưa tính' : `${record.score.toFixed(2)}/${Number(record.maxScore ?? 10).toFixed(2)}`} · Ảnh có lớp đánh dấu nhận dạng.`
      : item?.warped ? 'Không có ảnh overlay; đang hiển thị ảnh đã căn chỉnh.' : 'Không có ảnh overlay; đang hiển thị ảnh gốc.';
    view.classList.add('show');
    view.setAttribute('aria-hidden', 'false');
  } catch (error) {
    console.error(error);
    toast('Không mở được ảnh của phiếu này.');
  }
}

function closeResultImage() {
  const view = $('resultImageModal');
  if (!view) return;
  view.classList.remove('show');
  view.setAttribute('aria-hidden', 'true');
  $('resultImagePreview').removeAttribute('src');
  if (resultImageObjectUrl) { URL.revokeObjectURL(resultImageObjectUrl); resultImageObjectUrl = null; }
}

function openEdit(id) {
  const record = records.find(r => r.id === id);
  if (!record) return;
  currentEditId = id;
  const recordConfig = getRecordConfig(record);
  const recordKeys = getRecordAnswerKeys(record);
  $('editTitle').textContent = `SBD ${record.sbd || 'chưa rõ'} · Mã đề ${record.examCode || 'chưa rõ'}`;
  let html = `<div class="edit-meta">
    <label>Số báo danh<input class="control" id="editSbd" maxlength="8" value="${escapeHtml(record.sbd || '')}"></label>
    <label>Mã đề<input class="control" id="editCode" maxlength="4" inputmode="numeric" list="editCodeList" value="${escapeHtml(record.examCode || '')}"><datalist id="editCodeList">${Object.keys(recordKeys).sort().map(c => `<option value="${escapeHtml(c)}"></option>`).join('')}</datalist></label>
    <label>Phòng<input class="control" id="editRoom" maxlength="40" value="${escapeHtml(record.room || '')}"></label>
    <label>Lớp<input class="control" id="editClass" maxlength="40" value="${escapeHtml(record.className || '')}"></label>
    <label>Điểm hiện tại<input class="control" value="${record.score == null ? 'Chưa tính' : record.score.toFixed(2)}" disabled></label>
  </div>`;
  if (recordConfig.p1) {
    html += '<div class="edit-section"><h4>Phần I · Chọn A, B, C hoặc D</h4><div class="edit-answer-grid">';
    for (let q = 0; q < recordConfig.p1; q++) html += `<label>Câu ${q + 1}<select data-edit-p1="${q}">${selectedOptions(record.p1?.[q], ['A','B','C','D'].map(x => ({ value: x, label: x })))}</select></label>`;
    html += '</div></div>';
  }
  if (recordConfig.p2) {
    html += '<div class="edit-section"><h4>Phần II · Đúng / Sai cho từng ý</h4><div class="edit-answer-grid">';
    for (let q = 0; q < recordConfig.p2; q++) for (let j = 0; j < 4; j++) {
      const v = record.p2?.[q]?.[j];
      const str = v === true ? 'Đ' : v === false ? 'S' : '';
      html += `<label>Câu ${q + 1}${'abcd'[j]}<select data-edit-p2="${q}" data-part="${j}">${selectedOptions(str, [{ value: 'Đ', label: 'Đúng' }, { value: 'S', label: 'Sai' }])}</select></label>`;
    }
    html += '</div></div>';
  }
  if (recordConfig.p3) {
    html += '<div class="edit-section"><h4>Phần III · Đối chiếu đáp án ngắn</h4><div class="edit-answer-grid">';
    const recordKey = recordKeys[normalizeCode(record.examCode)] || null;
    for (let q = 0; q < recordConfig.p3; q++) {
      const expectedText = String(recordKey?.p3?.[q] ?? '').trim() || 'CHƯA NHẬP';
      const detail = record.p3Details?.[q];
      const matchText = detail?.result === 'CORRECT' ? 'KHỚP' : detail?.result === 'WRONG' ? 'SAI' : detail?.result === 'NO_READ' ? 'CHƯA ĐỌC' : 'THIẾU ĐÁP ÁN';
      const meta = record.p3Meta?.[q] || {}; const cols = meta.candidateTokensByColumn || meta.tokensByColumn || meta.candidateDigitsByColumn || meta.digitsByColumn || []; const states = meta.columnStatuses || meta.digitStatuses || []; const colRead = cols.map((v, i) => v == null ? '·' : ['UNCERTAIN', 'DOUBLE'].includes(states[i]) ? `${v}?` : v).join(' | '); const guessText = meta.candidateAnswer ? ` · Dự đoán: ${escapeHtml(meta.candidateAnswer)}` : '';
      html += `<label>Câu ${q + 1}<small class="p3-audit">Bốn cột lựa chọn: [${escapeHtml(colRead || '—')}]${guessText} · Đáp án: ${escapeHtml(expectedText)} · Đọc: ${escapeHtml(record.p3?.[q] || '—')} · ${matchText}</small><input data-edit-p3="${q}" maxlength="4" value="${escapeHtml(record.p3?.[q] || '')}" inputmode="decimal"></label>`;
    }
    html += '</div></div>';
  }
  if (record.warnings?.length) html += `<div class="edit-warnings"><b>Cảnh báo đang có:</b><br>${record.warnings.map(w => `• ${escapeHtml(w)}`).join('<br>')}</div>`;
  $('editBody').innerHTML = html;
  $('editModal').classList.add('show'); $('editModal').setAttribute('aria-hidden', 'false');
}

function closeEdit() {
  $('editModal').classList.remove('show'); $('editModal').setAttribute('aria-hidden', 'true'); currentEditId = null;
}

async function saveEditedRecord() {
  const record = records.find(r => r.id === currentEditId);
  if (!record) return;
  const recordConfig = getRecordConfig(record);
  record.sbd = normalizeSbd($('editSbd').value);
  record.examCode = $('editCode').value.trim();
  record.room = $('editRoom').value.trim();
  record.className = $('editClass').value.trim();
  record.p1 = Array(40).fill(null);
  document.querySelectorAll('[data-edit-p1]').forEach(el => { record.p1[Number(el.dataset.editP1)] = el.value || null; });
  record.p2 = Array.from({ length: 8 }, () => Array(4).fill(null));
  document.querySelectorAll('[data-edit-p2]').forEach(el => {
    const value = el.value;
    record.p2[Number(el.dataset.editP2)][Number(el.dataset.part)] = value === 'Đ' ? true : value === 'S' ? false : null;
  });
  record.p3 = Array(6).fill('');
  document.querySelectorAll('[data-edit-p3]').forEach(el => { record.p3[Number(el.dataset.editP3)] = el.value.trim(); });
  record.manualEdited = true;
  record.scanValid = true;
  record.baseWarnings = (record.baseWarnings || []).filter(w => !/cần xác nhận lại|cần xác nhận Đúng\/Sai|cần xác nhận đáp án ngắn|Số báo danh|Mã đề|Phần I câu|Phần II câu|Phần III câu/.test(w));
  recalculateAll();
  try {
    const item = await getImage(record.id);
    const baseBlob = item?.overlay || item?.warped || item?.original || null;
    if (item && baseBlob) {
      const updatedOverlay = await addScoreSummaryOverlay(baseBlob, record);
      await putImage(record.id, item.original, updatedOverlay, item.warped, item.filename, record.formType || item.formType || 'BGD-TVL');
      await renderLastScan(record, updatedOverlay);
    }
  } catch (error) {
    console.error('Không cập nhật được điểm trên ảnh overlay:', error);
  }
  closeEdit(); toast('Đã lưu chỉnh sửa và tính lại điểm.');
}

function getRecordExceptionSummary(record) {
  const session = getRecordSession(record);
  const code = normalizeCode(record.examCode);
  const ex = normalizeCodeExceptions(session?.scoringExceptions?.[code]);
  const parts = [];
  for (const [q, item] of Object.entries(ex.p1)) {
    const n = Number(q) + 1;
    if (item.mode === 'full') parts.push(`P.I C${n}: toàn bộ điểm`);
    else if (item.mode === 'multi') parts.push(`P.I C${n}: chấp nhận ${item.accepted.join('/')}`);
  }
  for (const [q, item] of Object.entries(ex.p2)) {
    const n = Number(q) + 1;
    if (item.mode === 'full') parts.push(`P.II C${n}: toàn bộ điểm`);
    else for (const j of item.alwaysCorrectItems || []) parts.push(`P.II C${n}${'abcd'[j]}: luôn tính đúng`);
  }
  for (const q of Object.keys(ex.p3)) parts.push(`P.III C${Number(q) + 1}: toàn bộ điểm`);
  return parts.join('; ');
}

function workbookRows(sourceRecords = getScopedRecords()) {
  const summary = [['STT', 'Phien lam viec', 'Mon thi', 'Loai phieu', 'Phong', 'Lop', 'So bao danh', 'Ma de', 'Phan I dung', 'Diem Phan I', 'Diem Phan II', 'Huong_Phan_II', 'Phan III dung', 'Diem Phan III', 'Tong diem', 'Diem toi da', 'Trang thai', 'Canh bao SBD', 'Ghi chu', 'Ngoai le cham diem']];
  sourceRecords.forEach((r, i) => summary.push([
    i + 1, sessionName(r.sessionId), r.subject || getRecordSession(r)?.subject || '', FORM_TYPES[r.formType || getRecordSession(r)?.formType || 'BGD-TVL'], getRecordGroupValue(r, 'room'), getRecordGroupValue(r, 'className'), r.sbd || '', r.examCode || '',
    `${r.p1Correct ?? 0}/${r.p1Available ?? 0}`, r.p1Score ?? '', r.p2Score ?? '', r.p2Direction || '',
    `${r.p3Correct ?? 0}/${r.p3Available ?? 0}`, r.p3Score ?? '', r.score ?? '', r.maxScore ?? '',
    r.needsReview ? reviewStatusLabel(r) : (r.score == null ? 'Chua tinh' : 'Da cham'),
    (r.sbd && getRecordRosterSbdSet(r).size && !getRecordRosterSbdSet(r).has(normalizeSbd(r.sbd))) ? 'SBD không có trong danh sách' : '',
    (r.warnings || []).join(' | '), getRecordExceptionSummary(r)
  ]));
  const maxP1 = Math.max(0, ...sourceRecords.map(r => getRecordConfig(r).p1));
  const maxP2 = Math.max(0, ...sourceRecords.map(r => getRecordConfig(r).p2));
  const maxP3 = Math.max(0, ...sourceRecords.map(r => getRecordConfig(r).p3));
  const detailHeader = ['STT', 'Phien', 'Mon', 'LoaiPhieu', 'Phong', 'Lop', 'SBD', 'MaDe',
    ...Array.from({ length: maxP1 }, (_, i) => `P1_${i + 1}`),
    ...Array.from({ length: maxP2 }, (_, i) => ['a','b','c','d'].map(x => `P2_${i + 1}${x}`)).flat(),
    ...Array.from({ length: maxP3 }, (_, i) => [`P3_${i + 1}_Cot1`, `P3_${i + 1}_Cot2`, `P3_${i + 1}_Cot3`, `P3_${i + 1}_Cot4`, `P3_${i + 1}_DauAm`, `P3_${i + 1}_ViTriPhay`, `P3_${i + 1}_DaDoc`, `P3_${i + 1}_DuDoan`, `P3_${i + 1}_DapAn`, `P3_${i + 1}_KetQua`]).flat(), 'Canh bao SBD', 'Ghi chu', 'Ngoai le cham diem'];
  const detail = [detailHeader];
  sourceRecords.forEach((r, i) => {
    const cfg = getRecordConfig(r);
    const row = [i + 1, sessionName(r.sessionId), r.subject || cfg.subject, FORM_TYPES[r.formType || getRecordSession(r)?.formType || 'BGD-TVL'], getRecordGroupValue(r, 'room'), getRecordGroupValue(r, 'className'), r.sbd || '', r.examCode || ''];
    for (let q = 0; q < maxP1; q++) row.push(q < cfg.p1 ? (r.p1?.[q] || '') : '');
    for (let q = 0; q < maxP2; q++) for (let j = 0; j < 4; j++) row.push(q < cfg.p2 && r.p2?.[q]?.[j] != null ? (r.p2[q][j] ? 'D' : 'S') : '');
    for (let q = 0; q < maxP3; q++) {
      if (q >= cfg.p3) { row.push(...Array(10).fill('')); continue; }
      const detailP3 = r.p3Details?.[q];
      const statusLabel = detailP3?.result === 'EXEMPT_FULL' ? 'Mien diem - toan bo diem' : detailP3?.result === 'CORRECT' ? 'Dung' : detailP3?.result === 'WRONG' ? 'Sai' : detailP3?.result === 'NO_READ' ? 'Chua doc' : 'Chua nhap dap an';
      const p3Meta = r.p3Meta?.[q] || {};
      const cols = p3Meta.tokensByColumn || p3Meta.digitsByColumn || [];
      row.push(cols[0] ?? '', cols[1] ?? '', cols[2] ?? '', cols[3] ?? '', p3Meta.signSelected ? '-' : '', p3Meta.decimalPosition ?? '', r.p3?.[q] || '', p3Meta.candidateAnswer || '', detailP3?.expectedRaw || '', statusLabel);
    }
    const rosterSet = getRecordRosterSbdSet(r);
    row.push((r.sbd && rosterSet.size && !rosterSet.has(normalizeSbd(r.sbd))) ? 'SBD không có trong danh sách' : '');
    row.push((r.warnings || []).join(' | '));
    row.push(getRecordExceptionSummary(r));
    detail.push(row);
  });
  return { summary, detail };
}

function exportExcel() {
  if (!window.XLSX) { toast('Không tải được thư viện Excel.'); return; }
  const exportRecords = getScopedRecords();
  if (!exportRecords.length) { toast('Phạm vi đang chọn chưa có phiếu để xuất.'); return; }
  const wb = XLSX.utils.book_new();
  const rows = workbookRows(exportRecords);
  const ws1 = XLSX.utils.aoa_to_sheet(rows.summary);
  ws1['!cols'] = [6, 28, 22, 18, 12, 12, 16, 10, 14, 13, 13, 24, 14, 13, 12, 13, 16, 28, 58, 58].map(wch => ({ wch }));
  XLSX.utils.book_append_sheet(wb, ws1, 'Bang diem');
  const ws2 = XLSX.utils.aoa_to_sheet(rows.detail);
  ws2['!cols'] = rows.detail[0].map(() => ({ wch: 12 }));
  XLSX.utils.book_append_sheet(wb, ws2, 'Chi tiet dap an');
  XLSX.writeFile(wb, `Bang_diem_${currentScopeLabel()}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function resolveRosterReportContext(scopedRecords = getScopedRecords()) {
  const sessionId = getSelectedResultSessionId();
  const session = sessions.find(item => item.id === sessionId) || null;
  if (!session) throw new Error('Hãy chọn phiên làm việc trước khi xuất kết quả.');
  const allSessionRecords = records.filter(record => record.sessionId === session.id);
  const allRoster = getSessionRosterEntries(session);
  if (!allRoster.length) throw new Error('Phiên này chưa có danh sách Họ và tên, SBD. Hãy nạp danh sách tại Bước 1.');

  const selection = getSelectedResultGroup();
  const allRosterBySbd = new Map(allRoster.map(student => [student.sbd, student]));
  const sessionRecords = allSessionRecords.filter(record => recordMatchesSelectedGroup(record, selection, allRosterBySbd));
  const recordBySbd = new Map();
  sessionRecords.forEach((record, index) => {
    const sbd = normalizeSbd(record.sbd);
    if (!sbd) return;
    const previous = recordBySbd.get(sbd);
    if (!previous || index >= previous.index) recordBySbd.set(sbd, { record, index });
  });

  const roster = allRoster.filter(student => {
    if (selection.mode === '__all__') return true;
    const linkedRecord = recordBySbd.get(student.sbd)?.record || allSessionRecords.find(record => normalizeSbd(record.sbd) === student.sbd) || null;
    const room = String(student.room || linkedRecord?.room || '').trim();
    const className = String(student.className || linkedRecord?.className || '').trim();
    if (selection.mode === '__unassigned__') return !room && !className;
    const field = selection.field;
    return String(student[field] || linkedRecord?.[field] || '').trim() === selection.value;
  });
  if (!roster.length) throw new Error('Không có học sinh trong danh sách thuộc phòng/lớp đang chọn.');

  const cfg = session.config || getRecordConfig(sessionRecords[0] || {});
  const point1 = Number(cfg.p1Point ?? 0.25);
  const point2 = Number(cfg.p2Point ?? 1);
  const point3 = Number(cfg.p3Point ?? 0.25);
  const maxP1 = Number(cfg.p1 || 0) * point1;
  const maxP2 = Number(cfg.p2 || 0) * point2;
  const maxP3 = Number(cfg.p3 || 0) * point3;
  const maxTotal = maxP1 + maxP2 + maxP3;
  const rows = roster.map((student, index) => {
    const record = recordBySbd.get(student.sbd)?.record || null;
    const hasScore = !!record && record.score != null && Number.isFinite(Number(record.score));
    const needsMark = !!record && (!!record.needsReview || !!record.warnings?.length);
    return {
      stt: index + 1, student, record,
      examCode: record?.examCode || '',
      p1: hasScore && Number.isFinite(Number(record.p1Score)) ? Number(record.p1Score) : null,
      p2: hasScore && Number.isFinite(Number(record.p2Score)) ? Number(record.p2Score) : null,
      p3: hasScore && Number.isFinite(Number(record.p3Score)) ? Number(record.p3Score) : null,
      total: hasScore ? Number(record.score) : null,
      marked: needsMark || !!student.note,
      notes: [
        ...(!record ? ['Chưa có phiếu trong phạm vi xuất'] : []),
        ...(record?.needsReview ? [reviewStatusLabel(record)] : []),
        ...(record?.warnings || []),
        ...(student.note ? [student.note] : [])
      ]
    };
  });

  const roomValues = [...new Set([
    ...roster.map(student => String(student.room || recordBySbd.get(student.sbd)?.record?.room || '').trim()),
    ...sessionRecords.map(record => String(record.room || '').trim())
  ].filter(Boolean))];
  const classValues = [...new Set([
    ...roster.map(student => String(student.className || recordBySbd.get(student.sbd)?.record?.className || '').trim()),
    ...sessionRecords.map(record => String(record.className || '').trim())
  ].filter(Boolean))];
  let groupLabel = 'Tất cả phòng/lớp trong phiên';
  if (selection.mode === '__unassigned__') groupLabel = 'Chưa phân phòng/lớp';
  else if (selection.mode === 'group') groupLabel = selection.field === 'room' ? `Phòng thi ${selection.value}` : `Lớp ${selection.value}`;

  const subject = session.subject || cfg.subject || 'Môn học';
  const gradeSource = `${session.name || ''} ${classValues.join(' ')}`;
  const gradeMatch = gradeSource.match(/\b(?:lớp\s*)?(10|11|12)(?=[A-Z]?\d|\b)/i);
  const grade = gradeMatch ? ` ${gradeMatch[1]}` : '';
  return {
    session, cfg, roster, rows, sessionRecords, subject, groupLabel,
    schoolLine: 'TRƯỜNG THPT HUỲNH THÚC KHÁNG – TỔ TOÁN',
    title: `BẢNG TỔNG HỢP ĐIỂM TRẮC NGHIỆM ${String(subject).toUpperCase()}${grade}`,
    subtitle: session.name || `Kết quả môn ${subject}`,
    maxP1, maxP2, maxP3, maxTotal,
    point1, point2, point3
  };
}
function reportNumber(value) {
  if (value == null || value === '' || !Number.isFinite(Number(value))) return '';
  return Number(value).toFixed(2).replace('.', ',');
}

function reportMetaLines(data) {
  const lines = [];
  data.rows.forEach(row => {
    if (row.marked || !row.record) {
      const reason = row.notes.filter(Boolean).join('; ') || 'Chưa có phiếu trong phạm vi xuất.';
      lines.push(`SBD ${row.student.sbd}: ${reason}`);
    }
  });
  const rosterSet = new Set(data.roster.map(student => student.sbd));
  data.sessionRecords.forEach(record => {
    const sbd = normalizeSbd(record.sbd);
    if (sbd && !rosterSet.has(sbd)) lines.push(`SBD ${sbd}: có phiếu trong phạm vi xuất nhưng không có trong danh sách đã nạp.`);
  });
  return lines;
}

function exportExcelByRoster() {
  if (!window.XLSX) { toast('Không tải được thư viện Excel.'); return; }
  let data;
  try { data = resolveRosterReportContext(getScopedRecords()); }
  catch (error) { toast(error.message); return; }
  const headers = [
    'STT', 'Họ và tên', 'SBD', 'Lớp', 'Phòng', 'Mã đề',
    `Phần I (${reportNumber(data.maxP1)} đ)`,
    `Phần II (${reportNumber(data.maxP2)} đ)`,
    `Phần III (${reportNumber(data.maxP3)} đ)`,
    `Tổng (${reportNumber(data.maxTotal)} đ)`
  ];
  // The roster Excel report is a clean data sheet: keep contextual session/group
  // metadata, but omit the school/report title rows used only by the PDF layout.
  const rows = [
    [data.subtitle],
    [`${data.groupLabel} – ${data.rows.length} thí sinh – Điểm trắc nghiệm tối đa: ${reportNumber(data.maxTotal)}`],
    [], headers
  ];
  data.rows.forEach(row => rows.push([
    row.stt, row.student.name || '', row.student.sbd, row.student.className || row.record?.className || '', row.student.room || row.record?.room || '', row.examCode,
    reportNumber(row.p1), reportNumber(row.p2), reportNumber(row.p3),
    row.total == null ? '' : reportNumber(row.total)
  ]));
  rows.push([], [
    `Cách tính: Phần I: ${reportNumber(data.point1)} đ/câu đúng. Phần II: mỗi câu đúng 1, 2, 3, 4 ý lần lượt ${reportNumber(0.1 * data.point2)}; ${reportNumber(0.25 * data.point2)}; ${reportNumber(0.5 * data.point2)}; ${reportNumber(data.point2)} đ. Phần III: ${reportNumber(data.point3)} đ/câu đúng.`
  ]);
  const notes = reportMetaLines(data);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 7 }, { wch: 30 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 10 },
    { wch: 13 }, { wch: 13 }, { wch: 13 }, { wch: 13 }
  ];
  ws['!freeze'] = { xSplit: 0, ySplit: 4 };
  ws['!merges'] = [0, 1].map(r => ({ s: { r, c: 0 }, e: { r, c: 9 } }));
  ws['!autofilter'] = { ref: `A4:J${4 + data.rows.length}` };
  XLSX.utils.book_append_sheet(wb, ws, 'Bang tong hop diem');
  const guide = XLSX.utils.aoa_to_sheet([
    ['GHI CHÚ'],
    ['Bảng điểm được sắp xếp theo thứ tự Danh sách Họ và tên, SBD đã nạp tại Bước 1.'],
    ['Tổng điểm trong sheet Bảng tổng hợp điểm chỉ hiển thị giá trị số; trạng thái rà soát và ghi chú được liệt kê tại sheet này.'],
    ['Các thí sinh chưa có phiếu trong phạm vi xuất để trống điểm.'],
    ['Công thức tính điểm được ghi ở cuối sheet Bảng tổng hợp điểm.'],
    ...notes.map(line => [line])
  ]);
  guide['!cols'] = [{ wch: 120 }];
  XLSX.utils.book_append_sheet(wb, guide, 'Ghi chu');
  XLSX.writeFile(wb, `Bang_tong_hop_diem_${normalizeText(data.session.name)}_${currentScopeLabel()}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  toast(`Đã xuất bảng tổng hợp ${data.rows.length} thí sinh theo mẫu.`);
}

async function exportImages(mode = 'both') {
  if (!window.JSZip) { toast('Không tải được thư viện ZIP.'); return; }
  const exportRecords = getScopedRecords();
  if (!exportRecords.length) { toast('Phạm vi đang chọn chưa có ảnh để xuất.'); return; }
  try {
    const zip = new JSZip();
    const folderOriginal = zip.folder('anh_goc');
    const folderOverlay = zip.folder('anh_da_cham');
    let count = 0;
    for (const record of exportRecords) {
      const item = await getImage(record.id);
      if (!item) continue;
      const formType = record.formType || getRecordSession(record)?.formType || 'BGD-TVL';
      const formOriginal = folderOriginal.folder(formType);
      const formOverlay = folderOverlay.folder(formType);
      const base = `${String(count + 1).padStart(4, '0')}_${formType}_SES-${normalizeText(sessionName(record.sessionId))}_M-${normalizeText(record.subject || '')}_P-${normalizeText(getRecordGroupValue(record, 'room') || 'chua-gan')}_L-${normalizeText(getRecordGroupValue(record, 'className') || 'chua-gan')}_SBD-${record.sbd || 'khong-ro'}_MD-${record.examCode || '????'}`;
      if ((mode === 'both' || mode === 'original') && item.original) formOriginal.file(`${base}.${extensionFor(item.original.type)}`, item.original);
      if (mode === 'both' || mode === 'overlay') {
        const sourceOverlay = item.overlay || item.warped || item.original;
        if (sourceOverlay) {
          const withScore = await addScoreSummaryOverlay(sourceOverlay, record);
          formOverlay.file(`${base}.${extensionFor(withScore.type || 'image/png')}`, withScore);
          if (withScore !== item.overlay && item.overlay) await putImage(record.id, item.original, withScore, item.warped, item.filename, formType);
        }
      }
      count++;
    }
    zip.file('README.txt', `Bo anh phieu TLTN\nLoai phieu: ${[...new Set(exportRecords.map(r => r.formType || 'BGD-TVL'))].join(', ')}\nPhien: ${[...new Set(exportRecords.map(r => sessionName(r.sessionId)))].join(', ')}\nMon: ${[...new Set(exportRecords.map(r => r.subject || ''))].join(', ')}\nSo phieu trong pham vi xuat: ${exportRecords.length}\nPhan loai xuat: ${currentScopeLabel()}\nThu muc anh_goc: anh chup goc.\nThu muc anh_da_cham: anh da can chinh va ve vong mau de doi soat.\n`);
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, `Bo_anh_TLTN_${mode}_${currentScopeLabel()}_${Date.now()}.zip`);
    toast(`Đã đóng gói ${count} bộ ảnh theo phạm vi đang chọn.`);
  } catch (err) {
    console.error(err); toast('Không xuất được bộ ảnh: ' + err.message);
  }
}

// Convert one already-marked score image to JPEG for direct embedding in PDF.
// The source image and IndexedDB record are not modified by PDF export.
async function imageBlobToPdfJpeg(sourceBlob, quality = 0.92) {
  if (!sourceBlob) throw new Error('Ảnh phiếu trống.');
  const bitmap = await createImageBitmap(sourceBlob);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Không tạo được vùng xử lý ảnh PDF.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0);
    const jpegBlob = await new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Không mã hóa được ảnh JPEG cho PDF.')), 'image/jpeg', quality);
    });
    if (jpegBlob.type !== 'image/jpeg') throw new Error('Trình duyệt không hỗ trợ mã hóa JPEG cho PDF.');
    return {
      width: bitmap.width,
      height: bitmap.height,
      bytes: new Uint8Array(await jpegBlob.arrayBuffer())
    };
  } finally {
    bitmap.close?.();
  }
}

// Build a standards-compliant PDF 1.4 with one JPEG image per A4 page.
// JPEG streams are embedded directly (/DCTDecode), avoiding a PDF library and
// keeping the app usable offline. All textual objects are ASCII-only.
function buildMarkedImagesPdf(images) {
  if (!Array.isArray(images) || !images.length) throw new Error('Không có ảnh để tạo PDF.');
  const encoder = new TextEncoder();
  const chunks = [];
  let byteLength = 0;
  const offsets = [0];
  const push = value => {
    const bytes = typeof value === 'string' ? encoder.encode(value) : value;
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  push('%PDF-1.4\n%----\n');
  const beginObject = (id, body) => {
    offsets[id] = byteLength;
    push(`${id} 0 obj\n${body}\nendobj\n`);
  };
  const beginStreamObject = (id, dictionary, bytes) => {
    offsets[id] = byteLength;
    push(`${id} 0 obj\n${dictionary.replace('__LENGTH__', String(bytes.length))}\nstream\n`);
    push(bytes);
    push('\nendstream\nendobj\n');
  };

  const pageWidth = 595.28;  // A4 portrait, points
  const pageHeight = 841.89;
  const margin = 18;
  const pageIds = images.map((_, i) => 3 + i * 3);
  beginObject(1, '<< /Type /Catalog /Pages 2 0 R >>');
  beginObject(2, `<< /Type /Pages /Count ${images.length} /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] >>`);

  images.forEach((image, index) => {
    const pageId = 3 + index * 3;
    const imageId = pageId + 1;
    const contentId = pageId + 2;
    const scale = Math.min((pageWidth - margin * 2) / image.width, (pageHeight - margin * 2) / image.height);
    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;
    const x = (pageWidth - drawWidth) / 2;
    const y = (pageHeight - drawHeight) / 2;
    const content = `q\n${drawWidth.toFixed(3)} 0 0 ${drawHeight.toFixed(3)} ${x.toFixed(3)} ${y.toFixed(3)} cm\n/Im0 Do\nQ\n`;
    const contentBytes = encoder.encode(content);
    beginObject(pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] ` +
      `/Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    beginStreamObject(imageId,
      `<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length __LENGTH__ >>`, image.bytes);
    beginStreamObject(contentId, '<< /Length __LENGTH__ >>', contentBytes);
  });

  const xrefOffset = byteLength;
  const objectCount = 2 + images.length * 3;
  let xref = `xref\n0 ${objectCount + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= objectCount; id++) {
    xref += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  push(xref);
  push(`trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}

async function exportMarkedImagesPdf() {
  const button = $('exportPdfBtn');
  const exportRecords = getScopedRecords();
  if (!exportRecords.length) { toast('Phạm vi đang chọn chưa có phiếu để xuất.'); return; }
  if (button?.disabled) return;
  const originalLabel = button?.textContent || '↓ Xuất PDF ảnh đã chấm';
  if (button) { button.disabled = true; button.textContent = 'Đang chuẩn bị PDF…'; }
  try {
    const pages = [];
    let missing = 0;
    for (let index = 0; index < exportRecords.length; index++) {
      const record = exportRecords[index];
      const item = await getImage(record.id);
      const source = item?.overlay || item?.warped || item?.original;
      if (!source) { missing++; continue; }

      // Match the image shown in the result viewer: add total/part scores on top
      // of the stored recognition overlay. Do not change the stored image.
      const scoredBlob = await addScoreSummaryOverlay(source, record);
      const page = await imageBlobToPdfJpeg(scoredBlob || source, 0.92);
      pages.push(page);
      if (button) button.textContent = `Đang tạo PDF ${index + 1}/${exportRecords.length}…`;
      if ((index + 1) % 5 === 0) await new Promise(resolve => setTimeout(resolve, 0));
    }

    if (!pages.length) {
      toast('Không có ảnh đã chấm trong phạm vi đang chọn.');
      return;
    }
    if (button) button.textContent = `Đang ghép ${pages.length} trang PDF…`;
    const pdfBlob = buildMarkedImagesPdf(pages);
    const date = new Date().toISOString().slice(0, 10);
    downloadBlob(pdfBlob, `Anh_da_cham_${currentScopeLabel()}_${date}.pdf`);
    toast(`Đã xuất ${pages.length} ảnh thành một file PDF${missing ? ` · bỏ qua ${missing} phiếu thiếu ảnh` : ''}.`);
  } catch (error) {
    console.error(error);
    toast('Không xuất được PDF ảnh đã chấm: ' + (error?.message || 'Lỗi không xác định'));
  } finally {
    if (button) { button.disabled = false; button.textContent = originalLabel; }
  }
}

function extensionFor(mime) {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function deleteSingleRecord(recordId) {
  const record = records.find(item => item.id === recordId);
  if (!record) { toast('Không tìm thấy phiếu cần xóa.'); return; }
  const sessionLabel = sessionName(record.sessionId) || 'Phiên không xác định';
  const scoreLabel = Number.isFinite(Number(record.score)) && record.score != null
    ? `${Number(record.score).toFixed(2)} điểm` : 'chưa có điểm';
  const identityLabel = record.sbd ? `SBD ${record.sbd}` : 'phiếu chưa rõ SBD';
  const confirmed = confirm(
    `XÓA PHIẾU NÀY?\n\n${identityLabel}\nMã đề: ${record.examCode || 'chưa rõ'}\nĐiểm: ${scoreLabel}\nPhiên: ${sessionLabel}\n\nẢnh gốc, ảnh đã chấm và kết quả của riêng phiếu này sẽ bị xóa. Các phiếu khác và danh sách học sinh vẫn được giữ nguyên.\n\nThao tác này không thể hoàn tác.`
  );
  if (!confirmed) return;

  try {
    // Delete the image first. If IndexedDB fails, keep the result row intact.
    await deleteImage(recordId);
  } catch (error) {
    console.error('Không xóa được ảnh của phiếu:', error);
    toast('Không xóa được ảnh trong bộ nhớ. Phiếu vẫn được giữ nguyên.');
    return;
  }

  records = records.filter(item => item.id !== recordId);
  if (currentEditId === recordId) closeEdit();
  const wasLastScan = lastScanRecordId === recordId;
  if (wasLastScan) {
    lastScanRecordId = null;
    const oldPreview = $('lastScanCard')?.querySelector('img');
    if (oldPreview?.dataset.objectUrl) URL.revokeObjectURL(oldPreview.dataset.objectUrl);
    $('lastScanCard').className = 'last-scan empty-state';
    $('lastScanCard').innerHTML = '<div class="empty-icon">▧</div><b>Chưa có phiếu</b><span>Ảnh và kết quả sẽ xuất hiện tại đây.</span>';
  }
  saveState();
  updateResultsUI();
  renderSessionSelect();
  if (wasLastScan) await restoreLastScan();
  toast(`Đã xóa ${identityLabel} cùng ảnh gốc và ảnh đã chấm.`);
}

async function clearResults() {
  const sessionId = getSelectedResultSessionId();
  const selection = getSelectedResultGroup();
  if (!sessionId) { toast('Vui lòng chọn phiên làm việc trước.'); return; }
  if (selection.mode !== 'group' && selection.mode !== '__unassigned__') {
    toast('Hãy chọn một phòng hoặc lớp cụ thể. Không thể xóa toàn bộ phiên tại đây.');
    return;
  }

  const scopedRecords = getScopedRecords();
  if (!scopedRecords.length) { toast('Phòng/lớp đang chọn chưa có kết quả.'); return; }
  const session = sessions.find(item => item.id === sessionId);
  const groupLabel = selection.mode === '__unassigned__'
    ? 'các phiếu chưa phân phòng/lớp'
    : `${selection.field === 'room' ? 'phòng' : 'lớp'} “${selection.value}”`;
  if (!confirm(`Xóa ${scopedRecords.length} kết quả và ảnh của ${groupLabel} trong phiên “${session?.name || 'Phiên đã chọn'}”? Các phòng/lớp khác, danh sách học sinh và cấu hình phiên vẫn được giữ nguyên.`)) return;

  const ids = new Set(scopedRecords.map(record => record.id));
  const deletedIds = [...ids];
  records = records.filter(record => !ids.has(record.id));
  saveState();
  const deletions = await Promise.allSettled(deletedIds.map(id => deleteImage(id)));
  const failedDeletes = deletions.filter(result => result.status === 'rejected').length;

  if (lastScanRecordId && ids.has(lastScanRecordId)) {
    lastScanRecordId = null;
    const oldPreview = $('lastScanCard').querySelector('img');
    if (oldPreview?.dataset.objectUrl) URL.revokeObjectURL(oldPreview.dataset.objectUrl);
    $('lastScanCard').className = 'last-scan empty-state';
    $('lastScanCard').innerHTML = '<div class="empty-icon">▧</div><b>Chưa có phiếu</b><span>Ảnh và kết quả sẽ xuất hiện tại đây.</span>';
    await restoreLastScan();
  }

  updateResultsUI();
  renderSessionSelect();
  toast(`Đã xóa ${deletedIds.length} kết quả của ${groupLabel}${failedDeletes ? ` · ${failedDeletes} ảnh chưa xóa được` : ''}. Các dữ liệu khác được giữ nguyên.`);
}

async function restoreLastScan() {
  const activeRecords = records.filter(r => r.sessionId === activeSessionId);
  if (!activeRecords.length) { updateResultsUI(); return; }
  const last = activeRecords[activeRecords.length - 1];
  try {
    const item = await getImage(last.id);
    const blob = item?.overlay || item?.warped || item?.original || null;
    await renderLastScan(last, blob);
  } catch (_) {}
}

function wireEvents() {
  document.querySelectorAll('.step[data-step]').forEach(el => el.addEventListener('click', () => goToStep(el.dataset.step)));
  $('toggleScanDiagnosticsBtn').addEventListener('click', () => {
    const details = $('scanDiagnosticsDetails');
    const opening = !!details.hidden;
    details.hidden = !opening;
    const button = $('toggleScanDiagnosticsBtn');
    button.setAttribute('aria-expanded', String(opening));
    button.textContent = opening ? '－ Ẩn trạng thái quét & chất lượng ảnh' : '＋ Hiện trạng thái quét & chất lượng ảnh';
  });
  $('toggleResultSummaryBtn').addEventListener('click', () => {
    const details = $('resultSummaryDetails');
    const opening = !!details.hidden;
    details.hidden = !opening;
    const button = $('toggleResultSummaryBtn');
    button.setAttribute('aria-expanded', String(opening));
    button.textContent = opening ? '－ Ẩn thống kê' : '＋ Hiện thống kê';
  });
  document.querySelectorAll('[data-goto]').forEach(el => el.addEventListener('click', () => goToStep(el.dataset.goto)));
  $('sessionSelect').addEventListener('change', () => switchSession($('sessionSelect').value));
  $('toggleSessionDetailsBtn').addEventListener('click', openSessionDetailsModal);
  $('createSessionOpenBtn').addEventListener('click', openCreateSessionModal);
  $('createSessionBtn').addEventListener('click', createNewSession);
  $('closeCreateSessionBtn').addEventListener('click', closeCreateSessionModal);
  $('cancelCreateSessionBtn').addEventListener('click', closeCreateSessionModal);
  $('saveSessionDetailsBtn').addEventListener('click', saveSessionDetails);
  $('closeSessionDetailsBtn').addEventListener('click', closeSessionDetailsModal);
  $('closeSessionDetailsIconBtn').addEventListener('click', closeSessionDetailsModal);
  $('deleteSessionBtn').addEventListener('click', async () => {
    const targetId = sessionDetailsOpenId;
    await deleteSelectedSession();
    if (targetId && !sessions.some(item => item.id === targetId)) closeSessionDetailsModal();
  });
  $('editSessionSubjectSelect').addEventListener('change', resetSessionEditorToPreset);
  $('newSessionSubjectSelect').addEventListener('change', renderNewSessionFields);
  $('keyCodeSelect').addEventListener('change', () => changeKeyCode($('keyCodeSelect').value));
  $('addCodeBtn').addEventListener('click', addExamCode);
  $('removeCodeBtn').addEventListener('click', removeExamCode);
  document.querySelectorAll('.key-tab').forEach(el => el.addEventListener('click', () => { keyTab = el.dataset.keytab; renderKeyEditor(); }));
  $('toggleScoringExceptionsBtn').addEventListener('click', () => {
    exceptionPanelOpen = !exceptionPanelOpen;
    $('scoringExceptionsPanel').hidden = !exceptionPanelOpen;
    $('toggleScoringExceptionsBtn').setAttribute('aria-expanded', String(exceptionPanelOpen));
    $('toggleScoringExceptionsBtn').textContent = exceptionPanelOpen ? '－ Ẩn thiết lập ngoại lệ chấm điểm' : '＋ Thiết lập ngoại lệ chấm điểm';
    if (exceptionPanelOpen) renderScoringExceptionEditor();
  });
  document.querySelectorAll('.exception-tab').forEach(el => el.addEventListener('click', () => { exceptionTab = el.dataset.exceptionTab; renderScoringExceptionEditor(); }));
  $('toggleManualAnswerBtn').addEventListener('click', openManualAnswerModal);
  $('closeManualAnswerBtn').addEventListener('click', () => closeManualAnswerModal(false));
  $('closeManualAnswerIconBtn').addEventListener('click', () => closeManualAnswerModal(false));
  $('downloadKeyTemplate').addEventListener('click', downloadKeyTemplate);
  $('keyFileInput').addEventListener('change', e => {
    if (e.target.files[0]) importAnswerExcel(e.target.files[0]);
    e.target.value = '';
  });
  $('rosterFileInput').addEventListener('change', e => { if (e.target.files[0]) importRosterExcel(e.target.files[0]); e.target.value = ''; });
  $('clearRosterBtn').addEventListener('click', clearRoster);
  $('downloadRosterTemplateBtn').addEventListener('click', downloadRosterTemplate);
  $('saveKeyBtn').addEventListener('click', () => closeManualAnswerModal(true));
  initializeNextScanDelayControl();
  $('startCameraBtn').addEventListener('click', startCamera);
  $('stopCameraBtn').addEventListener('click', stopCamera);
  $('captureBtn').addEventListener('click', () => captureAndScan(false));
  $('autoMode').addEventListener('change', () => {
    stableSince = 0;
    if ($('autoMode').checked) {
      toast('Đã bật tự động chấm. Khi xác nhận đủ 4/4 góc và ảnh rõ, app sẽ tự chụp.');
    } else {
      toast('Đã tắt tự động chấm. Hãy nhấn “Chụp và chấm” khi phiếu đã vào khung.');
    }
  });
  $('scanSbdMode').addEventListener('change', () => {
    try { localStorage.setItem(SCAN_SBD_PREF_KEY, String($('scanSbdMode').checked)); } catch (_) {}
    lastCameraIdentityRejected = false;
    autoLocked = false;
    stableSince = 0;
    badQualityFrames = 0;
    resetHTKStability();
    toast($('scanSbdMode').checked
      ? 'Đã bật quét SBD. Phiếu phải đọc được đủ 8 số và mã đề 4 số mới được lưu.'
      : 'Đã tắt quét SBD. Camera chỉ yêu cầu đọc được mã đề 4 số.');
  });
  $('scanGroupMode').addEventListener('change', () => setScanGroupMode($('scanGroupMode').value, false));
  $('scanGroupValue').addEventListener('input', updateScanGroupValue);
  $('scanGroupValue').addEventListener('change', () => rememberScanGroupValue());
  $('scanGroupValue').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); rememberScanGroupValue(); $('scanGroupValue').blur(); }
  });
  $('scanGroupSavedSelect').addEventListener('change', selectSavedScanGroup);
  $('deleteScanGroupSavedBtn').addEventListener('click', deleteSelectedSavedScanGroup);
  $('batchFiles').addEventListener('change', e => { if (e.target.files.length) processImageFiles(e.target.files); e.target.value = ''; });
  $('rescoreFiles').addEventListener('change', e => { if (e.target.files.length) processImageFiles(e.target.files, true); e.target.value = ''; });
  $('rescanSavedBtn').addEventListener('click', rescanSavedImages);
  $('exportExcelBtn').addEventListener('click', exportExcel);
  $('exportRosterExcelBtn').addEventListener('click', exportExcelByRoster);
  $('exportImagesBtn').addEventListener('click', () => exportImages('both'));
  $('exportOriginalsBtn').addEventListener('click', () => exportImages('original'));
  $('exportOverlaysBtn').addEventListener('click', () => exportImages('overlay'));
  $('exportPdfBtn').addEventListener('click', exportMarkedImagesPdf);
  $('clearResultsBtn').addEventListener('click', clearResults);
  $('resultSearch').addEventListener('input', updateResultsUI);
  $('resultSessionSelect').addEventListener('change', () => { $('resultGroupSelect').value = '__all__'; refreshScopeChoices(); updateResultsUI(); });
  $('resultGroupSelect').addEventListener('change', updateResultsUI);
  $('closeEditBtn').addEventListener('click', closeEdit);
  $('closeResultImageBtn').addEventListener('click', closeResultImage);
  $('resultImageModal').addEventListener('click', e => { if (e.target === $('resultImageModal')) closeResultImage(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeResultImage(); closeEdit(); if ($('manualAnswerModal').classList.contains('show')) closeManualAnswerModal(false); else if ($('sessionDetailsModal').classList.contains('show')) closeSessionDetailsModal(); else if ($('createSessionModal').classList.contains('show')) closeCreateSessionModal(); } });
  $('cancelEditBtn').addEventListener('click', closeEdit);
  $('saveEditBtn').addEventListener('click', saveEditedRecord);
  $('editModal').addEventListener('click', e => { if (e.target === $('editModal')) closeEdit(); });
  $('createSessionModal').addEventListener('click', e => { if (e.target === $('createSessionModal')) closeCreateSessionModal(); });
  $('sessionDetailsModal').addEventListener('click', e => { if (e.target === $('sessionDetailsModal')) closeSessionDetailsModal(); });
  $('manualAnswerModal').addEventListener('click', e => { if (e.target === $('manualAnswerModal')) closeManualAnswerModal(false); });
  $('helpBtn').addEventListener('click', () => $('helpModal').classList.add('show'));
  $('closeHelpBtn').addEventListener('click', () => $('helpModal').classList.remove('show'));
  $('helpModal').addEventListener('click', e => { if (e.target === $('helpModal')) $('helpModal').classList.remove('show'); });
}

async function initialize() {
  loadState();
  loadScanSbdPreference();
  scanGroupMode = scanContext.mode === 'class' ? 'class' : 'room';
  $('scanGroupMode').value = scanGroupMode;
  $('scanGroupValue').value = scanGroupMode === 'room' ? (scanContext.room || '') : (scanContext.className || '');
  $('scanRoom').value = scanContext.room || '';
  $('scanClass').value = scanContext.className || '';
  setScanGroupMode(scanGroupMode, true);
  fillSubjectSelect();
  renderSessionSelect();
  updateKeyCodeSelect();
  renderKeyEditor();
  renderRosterSummary();
  wireEvents();
  recalculateAll();
  await restoreLastScan();
  $('cameraVideo').addEventListener('loadedmetadata', layoutCameraGuide);
  $('cameraVideo').addEventListener('resize', layoutCameraGuide);
  window.addEventListener('resize', layoutCameraGuide);
  if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    $('cameraSubline').textContent = 'Cần HTTPS để sử dụng camera trên điện thoại';
  }
}

let deferredInstallPrompt = null;
function setupPWAInstall() {
  const installButton = $('installAppBtn');
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js').catch(err => console.warn('Không đăng ký được service worker:', err));
  }
  if (!installButton) return;
  const isHandheld = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  const alreadyStandalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
  // Keep an install/help action visible on phones. If the browser does not
  // expose beforeinstallprompt (e.g. iOS Safari), clicking explains the manual path.
  if (isHandheld && !alreadyStandalone) installButton.hidden = false;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installButton.hidden = false;
  });
  installButton.addEventListener('click', async () => {
    if (!deferredInstallPrompt) {
      toast('Mở menu trình duyệt rồi chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”.');
      return;
    }
    deferredInstallPrompt.prompt();
    try {
      const choice = await deferredInstallPrompt.userChoice;
      if (choice?.outcome === 'accepted') toast('Đã bắt đầu cài Chấm TN lên màn hình chính.');
    } catch (err) {
      console.warn('Install prompt:', err);
    }
    deferredInstallPrompt = null;
    installButton.hidden = true;
  });
  window.addEventListener('appinstalled', () => {
    installButton.hidden = true;
    deferredInstallPrompt = null;
    toast('Chấm TN đã được cài đặt.');
  });
  if (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true) {
    installButton.hidden = true;
  }
}

initialize();
setupPWAInstall();
