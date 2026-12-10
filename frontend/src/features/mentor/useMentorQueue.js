import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../api.js';
import { initialDraft } from './drafts.js';

// Same timings as the newcomer view, so both sides of a two-browser demo stay in step.
const REFRESH_INTERVAL = 5000;
const REFRESH_TIMEOUT = 15000;
// An approval may have been saved even if its reply never arrives, so a timeout
// re-reads the queue instead of resending (see docs/API_CONTRACT.md).
const APPROVE_TIMEOUT = 15000;
const MAX_NOTICES = 5;
const MAX_ANSWER = 10000;
const MAX_REVIEWER = 100;

function without(record, key) {
  const { [key]: _removed, ...rest } = record;
  return rest;
}

// api.question() takes no AbortSignal, so a slow reply is abandoned rather than cancelled.
function withTimeout(promise, ms) {
  let timer;
  const expired = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([promise, expired]).finally(() => clearTimeout(timer));
}

// onKnowledgeChange() runs when the set of approved answers may have grown: after the server
// confirms our approval, or when a question leaves the queue because it was approved
// (by another mentor, or by us with the reply lost). Used to re-read approved answers.
export default function useMentorQueue({ onKnowledgeChange } = {}) {
  const [items, setItems] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [approving, setApproving] = useState({});
  const [approveErrors, setApproveErrors] = useState({});
  const [notices, setNotices] = useState([]);
  const mounted = useRef(false);
  const readRequest = useRef(null);
  // A refresh was asked for while a read was already running; read again when it ends,
  // so a re-read after a failed approval is never silently dropped.
  const refreshAgain = useRef(false);
  // Question id -> AbortController of its review POST in flight. A ref blocks double clicks
  // before React re-renders, and lets unmount cancel the request.
  const approvals = useRef(new Map());
  // Ids whose last approval attempt failed; if they leave the queue we explain why.
  const failedApprovals = useRef(new Set());
  // Ids this mentor approved successfully. Approval is final (a second review is 409),
  // so an older list that still shows one of them is ignored for that id.
  const approvedIds = useRef(new Set());
  // Ids that left the pending list while the mentor had work on them (an edited answer or a
  // failed approval). Their cards stay until GET /api/questions/{id} confirms an approval, so
  // a list that merely omits a question never discards the mentor's answer or blames another mentor.
  const heldIds = useRef(new Set());
  // Ids whose status check is running, so overlapping refreshes do not ask twice.
  const checking = useRef(new Set());
  // Mirrors of state, so a refresh can compare the old queue with the new one.
  const itemsRef = useRef([]);
  const draftsRef = useRef({});
  // Latest callback in a ref, so a new function each render does not restart polling.
  const onKnowledgeChangeRef = useRef(onKnowledgeChange);
  onKnowledgeChangeRef.current = onKnowledgeChange;

  const updateDrafts = useCallback((update) => {
    setDrafts(previous => {
      const next = update(previous);
      draftsRef.current = next;
      return next;
    });
  }, []);

  const addNotice = useCallback((notice) => {
    setNotices(previous => [notice, ...previous.filter(existing => existing.key !== notice.key)].slice(0, MAX_NOTICES));
  }, []);

  const dismissNotice = useCallback((key) => {
    setNotices(previous => previous.filter(notice => notice.key !== key));
  }, []);

  // A held question left the pending list. Remove its card only once the server says it was
  // approved; if it is still pending, or the check fails, keep the card and check again on the
  // next refresh.
  const checkGone = useCallback(async (id) => {
    if (checking.current.has(id)) return;
    checking.current.add(id);
    let current = null;
    try {
      current = await withTimeout(api.question(id), REFRESH_TIMEOUT);
    } catch {
      // Unknown for now; the card stays and the next refresh asks again.
    } finally {
      checking.current.delete(id);
    }
    if (!mounted.current || !heldIds.current.has(id) || approvals.current.has(id)) return;
    if (!current || typeof current !== 'object' || current.status !== 'approved') return;
    heldIds.current.delete(id);
    itemsRef.current = itemsRef.current.filter(item => item.id !== id);
    setItems(itemsRef.current);
    updateDrafts(previous => without(previous, id));
    setApproveErrors(previous => without(previous, id));
    // Our own approval may have been saved with its reply lost, so do not blame another mentor.
    addNotice({ key: `gone-${id}`, kind: failedApprovals.current.has(id) ? 'unconfirmed' : 'elsewhere', id });
    failedApprovals.current.delete(id);
    onKnowledgeChangeRef.current?.();
  }, [addNotice, updateDrafts]);

  const refresh = useCallback(async () => {
    // One read at a time. Reads continue while approvals are in flight, so a stalled
    // approval cannot freeze the queue.
    if (!mounted.current) return;
    if (readRequest.current) {
      refreshAgain.current = true;
      return;
    }
    refreshAgain.current = false;
    const controller = new AbortController();
    readRequest.current = controller;
    setRefreshing(true);
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REFRESH_TIMEOUT);
    try {
      const next = await api.questions('pending', { signal: controller.signal });
      if (controller.signal.aborted || !mounted.current || readRequest.current !== controller) return;
      if (!Array.isArray(next)) throw new Error('Invalid question list');
      // Cards with an approval in flight stay exactly as shown until that approval settles;
      // questions already approved here are dropped even if an older list still has them.
      const previousItems = new Map(itemsRef.current.map(item => [item.id, item]));
      const inFlight = itemsRef.current.filter(item => approvals.current.has(item.id));
      const inFlightIds = new Set(inFlight.map(item => item.id));
      const listed = next.filter(item => !approvedIds.current.has(item.id) && !inFlightIds.has(item.id));
      const listedIds = new Set(listed.map(item => item.id));
      // A held question that is listed again is simply pending; stop holding it.
      for (const id of listedIds) heldIds.current.delete(id);
      let anyLeft = false;
      for (const item of itemsRef.current) {
        if (listedIds.has(item.id) || inFlightIds.has(item.id) || heldIds.current.has(item.id)) continue;
        const draft = draftsRef.current[item.id];
        const edited = draft !== undefined && draft !== initialDraft(item);
        if (edited || failedApprovals.current.has(item.id)) {
          // The mentor has work on it: keep the card until its status is checked.
          heldIds.current.add(item.id);
        } else {
          // Nothing of the mentor's would be lost, so it leaves quietly.
          anyLeft = true;
        }
      }
      const held = itemsRef.current.filter(item => heldIds.current.has(item.id) && !inFlightIds.has(item.id));
      const merged = listed.concat(inFlight, held).sort((a, b) => b.id - a.id);
      const nextIds = new Set(merged.map(item => item.id));
      itemsRef.current = merged;
      setItems(merged);
      // A question left the queue, so someone probably approved it; offer that answer for reuse too.
      if (anyLeft) onKnowledgeChangeRef.current?.();
      // Pre-fill questions seen for the first time, and follow a regenerated AI draft (#44) only
      // while the mentor has not touched the box; never overwrite an answer being edited.
      updateDrafts(previous => {
        const kept = {};
        for (const item of merged) {
          const draft = previous[item.id];
          const before = previousItems.get(item.id);
          const untouched = draft === undefined || (before !== undefined && draft === initialDraft(before));
          kept[item.id] = untouched ? initialDraft(item) : draft;
        }
        return kept;
      });
      for (const item of held) checkGone(item.id);
      setApproveErrors(previous => Object.fromEntries(
        Object.entries(previous).filter(([id]) => nextIds.has(Number(id)))
      ));
      setLoaded(true);
      setLoadError(false);
    } catch {
      if (mounted.current && readRequest.current === controller && (!controller.signal.aborted || timedOut)) {
        setLoadError(true);
      }
    } finally {
      clearTimeout(timeout);
      if (readRequest.current === controller) {
        readRequest.current = null;
        if (mounted.current) {
          setRefreshing(false);
          if (refreshAgain.current) refresh();
        }
      }
    }
  }, [checkGone, updateDrafts]);

  const setDraft = useCallback((id, text) => {
    updateDrafts(previous => ({ ...previous, [id]: text }));
  }, [updateDrafts]);

  const resetDraft = useCallback((id) => {
    const item = itemsRef.current.find(existing => existing.id === id);
    if (item) updateDrafts(previous => ({ ...previous, [id]: initialDraft(item) }));
  }, [updateDrafts]);

  const approve = useCallback(async (id, answer, reviewer) => {
    const text = answer.trim();
    const name = reviewer.trim();
    if (!mounted.current || approvals.current.has(id) || !text || !name
      || text.length > MAX_ANSWER || name.length > MAX_REVIEWER) return false;
    const controller = new AbortController();
    approvals.current.set(id, controller);
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, APPROVE_TIMEOUT);
    setApproving(previous => ({ ...previous, [id]: true }));
    setApproveErrors(previous => without(previous, id));
    let failed = false;
    try {
      await api.review(id, text, name, { signal: controller.signal });
      if (!mounted.current) return false;
      failedApprovals.current.delete(id);
      heldIds.current.delete(id);
      approvedIds.current.add(id);
      itemsRef.current = itemsRef.current.filter(item => item.id !== id);
      setItems(itemsRef.current);
      updateDrafts(previous => without(previous, id));
      addNotice({ key: `approved-${id}`, kind: 'approved', id });
      onKnowledgeChangeRef.current?.();
      return true;
    } catch (error) {
      if (!mounted.current) return false;
      failed = true;
      failedApprovals.current.add(id);
      const message = timedOut
        ? `no reply after ${APPROVE_TIMEOUT / 1000} seconds; it may still have been saved`
        : error.message || 'Unknown error';
      setApproveErrors(previous => ({ ...previous, [id]: message }));
      return false;
    } finally {
      clearTimeout(timeout);
      approvals.current.delete(id);
      if (mounted.current) {
        setApproving(previous => without(previous, id));
        // A lost response may still have saved. Re-read (queued if a read is running) so a
        // 409 or another mentor's approval shows up as "no longer pending" rather than as a retry loop.
        if (failed) refresh();
      }
    }
  }, [addNotice, refresh, updateDrafts]);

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
    return () => {
      mounted.current = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      readRequest.current?.abort();
      readRequest.current = null;
      // Unmount: cancel approvals in flight. No error is shown; the next visit re-reads the queue.
      for (const controller of approvals.current.values()) controller.abort();
      approvals.current.clear();
    };
  }, [refresh]);

  return {
    items, drafts, loaded, refreshing, loadError, approving, approveErrors, notices,
    refresh, setDraft, resetDraft, approve, dismissNotice,
  };
}
