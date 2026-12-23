import { createLabSolutionsMain } from './components/LabSolutionsMain.js';
import { createMethodEditor } from './components/MethodEditor.js';
import { createRealtimeAnalysis } from './components/RealtimeAnalysis.js';
import { createRealtimeBatch } from './components/RealtimeBatch.js';
import { DEFAULT_BATCH_ROWS, DEFAULT_METHOD, normalizeMethod } from './data/defaults.js';
import { clearChildren } from './utils/dom.js';

/**
 * @typedef {import('./types/lc20.js').BatchRow} BatchRow
 * @typedef {import('./types/lc20.js').InstrumentState} InstrumentState
 * @typedef {import('./types/lc20.js').MethodParams} MethodParams
 * @typedef {import('./types/lc20.js').MethodTabId} MethodTabId
 * @typedef {import('./types/lc20.js').ScreenId} ScreenId
 * @typedef {import('./types/lc20.js').StatusTone} StatusTone
 */

const STORAGE_METHOD_KEY = 'lc20_saved_method_v1';
const STORAGE_BATCH_KEY = 'lc20_batch_rows_v1';

/**
 * Load the persisted method configuration from localStorage.
 * @returns {MethodParams}
 */
function loadSavedMethod() {
  try {
    const raw = localStorage.getItem(STORAGE_METHOD_KEY);
    if (!raw) return DEFAULT_METHOD;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.pump && parsed.acq && parsed.pda) return normalizeMethod(parsed);
  } catch {
    // Fallback to default method if storage is unreadable
  }
  return DEFAULT_METHOD;
}

/**
 * Load the persisted batch rows from localStorage.
 * @returns {BatchRow[]}
 */
function loadSavedBatch() {
  try {
    const raw = localStorage.getItem(STORAGE_BATCH_KEY);
    if (!raw) return DEFAULT_BATCH_ROWS;
    /** @type {BatchRow[]} */
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((row) => ({ ...row, status: 'pending' }));
    }
  } catch {
    // Fallback to default batch rows
  }
  return DEFAULT_BATCH_ROWS;
}

/**
 * Mount the pure Vanilla JS LabSolutions Sim application into the given root element.
 * @param {HTMLElement} root
 * @returns {() => void} cleanup function
 */
