// Task Hub · Cloud-Synced End-to-End Encrypted Client

import { createFeedbackInbox } from './site-inbox.js';
import { createPlanner } from './planner.js?v=calendar1';

const FIREBASE_ORIGIN = 'https://yluna-meet-20261124-default-rtdb.asia-southeast1.firebasedatabase.app';
const VAULT_STORAGE_KEY = 'task_hub_vault_key_v1';
const DEFAULT_BASE_URL = 'https://api.openai-next.com/v1';
const journalAssistant = new URLSearchParams(location.search).has('assistant') && parent !== window
  ? await import('./journal-assistant.js') : null;
const journalTopic = journalAssistant?.assistantTopic();
const DEFAULT_MODEL = 'gpt-4.1-mini';

const VALID_STATUSES = new Set(['active', 'blocked', 'paused', 'done', 'cancelled', 'archived']);
const VALID_PRIORITIES = new Set(['high', 'medium', 'low']);

const STATUS_LABELS = {
  active: '进行中',
  blocked: '卡住了',
  paused: '已暂停',
  done: '已完成',
  cancelled: '已取消',
  archived: '已归档',
};

const PRIORITY_LABELS = {
  high: '高优',
  medium: '中优',
  low: '低优',
};

const API_PRESETS = {
  openainext: { baseUrl: 'https://api.openai-next.com/v1', model: 'gpt-4.1-mini' },
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4.1-mini' },
  deepseek: { baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4.1-mini' },
};

const state = {
  unlocked: false,
  vaultToken: '',
  vaultSlot: '',
  cryptoKey: null,
  rev: 0,
  lastSyncedAt: 0,
  tasks: [],
  briefing: null,
  apiConfig: {
    baseUrl: DEFAULT_BASE_URL,
    apiKey: '',
    model: DEFAULT_MODEL,
  },
  filterStatus: 'all',
  filterCategory: 'all',
  search: '',
  expandedTaskIds: new Set(),
  editingSteps: [],
  breakdownSteps: [],
  breakdownReady: false,
  pendingUpdateChanges: [],
  updateRequest: 0,
  updatePreviewRev: null,
  applyingUpdate: false,
  confirmResolver: null,
  syncQueue: Promise.resolve(),
  pendingWrites: 0,
  lastVisibilityPullAt: 0,
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function makeId(prefix) {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function maskApiKey(key) {
  const k = String(key || '').trim();
  if (!k) return '';
  if (k.length <= 8) return `${k.slice(0, 2)}****`;
  return `${k.slice(0, 5)}••••${k.slice(-4)}`;
}

function showToast(message, type = 'info') {
  const container = $('#toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'is-error' : type === 'success' ? 'is-success' : ''}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 3400);
}

function setSaveBadge(text) {
  const el = $('#save-badge');
  if (el) el.textContent = text;
}

/* =========================================================
   Crypto & Base64url Helpers (matches provision.mjs)
   ========================================================= */
function decodeBase64Url(str) {
  const norm = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
  const bin = atob(norm + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function encodeBase64Url(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function extractTokenFromInput(rawInput) {
  const text = String(rawInput || '').trim();
  if (!text) return '';
  if (/^[A-Za-z0-9_-]{43}$/.test(text)) return text;
  try {
    const parsed = new URL(text);
    const params = new URLSearchParams(parsed.hash.slice(1));
    const k = params.get('k') || '';
    if (/^[A-Za-z0-9_-]{43}$/.test(k)) return k;
  } catch {}
  const match = text.match(/[#&?]k=([A-Za-z0-9_-]{43})/);
  return match ? match[1] : '';
}

async function deriveVaultCredentials(token, slotPrefix = 'task-hub-slot-v1:') {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
    throw new Error('密钥格式不正确，请粘贴完整的专属解锁链接或 43 位密钥');
  }
  const rawKey = decodeBase64Url(token);
  if (rawKey.length !== 32) {
    throw new Error('密钥长度不是 32 字节');
  }
  const prefix = encoder.encode(slotPrefix);
  const combined = new Uint8Array(prefix.length + rawKey.length);
  combined.set(prefix, 0);
  combined.set(rawKey, prefix.length);
  const hashBuf = await crypto.subtle.digest('SHA-256', combined);
  const slot = Array.from(new Uint8Array(hashBuf), (b) => b.toString(16).padStart(2, '0')).join('');
  const cryptoKey = await crypto.subtle.importKey('raw', rawKey, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  return { slot, cryptoKey };
}

async function encryptVault(cryptoKey, slot, rev, plaintextObj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aad = encoder.encode(`task-hub-v1:${slot}:rev:${rev}`);
  const plainBytes = encoder.encode(JSON.stringify(plaintextObj));
  const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, cryptoKey, plainBytes);
  const cipherBytes = new Uint8Array(cipherBuf);
  const packed = new Uint8Array(iv.length + cipherBytes.length);
  packed.set(iv, 0);
  packed.set(cipherBytes, iv.length);
  return encodeBase64Url(packed);
}

async function decryptVault(cryptoKey, slot, rev, ciphertextStr) {
  const packed = decodeBase64Url(ciphertextStr);
  if (packed.length < 28) throw new Error('云端密文格式异常');
  const iv = packed.subarray(0, 12);
  const data = packed.subarray(12);
  const aad = encoder.encode(`task-hub-v1:${slot}:rev:${rev}`);
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad }, cryptoKey, data);
  return JSON.parse(decoder.decode(plainBuf));
}

/* =========================================================
   Normalization & Computed Helpers
   ========================================================= */
function normalizeStep(step) {
  if (!step || typeof step !== 'object') return null;
  const title = String(step.title ?? '').trim();
  if (!title) return null;
  return {
    id: typeof step.id === 'string' && step.id.trim() ? step.id.trim() : makeId('stp'),
    title,
    done: Boolean(step.done),
  };
}

function normalizeLog(log) {
  if (!log || typeof log !== 'object') return null;
  const note = String(log.note ?? '').trim();
  if (!note) return null;
  const source = ['manual', 'ai', 'system'].includes(log.source) ? log.source : 'manual';
  return {
    id: typeof log.id === 'string' && log.id.trim() ? log.id.trim() : makeId('log'),
    at: typeof log.at === 'string' && !Number.isNaN(Date.parse(log.at)) ? log.at : new Date().toISOString(),
    note,
    source,
  };
}

function normalizeTask(raw) {
  const now = new Date().toISOString();
  const status = VALID_STATUSES.has(raw?.status) ? raw.status : 'active';
  const priority = VALID_PRIORITIES.has(raw?.priority) ? raw.priority : 'medium';
  const progressMode = raw?.progressMode === 'manual' ? 'manual' : 'auto';
  const manualProgressNum = Number(raw?.manualProgress);
  const manualProgress = Number.isFinite(manualProgressNum)
    ? Math.max(0, Math.min(100, Math.round(manualProgressNum)))
    : 0;
  const steps = Array.isArray(raw?.steps) ? raw.steps.map(normalizeStep).filter(Boolean) : [];
  const logs = Array.isArray(raw?.logs) ? raw.logs.map(normalizeLog).filter(Boolean).slice(-50) : [];

  return {
    id: typeof raw?.id === 'string' && raw.id.trim() ? raw.id.trim() : makeId('tsk'),
    title: String(raw?.title ?? '未命名任务').trim() || '未命名任务',
    category: String(raw?.category ?? '默认').trim() || '默认',
    status,
    priority,
    progressMode,
    manualProgress,
    ...(raw?.meetingRequest ? {meetingRequest:raw.meetingRequest} : {}),
    ...(Array.isArray(raw?.calendarSlots) ? {calendarSlots:raw.calendarSlots} : {}),
    ...(raw?.calendarDeletePending ? {calendarDeletePending:true} : {}),
    lastCheckpoint: String(raw?.lastCheckpoint ?? '').trim(),
    nextAction: String(raw?.nextAction ?? '').trim(),
    blocker: String(raw?.blocker ?? '').trim(),
    steps,
    logs,
    createdAt: typeof raw?.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt)) ? raw.createdAt : now,
    updatedAt: typeof raw?.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt)) ? raw.updatedAt : now,
  };
}

function isOpenTask(task) {
  return task.status === 'active' || task.status === 'blocked' || task.status === 'paused';
}

function computeProgress(task) {
  if (task.progressMode === 'manual') return Number(task.manualProgress) || 0;
  if (task.status === 'done') return 100;
  const total = Array.isArray(task.steps) ? task.steps.length : 0;
  if (total === 0) return 0;
  const done = task.steps.filter((s) => s.done).length;
  return Math.round((done / total) * 100);
}

function daysSince(iso) {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.floor((Date.now() - ts) / (24 * 3600 * 1000)));
}

function formatRelativeTime(iso) {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return '刚刚';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} 小时前`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} 天前`;
  return new Date(ts).toLocaleDateString('zh-CN');
}

function formatShortDateTime(iso) {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/* =========================================================
   Firebase RTDB Encrypted Cloud Sync
   ========================================================= */
function getVaultUrl(slot) {
  return `${FIREBASE_ORIGIN}/taskHub/vaults/${slot}.json`;
}

async function pullCloud({ silent = false, passive = false } = {}) {
  const originalQueue = state.syncQueue;
  const originalSlot = state.vaultSlot;
  const busy = () => state.pendingWrites || document.querySelector('dialog[open]');
  if (passive && busy()) return;
  if (!state.vaultSlot || !state.cryptoKey) throw new Error('尚未解锁云端密钥');
  if (!silent) setSaveBadge('同步中...');

  const res = await fetch(getVaultUrl(state.vaultSlot), {
    method: 'GET',
    credentials: 'omit',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
  });
  if (res.status === 401 || res.status === 403) {
    throw new Error('密钥无效或云端库未初始化，请检查专属链接是否正确');
  }
  if (!res.ok) {
    throw new Error(`云端拉取失败 (${res.status})`);
  }

  const envelope = await res.json();
  if (!envelope || typeof envelope.ciphertext !== 'string' || typeof envelope.rev !== 'number') {
    throw new Error('云端加密数据格式异常');
  }

  if (passive && envelope.rev <= state.rev) return;

  let decrypted;
  try {
    decrypted = await decryptVault(state.cryptoKey, state.vaultSlot, envelope.rev, envelope.ciphertext);
  } catch {
    throw new Error('解密失败：密钥不匹配或密文已损坏');
  }

  if (passive && (busy() || originalQueue !== state.syncQueue || originalSlot !== state.vaultSlot || envelope.rev <= state.rev)) return;
  state.availability = decrypted?.tasksData?.availability || null;
  state.rev = envelope.rev;
  state.lastSyncedAt = Date.now();
  state.tasks = Array.isArray(decrypted?.tasksData?.tasks)
    ? decrypted.tasksData.tasks.map(normalizeTask)
    : [];
  state.briefing = decrypted?.tasksData?.briefing && typeof decrypted.tasksData.briefing === 'object'
    ? decrypted.tasksData.briefing
    : null;
  state.apiConfig = {
    baseUrl: typeof decrypted?.apiConfig?.baseUrl === 'string' && decrypted.apiConfig.baseUrl.trim()
      ? decrypted.apiConfig.baseUrl.trim()
      : DEFAULT_BASE_URL,
    apiKey: typeof decrypted?.apiConfig?.apiKey === 'string' ? decrypted.apiConfig.apiKey.trim() : '',
    model: typeof decrypted?.apiConfig?.model === 'string' && decrypted.apiConfig.model.trim()
      ? decrypted.apiConfig.model.trim()
      : DEFAULT_MODEL,
  };

  if (state.expandedTaskIds.size === 0 && state.tasks.length > 0) {
    const firstActive = state.tasks.find((t) => t.status === 'active') || state.tasks[0];
    if (firstActive) state.expandedTaskIds.add(firstActive.id);
  }

  setSaveBadge(`云端已同步 · v${state.rev}`);
  renderAll();
  return envelope.rev;
}

function enqueuePush() {
  const run = async () => {
    setSaveBadge('正在同步...');
    const nextRev = state.rev + 1;
    const payload = {
      version: 1,
      tasksData: {
        version: 1,
        briefing: state.briefing,
        ...(state.availability ? {availability:state.availability} : {}),
        tasks: state.tasks,
      },
      apiConfig: state.apiConfig,
    };

    const ciphertext = await encryptVault(state.cryptoKey, state.vaultSlot, nextRev, payload);
    const res = await fetch(`${getVaultUrl(state.vaultSlot)}?print=silent`, {
      method: 'PUT',
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ciphertext,
        rev: nextRev,
        updated: { '.sv': 'timestamp' },
      }),
    });

    if (res.status === 401 || res.status === 403) {
      await pullCloud({ silent: true });
      const err = new Error('检测到其他设备有新改动，已自动拉取最新云端版本，请重新确认刚才的修改');
      err.isConflict = true;
      throw err;
    }
    if (!res.ok) {
      throw new Error(`云端保存失败 (${res.status})`);
    }

    state.rev = nextRev;
    state.lastSyncedAt = Date.now();
    setSaveBadge(`云端已同步 · v${state.rev}`);
    updateSyncMetaText();
  };

  state.pendingWrites++;
  const next = state.syncQueue.then(run, run).finally(() => { state.pendingWrites--; });
  state.syncQueue = next.catch(() => {});
  return next;
}

