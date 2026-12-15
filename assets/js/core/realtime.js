/**
 * CLIENT REALTIME MANAGER — WEBSOCKET PRIMARY (+ FALLBACK SSE / ADAPTIVE POLLING)
 * - Kết nối 2 chiều qua WebSocket (ws://.../ws) để nhận cập nhật lịch sân & trạng thái đơn tức thì (< 50ms)
 * - Hỗ trợ đổi ngày/sân/mã đơn trực tiếp trên kết nối WebSocket mở sẵn (không cần đóng mở lại socket)
 * - Tự động Fallback sang SSE (Server-Sent Events) rồi Adaptive Polling nếu WebSocket Server chưa bật hoặc bị proxy chặn
 */

import { url } from './ui.js';

function localTodayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function resolveWsEndpoint({ date, courtId, bookingCode, channel, userId, lastHash }) {
  const cfg = (typeof window !== 'undefined' && (window.APP?.ws || window.__APP_CONFIG__?.ws)) || {};
  const qs = `date=${encodeURIComponent(date)}&court=${encodeURIComponent(courtId || '')}&code=${encodeURIComponent(bookingCode || '')}&channel=${encodeURIComponent(channel || 'slots')}&userId=${encodeURIComponent(userId || '')}&lastHash=${encodeURIComponent(lastHash || '')}`;
  if (cfg.url) {
    return `${cfg.url}${cfg.url.includes('?') ? '&' : '?'}${qs}`;
  }
  const host = window.location.hostname;
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  if (window.location.protocol === 'https:' && !isLocal) {
    return '';
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const port = Number(cfg.port || 8089);
  return `${proto}//${host}:${port}/ws?${qs}`;
}

export function subscribeSlots({
  date,
  courtId = '',
  bookingCode = '',
  channel = 'slots',
  userId = '',
  onUpdate,
  onBookingUpdate,
  onNotifUpdate,
  onSlotTaken,
  onSlotFreed,
  onStatusChange,
} = {}) {
  let currentDate = date || localTodayIso();
  let currentCourtId = courtId;
  let currentBookingCode = String(bookingCode || '').toUpperCase();
  let currentUserId = userId ? String(userId) : '';
  const isSlotsChannel = channel !== 'owner' && channel !== 'notifications' && channel !== 'admin';
  let lastHash = '';
  let lastNotifHash = '';
  let lastBookingHash = '';
  let controlInitialized = false;
  let prevCourtTaken = null;
  let isUnsubscribed = false;

  let socket = null;
  let wsConnectedOnce = false;
  let wsAttemptCount = 0;
  let wsReconnectTimer = null;
  let wsPingTimer = null;
  let transportMode = 'ws'; // 'ws' | 'sse' | 'poll'

  let eventSource = null;
  let pollTimer = null;
  let pollAbortController = null;
  let pollSeq = 0;
  let isPollingFallback = false;
  let pollIntervalMs = isSlotsChannel ? 3000 : 3500;

  function extractCourtTaken(occupied = {}, blocked = {}) {
    if (!currentCourtId) {
      const allOcc = Object.values(occupied).flat();
      const allBlk = Object.values(blocked).flat();
      return Array.from(new Set([...allOcc, ...allBlk]));
    }
    const occ = Array.isArray(occupied[currentCourtId]) ? occupied[currentCourtId] : [];
    const blkKey = `${currentCourtId}:${currentDate}`;
    const blk = Array.isArray(blocked[blkKey]) ? blocked[blkKey] : [];
    return Array.from(new Set([...occ, ...blk]));
  }

  function handlePayload(data) {
    if (isUnsubscribed || !data) return;

    const occupied = data.occupied || {};
    const occupiedDetails = data.occupiedDetails || {};
    const blocked = data.blocked || {};
    const newTaken = extractCourtTaken(occupied, blocked);

    let justTaken = [];
    let justFreed = [];

    if (prevCourtTaken !== null) {
      justTaken = newTaken.filter((slot) => !prevCourtTaken.includes(slot));
      justFreed = prevCourtTaken.filter((slot) => !newTaken.includes(slot));
    }

    prevCourtTaken = newTaken;
    lastHash = data.hash || lastHash;

    if (typeof onUpdate === 'function') {
      onUpdate({
        occupied,
        occupiedDetails,
        blocked,
        date: data.date || currentDate,
        hash: lastHash,
        allTaken: newTaken,
        justTaken,
        justFreed,
      });
    }

    if (justTaken.length > 0 && typeof onSlotTaken === 'function') {
      onSlotTaken(justTaken);
    }

    if (justFreed.length > 0 && typeof onSlotFreed === 'function') {
      onSlotFreed(justFreed);
    }
  }

  function emitStatus(status, mode = transportMode) {
    if (typeof onStatusChange === 'function') {
      onStatusChange(status, mode);
    }
  }

  function sendWsSubscribe(force = false) {
    if (socket && socket.readyState === WebSocket.OPEN) {
      try {
        socket.send(JSON.stringify({
          type: 'subscribe',
          date: currentDate,
          courtId: currentCourtId,
          bookingCode: currentBookingCode,
          channel,
          userId: currentUserId,
          force,
        }));
      } catch { }
    }
  }

  function cleanupWs() {
    clearTimeout(wsReconnectTimer);
    clearInterval(wsPingTimer);
    wsReconnectTimer = null;
    wsPingTimer = null;
    if (socket) {
      try {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        socket.close();
      } catch { }
      socket = null;
    }
  }

  function startFallbackTransport() {
    if (isSlotsChannel) {
      startSse();
    } else {
      startControlPollingFallback();
    }
  }

  function startWebSocket() {
    if (isUnsubscribed) return;
    if (typeof window.WebSocket === 'undefined') {
      startFallbackTransport();
      return;
    }

    cleanupConnection();
    transportMode = 'ws';

    let wsUrl;
    try {
      wsUrl = resolveWsEndpoint({
        date: currentDate,
        courtId: currentCourtId,
        bookingCode: currentBookingCode,
        channel,
        userId: currentUserId,
        lastHash,
      });
      if (!wsUrl) {
        startFallbackTransport();
        return;
      }
    } catch {
      startFallbackTransport();
      return;
    }

    let openedThisTry = false;
    try {
      socket = new WebSocket(wsUrl);
    } catch {
      startFallbackTransport();
      return;
    }

    const connectGuard = setTimeout(() => {
      if (!openedThisTry && socket && socket.readyState !== WebSocket.OPEN) {
        try { socket.close(); } catch { }
      }
    }, 2200);

    socket.onopen = () => {
      clearTimeout(connectGuard);
      openedThisTry = true;
      wsConnectedOnce = true;
      wsAttemptCount = 0;
      transportMode = 'ws';
      emitStatus('connected', 'ws');

      clearInterval(wsPingTimer);
      wsPingTimer = setInterval(() => {
        if (socket && socket.readyState === WebSocket.OPEN && !document.hidden) {
          try { socket.send(JSON.stringify({ type: 'ping' })); } catch { }
        }
      }, 25000);
    };

    socket.onmessage = (event) => {
      if (isUnsubscribed) return;
      try {
        const msg = JSON.parse(event.data);
        if (msg?.event === 'slots_update' && msg.data) {
          handlePayload(msg.data);
        } else if (msg?.event === 'booking_update' && msg.data && typeof onBookingUpdate === 'function') {
          onBookingUpdate(msg.data);
        } else if (msg?.event === 'notif_update' && msg.data && typeof onNotifUpdate === 'function') {
          onNotifUpdate(msg.data);
        }
      } catch { }
    };

    socket.onerror = () => {
      clearTimeout(connectGuard);
    };

    socket.onclose = () => {
      clearTimeout(connectGuard);
      clearInterval(wsPingTimer);
      wsPingTimer = null;
      if (isUnsubscribed) return;

      wsAttemptCount++;
      if (!isSlotsChannel) {
        if (!wsConnectedOnce || wsAttemptCount >= 2) {
          cleanupWs();
          startControlPollingFallback();
          return;
        }
        emitStatus('reconnecting', 'ws');
        wsReconnectTimer = setTimeout(() => startWebSocket(), 2000);
        return;
      }

      if (!wsConnectedOnce || wsAttemptCount >= 2) {
        cleanupWs();
        startSse();
        return;
      }

      emitStatus('reconnecting', 'ws');
      wsReconnectTimer = setTimeout(() => startWebSocket(), 1500);
    };
  }

  function startSse() {
    if (isUnsubscribed) return;
    if (typeof window.EventSource === 'undefined') {
      startPollingFallback();
      return;
    }

    cleanupConnection();
    transportMode = 'sse';

    const sseUrl = url(
      `/api/realtime-slots.php?stream=1&date=${encodeURIComponent(currentDate)}${
        currentCourtId ? `&court=${encodeURIComponent(currentCourtId)}` : ''
      }&lastHash=${encodeURIComponent(lastHash)}`
    );

    let sseErrorCount = 0;
    try {
      eventSource = new EventSource(sseUrl);

      eventSource.addEventListener('open', () => {
        sseErrorCount = 0;
        transportMode = 'sse';
        emitStatus('connected', 'sse');
      });

      eventSource.addEventListener('slots_update', (e) => {
        try {
          const data = JSON.parse(e.data);
          handlePayload(data);
        } catch { }
      });

      eventSource.addEventListener('cycle', (e) => {
        try {
          const data = JSON.parse(e.data);
          if (data && data.hash) lastHash = data.hash;
        } catch { }
      });

      eventSource.onerror = () => {
        sseErrorCount++;
        if (!isPollingFallback) {
          emitStatus('reconnecting', 'sse');
          if (sseErrorCount >= 2) {
            startPollingFallback();
          }
        }
      };
    } catch {
      startPollingFallback();
    }
  }

  function startPollingFallback() {
    if (isUnsubscribed || isPollingFallback) return;
    isPollingFallback = true;
    transportMode = 'poll';
    cleanupSse();
    emitStatus('connected', 'poll');
    scheduleNextPoll(100);
  }

  function startControlPollingFallback() {
    if (isUnsubscribed || isPollingFallback) return;
    isPollingFallback = true;
    transportMode = 'poll';
    cleanupWs();
    cleanupSse();
    emitStatus('connected', 'poll');
    scheduleNextPoll(120);
  }

  async function executeControlPoll() {
    if (isUnsubscribed) return;

    const seq = ++pollSeq;
    if (pollAbortController) {
      try { pollAbortController.abort(); } catch { }
    }
    pollAbortController = typeof AbortController !== 'undefined' ? new AbortController() : null;

    try {
      const pollUrl = url(
        `/api/realtime-slots.php?channel=${encodeURIComponent(channel)}&lastHash=${encodeURIComponent(lastHash)}&lastNotifHash=${encodeURIComponent(lastNotifHash)}&lastBookingHash=${encodeURIComponent(lastBookingHash)}&_t=${Date.now()}`
      );
      const res = await fetch(pollUrl, {
        credentials: 'same-origin',
        cache: 'no-store',
        signal: pollAbortController ? pollAbortController.signal : undefined,
      });
      if (isUnsubscribed || seq !== pollSeq) return;
      if (res.ok) {
        const json = await res.json();
        if (!isUnsubscribed && seq === pollSeq && json && json.success && json.authenticated !== false) {
          const prevInit = controlInitialized;
          const notifDiff = prevInit && Boolean(json.notifChanged || (lastNotifHash && json.notifHash && json.notifHash !== lastNotifHash));
          const bookingDiff = prevInit && Boolean(json.bookingChanged || (lastBookingHash && json.bookingHash && json.bookingHash !== lastBookingHash));

          if (json.hash) lastHash = json.hash;
          if (json.notifHash) lastNotifHash = json.notifHash;
          if (json.bookingHash) lastBookingHash = json.bookingHash;
          controlInitialized = true;

          if (bookingDiff && typeof onBookingUpdate === 'function') {
            onBookingUpdate({
              reason: 'poll_sync',
              ownerId: currentUserId,
              timestamp: json.timestamp || Math.floor(Date.now() / 1000),
            });
          }
          if (notifDiff && typeof onNotifUpdate === 'function') {
            onNotifUpdate({
              userId: currentUserId,
              roleScope: channel === 'notifications' ? '' : channel,
              timestamp: json.timestamp || Math.floor(Date.now() / 1000),
            });
          }
        }
      }
    } catch { }

    if (!isUnsubscribed && seq === pollSeq) {
      const delay = document.hidden ? 12000 : pollIntervalMs;
      scheduleNextPoll(delay);
    }
  }

  async function executePoll() {
    if (isUnsubscribed) return;

    const seq = ++pollSeq;
    if (pollAbortController) {
      try { pollAbortController.abort(); } catch { }
    }
    pollAbortController = typeof AbortController !== 'undefined' ? new AbortController() : null;

    try {
      const pollUrl = url(
        `/api/realtime-slots.php?date=${encodeURIComponent(currentDate)}${
          currentCourtId ? `&court=${encodeURIComponent(currentCourtId)}` : ''
        }&lastHash=${encodeURIComponent(lastHash)}&_t=${Date.now()}`
      );

      const res = await fetch(pollUrl, {
        credentials: 'same-origin',
        signal: pollAbortController ? pollAbortController.signal : undefined,
      });
      if (isUnsubscribed || seq !== pollSeq) return;
      if (res.ok) {
        const json = await res.json();
        if (!isUnsubscribed && seq === pollSeq && json && json.success && json.changed) {
          handlePayload(json);
        }
      }
    } catch { }

    if (!isUnsubscribed && seq === pollSeq) {
      const delay = document.hidden ? pollIntervalMs * 3 : pollIntervalMs;
      scheduleNextPoll(delay);
    }
  }

  function scheduleNextPoll(delay) {
    if (isUnsubscribed) return;
    clearTimeout(pollTimer);
    pollTimer = setTimeout(isSlotsChannel ? executePoll : executeControlPoll, delay);
  }

  function cleanupSse() {
    if (eventSource) {
      try { eventSource.close(); } catch { }
      eventSource = null;
    }
  }

  function cleanupConnection() {
    cleanupWs();
    cleanupSse();
    clearTimeout(pollTimer);
    pollSeq++;
    if (pollAbortController) {
      try { pollAbortController.abort(); } catch { }
      pollAbortController = null;
    }
  }

  const handleVisibilityChange = () => {
    if (document.hidden) {
      pollIntervalMs = isSlotsChannel ? 8000 : 12000;
    } else {
      pollIntervalMs = isSlotsChannel ? 3000 : 3500;
      if (isPollingFallback) {
        scheduleNextPoll(isSlotsChannel ? 50 : 150);
      } else if (transportMode === 'ws' && (!socket || socket.readyState !== WebSocket.OPEN)) {
        wsAttemptCount = 0;
        startWebSocket();
      }
    }
  };
  document.addEventListener('visibilitychange', handleVisibilityChange);

  startWebSocket();

  return {
    getMode: () => transportMode,
    setDate(newDate) {
      if (!newDate || newDate === currentDate) return;
      currentDate = newDate;
      lastHash = '';
      prevCourtTaken = null;
      pollSeq++;
      if (pollAbortController) {
        try { pollAbortController.abort(); } catch { }
        pollAbortController = null;
      }
      if (transportMode === 'ws' && socket && socket.readyState === WebSocket.OPEN) {
        sendWsSubscribe(false);
      } else if (isPollingFallback) {
        scheduleNextPoll(50);
      } else if (transportMode === 'sse') {
        startSse();
      } else {
        startWebSocket();
      }
    },
    setCourt(newCourtId) {
      if (newCourtId === currentCourtId) return;
      currentCourtId = newCourtId;
      lastHash = '';
      prevCourtTaken = null;
      pollSeq++;
      if (pollAbortController) {
        try { pollAbortController.abort(); } catch { }
        pollAbortController = null;
      }
      if (transportMode === 'ws' && socket && socket.readyState === WebSocket.OPEN) {
        sendWsSubscribe(true);
      } else if (isPollingFallback) {
        scheduleNextPoll(50);
      } else if (transportMode === 'sse') {
        startSse();
      } else {
        startWebSocket();
      }
    },
    setBookingCode(newCode) {
      const normalized = String(newCode || '').toUpperCase();
      if (normalized === currentBookingCode) return;
      currentBookingCode = normalized;
      if (transportMode === 'ws' && socket && socket.readyState === WebSocket.OPEN) {
        sendWsSubscribe(false);
      }
    },
    setUserId(newUserId) {
      const normalized = newUserId ? String(newUserId) : '';
      if (normalized === currentUserId) return;
      currentUserId = normalized;
      if (transportMode === 'ws' && socket && socket.readyState === WebSocket.OPEN) {
        sendWsSubscribe(false);
      }
    },
    refreshNow() {
      if (transportMode === 'ws' && socket && socket.readyState === WebSocket.OPEN) {
        sendWsSubscribe(true);
      } else if (isPollingFallback) {
        scheduleNextPoll(10);
      } else if (transportMode === 'sse') {
        startSse();
      } else {
        startWebSocket();
      }
    },
    unsubscribe() {
      isUnsubscribed = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      cleanupConnection();
      emitStatus('disconnected', 'none');
    },
  };
}

export function createLivePulseBadge(label = 'WebSocket') {
  const span = document.createElement('span');
  span.className =
    'inline-flex items-center gap-1.5 rounded-full border border-primary-300 bg-primary-50 px-2.5 py-0.5 text-[11px] font-semibold text-primary-800 transition-all';
  span.innerHTML = `
    <span class="relative flex h-2 w-2">
      <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-400 opacity-75"></span>
      <span class="relative inline-flex h-2 w-2 rounded-full bg-primary-500"></span>
    </span>
    <span data-live-text></span>
  `;
  const textEl = span.querySelector('[data-live-text]');
  if (textEl) textEl.textContent = String(label || 'WebSocket');
  return span;
}

export function updateLivePulseBadge(badgeEl, status, mode) {
  if (!badgeEl) return;
  const textEl = badgeEl.querySelector('[data-live-text]');
  if (!textEl) return;
  const modeLabel = mode === 'ws' ? 'Trực tiếp · WebSocket' : mode === 'sse' ? 'Trực tiếp · SSE' : mode === 'poll' ? 'Đồng bộ 3s' : 'Đang kết nối';
  textEl.textContent = status === 'reconnecting' ? 'Đang kết nối lại...' : modeLabel;
}
