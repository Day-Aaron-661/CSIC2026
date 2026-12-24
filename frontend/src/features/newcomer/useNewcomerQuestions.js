import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../api.js';

const REFRESH_INTERVAL = 5000;
const REFRESH_TIMEOUT = 15000;
const SUBMIT_TIMEOUT = 60000;

// Keep unconfirmed request IDs in this tab for safe manual retries, including
// after a reload. Never persist a confirmed submission or an API response.
const PENDING_KEY = 'cp2-newcomer-unconfirmed-requests-v1';
const MAX_PENDING = 20;
const VALID_ID = /^[A-Za-z0-9_-]{1,100}$/;

// This is a browser-local display preference, NOT authentication or ownership.
// Record only the submitted question id and creation time (never its text).
const LOCAL_HISTORY_KEY = 'cp3-newcomer-browser-question-ids-v1';
const MAX_LOCAL_HISTORY = 250;
const HISTORICAL_REFRESH_INTERVAL = 60000; // old questions are refreshed less often than the latest 100
const HISTORICAL_FETCH_WORKERS = 5;
const HISTORICAL_LOOKUP_TIMEOUT = 2500; // a hung old-ID lookup must not freeze normal history

function localRecord(item) {
  if (!Number.isSafeInteger(item?.id) || item.id <= 0) return null;
  const time = item.created_at == null ? null : item.created_at;
  if (time !== null && (typeof time !== 'string' || time.length > 100)) return null;
  return [item.id, time];
}

function recordKey(entry) {
  return JSON.stringify(entry);
}

function readLocalHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    const valid = saved.filter(entry => Array.isArray(entry)
      && entry.length === 2 && localRecord({ id: entry[0], created_at: entry[1] }));
    return [...new Map(valid.map(entry => [recordKey(entry), entry])).values()].slice(-MAX_LOCAL_HISTORY);
  } catch {
    // Storage blocked/private-mode; in-memory tracking still works this visit.
    return [];
  }
}

function writeLocalHistory(records) {
  try {
    localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(records));
  } catch {
    // Never block question submission if persistence is unavailable.
  }
}

function readPending() {
  try {
    const entries = JSON.parse(sessionStorage.getItem(PENDING_KEY) || '[]');
    if (!Array.isArray(entries)) return new Map();
    return new Map(entries.filter(entry => Array.isArray(entry)
      && typeof entry[0] === 'string' && entry[0].trim() === entry[0]
      && entry[0].length > 0 && entry[0].length <= 2000
      && typeof entry[1] === 'string' && VALID_ID.test(entry[1])).slice(-MAX_PENDING));
  } catch {
    // Storage can be unavailable (blocked/private browser); in-memory keys still work.
    return new Map();
  }
}

function writePending(pending) {
  try {
    if (pending.size) sessionStorage.setItem(PENDING_KEY, JSON.stringify([...pending]));
    else sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Submission must still work if storage is disabled.
  }
}