export function createApp(root) {
  /** @type {ScreenId} */
  let screen = 'main';
  /** @type {MethodTabId} */
  let methodTab = 'acq';
  /** @type {MethodParams} */
  let activeMethod = loadSavedMethod();
  /** @type {MethodParams} */
  let draftMethod = loadSavedMethod();
  /** @type {{ message?: string, tone: StatusTone }} */
  let methodStatus = { message: undefined, tone: 'neutral' };
  /** @type {BatchRow[]} */
  let batchRows = loadSavedBatch();
  /** @type {InstrumentState} */
  let instrument = {
    pumpOn: true,
    ovenOn: true,
    lampOn: true,
    mode: 'ready',
    currentTime: 0,
    activeSampleName: null,
    activeSampleType: null,
    activeInjVol: 10.0,
    activeVial: 1,
    batchRunning: false,
    batchPaused: false,
    activeBatchRowId: null,
    purgeProgress: 0,
    purgeStage: '',
  };

  /** @type {number | null} */
  let timerId = null;
  /** @type {'none' | 'acquire' | 'purge'} */
  let activeTimerKind = 'none';

  /** @type {{ destroy: () => void } | null} */
  let currentView = null;
  /** @type {ReturnType<typeof createLabSolutionsMain> | null} */
  let mainView = null;
  /** @type {ReturnType<typeof createRealtimeAnalysis> | null} */
  let realtimeView = null;
  /** @type {ReturnType<typeof createMethodEditor> | null} */
  let methodView = null;
  /** @type {ReturnType<typeof createRealtimeBatch> | null} */
  let batchView = null;

  const isMethodDirty = () => JSON.stringify(draftMethod) !== JSON.stringify(activeMethod);

  const persistBatch = () => {
    try {
      localStorage.setItem(STORAGE_BATCH_KEY, JSON.stringify(batchRows));
    } catch {
      // Ignore storage quota errors
    }
  };

  const syncCurrentView = () => {
    if (screen === 'main' && mainView) {
      mainView.updateStatus(activeMethod, instrument);
    } else if (screen === 'realtime' && realtimeView) {
      realtimeView.update(activeMethod, instrument);
    } else if (screen === 'method' && methodView) {
      methodView.update({
        draftMethod,
        activeMethod,
        activeTab: methodTab,
        isDirty: isMethodDirty(),
        statusMessage: methodStatus.message,
        statusTone: methodStatus.tone,
        instrument,
      });
    } else if (screen === 'batch' && batchView) {
      batchView.update(activeMethod, batchRows, instrument);
    }
  };

  const clearTimer = () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    activeTimerKind = 'none';
  };

  const reconcileTimer = () => {
    const wantsAcquire =
      instrument.mode === 'acquiring' && !(instrument.batchRunning && instrument.batchPaused);
    const wantsPurge = instrument.mode === 'purging';

    if (wantsAcquire) {
      if (activeTimerKind === 'acquire') return;
      clearTimer();
      activeTimerKind = 'acquire';
      const tickMs = 80;
      const runDurationSec = instrument.batchRunning ? 4.2 : 5.5;

      timerId = window.setInterval(() => {
        if (instrument.mode !== 'acquiring') {
          clearTimer();
          return;
        }
        if (instrument.batchRunning && instrument.batchPaused) {
          clearTimer();
          return;
        }

        const stopT = Math.max(2, activeMethod.acq.stopTime || 15);
        const stepMin = (tickMs / 1000 / runDurationSec) * stopT;
        const nextTime = instrument.currentTime + stepMin;

        if (nextTime < stopT) {
          instrument = { ...instrument, currentTime: Number(nextTime.toFixed(2)) };
          syncCurrentView();
          return;
        }

        if (instrument.batchRunning && instrument.activeBatchRowId) {
          const completedId = instrument.activeBatchRowId;
          const curIdx = batchRows.findIndex((r) => r.id === completedId);
          const nextRow = batchRows.slice(curIdx + 1).find((r) => r.status !== 'completed');

          batchRows = batchRows.map((r) => {
            if (r.id === completedId) return { ...r, status: 'completed' };
            if (nextRow && r.id === nextRow.id) return { ...r, status: 'running' };
            return r;
          });
          persistBatch();

          if (nextRow) {
            instrument = {
              ...instrument,
              currentTime: 0,
              activeSampleName: nextRow.sampleName,
              activeSampleType: nextRow.sampleType,
              activeInjVol: nextRow.injVol,
              activeVial: nextRow.vial,
              activeBatchRowId: nextRow.id,
            };
          } else {
            instrument = {
              ...instrument,
              mode: instrument.pumpOn && instrument.ovenOn ? 'ready' : 'standby',
              currentTime: stopT,
              batchRunning: false,
              batchPaused: false,
              activeBatchRowId: null,
            };
            clearTimer();
          }
          syncCurrentView();
          return;
        }

        instrument = {
          ...instrument,
          mode: instrument.pumpOn && instrument.ovenOn ? 'ready' : 'standby',
          currentTime: stopT,
        };
        clearTimer();
        syncCurrentView();
      }, tickMs);
      return;
    }

    if (wantsPurge) {
      if (activeTimerKind === 'purge') return;
      clearTimer();
      activeTimerKind = 'purge';
      const tickMs = 90;
      const purgeDurationMs = 5000;
      const stepPct = (tickMs / purgeDurationMs) * 100;

      timerId = window.setInterval(() => {
        if (instrument.mode !== 'purging') {
          clearTimer();
          return;
        }
        const nextPct = Math.min(100, instrument.purgeProgress + stepPct);
        let stage = 'Pump A Line Purge (0.1% H3PO4)';
        if (nextPct >= 66) stage = 'Autosampler SIL-20A Rinse Purge';
        else if (nextPct >= 33) stage = 'Pump B Line Purge (Acetonitrile)';

        if (nextPct >= 100) {
          methodStatus = {
            message: 'AutoPurge 시퀀스가 완료되었습니다. 컬럼 안정화 준비가 되었습니다.',
            tone: 'success',
          };
          instrument = {
            ...instrument,
            mode: instrument.pumpOn && instrument.ovenOn ? 'ready' : 'standby',
            purgeProgress: 0,
            purgeStage: '',
          };
          clearTimer();
          syncCurrentView();
          return;
        }

        instrument = { ...instrument, purgeProgress: nextPct, purgeStage: stage };
        syncCurrentView();
      }, tickMs);
      return;
    }

    clearTimer();
  };

  /**
   * @param {ScreenId} target
   * @param {MethodTabId} [initialMethodTab]
   */
  const handleNavigate = (target, initialMethodTab) => {
    screen = target;
    if (target === 'method' && initialMethodTab) {
      methodTab = initialMethodTab;
    }
    mountScreen();
  };

  const handleTogglePump = () => {
    const nextPump = !instrument.pumpOn;
    instrument = {
      ...instrument,
      pumpOn: nextPump,
      mode:
        instrument.mode === 'acquiring' && !nextPump
          ? 'standby'
          : instrument.mode === 'purging'
          ? 'purging'
          : nextPump && instrument.ovenOn
          ? 'ready'
          : 'standby',
    };
    reconcileTimer();
    syncCurrentView();
  };

  const handleToggleOven = () => {
    const nextOven = !instrument.ovenOn;
    instrument = {
      ...instrument,
      ovenOn: nextOven,
      mode:
        instrument.mode === 'acquiring' || instrument.mode === 'purging'
          ? instrument.mode
          : instrument.pumpOn && nextOven
          ? 'ready'
          : 'standby',
    };
    reconcileTimer();
    syncCurrentView();
  };

  const handleDownloadMethod = () => {
    activeMethod = draftMethod;
    methodStatus = {
      message: '메소드 파라미터가 Prominence LC-20 기기로 Download 되었습니다.',
      tone: 'success',
    };
    syncCurrentView();
  };

  const handleSaveMethod = () => {
    try {
      localStorage.setItem(STORAGE_METHOD_KEY, JSON.stringify(draftMethod));
      methodStatus = {
        message: `${draftMethod.fileName} 파일이 브라우저 저장소에 저장되었습니다.`,
        tone: 'success',
      };
    } catch {
      methodStatus = {
        message: '저장소 용량이 부족하여 저장에 실패했습니다.',
        tone: 'error',
      };
    }
    syncCurrentView();
  };

  const handleResetDefaults = () => {
    draftMethod = DEFAULT_METHOD;
    activeMethod = DEFAULT_METHOD;
    try {
      localStorage.setItem(STORAGE_METHOD_KEY, JSON.stringify(DEFAULT_METHOD));
    } catch {
      // ignore
    }
    methodStatus = {
      message: '기본 Paraben_Gradient_LC20.lcm 파라미터로 초기화되었습니다.',
      tone: 'neutral',
    };
    if (screen === 'method' && methodView) {
      methodView.resetPanels(draftMethod);
    }
    syncCurrentView();
  };

  const handleStartAutoPurge = () => {
    instrument = {
      ...instrument,
      pumpOn: true,
      mode: 'purging',
      purgeProgress: 2,
      purgeStage: 'Pump A Line Purge (0.1% H3PO4)',
    };
    methodStatus = {
      message: 'AutoPurge 시퀀스가 실행 중입니다. 상단 Realtime Monitor에서도 확인할 수 있습니다.',
      tone: 'warning',
    };
    reconcileTimer();
    syncCurrentView();
  };

  const handleStartSingleRun = () => {
    instrument = {
      ...instrument,
      pumpOn: true,
      mode: 'acquiring',
      currentTime: 0,
      activeSampleName: 'Single_Standard_Run',
      activeSampleType: 'Standard',
      activeInjVol: 10.0,
      activeVial: 1,
      batchRunning: false,
      batchPaused: false,
      activeBatchRowId: null,
    };
    reconcileTimer();
    syncCurrentView();
  };

  const handleStopRun = () => {
    instrument = {
      ...instrument,
      mode: instrument.pumpOn && instrument.ovenOn ? 'ready' : 'standby',
      batchRunning: false,
      batchPaused: false,
      activeBatchRowId: null,
    };
    batchRows = batchRows.map((r) => (r.status === 'running' ? { ...r, status: 'pending' } : r));
    persistBatch();
    reconcileTimer();
    syncCurrentView();
  };

  const handleResetRun = () => {
    instrument = {
      ...instrument,
      mode: instrument.pumpOn && instrument.ovenOn ? 'ready' : 'standby',
      currentTime: 0,
      activeSampleName: null,
      activeSampleType: null,
      batchRunning: false,
      batchPaused: false,
      activeBatchRowId: null,
    };
    reconcileTimer();
    syncCurrentView();
  };

  const handleStartBatch = () => {
    const hasPending = batchRows.some((r) => r.status !== 'completed');
    const sourceRows = hasPending
      ? batchRows
      : batchRows.map((r) => ({ ...r, status: /** @type {const} */ ('pending') }));
    const firstRow = sourceRows.find((r) => r.status !== 'completed');
    if (!firstRow) return;

    batchRows = sourceRows.map((r) => (r.id === firstRow.id ? { ...r, status: 'running' } : r));
    persistBatch();
    instrument = {
      ...instrument,
      pumpOn: true,
      mode: 'acquiring',
      currentTime: 0,
      activeSampleName: firstRow.sampleName,
      activeSampleType: firstRow.sampleType,
      activeInjVol: firstRow.injVol,
      activeVial: firstRow.vial,
      batchRunning: true,
      batchPaused: false,
      activeBatchRowId: firstRow.id,
    };
    reconcileTimer();
    syncCurrentView();
  };

  const handlePauseBatch = () => {
    instrument = { ...instrument, batchPaused: true };
    reconcileTimer();
    syncCurrentView();
  };

  const handleResumeBatch = () => {
    instrument = { ...instrument, batchPaused: false };
    reconcileTimer();
    syncCurrentView();
  };

  const handleResetBatchStatuses = () => {
    batchRows = batchRows.map((r) => ({ ...r, status: 'pending' }));
    persistBatch();
    instrument = {
      ...instrument,
      currentTime: 0,
      activeBatchRowId: null,
      batchRunning: false,
      batchPaused: false,
    };
    reconcileTimer();
    syncCurrentView();
  };

  const mountScreen = () => {
    if (currentView) currentView.destroy();
    mainView = null;
    realtimeView = null;
    methodView = null;
    batchView = null;
    clearChildren(root);

    if (screen === 'main') {
      mainView = createLabSolutionsMain({
        onNavigate: handleNavigate,
        activeMethod,
        instrument,
        onTogglePump: handleTogglePump,
        onToggleOven: handleToggleOven,
      });
      currentView = mainView;
      root.appendChild(mainView.element);
      return;
    }

    if (screen === 'method') {
      methodView = createMethodEditor({
        onNavigate: (s) => handleNavigate(s),
        draftMethod,
        activeMethod,
        onChangeDraft: (next) => {
          draftMethod = next;
          syncCurrentView();
        },
        activeTab: methodTab,
        onChangeTab: (tab) => {
          methodTab = tab;
        },
        isDirty: isMethodDirty(),
        statusMessage: methodStatus.message,
        statusTone: methodStatus.tone,
        onDownload: handleDownloadMethod,
        onSave: handleSaveMethod,
        onResetDefaults: handleResetDefaults,
        instrument,
        onTogglePump: handleTogglePump,
        onToggleOven: handleToggleOven,
        onStartAutoPurge: handleStartAutoPurge,
      });
      currentView = methodView;
      root.appendChild(methodView.element);
      return;
    }

    if (screen === 'batch') {
      batchView = createRealtimeBatch({
        onNavigate: (s) => handleNavigate(s),
        activeMethod,
        rows: batchRows,
        onChangeRows: (next) => {
          batchRows = next;
          persistBatch();
          syncCurrentView();
        },
        instrument,
        onTogglePump: handleTogglePump,
        onToggleOven: handleToggleOven,
        onStartBatch: handleStartBatch,
        onPauseBatch: handlePauseBatch,
        onResumeBatch: handleResumeBatch,
        onStopBatch: handleStopRun,
        onResetBatchStatuses: handleResetBatchStatuses,
      });
      currentView = batchView;
      root.appendChild(batchView.element);
      return;
    }

    realtimeView = createRealtimeAnalysis({
      onNavigate: handleNavigate,
      activeMethod,
      instrument,
      onTogglePump: handleTogglePump,
      onToggleOven: handleToggleOven,
      onStartSingleRun: handleStartSingleRun,
      onStopRun: handleStopRun,
      onResetRun: handleResetRun,
    });
    currentView = realtimeView;
    root.appendChild(realtimeView.element);
  };

  mountScreen();

  return () => {
    clearTimer();
    if (currentView) currentView.destroy();
    clearChildren(root);
  };
}
