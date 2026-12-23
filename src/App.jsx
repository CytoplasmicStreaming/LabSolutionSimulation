import { useEffect, useMemo, useRef, useState } from 'react';
import { LabSolutionsMain } from './components/LabSolutionsMain.jsx';
import { MethodEditor } from './components/MethodEditor.jsx';
import { RealtimeAnalysis } from './components/RealtimeAnalysis.jsx';
import { RealtimeBatch } from './components/RealtimeBatch.jsx';
import { DEFAULT_BATCH_ROWS, DEFAULT_METHOD } from './data/defaults.js';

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
    /** @type {MethodParams} */
    const parsed = JSON.parse(raw);
    if (parsed && parsed.pump && parsed.acq && parsed.pda) return parsed;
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

export default function App() {
  /** @type {[ScreenId, import('react').Dispatch<import('react').SetStateAction<ScreenId>>]} */
  const [screen, setScreen] = useState('main');
  /** @type {[MethodTabId, import('react').Dispatch<import('react').SetStateAction<MethodTabId>>]} */
  const [methodTab, setMethodTab] = useState('acq');

  /** @type {[MethodParams, import('react').Dispatch<import('react').SetStateAction<MethodParams>>]} */
  const [activeMethod, setActiveMethod] = useState(() => loadSavedMethod());
  /** @type {[MethodParams, import('react').Dispatch<import('react').SetStateAction<MethodParams>>]} */
  const [draftMethod, setDraftMethod] = useState(() => loadSavedMethod());

  /** @type {[{ message?: string, tone: StatusTone }, import('react').Dispatch<import('react').SetStateAction<{ message?: string, tone: StatusTone }>>]} */
  const [methodStatus, setMethodStatus] = useState({
    message: undefined,
    tone: 'neutral',
  });

  /** @type {[BatchRow[], import('react').Dispatch<import('react').SetStateAction<BatchRow[]>>]} */
  const [batchRows, setBatchRows] = useState(() => loadSavedBatch());

  /** @type {[InstrumentState, import('react').Dispatch<import('react').SetStateAction<InstrumentState>>]} */
  const [instrument, setInstrument] = useState({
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
  });

  const isMethodDirty = useMemo(
    () => JSON.stringify(draftMethod) !== JSON.stringify(activeMethod),
    [draftMethod, activeMethod]
  );

  // Persist batch rows whenever user edits them
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BATCH_KEY, JSON.stringify(batchRows));
    } catch {
      // Ignore storage quota errors
    }
  }, [batchRows]);

  const batchRowsRef = useRef(batchRows);
  useEffect(() => {
    batchRowsRef.current = batchRows;
  }, [batchRows]);

  const stopTimeRef = useRef(activeMethod.acq.stopTime);
  useEffect(() => {
    stopTimeRef.current = activeMethod.acq.stopTime;
  }, [activeMethod.acq.stopTime]);

  const instrumentRef = useRef(instrument);
  useEffect(() => {
    instrumentRef.current = instrument;
  }, [instrument]);

  // Unified simulation timer for Single Run, Batch Sequence, and AutoPurge
  useEffect(() => {
    if (instrument.mode === 'acquiring') {
      if (instrument.batchRunning && instrument.batchPaused) return undefined;
      const tickMs = 80;
      const runDurationSec = instrument.batchRunning ? 4.2 : 5.5;

      const timer = window.setInterval(() => {
        const prev = instrumentRef.current;
        if (prev.mode !== 'acquiring') return;
        if (prev.batchRunning && prev.batchPaused) return;

        const stopT = Math.max(2, stopTimeRef.current || 15);
        const stepMin = (tickMs / 1000 / runDurationSec) * stopT;
        const nextTime = prev.currentTime + stepMin;

        if (nextTime < stopT) {
          setInstrument((curr) => ({ ...curr, currentTime: Number(nextTime.toFixed(2)) }));
          return;
        }

        // Completed current injection
        if (prev.batchRunning && prev.activeBatchRowId) {
          const currentRows = batchRowsRef.current;
          const completedId = prev.activeBatchRowId;
          const curIdx = currentRows.findIndex((r) => r.id === completedId);
          const nextRow = currentRows
            .slice(curIdx + 1)
            .find((r) => r.status !== 'completed');

          setBatchRows((rows) =>
            rows.map((r) => {
              if (r.id === completedId) return { ...r, status: 'completed' };
              if (nextRow && r.id === nextRow.id) return { ...r, status: 'running' };
              return r;
            })
          );

          if (nextRow) {
            setInstrument((curr) => ({
              ...curr,
              currentTime: 0,
              activeSampleName: nextRow.sampleName,
              activeSampleType: nextRow.sampleType,
              activeInjVol: nextRow.injVol,
              activeVial: nextRow.vial,
              activeBatchRowId: nextRow.id,
            }));
          } else {
            setInstrument((curr) => ({
              ...curr,
              mode: curr.pumpOn && curr.ovenOn ? 'ready' : 'standby',
              currentTime: stopT,
              batchRunning: false,
              batchPaused: false,
              activeBatchRowId: null,
            }));
          }
          return;
        }

        setInstrument((curr) => ({
          ...curr,
          mode: curr.pumpOn && curr.ovenOn ? 'ready' : 'standby',
          currentTime: stopT,
        }));
      }, tickMs);

      return () => window.clearInterval(timer);
    }

    if (instrument.mode === 'purging') {
      const tickMs = 90;
      const purgeDurationMs = 5000;
      const stepPct = (tickMs / purgeDurationMs) * 100;

      const timer = window.setInterval(() => {
        const prev = instrumentRef.current;
        if (prev.mode !== 'purging') return;
        const nextPct = Math.min(100, prev.purgeProgress + stepPct);
        let stage = 'Pump A Line Purge (0.1% H3PO4)';
        if (nextPct >= 66) stage = 'Autosampler SIL-20A Rinse Purge';
        else if (nextPct >= 33) stage = 'Pump B Line Purge (Acetonitrile)';

        if (nextPct >= 100) {
          setMethodStatus({
            message: 'AutoPurge 시퀀스가 완료되었습니다. 컬럼 안정화 준비가 되었습니다.',
            tone: 'success',
          });
          setInstrument((curr) => ({
            ...curr,
            mode: curr.pumpOn && curr.ovenOn ? 'ready' : 'standby',
            purgeProgress: 0,
            purgeStage: '',
          }));
          return;
        }

        setInstrument((curr) => ({ ...curr, purgeProgress: nextPct, purgeStage: stage }));
      }, tickMs);

      return () => window.clearInterval(timer);
    }

    return undefined;
  }, [instrument.mode, instrument.batchRunning, instrument.batchPaused]);

  /**
   * @param {ScreenId} target
   * @param {MethodTabId} [initialMethodTab]
   */
  const handleNavigate = (target, initialMethodTab) => {
    setScreen(target);
    if (target === 'method' && initialMethodTab) {
      setMethodTab(initialMethodTab);
    }
  };

  const handleTogglePump = () => {
    setInstrument((prev) => {
      const nextPump = !prev.pumpOn;
      return {
        ...prev,
        pumpOn: nextPump,
        mode:
          prev.mode === 'acquiring' && !nextPump
            ? 'standby'
            : prev.mode === 'purging'
            ? 'purging'
            : nextPump && prev.ovenOn
            ? 'ready'
            : 'standby',
      };
    });
  };

  const handleToggleOven = () => {
    setInstrument((prev) => {
      const nextOven = !prev.ovenOn;
      return {
        ...prev,
        ovenOn: nextOven,
        mode:
          prev.mode === 'acquiring' || prev.mode === 'purging'
            ? prev.mode
            : prev.pumpOn && nextOven
            ? 'ready'
            : 'standby',
      };
    });
  };

  const handleDownloadMethod = () => {
    setActiveMethod(draftMethod);
    setMethodStatus({
      message: '메소드 파라미터가 Prominence LC-20 기기로 Download 되었습니다.',
      tone: 'success',
    });
  };

  const handleSaveMethod = () => {
    try {
      localStorage.setItem(STORAGE_METHOD_KEY, JSON.stringify(draftMethod));
      setMethodStatus({
        message: `${draftMethod.fileName} 파일이 브라우저 저장소에 저장되었습니다.`,
        tone: 'success',
      });
    } catch {
      setMethodStatus({
        message: '저장소 용량이 부족하여 저장에 실패했습니다.',
        tone: 'error',
      });
    }
  };

  const handleResetDefaults = () => {
    setDraftMethod(DEFAULT_METHOD);
    setActiveMethod(DEFAULT_METHOD);
    try {
      localStorage.setItem(STORAGE_METHOD_KEY, JSON.stringify(DEFAULT_METHOD));
    } catch {
      // ignore
    }
    setMethodStatus({
      message: '기본 Paraben_Gradient_LC20.lcm 파라미터로 초기화되었습니다.',
      tone: 'neutral',
    });
  };

  const handleStartAutoPurge = () => {
    setInstrument((prev) => ({
      ...prev,
      pumpOn: true,
      mode: 'purging',
      purgeProgress: 2,
      purgeStage: 'Pump A Line Purge (0.1% H3PO4)',
    }));
    setMethodStatus({
      message: 'AutoPurge 시퀀스가 실행 중입니다. 상단 Realtime Monitor에서도 확인할 수 있습니다.',
      tone: 'warning',
    });
  };

  const handleStartSingleRun = () => {
    setInstrument((prev) => ({
      ...prev,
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
    }));
  };

  const handleStopRun = () => {
    setInstrument((prev) => ({
      ...prev,
      mode: prev.pumpOn && prev.ovenOn ? 'ready' : 'standby',
      batchRunning: false,
      batchPaused: false,
      activeBatchRowId: null,
    }));
    setBatchRows((rows) =>
      rows.map((r) => (r.status === 'running' ? { ...r, status: 'pending' } : r))
    );
  };

  const handleResetRun = () => {
    setInstrument((prev) => ({
      ...prev,
      mode: prev.pumpOn && prev.ovenOn ? 'ready' : 'standby',
      currentTime: 0,
      activeSampleName: null,
      activeSampleType: null,
      batchRunning: false,
      batchPaused: false,
      activeBatchRowId: null,
    }));
  };

  const handleStartBatch = () => {
    const hasPending = batchRows.some((r) => r.status !== 'completed');
    /** @type {BatchRow[]} */
    const sourceRows = hasPending
      ? batchRows
      : batchRows.map((r) => ({ ...r, status: 'pending' }));

    const firstRow = sourceRows.find((r) => r.status !== 'completed');
    if (!firstRow) return;

    setBatchRows(
      sourceRows.map((r) =>
        r.id === firstRow.id ? { ...r, status: 'running' } : r
      )
    );
    setInstrument((prev) => ({
      ...prev,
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
    }));
  };

  const handlePauseBatch = () => {
    setInstrument((prev) => ({ ...prev, batchPaused: true }));
  };

  const handleResumeBatch = () => {
    setInstrument((prev) => ({ ...prev, batchPaused: false }));
  };

  const handleResetBatchStatuses = () => {
    setBatchRows((rows) => rows.map((r) => ({ ...r, status: 'pending' })));
    setInstrument((prev) => ({
      ...prev,
      currentTime: 0,
      activeBatchRowId: null,
      batchRunning: false,
      batchPaused: false,
    }));
  };

  if (screen === 'main') {
    return (
      <LabSolutionsMain
        onNavigate={handleNavigate}
        activeMethod={activeMethod}
        instrument={instrument}
        onTogglePump={handleTogglePump}
        onToggleOven={handleToggleOven}
      />
    );
  }

  if (screen === 'method') {
    return (
      <MethodEditor
        onNavigate={(s) => handleNavigate(s)}
        draftMethod={draftMethod}
        activeMethod={activeMethod}
        onChangeDraft={setDraftMethod}
        activeTab={methodTab}
        onChangeTab={setMethodTab}
        isDirty={isMethodDirty}
        statusMessage={methodStatus.message}
        statusTone={methodStatus.tone}
        onDownload={handleDownloadMethod}
        onSave={handleSaveMethod}
        onResetDefaults={handleResetDefaults}
        instrument={instrument}
        onTogglePump={handleTogglePump}
        onToggleOven={handleToggleOven}
        onStartAutoPurge={handleStartAutoPurge}
      />
    );
  }

  if (screen === 'batch') {
    return (
      <RealtimeBatch
        onNavigate={(s) => handleNavigate(s)}
        activeMethod={activeMethod}
        rows={batchRows}
        onChangeRows={setBatchRows}
        instrument={instrument}
        onTogglePump={handleTogglePump}
        onToggleOven={handleToggleOven}
        onStartBatch={handleStartBatch}
        onPauseBatch={handlePauseBatch}
        onResumeBatch={handleResumeBatch}
        onStopBatch={handleStopRun}
        onResetBatchStatuses={handleResetBatchStatuses}
      />
    );
  }

  return (
    <RealtimeAnalysis
      onNavigate={handleNavigate}
      activeMethod={activeMethod}
      instrument={instrument}
      onTogglePump={handleTogglePump}
      onToggleOven={handleToggleOven}
      onStartSingleRun={handleStartSingleRun}
      onStopRun={handleStopRun}
      onResetRun={handleResetRun}
    />
  );
}