function newRequestKey() {
  try {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    // getRandomValues works on non-HTTPS LAN origins even when randomUUID does not.
    if (globalThis.crypto?.getRandomValues) {
      const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
      return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // A's endpoint accepts a request without an idempotency key.
  }
  return null;
}

export default function useNewcomerQuestions() {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [submittedId, setSubmittedId] = useState(null);
  const [retryingId, setRetryingId] = useState(null);
  const [retryErrorId, setRetryErrorId] = useState(null);
  const mounted = useRef(false);
  const readRequest = useRef(null);
  const writeRequest = useRef(null);
  const retryRequest = useRef(null);
  const historicalCache = useRef(new Map());
  // Question text -> key, for any request whose outcome is not confirmed.
  // A question edited away and then restored keeps the original key.
  const pendingSubmits = useRef(null);
  const trackedRef = useRef(null);
  if (trackedRef.current === null) trackedRef.current = readLocalHistory();
  const [localHistory, setLocalHistory] = useState(() => trackedRef.current);
  if (pendingSubmits.current === null) pendingSubmits.current = readPending();

  const refresh = useCallback(async () => {
    // A single read at a time; a pre-submission read must not erase a new item.
    if (!mounted.current || readRequest.current || writeRequest.current || retryRequest.current) return;
    const controller = new AbortController();
    readRequest.current = controller;
    setRefreshing(true);
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REFRESH_TIMEOUT);
    try {
      const next = await api.questions(undefined, { signal: controller.signal });
      if (controller.signal.aborted || !mounted.current || readRequest.current !== controller) return;
      if (!Array.isArray(next)) throw new Error('Invalid question list');

      // /api/questions is limited to the 100 newest questions by default.
      // Recover older *confirmed* browser submissions through the existing
      // GET /api/questions/{id}, without adding fields or changing A's API.
      const seen = new Set(next.map(item => recordKey(localRecord(item))));
      const recentById = new Map(next.map(item => [item.id, item]));
      const older = trackedRef.current.filter(entry => !seen.has(recordKey(entry)));
      const cache = historicalCache.current;
      const now = Date.now();
      // A reused question ID on a reset database must not resurrect a cached
      // question from the old database, even during the cache's TTL.
      for (const entry of older) {
        if (recentById.has(entry[0])) {
          cache.set(recordKey(entry), { item: null, checkedAt: now });
        }
      }
      // Always display the current shared list immediately. Slow lookups of
      // older local submissions must not hide the current questions or block
      // their visibility behind N network requests.
      const cachedOlder = older.map(entry => cache.get(recordKey(entry))?.item).filter(Boolean);
      setItems([...next, ...cachedOlder]);
      setLoaded(true);
      setLoadError(false);
      const due = older.filter(entry => {
        const stored = cache.get(recordKey(entry));
        return !stored || now - stored.checkedAt >= HISTORICAL_REFRESH_INTERVAL;
      });
      let cursor = 0;
      const worker = async () => {
        while (cursor < due.length && !controller.signal.aborted) {
          const entry = due[cursor++];
          const key = recordKey(entry);
          try {
            // The shared GET-by-ID adapter has no AbortSignal parameter yet.
            // A bounded race releases this refresh even if that request hangs.
            let timeoutId;
            let item;
            try {
              item = await Promise.race([
                api.question(entry[0]),
                new Promise((_, reject) => {
                  timeoutId = setTimeout(() => reject(new Error('Historical lookup timed out')), HISTORICAL_LOOKUP_TIMEOUT);
                })
              ]);
            } finally {
              clearTimeout(timeoutId);
            }
            // A DB reset can reuse the same numeric ID: timestamp must match.
            const valid = localRecord(item);
            const match = valid && recordKey(valid) === key ? item : null;
            if (!controller.signal.aborted && mounted.current && readRequest.current === controller) {
              cache.set(key, { item: match, checkedAt: Date.now() });
            }
          } catch (error) {
            // A 404 after a demo reset is not a live local question. For
            // timeout/network failures, retain any last verified cached item
            // and throttle the next attempt instead of repeatedly hanging
            // on the same first five IDs.
            if (!controller.signal.aborted && mounted.current && readRequest.current === controller) {
              const missing = /404|Question not found/i.test(String(error.message));
              cache.set(key, {
                item: missing ? null : cache.get(key)?.item || null,
                checkedAt: Date.now()
              });
            }
          }
        }
      };
      const batch = Promise.all(Array.from({ length: Math.min(HISTORICAL_FETCH_WORKERS, due.length) }, worker));
      // Even 250 old IDs can outlast REFRESH_TIMEOUT. Stop waiting as soon as
      // the main request expires, so readRequest is always released in finally.
      await Promise.race([
        batch,
        new Promise(resolve => controller.signal.addEventListener('abort', resolve, { once: true }))
      ]);
      if (controller.signal.aborted || !mounted.current || readRequest.current !== controller) return;
      const recovered = older.map(entry => cache.get(recordKey(entry))?.item).filter(Boolean);
      setItems([...next, ...recovered]);
    } catch {
      if (mounted.current && readRequest.current === controller && (!controller.signal.aborted || timedOut)) {
        setLoadError(true);
      }
    } finally {
      clearTimeout(timeout);
      if (readRequest.current === controller) {
        readRequest.current = null;
        if (mounted.current) setRefreshing(false);
      }
    }
  }, []);

  const submit = useCallback(async (text) => {
    const question = text.trim();
    // The ref closes the double-click window before React renders disabled UI.
    if (!mounted.current || writeRequest.current || retryRequest.current || !question || question.length > 2000) return false;
    const controller = new AbortController();
    const pending = pendingSubmits.current;
    // Key creation may be unavailable on older/insecure browsers; don't block the
    // question in that case. Keep one key per unconfirmed question, not per attempt.
    const key = pending.get(question) || newRequestKey();
    if (key) {
      pending.delete(question);
      pending.set(question, key);
      while (pending.size > MAX_PENDING) pending.delete(pending.keys().next().value);
      writePending(pending);
    }
    writeRequest.current = controller;
    readRequest.current?.abort();
    readRequest.current = null;
    setRefreshing(false);
    setSubmitting(true);
    setSubmitError(false);
    setSubmittedId(null);
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, SUBMIT_TIMEOUT);
    try {
      const item = await api.ask(question, { signal: controller.signal, clientRequestId: key });
      if (controller.signal.aborted || !mounted.current || writeRequest.current !== controller) return false;
      // POST is authoritative. A separate failed GET must not look like a failed save.
      pending.delete(question);
      writePending(pending);
      const local = localRecord(item);
      if (local) {
        // Merge with the latest persisted list, including submissions from
        // another same-origin tab; avoid mistaking a reset DB's reused ID.
        const known = new Map([...trackedRef.current, ...readLocalHistory()]
          .map(entry => [recordKey(entry), entry]));
        known.delete(recordKey(local));
        known.set(recordKey(local), local);
        const updated = [...known.values()].slice(-MAX_LOCAL_HISTORY);
        trackedRef.current = updated;
        writeLocalHistory(updated);
        setLocalHistory(updated);
      }
      setItems(previous => [item, ...previous.filter(existing => existing.id !== item.id)]);
      setLoaded(true);
      setSubmittedId(item.id);
      return true;
    } catch {
      if (mounted.current && writeRequest.current === controller && (!controller.signal.aborted || timedOut)) {
        setSubmitError(true);
      }
      return false;
    } finally {
      clearTimeout(timeout);
      if (writeRequest.current === controller) {
        writeRequest.current = null;
        if (mounted.current) setSubmitting(false);
      }
    }
  }, []);

  const retry = useCallback(async (id) => {
    if (!mounted.current || !Number.isInteger(id) || retryRequest.current || writeRequest.current) return false;
    const controller = new AbortController();
    retryRequest.current = controller;
    // A pre-regeneration GET must not overwrite the returned draft.
    readRequest.current?.abort();
    readRequest.current = null;
    setRefreshing(false);
    setRetryingId(id);
    setRetryErrorId(null);
    const timeout = setTimeout(() => controller.abort(), SUBMIT_TIMEOUT);
    try {
      const updated = await api.regenerate(id, { signal: controller.signal });
      if (controller.signal.aborted || !mounted.current || retryRequest.current !== controller) return false;
      if (!updated || updated.id !== id) throw new Error('Unexpected regenerate response');
      // Older browser questions are served from this cache for up to a minute.
      const record = localRecord(updated);
      if (record && historicalCache.current.has(recordKey(record))) {
        historicalCache.current.set(recordKey(record), { item: updated, checkedAt: Date.now() });
      }
      setItems(previous => previous.map(item => item.id === id ? updated : item));
      setLoadError(false);
      return true;
    } catch {
      // A lost response could still have saved the draft. The subsequent list
      // refresh checks that state; never POST another regenerate automatically.
      for (const entry of historicalCache.current.values()) {
        if (entry.item?.id === id) entry.checkedAt = 0; // re-read an older question now
      }
      if (mounted.current && retryRequest.current === controller) setRetryErrorId(id);
      return false;
    } finally {
      clearTimeout(timeout);
      if (retryRequest.current === controller) {
        retryRequest.current = null;
        if (mounted.current) {
          setRetryingId(null);
          refresh();
        }
      }
    }
  }, [refresh]);

  useEffect(() => {
    mounted.current = true;
    const onVisibility = () => {
      if (!document.hidden) {
        refresh();
      } else {
        readRequest.current?.abort();
        readRequest.current = null;
        setRefreshing(false);
      }
    };
    if (!document.hidden) refresh();
    const interval = setInterval(() => {
      if (!document.hidden) refresh();
    }, REFRESH_INTERVAL);
    document.addEventListener('visibilitychange', onVisibility);
    const onStorage = (event) => {
      if (event.key === LOCAL_HISTORY_KEY || event.key === null) {
        const updated = readLocalHistory();
        trackedRef.current = updated;
        setLocalHistory(updated);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      mounted.current = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('storage', onStorage);
      readRequest.current?.abort();
      writeRequest.current?.abort();
      retryRequest.current?.abort();
      readRequest.current = null;
      writeRequest.current = null;
      retryRequest.current = null;
    };
  }, [refresh]);

return { items, loaded, refreshing, loadError, refresh, submitting, submitError, submittedId, submit, localHistory, retryingId, retryErrorId, retry };
}