/* =========================================================
   Direct Browser OpenAI-Compatible AI Engine
   ========================================================= */
function normalizeChatUrl(baseUrl) {
  let clean = String(baseUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
  if (!/^https:\/\//i.test(clean)) {
    throw new Error('云端网页要求 Base URL 必须以 https:// 开头');
  }
  if (/\/chat\/completions$/i.test(clean)) return clean;
  if (/\/v\d+$/i.test(clean)) return `${clean}/chat/completions`;
  return `${clean}/v1/chat/completions`;
}

function shouldOmitTemperature(model) {
  const m = String(model || '').toLowerCase();
  return /^(o1|o3|o4|gpt-5|gpt-6)/.test(m) || /\/(o1|o3|o4|gpt-5|gpt-6)/.test(m);
}

function extractJsonObject(text) {
  const raw = String(text || '').trim();
  if (!raw) throw new Error('AI 返回内容为空');
  const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : raw;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error('AI 返回内容不是合法 JSON，请重试或更换模型');
  }
}

function translateApiError(status, bodyText) {
  let detail = '';
  try {
    const parsed = JSON.parse(bodyText);
    detail = parsed?.error?.message || parsed?.message || '';
  } catch {
    detail = bodyText.slice(0, 180);
  }
  const suffix = detail ? `（${detail}）` : '';
  if (status === 401) return `API Key 无效或已过期，请检查设置${suffix}`;
  if (status === 403) return `没有访问权限或账户额度受限${suffix}`;
  if (status === 404) return `接口地址或模型名不存在，请检查 Base URL 与 Model${suffix}`;
  if (status === 429) return `请求频率超限或账户余额不足 (429)${suffix}`;
  if (status >= 500) return `上游模型服务暂时异常 (${status})${suffix}`;
  return `请求模型失败 (${status})${suffix}`;
}

async function callOpenAIChat({ messages, jsonMode = false, maxTokens = 1400, temperature = 0.3, overrideCfg = null }) {
  const cfg = overrideCfg || state.apiConfig;
  if (!cfg.apiKey) {
    throw new Error('尚未配置 API Key，请点击右上角「设置」填写后再试');
  }
  const endpoint = normalizeChatUrl(cfg.baseUrl);
  const model = cfg.model || DEFAULT_MODEL;

  const buildPayload = (useJson) => {
    const payload = { model, messages, max_tokens: maxTokens };
    if (!shouldOmitTemperature(model)) payload.temperature = temperature;
    if (useJson) payload.response_format = { type: 'json_object' };
    return payload;
  };

  const doFetch = async (useJson) => {
    const started = Date.now();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 45000);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify(buildPayload(useJson)),
        signal: ctrl.signal,
      });
      const text = await res.text();
      return { res, text, latencyMs: Date.now() - started };
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error('请求模型超时（45秒），请检查网络或尝试切换备用地址');
      }
      throw new Error(`网络请求失败（请确认接口支持浏览器 CORS 或网络畅通）：${err.message}`);
    } finally {
      clearTimeout(timer);
    }
  };

  let attempt = await doFetch(jsonMode);
  if (!attempt.res.ok && jsonMode && attempt.res.status === 400 && /response_format/i.test(attempt.text)) {
    attempt = await doFetch(false);
  }
  if (!attempt.res.ok) {
    throw new Error(translateApiError(attempt.res.status, attempt.text));
  }

  let data;
  try {
    data = JSON.parse(attempt.text);
  } catch {
    throw new Error('上游返回的响应不是合法 JSON');
  }
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('模型未返回有效文本内容');
  }
  return {
    content: content.trim(),
    model: data?.model || model,
    latencyMs: attempt.latencyMs,
  };
}

/* =========================================================
   Theme Management (Modern Web Guidance dark-mode-toggle)
   ========================================================= */
const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');

function getStoredScheme() {
  try {
    const val = localStorage.getItem('color-scheme');
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function getSystemScheme() {
  return darkMedia.matches ? 'dark' : 'light';
}

function getEffectiveScheme() {
  return getStoredScheme() ?? getSystemScheme();
}

function applyScheme(stored) {
  colorSchemeMeta.content = stored ?? 'light dark';
  syncThemeSettingsUI();
}

function setThemePreference(mode) {
  try {
    if (mode === 'light' || mode === 'dark') {
      localStorage.setItem('color-scheme', mode);
    } else {
      localStorage.removeItem('color-scheme');
    }
  } catch {}
  applyScheme(mode === 'light' || mode === 'dark' ? mode : null);
}

function toggleTwoStateTheme() {
  const target = getEffectiveScheme() === 'dark' ? 'light' : 'dark';
  if (target === getSystemScheme()) {
    setThemePreference('system');
  } else {
    setThemePreference(target);
  }
}

function syncThemeSettingsUI() {
  const currentMode = getStoredScheme() ?? 'system';
  for (const radio of $$('input[name="themeMode"]')) {
    radio.checked = radio.value === currentMode;
  }
  const sysLabel = $('#theme-system-label');
  if (sysLabel) {
    sysLabel.textContent = `跟随系统（当前${getSystemScheme() === 'dark' ? '深色' : '浅色'}）`;
  }
}

darkMedia.addEventListener('change', syncThemeSettingsUI);
window.addEventListener('storage', (e) => {
  if (e.key === 'color-scheme') applyScheme(getStoredScheme());
});

/* =========================================================
   Dialog Helpers & Safari closedby Fallback
   ========================================================= */
function setupDialogs() {
  for (const dlg of $$('dialog.modal')) {
    dlg.addEventListener('close', () => {
      if (dlg.id === 'dialog-confirm' && state.confirmResolver) {
        const res = state.confirmResolver;
        state.confirmResolver = null;
        res(dlg.returnValue === 'confirm');
      }
      dlg.returnValue = '';
    });
  }

  for (const btn of $$('[data-close-dialog]')) {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.closeDialog);
      if (target && target.open) target.close('cancel');
    });
  }

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of $$('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dialog) && dialog.open) {
          dialog.close('cancel');
        }
        pressedOutside = false;
      });
    }
  }
}

function askConfirm(title, message) {
  const dlg = $('#dialog-confirm');
  $('#confirm-title').textContent = title;
  $('#confirm-message').textContent = message;
  dlg.returnValue = '';
  dlg.showModal();
  return new Promise((resolve) => {
    state.confirmResolver = resolve;
  });
}

/* =========================================================
   Rendering
   ========================================================= */
function updateSyncMetaText() {
  const el = $('#sync-meta-info');
  if (!el) return;
  const ts = state.lastSyncedAt ? formatShortDateTime(new Date(state.lastSyncedAt).toISOString()) : '—';
  el.textContent = `当前云端版本：v${state.rev} · 最近同步：${ts} · AES-256-GCM 端到端加密`;
}

async function saveCalendarSlot(taskId, draft, previous) {
  await state.syncQueue;
  const task = state.tasks.find(t => t.id === taskId);
  if (!task || task.calendarDeletePending) throw Error('任务已移除，请重新选择');
  const slots = task.calendarSlots || [];
  const current = slots.find(s => s.id === draft.id);
  const sameFields = ['title', 'start', 'end', 'deleted'].every(k => current?.[k] === previous?.[k]);
  if (Boolean(current) !== Boolean(previous) || !sameFields) throw Error('排期已变化，请关闭后重新打开');
  const updated = { ...current, id:draft.id, title:draft.title, start:draft.start, end:draft.end, deleted:!!draft.deleted };
  const next = current ? slots.map(s => s === current ? updated : s) : [...slots, updated];
  task.calendarSlots = next;
  try {
    await enqueuePush();
  } catch (error) {
    if (!error.isConflict && task.calendarSlots === next) task.calendarSlots = slots;
    renderAll();
    throw error;
  }
  renderAll();
}

const planner = createPlanner($('#calendar-planner'), {save:saveCalendarSlot, openTask:jumpToTask});

const feedbackInbox = createFeedbackInbox({deriveVaultCredentials, getVaultUrl, decryptVault, encryptVault});

