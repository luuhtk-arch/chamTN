/* Chấm TN usage telemetry. Only anonymous installation/session IDs and event metadata are sent. */
(function () {
  'use strict';
  const config = window.CHAMTN_STATS_CONFIG || {};
  const KEYS = { device: 'chamtn_usage_device_v1', session: 'chamtn_usage_session_v1', queue: 'chamtn_usage_queue_v1' };
  const ALLOWED_TYPES = new Set(['app_open', 'session_start', 'scan_success', 'scan_rejected', 'scan_error']);
  const ALLOWED_FORMS = new Set(['BGD-HTK-NEW', 'BGD-HTK', 'BGD-TVL']);
  const INACTIVITY_MS = Math.max(5, Number(config.inactivityMinutes) || 30) * 60000;
  const QUEUE_LIMIT = Math.max(50, Math.min(2000, Number(config.queueLimit) || 500));
  let deviceId = '', sessionId = '', sending = false, lastTouch = 0;
  const isUUID = value => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ''));

  function uuid() {
    try {
      if (crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
      const bytes = new Uint8Array(16); crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
      const hex = Array.from(bytes, value => value.toString(16).padStart(2, '0'));
      return `${hex.slice(0,4).join('')}-${hex.slice(4,6).join('')}-${hex.slice(6,8).join('')}-${hex.slice(8,10).join('')}-${hex.slice(10).join('')}`;
    } catch (_) {
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
        const value = Math.random() * 16 | 0; return (char === 'x' ? value : (value & 3 | 8)).toString(16);
      });
    }
  }
  function readJSON(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (_) { return fallback; }
  }
  function writeJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (_) { return false; } }
  function enqueue(type, formType, timestamp) {
    if (!ALLOWED_TYPES.has(type)) return;
    const storedQueue = readJSON(KEYS.queue, []);
    const queue = Array.isArray(storedQueue) ? storedQueue : [];
    queue.push({
      event_id: uuid(), device_id: deviceId, session_id: sessionId, event_type: type,
      app_version: String(config.appVersion || 'unknown').slice(0, 24),
      form_type: ALLOWED_FORMS.has(formType) ? formType : null,
      occurred_at: new Date(timestamp || Date.now()).toISOString()
    });
    if (queue.length > QUEUE_LIMIT) queue.splice(0, queue.length - QUEUE_LIMIT);
    writeJSON(KEYS.queue, queue);
  }
  function ensureIdentity() {
    try { deviceId = localStorage.getItem(KEYS.device) || ''; if (!isUUID(deviceId)) { deviceId = uuid(); localStorage.setItem(KEYS.device, deviceId); } }
    catch (_) { deviceId = deviceId || uuid(); }
    const now = Date.now(), stored = readJSON(KEYS.session, null);
    if (!stored || !isUUID(stored.id) || !Number.isFinite(Number(stored.lastActivity)) || now - Number(stored.lastActivity) >= INACTIVITY_MS || now < Number(stored.lastActivity) - 60000) {
      sessionId = uuid(); writeJSON(KEYS.session, { id: sessionId, lastActivity: now }); enqueue('session_start', null, now);
    } else { sessionId = stored.id; stored.lastActivity = now; writeJSON(KEYS.session, stored); }
  }
  async function flush() {
    const endpoint = String(config.endpoint || '').trim();
    if (!config.enabled || !endpoint || sending || navigator.onLine === false) return;
    const queue = readJSON(KEYS.queue, []); if (!Array.isArray(queue) || !queue.length) return;
    const batch = queue.slice(0, 50), sentIds = new Set(batch.map(item => item.event_id)); sending = true;
    try {
      const response = await fetch(endpoint, { method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store', keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ events: batch }) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const current = readJSON(KEYS.queue, []);
      if (Array.isArray(current)) writeJSON(KEYS.queue, current.filter(item => !sentIds.has(item.event_id)));
    } catch (_) { /* Keep events locally and retry later. */ }
    finally { sending = false; }
  }
  function touchActivity() {
    const now = Date.now(); if (now - lastTouch < 15000) return; lastTouch = now;
    const stored = readJSON(KEYS.session, null);
    if (!stored || !isUUID(stored.id) || now - Number(stored.lastActivity || 0) >= INACTIVITY_MS) {
      sessionId = uuid(); writeJSON(KEYS.session, { id: sessionId, lastActivity: now }); enqueue('session_start', null, now);
    } else { sessionId = stored.id; stored.lastActivity = now; writeJSON(KEYS.session, stored); }
    flush();
  }
  function track(type, metadata) {
    if (!config.enabled || !ALLOWED_TYPES.has(type)) return;
    const now = Date.now(), stored = readJSON(KEYS.session, null);
    if (!stored || !isUUID(stored.id) || now - Number(stored.lastActivity || 0) >= INACTIVITY_MS) {
      sessionId = uuid(); writeJSON(KEYS.session, { id: sessionId, lastActivity: now }); enqueue('session_start', null, now);
    } else { sessionId = stored.id; stored.lastActivity = now; writeJSON(KEYS.session, stored); }
    enqueue(type, metadata && metadata.formType, now); flush();
  }
  if (!config.enabled || !String(config.endpoint || '').trim()) return;
  ensureIdentity(); enqueue('app_open', null, Date.now());
  window.ChamTNStats = Object.freeze({ track, flush });
  window.addEventListener('online', flush); window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') flush(); });
  ['pointerdown', 'keydown', 'touchstart', 'click'].forEach(type => document.addEventListener(type, touchActivity, { passive: true, capture: true }));
  window.setInterval(flush, 20000); flush();
})();