function renderMeetingRequests() {
  const pending = state.tasks.filter(task => task.meetingRequest?.decision === 'pending');
  $('#meeting-count').textContent = String(pending.length);
  $('#meeting-empty').hidden = pending.length > 0;
  const rows = $('#meeting-requests');
  rows.replaceChildren();
  const time = new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  for (const task of pending) {
    const request = task.meetingRequest;
    const title = document.createElement('strong');
    title.textContent = request.guest + ' 想约你';
    const details = document.createElement('p');
    const start = new Date(request.start), end = new Date(request.end);
    details.textContent = time.format(start) + ' 至 ' + time.format(end) + '（北京时间）' + (request.note ? ' · '+request.note : '');
    const row = document.createElement('article');
    row.className = 'task-card';
    row.append(title, details);
    for (const [decision, label] of [['approved','同意并加入日历'],['declined','拒绝']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = decision === 'approved' ? 'btn btn-primary' : 'btn btn-ghost';
      button.textContent = label;
      if (decision === 'approved' && start <= new Date()) {
        button.disabled = true;
        button.textContent = '预约时间已过';
      }
      button.onclick = () => decideMeeting(task.id, decision);
      row.append(button);
    }
    rows.append(row);
  }
}

async function decideMeeting(id, decision) {
  const task = state.tasks.find(t => t.id === id);
  const request = task?.meetingRequest;
  if (request?.decision !== 'pending') return;
  const approved = decision === 'approved';
  if (approved && Date.parse(request.start) <= Date.now()) {
    renderAll(); showToast('预约时间已过', 'error'); return;
  }
  const previous = structuredClone(task);
  request.decision = decision;
  task.updatedAt = new Date().toISOString();
  task.lastCheckpoint = approved ? '已同意预约' : '已拒绝预约';
  if (approved) {
    task.status = 'active';
    task.calendarSlots = [{id:request.id,title:task.title,start:request.start,end:request.end,deleted:false}];
  }
  renderAll();
  try {
    await enqueuePush();
    showToast(approved ? '已同意，将由 Mac 写入苹果日历' : '已拒绝预约', 'success');
  } catch (err) {
    if (!err.isConflict) Object.assign(task, previous, {calendarSlots:previous.calendarSlots || []});
    renderAll();
    showToast(err.message, 'error');
  }
}

function renderAll() {
  renderMeetingRequests();
  planner(state.tasks, state.availability);
  renderApiStatus();
  renderKPIs();
  renderFocusBoard();
  renderBriefing();
  renderFilterCountsAndCategories();
  renderTaskList();
  updateSyncMetaText();
}

function renderApiStatus() {
  const dot = $('#api-status-dot');
  const ready = Boolean(state.apiConfig.apiKey);
  if (dot) dot.classList.toggle('is-ready', ready);
  const btn = $('#btn-open-settings');
  if (btn) {
    btn.title = ready
      ? `已配置模型：${state.apiConfig.model}`
      : '尚未配置 API Key，点击前往设置';
  }
}

function renderKPIs() {
  const visible = state.tasks.filter((t) => t.status !== 'archived');
  const active = visible.filter((t) => t.status === 'active');
  const done = visible.filter((t) => t.status === 'done');
  const attentionCount = visible.filter(
    (t) => t.status === 'blocked' || (t.status === 'active' && daysSince(t.updatedAt) >= 3)
  ).length;

  $('#kpi-active').textContent = String(active.length);
  $('#kpi-owner-review').textContent = String(visible.filter((t) => (t.status === 'active' || t.status === 'blocked') && ownerDecision(t)).length);

  const attEl = $('#kpi-attention');
  attEl.textContent = String(attentionCount);
  attEl.classList.toggle('has-warning', attentionCount > 0);

  $('#kpi-done').textContent = String(done.length);
  $('#kpi-total-hint').textContent = `共 ${visible.length} 个任务`;
}

function shanghaiDay(date = new Date()) {
  const fields = new Intl.DateTimeFormat('zh-CN', {
    timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit'
  }).formatToParts(date);
  const byType = Object.fromEntries(fields.map(({type,value}) => [type,value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

function currentReportWeek(day) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0,10);
}

function ownerDecision(task) {
  return /^待本人确认[：:]\s*(.+)/.exec(task.blocker || '')?.[1] || '';
}

function focusTaskType(task) {
  if (/4Y.*日报.*周报/i.test(task.title)) return 'reports';
  if (/^夸克.*(?:备份|巡检|上传)/.test(task.title)) return 'transfer';
  return '';
}

function reportEntries(task) {
  const rows = new Map();
  for (const text of [...(task.logs || []).map((log) => log.note), task.lastCheckpoint || '']) {
    for (const match of text.matchAll(/(?:^|\n)(日报|周报)\s+(\d{4}-\d{2}-\d{2})\s*[：:]\s*(待写|待审|待发|已发|未核验)(?=\s*$|\s*\n)/g)) {
      rows.set(`${match[1]} ${match[2]}`, { kind:match[1], date:match[2], stage:match[3] });
    }
  }
  return [...rows.values()].sort((a,b) => b.date.localeCompare(a.date));
}

function renderReportStageRow(kind, date, entry, historic = false) {
  const steps = ['待写','待审','待发','已发'];
  const label = historic ? kind : kind === '日报' ? '今天日报' : '本周周报';
  const dateText = kind === '周报' ? `${date} 起` : date;
  const stage = entry?.stage || '未核验';
  return `<div class="hub-stage-row">
    <div><strong>${escapeHtml(label)}</strong> <span>${escapeHtml(dateText)}</span>
    ${stage === '未核验' ? '<span class="hub-stage-unknown"> · 未核验</span>' : ''}</div>
    <ol class="hub-stages" aria-label="${escapeHtml('流程状态：'+stage)}">${steps.map((step) => `<li${step === stage ? ' aria-current="step"' : ''}>${step}</li>`).join('')}</ol>
  </div>`;
}

function renderReportCard(task, day = shanghaiDay()) {
  const week = currentReportWeek(day);
  const entries = reportEntries(task);
  const dayEntry = entries.find((e) => e.kind === '日报' && e.date === day);
  const weekEntry = entries.find((e) => e.kind === '周报' && e.date === week);
  const old = entries.filter((e) => e.kind === '日报' ? e.date < day : e.date < week);
  return `<div class="hub-form-status">${renderReportStageRow('日报', day, dayEntry)}${renderReportStageRow('周报', week, weekEntry)}
  ${old.length ? `<details class="hub-history"><summary>查看历史状态（${old.length}）</summary>${old.map((e) => renderReportStageRow(e.kind,e.date,e,true)).join('')}</details>` : ''}
  <p>报送按期记录，不把一次日报发送当作周报或工程事项完成。</p></div>`;
}

function renderTransferCard(task) {
  const values = new Map();
  for (const line of task.lastCheckpoint.split('\n')) {
    const match = /^(核验时间|已打包|上传成功|云端校验)[：:]\s*(.+)$/.exec(line);
    if (match) values.set(match[1],match[2]);
  }
  return `<div class="hub-form-status"><dl class="hub-transfer">${['已打包','上传成功','云端校验'].map((label) =>
    `<div><dt>${label}</dt><dd>${escapeHtml(values.get(label) || '没有分阶段核验记录')}</dd></div>`).join('')}</dl>
    <p>${escapeHtml(values.get('核验时间') ? `核验时间：${values.get('核验时间')}` : '核验时间未登记；不视为实时进度。')}</p></div>`;
}

function waitingForReply(task) {
  const action = task.nextAction || '';
  const explicit = /^(?:等待回复|等待结果|等对方回复|待外部回复)[：:]\s*(.+)$/.exec(action);
  if (explicit) return explicit[1];
  // Recognize the already-submitted application’s existing instruction only.
  // A new actionable instruction (for interview or materials) leaves this group.
  if (/^奇绩创坛.*创业营申请/.test(task.title) && /^留意奇绩的审核、面试或补材料通知/.test(action)) return action;
  return '';
}

function renderFocusBoard() {
  const el = $('#hub-focus');
  if (!el) return;
  const rank = { high:0, medium:1, low:2 };
  const ordered = state.tasks.filter((t) => t.status === 'active' || t.status === 'blocked')
    .sort((a,b) => (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3) || Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const automation = ordered.filter((t) => t.category === '长期自动化');
  const owner = ordered.filter(ownerDecision);
  const blocked = (t) => t.status === 'blocked' || Boolean(t.blocker);
  const blockers = ordered.filter((t) => blocked(t) && !ownerDecision(t));
  const available = ordered.filter((t) => !blocked(t) && t.category !== '公司工作');
  const routine = available.filter((t) => !automation.includes(t) && focusTaskType(t));
  const waiting = available.filter((t) => !automation.includes(t) && !routine.includes(t) && waitingForReply(t));
  const next = available.filter((t) => !automation.includes(t) && !routine.includes(t) && !waiting.includes(t) && t.nextAction);
  const healthyAutomation = automation.filter((t) => !blocked(t));
  const tile = (t, copy, shortTitle) => `<button type="button" class="briefing-focus-card" data-jump-task="${escapeHtml(t.id)}">
      <span class="bf-title">${escapeHtml(shortTitle || t.title)}</span>
      <span class="bf-step">${escapeHtml(copy)}</span>
    </button>`;
  const group = (label, rows, format) => rows.length ? `<section class="hub-focus-group"><h3>${label}</h3><div class="briefing-actions-grid">${rows.map(format).join('')}</div></section>` : '';
  el.innerHTML = group('等你确认', owner, (t) => tile(t,ownerDecision(t)))
    + group('可以推进', next.slice(0,3), (t) => tile(t,t.nextAction))
    + group('卡点与待核验', blockers.filter((t) => t.category !== '公司工作'), (t) => tile(t,t.blocker || '任务已标为卡住，打开查看详情。'))
    + group('等待回复', waiting, (t) => tile(t,waitingForReply(t)))
    + group('长期自动化', healthyAutomation, (t) => tile(t,t.nextAction || '由定时任务跟进。'))
    + group('定期任务', routine, (t) => {
      if (focusTaskType(t) === 'reports') {
        const day = shanghaiDay(), week=currentReportWeek(day), rows=reportEntries(t);
        const daily=rows.find((e) => e.kind === '日报' && e.date === day);
        const weekly=rows.find((e) => e.kind === '周报' && e.date === week);
        return tile(t,`今天日报：${daily?.stage || '未核验'} · 本周周报：${weekly?.stage || '未核验'}`,'4Y 日报 / 周报');
      }
      const stamp = /^核验时间[：:]\s*(.+)/m.exec(t.lastCheckpoint)?.[1];
      return tile(t, stamp ? `核验时间：${stamp}` : '分别查看打包、上传回执和云端校验。','夸克备份');
    }) || '<p class="briefing-empty">目前没有待推进事项。</p>';
}

function renderBriefing() {
  const b = state.briefing;
  const titleEl = $('#briefing-title');
  const timeEl = $('#briefing-time');
  const contentEl = $('#briefing-content');

  if (!b) {
    titleEl.textContent = '忘记上次停在哪？让 AI 帮你一眼接上上下文';
    timeEl.textContent = '';
    contentEl.className = 'briefing-empty';
    contentEl.textContent = '还没有生成续做简报。点击右上角「生成 / 刷新简报」，AI 会结合进度、停滞天数与卡点给出今日最值得先动手的 1–3 个微动作。';
    return;
  }

  const generatedAt = Date.parse(b.generatedAt);
  const stale = !Number.isFinite(generatedAt) || daysSince(b.generatedAt) >= 1
    || state.tasks.some((t) => Date.parse(t.updatedAt) > generatedAt);
  if (stale) {
    titleEl.textContent = '旧简报已过期';
    timeEl.textContent = Number.isFinite(generatedAt) ? `生成于 ${formatShortDateTime(b.generatedAt)}` : '';
    contentEl.className = 'briefing-empty';
    contentEl.textContent = '上方的最新任务无需刷新简报。需要 AI 综合建议时，可重新生成。';
    return;
  }
  const openIds = new Set(state.tasks.filter(isOpenTask).map((task) => task.id));
  const savedActions = Array.isArray(b.topActions) ? b.topActions : [];
  const savedBlockers = Array.isArray(b.blockers) ? b.blockers : [];
  const actions = savedActions.filter((item) => openIds.has(item?.taskId));
  const blockers = savedBlockers.filter((item) => openIds.has(item?.taskId));
  const hasOutdatedItems = actions.length !== savedActions.length || blockers.length !== savedBlockers.length;
  titleEl.textContent = hasOutdatedItems ? '任务状态已变更，可刷新简报' : b.headline || '当前断点续做简报';
  timeEl.textContent = b.generatedAt ? `更新于 ${formatRelativeTime(b.generatedAt)}` : '';

  const parts = [];
  if (actions.length > 0) {
    parts.push('<div class="briefing-actions-grid">');
    for (const act of actions) {
      parts.push(`
        <button type="button" class="briefing-focus-card" data-jump-task="${escapeHtml(act.taskId)}">
          <div class="bf-head">
            <span class="bf-title">${escapeHtml(act.taskTitle)}</span>
            <span class="bf-mins tabular">约 ${escapeHtml(act.estimatedMinutes || 15)} 分钟</span>
          </div>
          <div class="bf-step"><strong>下一步：</strong>${escapeHtml(act.nextMicroStep)}</div>
          ${act.reason ? `<div class="bf-reason">${escapeHtml(act.reason)}</div>` : ''}
        </button>
      `);
    }
    parts.push('</div>');
  } else {
    parts.push('<div class="briefing-empty">当前简报没有待推进事项。</div>');
  }

  if (blockers.length > 0) {
    parts.push('<div class="briefing-blockers">');
    for (const blk of blockers) {
      parts.push(`
        <div class="briefing-blocker-item">
          <div>
            <strong>卡点 · ${escapeHtml(blk.taskTitle)}：</strong>
            ${escapeHtml(blk.issue)}${blk.suggestion ? ` → 建议：${escapeHtml(blk.suggestion)}` : ''}
          </div>
          <button type="button" data-jump-task="${escapeHtml(blk.taskId)}">定位任务 ↗</button>
        </div>
      `);
    }
    parts.push('</div>');
  }

  contentEl.className = '';
  contentEl.innerHTML = parts.join('');
}

function renderFilterCountsAndCategories() {
  const visible = state.tasks.filter((t) => t.status !== 'archived');
  const counts = {
    all: visible.length,
    active: visible.filter((t) => t.status === 'active').length,
    blocked: visible.filter((t) => t.status === 'blocked').length,
    paused: visible.filter((t) => t.status === 'paused').length,
    done: visible.filter((t) => t.status === 'done').length,
    cancelled: visible.filter((t) => t.status === 'cancelled').length,
  };

  for (const [key, val] of Object.entries(counts)) {
    const span = document.querySelector(`[data-count="${key}"]`);
    if (span) span.textContent = String(val);
  }

  for (const btn of $$('.tab-btn')) {
    const active = btn.dataset.status === state.filterStatus;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  }

  const categories = [...new Set(visible.map((t) => t.category || '默认'))];
  if (state.filterCategory !== 'all' && !categories.includes(state.filterCategory)) {
    state.filterCategory = 'all';
  }

  const pillsEl = $('#category-pills');
  if (categories.length <= 1) {
    pillsEl.innerHTML = '';
    return;
  }

  const html = [
    `<button type="button" class="pill-btn ${state.filterCategory === 'all' ? 'is-active' : ''}" data-category="all">全部分类</button>`,
    ...categories.map(
      (cat) =>
        `<button type="button" class="pill-btn ${state.filterCategory === cat ? 'is-active' : ''}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
    ),
  ];
  pillsEl.innerHTML = html.join('');
}

function getFilteredTasks() {
  const q = state.search.trim().toLowerCase();
  const statusWeight = { blocked: 0, active: 1, paused: 2, done: 3, cancelled: 4 };
  const prioWeight = { high: 0, medium: 1, low: 2 };

  return state.tasks
    .filter((t) => t.status !== 'archived')
    .filter((t) => state.filterStatus === 'all' || t.status === state.filterStatus)
    .filter((t) => state.filterCategory === 'all' || (t.category || '默认') === state.filterCategory)
    .filter((t) => {
      if (!q) return true;
      const hay = [
        t.title,
        t.category,
        t.lastCheckpoint,
        t.nextAction,
        t.blocker,
        ...t.steps.map((s) => s.title),
      ].join(' ').toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => {
      const sw = (statusWeight[a.status] ?? 9) - (statusWeight[b.status] ?? 9);
      if (sw !== 0) return sw;
      // In the completed tab, recent activity matters more than past priority.
      if (state.filterStatus === 'done') return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
      const pw = (prioWeight[a.priority] ?? 9) - (prioWeight[b.priority] ?? 9);
      if (pw !== 0) return pw;
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    });
}

function renderTaskList() {
  const listEl = $('#task-list');
  const tasks = getFilteredTasks();

  if (tasks.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <h3>当前筛选下没有任务</h3>
        <p>可以用「碎碎念更新」说出新任务，或点「+ 手动新建」。</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = tasks
    .map((task) => {
      const pct = computeProgress(task);
      const totalSteps = task.steps.length;
      const doneSteps = task.steps.filter((s) => s.done).length;
      const ratioText = task.progressMode === 'manual'
        ? `手动 · ${pct}%`
        : totalSteps > 0
          ? `${doneSteps}/${totalSteps} · ${pct}%`
          : `${pct}%`;

      const fillClass = `is-${escapeHtml(task.status)}`;
      const type = focusTaskType(task);
      const checkpoint = type === 'reports' ? task.lastCheckpoint.split('\n').filter((line) => !/^(日报|周报) \d{4}-\d{2}-\d{2}[：:]/.test(line)).join('\n') : task.lastCheckpoint;
      const specialized = type === 'reports' ? renderReportCard(task) : type === 'transfer' ? renderTransferCard(task) : '';

      const staleDays = daysSince(task.updatedAt);
      const isStale = task.status === 'active' && staleDays >= 3;
      const isExpanded = state.expandedTaskIds.has(task.id);

      const stepsHtml = isExpanded
        ? `
          <div class="inline-steps">
            ${totalSteps === 0
              ? '<div class="hint-text">还没有子步骤，可以点「编辑详情」添加。</div>'
              : task.steps
                  .map(
                    (step) => `
                  <label class="inline-step-item ${step.done ? 'is-done' : ''}">
                    <input type="checkbox" data-toggle-step="${escapeHtml(step.id)}" data-task-id="${escapeHtml(task.id)}" ${step.done ? 'checked' : ''}>
                    <span class="inline-step-text">${escapeHtml(step.title)}</span>
                  </label>
                `
                  )
                  .join('')}
          </div>
        `
        : '';

      return `
        <article class="task-card ${task.status === 'done' ? 'is-done-card' : ''}" data-task-card="${escapeHtml(task.id)}">
          <div class="task-card-header">
            <div class="task-title-block">
              <span class="prio-dot prio-${escapeHtml(task.priority)}" title="优先级：${escapeHtml(PRIORITY_LABELS[task.priority] || '')}"></span>
              <h3 class="task-title">${escapeHtml(task.title)}</h3>
              <span class="badge badge-cat">${escapeHtml(task.category || '默认')}</span>
              <span class="badge badge-status-${escapeHtml(task.status)}">${escapeHtml(STATUS_LABELS[task.status] || task.status)}</span>
              ${isStale ? `<span class="badge badge-stale tabular">停滞 ${staleDays} 天</span>` : ''}
            </div>
            <div class="task-meta-right">
              <span class="updated-time tabular" title="最近更新时间">更新于 ${escapeHtml(formatRelativeTime(task.updatedAt))}</span>
            </div>
          </div>

          ${specialized || (totalSteps || task.progressMode === 'manual' ? `<div class="task-progress-row">
            <div class="progress-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(task.title)} 进度">
              <div class="progress-fill ${fillClass}" style="width: ${pct}%"></div>
            </div>
            <span class="task-progress-label tabular">${escapeHtml(ratioText)}</span>
          </div>` : '')}

          <div class="checkpoint-box">
            ${type !== 'transfer' && checkpoint ? `<div class="cp-line">
              <span class="cp-tag">上次停在</span>
              <span class="cp-text">${escapeHtml(checkpoint)}</span>
            </div>` : ''}
            <div class="cp-line">
              <span class="cp-tag cp-tag-next">下一步</span>
              <span class="cp-text ${task.nextAction ? '' : 'cp-empty'}">${escapeHtml(task.nextAction || '未设定下一步最小动作')}</span>
            </div>
            ${task.blocker && task.status !== 'cancelled' ? `
              <div class="cp-line">
                <span class="cp-tag cp-tag-blocker">当前卡点</span>
                <span class="cp-text">${escapeHtml(task.blocker)}</span>
              </div>
            ` : ''}
          </div>

          <div class="task-card-footer">
            <div class="task-card-actions">
              ${isOpenTask(task) ? `<button type="button" class="btn btn-secondary btn-xs" draggable="true" data-schedule-task="${escapeHtml(task.id)}">安排时间</button>` : ''}
              <button type="button" class="btn btn-ghost btn-xs" data-expand-task="${escapeHtml(task.id)}">
                ${isExpanded ? '收起步骤 ▲' : `展开步骤 (${doneSteps}/${totalSteps}) ▼`}
              </button>
              <button type="button" class="btn btn-secondary btn-xs" data-ai-update-task="${escapeHtml(task.id)}">
                ✦ 碎碎念更新
              </button>
              <button type="button" class="btn btn-ghost btn-xs" data-edit-task="${escapeHtml(task.id)}">
                编辑详情
              </button>
            </div>
            ${isOpenTask(task)
              ? `<button type="button" class="btn btn-ghost btn-xs" data-complete-task="${escapeHtml(task.id)}">✓ 标记完成</button>`
              : `<button type="button" class="btn btn-ghost btn-xs" data-reopen-task="${escapeHtml(task.id)}">↺ 恢复进行</button>`}
          </div>

          ${stepsHtml}
        </article>
      `;
    })
    .join('');
}

/* =========================================================
   Task CRUD & Cloud Persistence
   ========================================================= */
async function toggleInlineStep(taskId, stepId, done) {
  const idx = state.tasks.findIndex((t) => t.id === taskId);
  if (idx === -1) return;

  const snapshot = structuredClone(state.tasks);
  const task = state.tasks[idx];
  const now = new Date().toISOString();
  const changedStep = task.steps.find((s) => s.id === stepId);

  task.steps = task.steps.map((s) => (s.id === stepId ? { ...s, done } : s));
  const allDone = task.steps.length > 0 && task.steps.every((s) => s.done);
  const firstPending = task.steps.find((s) => !s.done);

  if (done && changedStep) {
    task.lastCheckpoint = `已完成「${changedStep.title}」`;
    if (firstPending) {
      task.nextAction = firstPending.title;
    } else if (allDone) {
      task.nextAction = '所有子步骤已完成，可检查收尾并标记任务完成';
    }
  }
  task.logs = [...task.logs, normalizeLog({
    note: `${done ? '完成步骤' : '取消完成'}：${changedStep?.title || ''}`,
    source: 'manual',
    at: now,
  })].filter(Boolean).slice(-50);
  task.updatedAt = now;

  renderAll();
  try {
    await enqueuePush();
  } catch (err) {
    if (!err.isConflict) {
      state.tasks = snapshot;
      setSaveBadge('同步失败');
      renderAll();
    }
    showToast(err.message, 'error');
  }
}

async function quickSetStatus(taskId, newStatus) {
  const idx = state.tasks.findIndex((t) => t.id === taskId);
  if (idx === -1) return;

  const snapshot = structuredClone(state.tasks);
  const now = new Date().toISOString();
  const task = state.tasks[idx];
  task.status = newStatus;
  task.updatedAt = now;
  task.logs = [...task.logs, normalizeLog({
    note: newStatus === 'done' ? '标记任务为已完成' : '恢复任务为进行中',
    source: 'manual',
    at: now,
  })].filter(Boolean).slice(-50);

  renderAll();
  try {
    await enqueuePush();
    showToast(newStatus === 'done' ? '任务已标记完成并同步' : '任务已恢复进行并同步', 'success');
  } catch (err) {
    if (!err.isConflict) {
      state.tasks = snapshot;
      setSaveBadge('同步失败');
      renderAll();
    }
    showToast(err.message, 'error');
  }
}

function jumpToTask(taskId) {
  const exists = state.tasks.find((t) => t.id === taskId);
  if (!exists) return;
  if (state.filterStatus !== 'all' && state.filterStatus !== exists.status) state.filterStatus = 'all';
  if (state.filterCategory !== 'all' && state.filterCategory !== exists.category) state.filterCategory = 'all';
  state.search = '';
  $('#search-input').value = '';
  state.expandedTaskIds.add(taskId);
  renderAll();

  const card = document.querySelector(`[data-task-card="${CSS.escape(taskId)}"]`);
  if (card) {
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.add('is-highlighted');
    setTimeout(() => card.classList.remove('is-highlighted'), 1800);
  }
}

/* =========================================================
   Dialog 1: Create / Edit Task
   ========================================================= */
function renderStepEditorList(containerEl, stepsArr, onMutate) {
  if (stepsArr.length === 0) {
    containerEl.innerHTML = '<div class="hint-text">暂无步骤，在下方输入添加。</div>';
    return;
  }
  containerEl.innerHTML = stepsArr
    .map(
      (s, idx) => `
      <div class="step-edit-row" data-step-idx="${idx}">
        <input type="checkbox" data-step-check="${idx}" ${s.done ? 'checked' : ''} aria-label="标记步骤完成">
        <input type="text" data-step-title="${idx}" value="${escapeHtml(s.title)}" aria-label="步骤内容">
        <div class="step-edit-actions">
          <button type="button" class="step-mini-btn" data-step-up="${idx}" title="上移" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="step-mini-btn" data-step-down="${idx}" title="下移" ${idx === stepsArr.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="step-mini-btn is-del" data-step-del="${idx}" title="删除步骤">✕</button>
        </div>
      </div>
    `
    )
    .join('');

  containerEl.oninput = (e) => {
    const idxAttr = e.target.dataset.stepTitle;
    if (idxAttr !== undefined) stepsArr[Number(idxAttr)].title = e.target.value;
  };
  containerEl.onchange = (e) => {
    const idxAttr = e.target.dataset.stepCheck;
    if (idxAttr !== undefined) stepsArr[Number(idxAttr)].done = e.target.checked;
  };
  containerEl.onclick = (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.stepUp !== undefined) {
      const i = Number(btn.dataset.stepUp);
      if (i > 0) {
        [stepsArr[i - 1], stepsArr[i]] = [stepsArr[i], stepsArr[i - 1]];
        onMutate();
      }
    } else if (btn.dataset.stepDown !== undefined) {
      const i = Number(btn.dataset.stepDown);
      if (i < stepsArr.length - 1) {
        [stepsArr[i], stepsArr[i + 1]] = [stepsArr[i + 1], stepsArr[i]];
        onMutate();
      }
    } else if (btn.dataset.stepDel !== undefined) {
      stepsArr.splice(Number(btn.dataset.stepDel), 1);
      onMutate();
    }
  };
}

function updateRangeProgressFallback(rangeEl) {
  if (!CSS.supports('accent-color', 'auto')) {
    rangeEl.style.setProperty('--progress', `${rangeEl.value}%`);
  }
}

function openTaskDialog(taskId = null) {
  const dlg = $('#dialog-task');
  const isEdit = Boolean(taskId);
  const task = isEdit ? state.tasks.find((t) => t.id === taskId) : null;

  $('#dialog-task-title').textContent = isEdit ? '编辑任务详情' : '手动新建任务';
  $('#task-id').value = task?.id || '';
  $('#task-title').value = task?.title || '';
  $('#task-category').value = task?.category || '';
  $('#task-priority').value = task?.priority || 'medium';
  $('#task-status').value = task?.status || 'active';
  $('#task-checkpoint').value = task?.lastCheckpoint || '';
  $('#task-next-action').value = task?.nextAction || '';
  $('#task-blocker').value = task?.blocker || '';
  $('#task-append-log').value = '';

  const mode = task?.progressMode || 'auto';
  for (const r of $$('input[name="progressMode"]')) r.checked = r.value === mode;

  const manualVal = task?.manualProgress ?? computeProgress(task || { steps: [] });
  const rangeEl = $('#task-manual-progress');
  rangeEl.value = String(manualVal);
  $('#manual-progress-val').textContent = `${manualVal}%`;
  updateRangeProgressFallback(rangeEl);
  $('#manual-progress-row').hidden = mode !== 'manual';

  state.editingSteps = task ? task.steps.map((s) => ({ ...s })) : [];
  const rerenderSteps = () => renderStepEditorList($('#task-steps-editor'), state.editingSteps, rerenderSteps);
  rerenderSteps();

  const logsSection = $('#task-logs-section');
  const logsList = $('#task-logs-list');
  if (task && task.logs && task.logs.length > 0) {
    logsSection.hidden = false;
    logsList.innerHTML = [...task.logs]
      .reverse()
      .map((lg) => `<li><span class="log-time tabular">${escapeHtml(formatShortDateTime(lg.at))}</span><span>${escapeHtml(lg.note)}</span></li>`)
      .join('');
  } else {
    logsSection.hidden = true;
    logsList.innerHTML = '';
  }

  $('#btn-delete-task').hidden = !isEdit;
  dlg.showModal();
}

async function handleTaskFormSubmit(e) {
  e.preventDefault();
  const id = $('#task-id').value.trim();
  const title = $('#task-title').value.trim();
  if (!title) {
    showToast('请填写任务标题', 'error');
    return;
  }

  const snapshot = structuredClone(state.tasks);
  const now = new Date().toISOString();
  const mode = $('input[name="progressMode"]:checked')?.value || 'auto';
  const logNote = $('#task-append-log').value.trim();
  const cleanSteps = state.editingSteps.filter((s) => s.title.trim()).map(normalizeStep).filter(Boolean);

  if (id) {
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const prev = state.tasks[idx];
    const nextLogs = [...prev.logs];
    if (logNote) nextLogs.push(normalizeLog({ note: logNote, source: 'manual', at: now }));
    state.tasks[idx] = normalizeTask({
      ...prev,
      title,
      category: $('#task-category').value.trim() || '默认',
      priority: $('#task-priority').value,
      status: $('#task-status').value,
      lastCheckpoint: $('#task-checkpoint').value.trim(),
      nextAction: $('#task-next-action').value.trim(),
      blocker: $('#task-blocker').value.trim(),
      progressMode: mode,
      manualProgress: Number($('#task-manual-progress').value) || 0,
      steps: cleanSteps,
      logs: nextLogs,
      updatedAt: now,
    });
  } else {
    const created = normalizeTask({
      id: makeId('tsk'),
      title,
      category: $('#task-category').value.trim() || '默认',
      priority: $('#task-priority').value,
      status: $('#task-status').value,
      lastCheckpoint: $('#task-checkpoint').value.trim(),
      nextAction: $('#task-next-action').value.trim(),
      blocker: $('#task-blocker').value.trim(),
      progressMode: mode,
      manualProgress: Number($('#task-manual-progress').value) || 0,
      steps: cleanSteps,
      logs: [{ id: makeId('log'), at: now, note: logNote || '手动创建任务', source: 'manual' }],
      createdAt: now,
      updatedAt: now,
    });
    state.tasks.unshift(created);
    state.expandedTaskIds.add(created.id);
  }

  renderAll();
  try {
    await enqueuePush();
    $('#dialog-task').close('saved');
    showToast(id ? '任务已保存并同步' : '新任务已创建并同步', 'success');
  } catch (err) {
    if (!err.isConflict) {
      state.tasks = snapshot;
      setSaveBadge('同步失败');
      renderAll();
    }
    showToast(err.message, 'error');
  }
}

async function handleDeleteCurrentTask() {
  const id = $('#task-id').value.trim();
  if (!id) return;
  const task = state.tasks.find((t) => t.id === id);
  const ok = await askConfirm('确认删除这个任务？', `「${task?.title || '该任务'}」将从云端加密库永久移除，无法撤销。`);
  if (!ok) return;

  const snapshot = structuredClone(state.tasks);
  if (task.calendarSlots?.length) {
    task.status = 'archived';
    task.calendarDeletePending = true;
    task.calendarSlots.forEach(s => { s.deleted = true; });
  } else {
    state.tasks = state.tasks.filter((t) => t.id !== id);
  }
  state.expandedTaskIds.delete(id);
  renderAll();

  try {
    await enqueuePush();
    $('#dialog-task').close('deleted');
    showToast('任务已删除并同步', 'success');
  } catch (err) {
    if (!err.isConflict) {
      state.tasks = snapshot;
      setSaveBadge('同步失败');
      renderAll();
    }
    showToast(err.message, 'error');
  }
}

/* =========================================================
   Dialog 2: AI Breakdown (Direct Browser OpenAI Call)
   ========================================================= */
function openBreakdownDialog() {
  $('#breakdown-goal').value = '';
  $('#breakdown-context').value = '';
  $('#breakdown-category').value = '';
  $('#breakdown-status').textContent = '';
  $('#breakdown-status').className = 'hint-text';
  $('#breakdown-preview').hidden = true;
  $('#btn-save-breakdown').disabled = true;
  state.breakdownSteps = [];
  state.breakdownReady = false;
  $('#dialog-ai-breakdown').showModal();
}

async function runBreakdown() {
  const goal = $('#breakdown-goal').value.trim();
  if (!goal) {
    showToast('先写一句你想拆解的目标吧', 'error');
    return;
  }

  const btn = $('#btn-run-breakdown');
  const statusEl = $('#breakdown-status');
  btn.disabled = true;
  statusEl.className = 'hint-text';
  statusEl.textContent = 'AI 正在拆解步骤...';

  const context = $('#breakdown-context').value.trim();
  const category = $('#breakdown-category').value.trim();
  const systemPrompt = [
    '你是个人任务中控台的规划助手，擅长把模糊目标拆成可执行的小步骤，并明确“当前断点”与“下一步最小动作”。',
    '必须只输出一个合法 JSON 对象，不要包含任何 Markdown 代码块以外的解释。',
    'JSON 字段要求：',
    '{',
    '  "title": "简明扼要的任务标题（中文，不超过24字）",',
    '  "category": "简短分类标签（如 工作 / 个人项目 / 学习 / 生活）",',
    '  "priority": "high | medium | low",',
    '  "lastCheckpoint": "如果用户已经做了一部分，总结做到哪一步；如果尚未开始，写：尚未开始，待启动第一步",',
    '  "nextAction": "现在就可以立刻动手的下一步最小具体动作（15-30分钟内可完成）",',
    '  "steps": [ { "title": "具体可勾选的步骤描述" } ]',
    '}',
  ].join('\n');

  const userParts = [`任务目标：${goal}`];
  if (category) userParts.push(`期望分类：${category}`);
  if (context) userParts.push(`当前已做进展或补充背景：${context}`);

  try {
    const result = await callOpenAIChat({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userParts.join('\n') },
      ],
      jsonMode: true,
      maxTokens: 1200,
      temperature: 0.3,
    });
    const parsed = extractJsonObject(result.content);
    const rawSteps = Array.isArray(parsed?.steps) ? parsed.steps : [];
    const steps = rawSteps
      .map((s) => (typeof s === 'string' ? { title: s.trim(), done: false } : { title: String(s?.title ?? '').trim(), done: false }))
      .filter((s) => s.title)
      .slice(0, 10);
    if (steps.length === 0) throw new Error('AI 未生成有效步骤，请补充背景后重试');

    $('#bp-title').value = String(parsed?.title ?? goal).trim().slice(0, 60) || goal.slice(0, 60);
    $('#bp-category').value = String(parsed?.category ?? (category || '默认')).trim() || '默认';
    $('#bp-priority').value = VALID_PRIORITIES.has(parsed?.priority) ? parsed.priority : 'medium';
    $('#bp-checkpoint').value = String(parsed?.lastCheckpoint ?? '尚未开始，已拆解执行清单').trim();
    $('#bp-next').value = String(parsed?.nextAction ?? steps[0].title).trim();
    state.breakdownSteps = steps;
    state.breakdownReady = true;

    const rerender = () => renderStepEditorList($('#bp-steps-list'), state.breakdownSteps, rerender);
    rerender();

    $('#breakdown-preview').hidden = false;
    $('#btn-save-breakdown').disabled = false;
    statusEl.className = 'hint-text is-ok';
    statusEl.textContent = `已生成 ${steps.length} 个步骤（模型：${result.model}）`;
  } catch (err) {
    statusEl.className = 'hint-text is-error';
    statusEl.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

async function saveBreakdownTask() {
  if (!state.breakdownReady) return;
  const title = $('#bp-title').value.trim();
  if (!title) {
    showToast('任务标题不能为空', 'error');
    return;
  }
  const steps = state.breakdownSteps.filter((s) => s.title.trim()).map(normalizeStep).filter(Boolean);
  const btn = $('#btn-save-breakdown');
  btn.disabled = true;

  const snapshot = structuredClone(state.tasks);
  const now = new Date().toISOString();
  const created = normalizeTask({
    id: makeId('tsk'),
    title,
    category: $('#bp-category').value.trim() || '默认',
    priority: $('#bp-priority').value,
    status: 'active',
    lastCheckpoint: $('#bp-checkpoint').value.trim(),
    nextAction: $('#bp-next').value.trim(),
    steps,
    logs: [{ id: makeId('log'), at: now, note: `通过 AI 拆解创建，共 ${steps.length} 个子步骤`, source: 'ai' }],
    createdAt: now,
    updatedAt: now,
  });

  state.tasks.unshift(created);
  state.expandedTaskIds.add(created.id);
  renderAll();

  try {
    await enqueuePush();
    $('#dialog-ai-breakdown').close('saved');
    showToast('拆解任务已同步到云端', 'success');
  } catch (err) {
    if (!err.isConflict) {
      state.tasks = snapshot;
      setSaveBadge('同步失败');
      renderAll();
    }
    showToast(err.message, 'error');
    btn.disabled = false;
  }
}

/* =========================================================
   Dialog 3: AI Casual Progress Update
   ========================================================= */
const NEW_NOTE_TASK = '__new__';

function resetUpdatePreview() {
  state.updateRequest++;
  state.updatePreviewRev = null;
  state.pendingUpdateChanges = [];
  $('#btn-run-update').disabled = false;
  $('#btn-apply-update').disabled = true;
  $('#update-preview').hidden = true;
  $('#update-changes-list').innerHTML = '';
  $('#update-status').textContent = '';
  $('#update-status').className = 'hint-text';
}

function openUpdateDialog(preselectTaskId = '') {
  if (state.applyingUpdate) return;
  const sel = $('#update-target-task');
  const candidates = state.tasks.filter((t) => t.status !== 'archived');
  sel.innerHTML = [
    '<option value="">自动识别（新建或更新）</option>',
    `<option value="${NEW_NOTE_TASK}">仅新建任务</option>`,
    ...candidates.map(
      (t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.title)}（${escapeHtml(STATUS_LABELS[t.status] || t.status)}）</option>`
    ),
  ].join('');
  sel.value = preselectTaskId || '';

  $('#update-note').value = '';
  resetUpdatePreview();
  $('#dialog-ai-update').showModal();
}

// Handle a standalone cancellation when the note names one whole task.
function matchCancellation(note, candidates) {
  const match = note.trim().match(/^(.+?)(?:不干了|不做了|不参加了|不再参加了|取消了)[。！!]?$/u);
  if (!match) return null;
  const subject = match[1].trim();
  if (!subject || /[，,。；;？?\n]/u.test(subject)) return null;
  const matches = candidates.filter((task) => {
    const title = task.title.trim();
    const shortTitle = title.split(/[（(]/u, 1)[0].trim();
    return title === subject || shortTitle === subject;
  });
  return matches.length === 1 ? matches[0] : null;
}

function validNoteStatus(status) {
  return status === 'keep' || (VALID_STATUSES.has(status) && status !== 'archived');
}

function updateCanApply() {
  const chosen = state.pendingUpdateChanges.filter((ch) => ch.selected);
  return chosen.length > 0 && chosen.every((ch) => validNoteStatus(ch.status));
}

async function runAiProgressUpdate() {
  if (state.applyingUpdate) return;
  resetUpdatePreview();
  const request = state.updateRequest;
  const baseRev = state.rev;
  const note = $('#update-note').value.trim();
  if (!note) {
    showToast('先写一段进度碎碎念吧', 'error');
    return;
  }

  const targetTaskId = $('#update-target-task').value || '';
  const allowCreate = !targetTaskId || targetTaskId === NEW_NOTE_TASK;
  const candidateTasks = state.tasks.filter((t) => t.status !== 'archived' && (!targetTaskId || t.id === targetTaskId));
  if (!allowCreate && !candidateTasks.length) {
    showToast('指定的任务已不可用，请重新选择', 'error');
    return;
  }

  const btn = $('#btn-run-update');
  const statusEl = $('#update-status');
  btn.disabled = true;
  statusEl.className = 'hint-text';
  statusEl.textContent = 'AI 正在对照任务清单解析变更...';

  const compactTasks = candidateTasks.map((t) => ({
    id: t.id,
    title: t.title,
    category: t.category,
    status: t.status,
    lastCheckpoint: t.lastCheckpoint,
    nextAction: t.nextAction,
    blocker: t.blocker,
    steps: t.steps.map((s) => ({ id: s.id, title: s.title, done: s.done })),
  }));

  const systemPrompt = [
    '根据用户这段碎碎念，把明确要新建的事项和已有任务的进度更新整理成待确认的建议。',
    targetTaskId === NEW_NOTE_TASK ? '用户选择了仅新建任务。把清楚描述的待办整理为 newTasks，changes 留空。'
      : allowCreate ? '自动识别模式：一句话可同时更新旧任务和新增独立待办。优先匹配已有任务，相关子步骤归入原任务。'
        : '用户指定了一个目标任务，只能更新该任务，newTasks 留空。',
    '对闲聊、含糊的指代或无法定位的旧任务更新返回空建议。新任务必须有具体目标和清楚的待办意图，不要把未匹配的进度更新猜成新任务。',
    'changes 每个任务仅一项。只使用列表中的 taskId 和步骤 ID。明确完成或重做的步骤分别放入 completedStepIds 和 uncompletedStepIds。额外的待办步骤写入 newSteps。',
    '已取消、放弃或确定不再做的任务设 cancelled；仍想做但遇到阻碍用 blocked 并写 blocker；暂缓再做用 paused；全部完成用 done；恢复用 active。决定取消整项任务要区别于取消其中一个步骤。已结束的任务只有在用户明确提到时才更新。',
    '每条 changes 必须给 status：active、blocked、paused、done、cancelled 或 keep（保持当前状态）。以本次原话为准。例如「读书会不干了」表示取消整项；「这周先搁一搁」表示暂停；「想去但报不上名」表示遇阻；「海报不做了，活动照常」只变更子步骤。',
    '仅提供有根据的 lastCheckpoint、nextAction、blocker。恢复、完成或取消可将原卡点清空。newTasks 中 title 必填，steps 是待做步骤标题的字符串数组，不生成任何 ID。',
    '只输出一个 JSON 对象：{"summary":"...","changes":[{"taskId":"...","status":"keep","completedStepIds":[],"uncompletedStepIds":[],"newSteps":[],"logNote":"..."}],"newTasks":[{"title":"...","category":"...","priority":"medium","status":"active","steps":[],"nextAction":"..."}]}',
  ].join('\n');

  try {
    const taskMap = new Map(candidateTasks.map((t) => [t.id, t]));
    const cancellation = matchCancellation(note, candidateTasks);
    let parsed;
    if (cancellation) {
      parsed = { changes: [{ taskId: cancellation.id, status: 'cancelled' }] };
    } else {
      const messages = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `当前任务列表：\n${JSON.stringify(compactTasks)}\n用户最新进度描述：\n${note}` },
      ];
      const query = () => callOpenAIChat({ messages, jsonMode: true, maxTokens: 2800, temperature: 0.2 });
      const result = await query();
      if (request !== state.updateRequest) return;
      parsed = extractJsonObject(result.content);
      if (Array.isArray(parsed?.changes) && parsed.changes.some((ch) => taskMap.has(ch?.taskId) && !validNoteStatus(ch.status))) {
        messages.push({ role: 'assistant', content: result.content }, {
          role: 'user', content: '上次有更新缺少有效 status。请按原始输入重新返回完整建议，每条更新必须填写 status 或 keep。',
        });
        try {
          parsed = extractJsonObject((await query()).content);
        } catch {
          // Keep the first proposals available for manual status selection.
        }
      }
    }
    if (request !== state.updateRequest) return;
    if (state.rev !== baseRev) throw new Error('任务清单已有更新，请重新解析这段碎碎念。');
    const rawChanges = Array.isArray(parsed?.changes) ? parsed.changes : [];
    const textOrBlank = (v) => typeof v === 'string' ? v.trim() : '';
    const titleKey = (title) => title.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
    const uniqueSteps = (input, existing = []) => {
      const seen = new Set(existing.map(titleKey));
      return (Array.isArray(input) ? input : []).map(textOrBlank).filter((s) => {
        if (!s || seen.has(titleKey(s))) return false;
        seen.add(titleKey(s));
        return true;
      });
    };

    const validatedChanges = [];
    for (const ch of rawChanges) {
      const realTask = taskMap.get(ch?.taskId);
      if (!realTask) continue;
      taskMap.delete(realTask.id);
      const stepIdSet = new Set(realTask.steps.map((s) => s.id));
      const completedStepIds = Array.isArray(ch.completedStepIds)
        ? [...new Set(ch.completedStepIds.filter((id) => stepIdSet.has(id)))]
        : [];
      const uncompletedStepIds = Array.isArray(ch.uncompletedStepIds)
        ? [...new Set(ch.uncompletedStepIds.filter((id) => stepIdSet.has(id) && !completedStepIds.includes(id)))]
        : [];
      const newSteps = uniqueSteps(ch.newSteps, realTask.steps.map((s) => s.title));
      const status = validNoteStatus(ch.status) ? ch.status : '';

      validatedChanges.push({
        kind: 'update',
        taskId: realTask.id,
        taskTitle: realTask.title,
        completedStepIds,
        uncompletedStepIds,
        newSteps,
        status,
        lastCheckpoint: String(ch.lastCheckpoint ?? realTask.lastCheckpoint).trim(),
        nextAction: String(ch.nextAction ?? realTask.nextAction).trim(),
        blocker: typeof ch.blocker === 'string' ? ch.blocker.trim() : realTask.blocker,
        logNote: note.slice(0, 200),
        selected: true,
      });
    }

    const seenTitles = new Set(state.tasks.filter((t) => t.status !== 'archived').map((t) => titleKey(t.title)));
    let duplicates = 0;
    for (const draft of allowCreate && Array.isArray(parsed?.newTasks) ? parsed.newTasks : []) {
      const title = textOrBlank(draft?.title);
      if (!title || draft.taskId || draft.id) continue;
      const key = titleKey(title);
      if (seenTitles.has(key)) {
        duplicates++;
        continue;
      }
      seenTitles.add(key);
      validatedChanges.push({
        kind: 'create',
        taskTitle: title,
        category: textOrBlank(draft.category) || '默认',
        priority: VALID_PRIORITIES.has(draft.priority) ? draft.priority : 'medium',
        status: VALID_STATUSES.has(draft.status) && draft.status !== 'archived' ? draft.status : 'active',
        lastCheckpoint: textOrBlank(draft.lastCheckpoint),
        nextAction: textOrBlank(draft.nextAction),
        blocker: draft.status === 'cancelled' ? '' : textOrBlank(draft.blocker),
        completedStepIds: [],
        uncompletedStepIds: [],
        newSteps: uniqueSteps(draft.steps),
        logNote: note.slice(0, 200),
        selected: true,
      });
    }
    state.updatePreviewRev = baseRev;
    state.pendingUpdateChanges = validatedChanges;
    $('#update-summary-text').textContent = '核对任务变更';
    const listEl = $('#update-changes-list');

    if (validatedChanges.length === 0) {
      listEl.innerHTML = '<div class="hint-text">没有可应用的建议。可以补充任务名称和具体要做的事，再次解析。</div>';
      $('#btn-apply-update').disabled = true;
    } else {
      listEl.innerHTML = validatedChanges
        .map((ch, idx) => {
          const task = state.tasks.find((t) => t.id === ch.taskId);
          const stepTitleById = (sid) => task?.steps.find((s) => s.id === sid)?.title || sid;
          const lines = [];
          if (ch.kind === 'create') lines.push(`<div>分类：${escapeHtml(ch.category)} · ${escapeHtml(PRIORITY_LABELS[ch.priority])}</div>`);

          if (ch.completedStepIds.length > 0) {
            lines.push(`<div class="diff-pill-done">✓ 将勾选完成：${ch.completedStepIds.map((id) => escapeHtml(stepTitleById(id))).join('、')}</div>`);
          }
          if (ch.uncompletedStepIds.length > 0) {
            lines.push(`<div class="diff-pill-warn">↺ 取消完成：${ch.uncompletedStepIds.map((id) => escapeHtml(stepTitleById(id))).join('、')}</div>`);
          }
          if (ch.newSteps.length > 0) {
            lines.push(`<div class="diff-pill-new">+ 新增步骤：${ch.newSteps.map((s) => escapeHtml(s)).join('、')}</div>`);
          }
          const choices = Object.entries(STATUS_LABELS).filter(([value]) => value !== 'archived');
          const current = task?.status;
          const options = choices.map(([value, label]) =>
            `<option value="${value}"${value === (ch.status === 'keep' ? current : ch.status) ? ' selected' : ''}>${label}</option>`
          ).join('');
          lines.push(`<label>状态：${current ? escapeHtml(STATUS_LABELS[current]) + ' → ' : ''}<select data-note-status="${idx}" aria-label="${escapeHtml(ch.taskTitle)}的目标状态">
            ${ch.status ? '' : '<option value="" selected disabled>请选择状态</option>'}${options}</select></label>`);
          if (ch.lastCheckpoint) lines.push(`<div data-ongoing>上次停在：<strong>${escapeHtml(ch.lastCheckpoint)}</strong></div>`);
          if (ch.nextAction) lines.push(`<div data-ongoing>下一步：<strong>${escapeHtml(ch.nextAction)}</strong></div>`);
          if (ch.blocker) lines.push(`<div data-ongoing class="diff-pill-warn">卡点：${escapeHtml(ch.blocker)}</div>`);
          lines.push('<div data-cancel-detail>取消后清除当前卡点和下一步，保留已有步骤。</div>');

          return `
            <div class="diff-card">
              <div class="diff-card-head">
                <label class="diff-card-toggle">
                  <input type="checkbox" data-change-idx="${idx}" checked>
                  <span>${ch.kind === 'create' ? '新建' : '更新'} · ${escapeHtml(ch.taskTitle)}</span>
                </label>
              </div>
              <div class="diff-lines">${lines.join('')}</div>
            </div>
          `;
        })
        .join('');
      for (const select of listEl.querySelectorAll('[data-note-status]')) refreshNoteStatusDetails(select);
      $('#btn-apply-update').disabled = !updateCanApply();
    }

    $('#update-preview').hidden = false;
    statusEl.className = 'hint-text is-ok';
    statusEl.textContent = validatedChanges.length ? `识别到 ${validatedChanges.length} 项建议，请核对后应用` : '没有可应用的建议';
    if (duplicates) statusEl.textContent += `（已跳过 ${duplicates} 项同名任务）`;
  } catch (err) {
    if (request !== state.updateRequest) return;
    statusEl.className = 'hint-text is-error';
    statusEl.textContent = err.message;
  } finally {
    if (request === state.updateRequest) btn.disabled = false;
  }
}

function refreshNoteStatusDetails(select) {
  const card = select.closest('.diff-card');
  const cancelled = select.value === 'cancelled';
  for (const row of card.querySelectorAll('[data-ongoing]')) row.hidden = cancelled;
  card.querySelector('[data-cancel-detail]').hidden = !cancelled;
}

async function applyAiProgressUpdates() {
  if (state.applyingUpdate) return;
  if (state.rev !== state.updatePreviewRev) {
    resetUpdatePreview();
    showToast('任务清单已有更新，请重新解析这段碎碎念。', 'error');
    return;
  }
  const chosen = state.pendingUpdateChanges.filter((c) => c.selected);
  if (!updateCanApply()) {
    showToast('请勾选要应用的变更，并选好目标状态', 'error');
    return;
  }

  const btn = $('#btn-apply-update');
  btn.disabled = true;
  state.applyingUpdate = true;
  $('#btn-run-update').disabled = true;
  $('#update-note').disabled = true;
  $('#update-target-task').disabled = true;
  const snapshot = structuredClone(state.tasks);
  const previousExpanded = new Set(state.expandedTaskIds);
  const now = new Date().toISOString();

  for (const ch of chosen) {
    if (ch.kind === 'create') {
      const task = normalizeTask({
        title: ch.taskTitle,
        category: ch.category,
        priority: ch.priority,
        status: ch.status,
        lastCheckpoint: ch.status === 'cancelled' ? '已取消任务' : ch.lastCheckpoint,
        nextAction: ch.status === 'cancelled' ? '' : ch.nextAction,
        blocker: ch.status === 'cancelled' ? '' : ch.blocker,
        steps: ch.newSteps.map((title) => ({ title })),
        logs: [{ note: `新建任务（${STATUS_LABELS[ch.status]}） · ${ch.logNote}`, at: now, source: 'ai' }],
      });
      state.tasks.unshift(task);
      state.expandedTaskIds.add(task.id);
      continue;
    }
    const idx = state.tasks.findIndex((t) => t.id === ch.taskId);
    if (idx === -1) continue;
    const task = state.tasks[idx];
    const completedSet = new Set(ch.completedStepIds || []);
    const uncompletedSet = new Set(ch.uncompletedStepIds || []);

    const nextSteps = task.steps.map((s) => {
      if (completedSet.has(s.id)) return { ...s, done: true };
      if (uncompletedSet.has(s.id)) return { ...s, done: false };
      return s;
    });
    for (const title of ch.newSteps || []) {
      nextSteps.push(normalizeStep({ title, done: false }));
    }

    task.steps = nextSteps.filter(Boolean);
    const oldStatus = task.status;
    if (ch.status !== 'keep') task.status = ch.status;
    const cancelled = task.status === 'cancelled';
    task.lastCheckpoint = cancelled ? '已取消任务' : ch.lastCheckpoint;
    task.nextAction = cancelled ? '' : ch.nextAction;
    task.blocker = cancelled ? '' : ch.blocker;
    task.updatedAt = now;
    task.logs = [...task.logs, normalizeLog({
      note: `${STATUS_LABELS[oldStatus]} → ${STATUS_LABELS[task.status]} · 原话：${ch.logNote}`,
      source: 'ai',
      at: now,
    })].filter(Boolean).slice(-50);
    state.expandedTaskIds.add(task.id);
  }

  renderAll();
  try {
    await enqueuePush();
    $('#dialog-ai-update').close('applied');
    resetUpdatePreview();
    showToast(`已应用并同步 ${chosen.length} 项任务变更`, 'success');
  } catch (err) {
    if (!err.isConflict) {
      state.tasks = snapshot;
      state.expandedTaskIds = previousExpanded;
      setSaveBadge('同步失败');
      renderAll();
      btn.disabled = !updateCanApply();
    } else {
      resetUpdatePreview();
    }
    showToast(err.message, 'error');
  } finally {
    state.applyingUpdate = false;
    $('#btn-run-update').disabled = false;
    $('#update-note').disabled = false;
    $('#update-target-task').disabled = false;
  }
}

/* =========================================================
   AI Resume Briefing
   ========================================================= */
async function generateBriefing() {
  const btn = $('#btn-generate-briefing');
  btn.disabled = true;
  const origText = btn.textContent;
  btn.textContent = '分析中...';

  try {
    const openTasks = state.tasks.filter(isOpenTask);
    if (openTasks.length === 0) {
      state.briefing = {
        generatedAt: new Date().toISOString(),
        headline: '当前没有未完成任务，可以先用「AI 拆解」开启新目标。',
        topActions: [],
        blockers: [],
      };
      renderBriefing();
      await enqueuePush();
      showToast('续做简报已同步', 'success');
      return;
    }

    const summaryInput = openTasks.map((t) => ({
      id: t.id,
      title: t.title,
      category: t.category,
      status: t.status,
      priority: t.priority,
      progressPercent: computeProgress(t),
      doneSteps: t.steps.filter((s) => s.done).length,
      totalSteps: t.steps.length,
      lastCheckpoint: t.lastCheckpoint,
      nextAction: t.nextAction,
      blocker: t.blocker,
      daysSinceUpdated: daysSince(t.updatedAt),
    }));

    const systemPrompt = [
      '你是用户的私人任务副驾驶。用户任务较多时容易忘记“上次做到哪一步”，打开中控台时需要你一眼帮他接上上下文。',
      '请根据未完成任务的优先级、进度、停滞天数和卡点，生成一份简洁锐利的「断点续做简报」。',
      '严格使用任务列表里真实存在的 taskId，只输出一个合法 JSON 对象：',
      '{"headline":"...","topActions":[{"taskId":"...","taskTitle":"...","reason":"...","nextMicroStep":"...","estimatedMinutes":15}],"blockers":[{"taskId":"...","taskTitle":"...","issue":"...","suggestion":"..."}]}',
    ].join('\n');

    const result = await callOpenAIChat({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `未完成任务数据：\n${JSON.stringify(summaryInput, null, 2)}` },
      ],
      jsonMode: true,
      maxTokens: 1400,
      temperature: 0.3,
    });

    const parsed = extractJsonObject(result.content);
    const taskMap = new Map(state.tasks.filter(isOpenTask).map((t) => [t.id, t]));

    const topActions = Array.isArray(parsed?.topActions)
      ? parsed.topActions
          .filter((item) => taskMap.has(item?.taskId))
          .slice(0, 3)
          .map((item) => {
            const real = taskMap.get(item.taskId);
            const mins = Number(item.estimatedMinutes);
            return {
              taskId: real.id,
              taskTitle: real.title,
              reason: String(item.reason ?? '').trim(),
              nextMicroStep: String(item.nextMicroStep ?? real.nextAction ?? '打开任务查看当前步骤').trim(),
              estimatedMinutes: Number.isFinite(mins) && mins > 0 ? Math.min(240, Math.round(mins)) : 15,
            };
          })
      : [];

    const blockers = Array.isArray(parsed?.blockers)
      ? parsed.blockers
          .filter((item) => taskMap.has(item?.taskId))
          .slice(0, 5)
          .map((item) => {
            const real = taskMap.get(item.taskId);
            return {
              taskId: real.id,
              taskTitle: real.title,
              issue: String(item.issue ?? real.blocker ?? '任务停滞').trim(),
              suggestion: String(item.suggestion ?? '').trim(),
            };
          })
      : [];

    state.briefing = {
      generatedAt: new Date().toISOString(),
      model: result.model,
      headline: String(parsed?.headline ?? '已为你梳理当前最值得接续的任务').trim(),
      topActions,
      blockers,
    };

    $('#briefing-body').hidden = false;
    $('#btn-toggle-briefing').textContent = '收起';
    $('#btn-toggle-briefing').setAttribute('aria-expanded', 'true');
    renderBriefing();
    await enqueuePush();
    showToast('续做简报已更新并同步到云端', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = origText;
  }
}

/* =========================================================
   Dialog 4: Settings, Multi-Device Sync & Backup
   ========================================================= */
function openSettingsDialog() {
  $('#cfg-base-url').value = state.apiConfig.baseUrl || DEFAULT_BASE_URL;
  $('#cfg-model').value = state.apiConfig.model || DEFAULT_MODEL;
  $('#cfg-api-key').value = '';
  $('#cfg-api-key').type = 'password';
  $('#btn-toggle-key-vis').textContent = '显示';
  $('#cfg-test-result').textContent = '';
  $('#cfg-test-result').className = 'hint-text';

  const badge = $('#cfg-key-badge');
  badge.textContent = state.apiConfig.apiKey ? `已加密同步 (${maskApiKey(state.apiConfig.apiKey)})` : '';

  updateSyncMetaText();
  syncThemeSettingsUI();
  $('#dialog-settings').showModal();
}

async function saveSettings(e) {
  e.preventDefault();
  const baseUrl = $('#cfg-base-url').value.trim();
  const model = $('#cfg-model').value.trim();
  const inputKey = $('#cfg-api-key').value.trim();
  const statusEl = $('#cfg-test-result');

  try {
    normalizeChatUrl(baseUrl);
    const snapshot = { ...state.apiConfig };
    state.apiConfig = {
      baseUrl,
      model: model || DEFAULT_MODEL,
      apiKey: inputKey || state.apiConfig.apiKey,
    };
    try {
      await enqueuePush();
    } catch (err) {
      if (!err.isConflict) state.apiConfig = snapshot;
      throw err;
    }
    $('#cfg-api-key').value = '';
    $('#cfg-key-badge').textContent = state.apiConfig.apiKey ? `已加密同步 (${maskApiKey(state.apiConfig.apiKey)})` : '';
    renderApiStatus();
    statusEl.className = 'hint-text is-ok';
    statusEl.textContent = '已端到端加密并同步到云端';
    showToast('API 设置已同步到所有设备', 'success');
  } catch (err) {
    statusEl.className = 'hint-text is-error';
    statusEl.textContent = err.message;
  }
}

async function testApiConnection() {
  const btn = $('#btn-test-api');
  const statusEl = $('#cfg-test-result');
  const baseUrl = $('#cfg-base-url').value.trim();
  const model = $('#cfg-model').value.trim() || DEFAULT_MODEL;
  const inputKey = $('#cfg-api-key').value.trim();
  const effectiveKey = inputKey || state.apiConfig.apiKey;

  btn.disabled = true;
  statusEl.className = 'hint-text';
  statusEl.textContent = '正在直连接口测试...';

  try {
    const res = await callOpenAIChat({
      messages: [
        { role: 'system', content: 'You are a connectivity probe.' },
        { role: 'user', content: 'Reply with OK' },
      ],
      jsonMode: false,
      maxTokens: 16,
      temperature: 0,
      overrideCfg: { baseUrl, model, apiKey: effectiveKey },
    });
    state.apiConfig = { baseUrl, model, apiKey: effectiveKey };
    await enqueuePush();
    $('#cfg-api-key').value = '';
    $('#cfg-key-badge').textContent = state.apiConfig.apiKey ? `已加密同步 (${maskApiKey(state.apiConfig.apiKey)})` : '';
    renderApiStatus();

    statusEl.className = 'hint-text is-ok';
    statusEl.textContent = `连接成功 · 模型 ${res.model} (${res.latencyMs}ms)`;
  } catch (err) {
    statusEl.className = 'hint-text is-error';
    statusEl.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

async function copyUnlockLink() {
  if (!state.vaultToken) return;
  const link = `${location.origin}${location.pathname}#k=${state.vaultToken}`;
  try {
    await navigator.clipboard.writeText(link);
    showToast('已复制专属解锁链接！可发给自己手机打开，请勿发给他人', 'success');
  } catch {
    showToast('复制失败，请确认浏览器允许访问剪贴板', 'error');
  }
}

async function lockAndClearDevice() {
  const ok = await askConfirm('锁定并清除本机密钥？', '这只会清除当前浏览器记住的解锁密钥，不会删除云端任务数据。下次打开需重新粘贴专属链接。');
  if (!ok) return;
  try { localStorage.removeItem(VAULT_STORAGE_KEY); } catch {}
  try { sessionStorage.removeItem(VAULT_STORAGE_KEY); } catch {}
  feedbackInbox.clear();
  state.unlocked = false;
  state.vaultToken = '';
  state.vaultSlot = '';
  state.cryptoKey = null;
  state.tasks = [];
  renderMeetingRequests();
  state.availability = null;
  state.briefing = null;
  state.apiConfig = { baseUrl: DEFAULT_BASE_URL, apiKey: '', model: DEFAULT_MODEL };
  $('#dialog-settings').close('locked');
  $('#app-view').hidden = true;
  $('#unlock-view').hidden = false;
  $('#unlock-input').value = '';
  $('#unlock-status').textContent = '已锁定并清除本机密钥。';
  $('#unlock-status').className = 'hint-text';
}

function exportJsonBackup() {
  const payload = {
    version: 1,
    briefing: state.briefing,
    tasks: state.tasks,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2) + '\n'], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `task-hub-cloud-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function handleImportJson(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;

  try {
    const parsed = JSON.parse(await file.text());
    const rawTasks = Array.isArray(parsed) ? parsed : parsed?.tasks;
    if (!Array.isArray(rawTasks)) throw new Error('JSON 文件中缺少 tasks 数组');

    const ok = await askConfirm('确认导入备份到云端？', `将用文件中的 ${rawTasks.length} 个任务替换当前云端数据，建议先导出备份。`);
    if (!ok) return;

    const snapshot = { tasks: structuredClone(state.tasks), briefing: structuredClone(state.briefing) };
    state.tasks = rawTasks.map(normalizeTask);
    state.briefing = parsed?.briefing && typeof parsed.briefing === 'object' ? parsed.briefing : null;
    renderAll();

    try {
      await enqueuePush();
    } catch (err) {
      if (!err.isConflict) {
        state.tasks = snapshot.tasks;
        state.briefing = snapshot.briefing;
        renderAll();
      }
      throw err;
    }

    $('#dialog-settings').close('imported');
    showToast(`已成功导入并同步 ${state.tasks.length} 个任务`, 'success');
  } catch (err) {
    showToast(`导入失败：${err.message}`, 'error');
  }
}

/* =========================================================
   Unlock & Bootstrap Flow
   ========================================================= */
async function unlockWithToken(token, remember = true) {
  const { slot, cryptoKey } = await deriveVaultCredentials(token);
  state.vaultToken = token;
  state.vaultSlot = slot;
  state.cryptoKey = cryptoKey;

  await pullCloud({ silent: false });

  state.unlocked = true;
  if (!journalTopic) void feedbackInbox.open(token);
  try {
    if (remember) {
      localStorage.setItem(VAULT_STORAGE_KEY, token);
      sessionStorage.removeItem(VAULT_STORAGE_KEY);
    } else {
      sessionStorage.setItem(VAULT_STORAGE_KEY, token);
      localStorage.removeItem(VAULT_STORAGE_KEY);
    }
  } catch {}

  $('#unlock-view').hidden = true;
  $('#app-view').hidden = Boolean(journalTopic);
  if (journalTopic) {
    journalAssistant.showAssistant(journalTopic, async messages => {
      await pullCloud({silent:true});
      if (!state.apiConfig.apiKey) throw Error('请先在任务中控台设置 AI 服务。');
      return (await callOpenAIChat({messages})).content;
    });
  }
  renderAll();
  const linkedTask = new URLSearchParams(location.search).get('task');
  if (linkedTask && !journalTopic) jumpToTask(linkedTask);
}

async function boot() {
  const statusEl = $('#unlock-status');

  const hashParams = new URLSearchParams(location.hash.slice(1));
  const hashToken = hashParams.get('k') || '';
  if (hashToken) {
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch {}
    statusEl.textContent = '正在用链接密钥解密并拉取云端任务...';
    statusEl.className = 'hint-text';
    try {
      await unlockWithToken(hashToken, true);
      showToast('云端任务中控已解锁同步', 'success');
      return;
    } catch (err) {
      statusEl.textContent = err.message;
      statusEl.className = 'hint-text is-error';
      return;
    }
  }

  let saved = '';
  let fromLocal = true;
  try {
    saved = localStorage.getItem(VAULT_STORAGE_KEY) || '';
    if (!saved) {
      saved = sessionStorage.getItem(VAULT_STORAGE_KEY) || '';
      fromLocal = false;
    }
  } catch {}

  if (saved) {
    statusEl.textContent = '正在自动解锁云端加密库...';
    try {
      await unlockWithToken(saved, fromLocal);
      return;
    } catch (err) {
      statusEl.textContent = `自动解锁失败：${err.message}`;
      statusEl.className = 'hint-text is-error';
    }
  }
}

/* =========================================================
   Event Binding
   ========================================================= */
function bindEvents() {
  $('#form-unlock').addEventListener('submit', async (e) => {
    e.preventDefault();
    const raw = $('#unlock-input').value;
    const remember = $('#unlock-remember').checked;
    const statusEl = $('#unlock-status');
    const btn = $('#btn-unlock-submit');

    const token = extractTokenFromInput(raw);
    if (!token) {
      statusEl.textContent = '未识别到有效密钥，请粘贴完整解锁链接（含 #k=...）或 43 位密钥。';
      statusEl.className = 'hint-text is-error';
      return;
    }

    btn.disabled = true;
    statusEl.textContent = '正在解锁并同步云端数据...';
    statusEl.className = 'hint-text';

    try {
      await unlockWithToken(token, remember);
      $('#unlock-input').value = '';
      showToast('云端任务中控已解锁', 'success');
    } catch (err) {
      statusEl.textContent = err.message;
      statusEl.className = 'hint-text is-error';
    } finally {
      btn.disabled = false;
    }
  });

  $('#btn-sync-now').addEventListener('click', async () => {
    void feedbackInbox.refresh();
    try {
      await pullCloud({ silent: false });
      showToast(`已同步至最新云端版本 v${state.rev}`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  setInterval(() => {
    if (state.unlocked && !journalTopic && document.visibilityState === 'visible') {
      void feedbackInbox.refresh();
      pullCloud({silent:true, passive:true}).catch(() => {});
    }
  }, 300000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.unlocked) {
      const now = Date.now();
      if (now - state.lastVisibilityPullAt > 3000) {
        state.lastVisibilityPullAt = now;
        if (!journalTopic) void feedbackInbox.refresh();
        pullCloud({ silent: true, passive: true }).catch(() => {});
      }
    }
  });

  $('#btn-theme-toggle').addEventListener('click', toggleTwoStateTheme);
  $('#btn-open-breakdown').addEventListener('click', openBreakdownDialog);
  $('#btn-open-update').addEventListener('click', () => openUpdateDialog(''));
  $('#btn-open-settings').addEventListener('click', openSettingsDialog);
  $('#btn-new-manual').addEventListener('click', () => openTaskDialog(null));
  $('#btn-generate-briefing').addEventListener('click', generateBriefing);

  $('#btn-toggle-briefing').addEventListener('click', () => {
    const body = $('#briefing-body');
    const btn = $('#btn-toggle-briefing');
    body.hidden = !body.hidden;
    btn.textContent = body.hidden ? '展开' : '收起';
    btn.setAttribute('aria-expanded', String(!body.hidden));
  });

  $('#hub-focus').addEventListener('click', (e) => {
    const target = e.target.closest('[data-jump-task]');
    if (target) jumpToTask(target.dataset.jumpTask);
  });

  $('#briefing-content').addEventListener('click', (e) => {
    const target = e.target.closest('[data-jump-task]');
    if (target) jumpToTask(target.dataset.jumpTask);
  });

  for (const btn of $$('.tab-btn')) {
    btn.addEventListener('click', () => {
      state.filterStatus = btn.dataset.status;
      renderFilterCountsAndCategories();
      renderTaskList();
    });
  }

  $('#category-pills').addEventListener('click', (e) => {
    const pill = e.target.closest('[data-category]');
    if (!pill) return;
    state.filterCategory = pill.dataset.category;
    renderFilterCountsAndCategories();
    renderTaskList();
  });

  $('#search-input').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderTaskList();
  });

  document.addEventListener('keydown', (e) => {
    if (!state.unlocked) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      $('#search-input').focus();
      $('#search-input').select();
      return;
    }
    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        $('#search-input').focus();
      }
    }
  });

  const taskListEl = $('#task-list');
  taskListEl.addEventListener('dragstart', e => {
    const button = e.target.closest('[data-schedule-task]');
    if (button) e.dataTransfer.setData('application/x-task-hub', button.dataset.scheduleTask);
  });
  taskListEl.addEventListener('click', (e) => {
    const expandBtn = e.target.closest('[data-expand-task]');
    if (expandBtn) {
      const id = expandBtn.dataset.expandTask;
      if (state.expandedTaskIds.has(id)) state.expandedTaskIds.delete(id);
      else state.expandedTaskIds.add(id);
      renderTaskList();
      return;
    }
    const schedule = e.target.closest('[data-schedule-task]');
    if (schedule) return planner.forTask(schedule.dataset.scheduleTask, schedule);
    const editBtn = e.target.closest('[data-edit-task]');
    if (editBtn) return openTaskDialog(editBtn.dataset.editTask);

    const aiUpdateBtn = e.target.closest('[data-ai-update-task]');
    if (aiUpdateBtn) return openUpdateDialog(aiUpdateBtn.dataset.aiUpdateTask);

    const completeBtn = e.target.closest('[data-complete-task]');
    if (completeBtn) return quickSetStatus(completeBtn.dataset.completeTask, 'done');

    const reopenBtn = e.target.closest('[data-reopen-task]');
    if (reopenBtn) return quickSetStatus(reopenBtn.dataset.reopenTask, 'active');
  });

  taskListEl.addEventListener('change', (e) => {
    const cb = e.target.closest('input[data-toggle-step]');
    if (cb) toggleInlineStep(cb.dataset.taskId, cb.dataset.toggleStep, cb.checked);
  });

  $('#form-task').addEventListener('submit', handleTaskFormSubmit);
  $('#btn-delete-task').addEventListener('click', handleDeleteCurrentTask);

  for (const r of $$('input[name="progressMode"]')) {
    r.addEventListener('change', () => {
      $('#manual-progress-row').hidden = r.value !== 'manual' || !r.checked;
    });
  }

  $('#task-manual-progress').addEventListener('input', (e) => {
    $('#manual-progress-val').textContent = `${e.target.value}%`;
    updateRangeProgressFallback(e.target);
  });

  const addEditStep = () => {
    const input = $('#new-step-input');
    const title = input.value.trim();
    if (!title) return;
    state.editingSteps.push({ title, done: false });
    input.value = '';
    const rerender = () => renderStepEditorList($('#task-steps-editor'), state.editingSteps, rerender);
    rerender();
    input.focus();
  };
  $('#btn-add-step').addEventListener('click', addEditStep);
  $('#new-step-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addEditStep();
    }
  });

  $('#btn-run-breakdown').addEventListener('click', runBreakdown);
  $('#btn-save-breakdown').addEventListener('click', saveBreakdownTask);

  const addBreakdownStep = () => {
    const input = $('#bp-new-step');
    const title = input.value.trim();
    if (!title) return;
    state.breakdownSteps.push({ title, done: false });
    input.value = '';
    const rerender = () => renderStepEditorList($('#bp-steps-list'), state.breakdownSteps, rerender);
    rerender();
    input.focus();
  };
  $('#bp-add-step').addEventListener('click', addBreakdownStep);
  $('#bp-new-step').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addBreakdownStep();
    }
  });

  $('#btn-run-update').addEventListener('click', runAiProgressUpdate);
  $('#btn-apply-update').addEventListener('click', applyAiProgressUpdates);
  $('#update-note').addEventListener('input', resetUpdatePreview);
  $('#update-target-task').addEventListener('change', resetUpdatePreview);
  $('#dialog-ai-update').addEventListener('close', resetUpdatePreview);
  $('#update-changes-list').addEventListener('change', (e) => {
    if (state.applyingUpdate) return;
    const select = e.target.closest('[data-note-status]');
    if (select) {
      state.pendingUpdateChanges[Number(select.dataset.noteStatus)].status = select.value;
      refreshNoteStatusDetails(select);
      $('#btn-apply-update').disabled = !updateCanApply();
      return;
    }
    const cb = e.target.closest('input[data-change-idx]');
    if (!cb) return;
    const idx = Number(cb.dataset.changeIdx);
    if (state.pendingUpdateChanges[idx]) state.pendingUpdateChanges[idx].selected = cb.checked;
    $('#btn-apply-update').disabled = !updateCanApply();
  });

  $('#form-settings').addEventListener('submit', saveSettings);
  $('#btn-test-api').addEventListener('click', testApiConnection);
  $('#btn-copy-unlock-link').addEventListener('click', copyUnlockLink);
  $('#btn-lock-device').addEventListener('click', lockAndClearDevice);
  $('#btn-export-json').addEventListener('click', exportJsonBackup);
  $('#import-json-input').addEventListener('change', handleImportJson);

  $('#btn-toggle-key-vis').addEventListener('click', () => {
    const input = $('#cfg-api-key');
    const isPwd = input.type === 'password';
    input.type = isPwd ? 'text' : 'password';
    $('#btn-toggle-key-vis').textContent = isPwd ? '隐藏' : '显示';
  });

  for (const btn of $$('[data-preset]')) {
    btn.addEventListener('click', () => {
      const preset = API_PRESETS[btn.dataset.preset];
      if (!preset) return;
      $('#cfg-base-url').value = preset.baseUrl;
      $('#cfg-model').value = preset.model;
    });
  }

  for (const r of $$('input[name="themeMode"]')) {
    r.addEventListener('change', () => {
      if (r.checked) setThemePreference(r.value);
    });
  }
}

if (journalTopic) {
  document.querySelector('#unlock-view h1').textContent='解锁中控台 AI';
  document.querySelector('.unlock-sub').textContent='使用中控台的专属解锁链接，即可沿用已配置的 AI 服务。';
}
setupDialogs();
bindEvents();
syncThemeSettingsUI();
boot();
