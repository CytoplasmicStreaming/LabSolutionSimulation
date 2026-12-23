import { generateChromatogram } from '../data/defaults.js';
import { clearChildren, el } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import { createAssistantBar } from './AssistantBar.js';
import { createChromatogramChart } from './ChromatogramChart.js';
import { createInstrumentStatusPanel } from './InstrumentStatusPanel.js';

/**
 * @typedef {import('../types/lc20.js').BatchRow} BatchRow
 * @typedef {import('../types/lc20.js').InstrumentState} InstrumentState
 * @typedef {import('../types/lc20.js').MethodParams} MethodParams
 * @typedef {import('../types/lc20.js').SampleType} SampleType
 * @typedef {import('../types/lc20.js').ScreenId} ScreenId
 */

/**
 * Create the Realtime Batch sequence editor and runner screen in pure DOM JS.
 * @param {{
 *   onNavigate: (screen: ScreenId) => void,
 *   activeMethod: MethodParams,
 *   rows: BatchRow[],
 *   onChangeRows: (next: BatchRow[]) => void,
 *   instrument: InstrumentState,
 *   onTogglePump: () => void,
 *   onToggleOven: () => void,
 *   onStartBatch: () => void,
 *   onPauseBatch: () => void,
 *   onResumeBatch: () => void,
 *   onStopBatch: () => void,
 *   onResetBatchStatuses: () => void
 * }} options
 * @returns {{
 *   element: HTMLElement,
 *   update: (activeMethod: MethodParams, rows: BatchRow[], instrument: InstrumentState) => void,
 *   destroy: () => void
 * }}
 */
export function createRealtimeBatch({
  onNavigate,
  activeMethod,
  rows: initialRows,
  onChangeRows,
  instrument: initialInstrument,
  onTogglePump,
  onToggleOven,
  onStartBatch,
  onPauseBatch,
  onResumeBatch,
  onStopBatch,
  onResetBatchStatuses,
}) {
  let currentMethod = activeMethod;
  let rows = initialRows;
  let instrument = initialInstrument;
  /** @type {string | null} */
  let selectedId = rows[0]?.id ?? null;
  let lastStructuralKey = '';

  const sideBar = createAssistantBar({
    currentScreen: 'batch',
    onNavigate: (s) => onNavigate(s),
  });
  const statusPanel = createInstrumentStatusPanel({
    activeMethod,
    instrument,
    onTogglePump,
    onToggleOven,
  });

  const addRowBtn = el(
    'button',
    {
      type: 'button',
      onClick: () => {
        const nextNum = rows.length + 1;
        const maxVial = rows.reduce((m, r) => Math.max(m, r.vial), 0);
        /** @type {BatchRow} */
        const newRow = {
          id: `row-${Date.now()}`,
          vial: maxVial + 1,
          sampleName: `Sample_New_${nextNum}`,
          sampleType: 'Unknown',
          methodFile: currentMethod.fileName,
          dataFile: `Sample_${String(nextNum).padStart(3, '0')}.lcd`,
          injVol: 10.0,
          status: 'pending',
        };
        selectedId = newRow.id;
        onChangeRows([...rows, newRow]);
      },
      className:
        'clay-btn-surface inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[14px] bg-white text-[#181A1F] text-[13px] font-semibold cursor-pointer hover:bg-[#F2F3F5] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap',
    },
    icon('plus', 'w-4 h-4 text-[#1F2329]'),
    'Add Row'
  );

  const resetQueueBtn = el(
    'button',
    {
      type: 'button',
      onClick: onResetBatchStatuses,
      className:
        'clay-btn-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[14px] bg-[#F2F3F5] text-[#4B5058] text-[12px] font-semibold cursor-pointer hover:text-[#181A1F] whitespace-nowrap',
    },
    icon('rotateCcw', 'w-3.5 h-3.5'),
    'Reset Queue'
  );

  const startBatchBtn = el(
    'button',
    {
      type: 'button',
      onClick: onStartBatch,
      className:
        'clay-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[14px] bg-[#1F2329] text-white text-[13px] font-semibold cursor-pointer hover:bg-[#343942] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap',
    },
    icon('play', 'w-4 h-4'),
    'Start Batch'
  );

  const pauseResumeBtn = el('button', {
    type: 'button',
    onClick: () => (instrument.batchPaused ? onResumeBatch() : onPauseBatch()),
    className:
      'clay-btn-surface inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[14px] bg-[#F7F1E1] text-[#713F12] text-[13px] font-semibold cursor-pointer whitespace-nowrap',
  });

  const stopBatchBtn = el(
    'button',
    {
      type: 'button',
      onClick: onStopBatch,
      className:
        'clay-btn-surface inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[14px] bg-[#F9E5E5] text-[#7F1D1D] text-[13px] font-semibold cursor-pointer whitespace-nowrap',
    },
    icon('square', 'w-4 h-4'),
    'Stop Batch'
  );

  const progressLabelEl = el('span');
  const activeVialSpan = el('span');
  const activeTimeSpan = el('span');
  const activeBarFill = el('div', { className: 'h-full bg-[#1F2329] transition-all duration-150' });
  const activeBarBox = el(
    'div',
    { className: 'flex flex-col gap-1.5', hidden: true },
    el(
      'div',
      {
        className:
          'flex items-center justify-between text-[12px] font-mono tabular-nums text-[#4B5058]',
      },
      activeVialSpan,
      activeTimeSpan
    ),
    el('div', { className: 'h-2 rounded-full bg-[#E9EBEE] overflow-hidden' }, activeBarFill)
  );

  const tbody = el('tbody', { className: 'divide-y divide-[#E2E4E8]' });

  const previewFileEl = el('span', { className: 'font-mono font-semibold text-[#181A1F]' });
  const previewMetaEl = el('span', {
    className: 'font-mono text-[12px] text-[#4B5058] tabular-nums',
  });
  const previewChart = createChromatogramChart({
    points: [],
    peaks: [],
    stopTime: activeMethod.acq.stopTime,
    showGradient: true,
    showPeakLabels: true,
    heightClass: 'h-44',
    currentTime: null,
  });
  const previewWrap = el(
    'div',
    { className: 'flex flex-col gap-2 pt-2', hidden: true },
    el('div', { className: 'flex flex-wrap items-center justify-between gap-2 text-[13px]' }, previewFileEl, previewMetaEl),
    previewChart.element
  );

  /**
   * Mutate a single row inline without triggering a full table rebuild so input focus stays intact.
   * @param {string} id
   * @param {Partial<BatchRow>} patch
   */
  const patchRowInline = (id, patch) => {
    const nextRows = rows.map((r) => (r.id === id ? { ...r, ...patch } : r));
    rows = nextRows;
    lastStructuralKey = computeStructuralKey();
    onChangeRows(nextRows);
    syncPreview();
  };

  /** @param {string} id */
  const deleteRow = (id) => {
    const next = rows.filter((r) => r.id !== id);
    if (selectedId === id) selectedId = next[0]?.id ?? null;
    onChangeRows(next);
  };

  /** @param {BatchRow} row */
  const duplicateRow = (row) => {
    const idx = rows.findIndex((r) => r.id === row.id);
    /** @type {BatchRow} */
    const copy = {
      ...row,
      id: `row-${Date.now()}`,
      vial: row.vial + 1,
      sampleName: `${row.sampleName}_copy`,
      dataFile: row.dataFile.replace('.lcd', '_rep.lcd'),
      status: 'pending',
    };
    const next = [...rows];
    next.splice(idx + 1, 0, copy);
    selectedId = copy.id;
    onChangeRows(next);
  };

  /**
   * @param {string} id
   * @param {-1 | 1} dir
   */
  const moveRow = (id, dir) => {
    const idx = rows.findIndex((r) => r.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= rows.length) return;
    const next = [...rows];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChangeRows(next);
  };

  const computeStructuralKey = () =>
    JSON.stringify({
      selectedId,
      running: instrument.batchRunning,
      activeId: instrument.activeBatchRowId,
      rows: rows.map((r) => `${r.id}:${r.status}`),
    });

  const renderRows = () => {
    clearChildren(tbody);
    if (rows.length === 0) {
      tbody.appendChild(
        el(
          'tr',
          null,
          el(
            'td',
            { colSpan: 9, className: 'px-4 py-8 text-center text-[13px] text-[#4B5058]' },
            '등록된 시료가 없습니다.'
          )
        )
      );
      return;
    }

    rows.forEach((row, idx) => {
      const isSelected = selectedId === row.id;
      const isRunningRow = instrument.batchRunning && instrument.activeBatchRowId === row.id;
      const rowBg = isRunningRow
        ? 'bg-[#E4F2F0]'
        : isSelected
        ? 'bg-[#F2F3F5]'
        : 'hover:bg-[#F6F6F7]';
      const statusText = row.status === 'completed' ? 'Done' : isRunningRow ? 'Running' : 'Pending';
      const statusColor =
        row.status === 'completed'
          ? 'text-[#181A1F]'
          : isRunningRow
          ? 'text-[#115E59]'
          : 'text-[#4B5058]';

      const typeSelectClass = (/** @type {SampleType} */ type) =>
        `px-2 py-1 rounded-[8px] bg-transparent border border-transparent hover:border-[#CFD3DA] focus:bg-white focus:border-[#1F2329] text-[12px] font-semibold focus:outline-none ${
          type === 'Standard'
            ? 'text-[#181A1F]'
            : type === 'QC'
            ? 'text-[#115E59]'
            : 'text-[#4B5058]'
        }`;

      const selectEl = el(
        'select',
        {
          disabled: instrument.batchRunning,
          value: row.sampleType,
          onClick: (e) => e.stopPropagation(),
          onChange: (e) => {
            const nextType = /** @type {SampleType} */ (
              /** @type {HTMLSelectElement} */ (e.target).value
            );
            selectEl.className = typeSelectClass(nextType);
            patchRowInline(row.id, { sampleType: nextType });
          },
          className: typeSelectClass(row.sampleType),
        },
        ['Unknown', 'Standard', 'Blank', 'QC'].map((t) => el('option', { value: t }, t))
      );

      tbody.appendChild(
        el(
          'tr',
          {
            className: `transition-colors cursor-pointer ${rowBg}`,
            onClick: () => {
              selectedId = row.id;
              lastStructuralKey = computeStructuralKey();
              renderRows();
              syncPreview();
            },
          },
          el('td', { className: 'px-3 py-2 font-mono text-[12px] tabular-nums text-[#4B5058]' }, idx + 1),
          el(
            'td',
            { className: 'px-2 py-2' },
            el('input', {
              type: 'number',
              min: '1',
              max: '105',
              disabled: instrument.batchRunning,
              value: row.vial,
              onClick: (e) => e.stopPropagation(),
              onInput: (e) =>
                patchRowInline(row.id, {
                  vial: Number(/** @type {HTMLInputElement} */ (e.target).value) || 1,
                }),
              className:
                'w-16 px-2 py-1 rounded-[8px] bg-transparent border border-transparent hover:border-[#CFD3DA] focus:bg-white focus:border-[#1F2329] font-mono text-[13px] tabular-nums focus:outline-none',
            })
          ),
          el(
            'td',
            { className: 'px-2 py-2' },
            el('input', {
              type: 'text',
              disabled: instrument.batchRunning,
              value: row.sampleName,
              onClick: (e) => e.stopPropagation(),
              onInput: (e) =>
                patchRowInline(row.id, {
                  sampleName: /** @type {HTMLInputElement} */ (e.target).value,
                }),
              className:
                'w-full min-w-[130px] px-2 py-1 rounded-[8px] bg-transparent border border-transparent hover:border-[#CFD3DA] focus:bg-white focus:border-[#1F2329] text-[13px] text-[#181A1F] focus:outline-none',
            })
          ),
          el('td', { className: 'px-2 py-2' }, selectEl),
          el(
            'td',
            { className: 'px-3 py-2 font-mono text-[12px] text-[#4B5058] truncate max-w-[180px]' },
            row.methodFile
          ),
          el(
            'td',
            { className: 'px-2 py-2' },
            el('input', {
              type: 'text',
              disabled: instrument.batchRunning,
              value: row.dataFile,
              onClick: (e) => e.stopPropagation(),
              onInput: (e) =>
                patchRowInline(row.id, {
                  dataFile: /** @type {HTMLInputElement} */ (e.target).value,
                }),
              className:
                'w-full min-w-[125px] px-2 py-1 rounded-[8px] bg-transparent border border-transparent hover:border-[#CFD3DA] focus:bg-white focus:border-[#1F2329] font-mono text-[12px] text-[#181A1F] focus:outline-none',
            })
          ),
          el(
            'td',
            { className: 'px-2 py-2' },
            el('input', {
              type: 'number',
              step: '0.5',
              min: '0.5',
              max: '100',
              disabled: instrument.batchRunning,
              value: row.injVol,
              onClick: (e) => e.stopPropagation(),
              onInput: (e) =>
                patchRowInline(row.id, {
                  injVol: Number(/** @type {HTMLInputElement} */ (e.target).value) || 1,
                }),
              className:
                'w-16 px-2 py-1 rounded-[8px] bg-transparent border border-transparent hover:border-[#CFD3DA] focus:bg-white focus:border-[#1F2329] font-mono text-[12px] tabular-nums focus:outline-none',
            })
          ),
          el('td', { className: `px-3 py-2 text-[12px] font-semibold whitespace-nowrap ${statusColor}` }, statusText),
          el(
            'td',
            {
              className: 'px-2 py-2 text-right whitespace-nowrap',
              onClick: (e) => e.stopPropagation(),
            },
            el(
              'div',
              { className: 'inline-flex items-center gap-0.5' },
              el(
                'button',
                {
                  type: 'button',
                  'aria-label': 'Move row up',
                  disabled: idx === 0 || instrument.batchRunning,
                  onClick: () => moveRow(row.id, -1),
                  className:
                    'w-7 h-7 rounded-[8px] inline-flex items-center justify-center text-[#4B5058] hover:bg-[#E9EBEE] disabled:opacity-30 cursor-pointer',
                },
                icon('arrowUp', 'w-3.5 h-3.5')
              ),
              el(
                'button',
                {
                  type: 'button',
                  'aria-label': 'Move row down',
                  disabled: idx === rows.length - 1 || instrument.batchRunning,
                  onClick: () => moveRow(row.id, 1),
                  className:
                    'w-7 h-7 rounded-[8px] inline-flex items-center justify-center text-[#4B5058] hover:bg-[#E9EBEE] disabled:opacity-30 cursor-pointer',
                },
                icon('arrowDown', 'w-3.5 h-3.5')
              ),
              el(
                'button',
                {
                  type: 'button',
                  'aria-label': 'Duplicate row',
                  disabled: instrument.batchRunning,
                  onClick: () => duplicateRow(row),
                  className:
                    'w-7 h-7 rounded-[8px] inline-flex items-center justify-center text-[#4B5058] hover:bg-[#E9EBEE] disabled:opacity-30 cursor-pointer',
                },
                icon('copy', 'w-3.5 h-3.5')
              ),
              el(
                'button',
                {
                  type: 'button',
                  'aria-label': 'Delete row',
                  disabled: instrument.batchRunning,
                  onClick: () => deleteRow(row.id),
                  className:
                    'w-7 h-7 rounded-[8px] inline-flex items-center justify-center text-[#4B5058] hover:bg-[#F9E5E5] hover:text-[#7F1D1D] disabled:opacity-30 cursor-pointer',
                },
                icon('trash', 'w-3.5 h-3.5')
              )
            )
          )
        )
      );
    });
  };

  const syncPreview = () => {
    const selectedRow = rows.find((r) => r.id === selectedId) ?? null;
    if (!selectedRow) {
      previewWrap.hidden = true;
      return;
    }
    const isRunningThis = instrument.batchRunning && instrument.activeBatchRowId === selectedRow.id;
    if (selectedRow.status !== 'completed' && !isRunningThis) {
      previewWrap.hidden = true;
      return;
    }

    const previewData = generateChromatogram(
      currentMethod,
      selectedRow.sampleType,
      selectedRow.injVol,
      selectedRow.vial,
      isRunningThis ? Math.max(0.3, instrument.currentTime) : undefined
    );

    previewWrap.hidden = false;
    previewFileEl.textContent = selectedRow.dataFile;
    previewMetaEl.textContent = `Vial #${selectedRow.vial} · ${selectedRow.injVol.toFixed(1)} µL`;
    previewChart.update({
      points: previewData.points,
      peaks: previewData.peaks,
      stopTime: currentMethod.acq.stopTime,
      showGradient: true,
      showPeakLabels: true,
      heightClass: 'h-44',
      currentTime: isRunningThis ? instrument.currentTime : null,
      ariaLabel: `Chromatogram for ${selectedRow.sampleName}`,
    });
  };

  /**
   * @param {MethodParams} nextMethod
   * @param {BatchRow[]} nextRows
   * @param {InstrumentState} nextInstrument
   */
  const update = (nextMethod, nextRows, nextInstrument) => {
    currentMethod = nextMethod;
    rows = nextRows;
    instrument = nextInstrument;
    if (selectedId && !rows.some((r) => r.id === selectedId)) {
      selectedId = rows[0]?.id ?? null;
    }

    const completedCount = rows.filter((r) => r.status === 'completed').length;
    const activeIdx = rows.findIndex((r) => r.id === instrument.activeBatchRowId);

    addRowBtn.disabled = instrument.batchRunning;
    resetQueueBtn.hidden = instrument.batchRunning || completedCount === 0;
    startBatchBtn.hidden = instrument.batchRunning;
    startBatchBtn.disabled = rows.length === 0 || instrument.mode === 'purging';
    pauseResumeBtn.hidden = !instrument.batchRunning;
    stopBatchBtn.hidden = !instrument.batchRunning;

    if (instrument.batchRunning) {
      pauseResumeBtn.replaceChildren(
        icon(instrument.batchPaused ? 'play' : 'pause', 'w-4 h-4'),
        instrument.batchPaused ? 'Resume' : 'Pause'
      );
    }

    const progressLabel = instrument.batchRunning
      ? instrument.batchPaused
        ? `Paused (${completedCount} / ${rows.length})`
        : `Acquiring (${Math.min(rows.length, activeIdx >= 0 ? activeIdx + 1 : completedCount + 1)} / ${rows.length})`
      : completedCount === rows.length && rows.length > 0
      ? `Completed (${completedCount} / ${rows.length})`
      : `Standby (${completedCount} / ${rows.length})`;

    progressLabelEl.textContent = progressLabel;
    progressLabelEl.className = `font-mono text-[13px] font-semibold tabular-nums ${
      instrument.batchRunning ? 'text-[#115E59]' : 'text-[#4B5058]'
    }`;

    const statusMessage = instrument.batchRunning
      ? instrument.batchPaused
        ? '배치 시퀀스가 일시 중지되었습니다.'
        : `Vial #${instrument.activeVial} (${instrument.activeSampleName ?? ''}) 실행 중`
      : undefined;
    sideBar.setStatus(
      statusMessage,
      instrument.batchRunning ? (instrument.batchPaused ? 'warning' : 'success') : 'neutral'
    );

    if (instrument.batchRunning) {
      activeBarBox.hidden = false;
      activeVialSpan.textContent = `Vial #${instrument.activeVial} · ${instrument.activeSampleName ?? ''}`;
      activeTimeSpan.textContent = `${instrument.currentTime.toFixed(2)} / ${currentMethod.acq.stopTime.toFixed(2)} min`;
      activeBarFill.style.width = `${Math.min(
        100,
        (instrument.currentTime / Math.max(1, currentMethod.acq.stopTime)) * 100
      )}%`;
    } else {
      activeBarBox.hidden = true;
    }

    const nextKey = computeStructuralKey();
    if (nextKey !== lastStructuralKey) {
      lastStructuralKey = nextKey;
      renderRows();
    }

    syncPreview();
    statusPanel.update(currentMethod, instrument);
  };

  const element = el(
    'div',
    { className: 'min-h-screen flex flex-col bg-[#F6F6F7] text-[#181A1F]' },
    el(
      'header',
      {
        className:
          'bg-white border-b border-[#CFD3DA] px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3',
      },
      el(
        'div',
        { className: 'flex items-center gap-3 min-w-0' },
        el(
          'button',
          {
            type: 'button',
            onClick: () => onNavigate('main'),
            'aria-label': 'Back to LabSolutions Main',
            className:
              'clay-btn-surface inline-flex items-center justify-center w-9 h-9 rounded-[12px] bg-[#F2F3F5] text-[#4B5058] hover:text-[#181A1F] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329]',
          },
          icon('home', 'w-4 h-4')
        ),
        el(
          'h1',
          { className: 'font-title text-[15px] leading-[20px] font-semibold text-[#181A1F] truncate' },
          'Realtime Batch — Sequence_LC20.lcb'
        )
      ),
      el(
        'div',
        { className: 'flex flex-wrap items-center gap-2 shrink-0' },
        addRowBtn,
        resetQueueBtn,
        startBatchBtn,
        pauseResumeBtn,
        stopBatchBtn
      )
    ),
    el(
      'div',
      { className: 'flex-1 flex flex-col lg:flex-row gap-4 p-4 lg:p-5 max-w-[1480px] w-full mx-auto' },
      sideBar.element,
      el(
        'main',
        { className: 'flex-1 flex flex-col gap-4 min-w-0' },
        el(
          'div',
          { className: 'clay-card bg-white rounded-[24px] p-5 lg:p-6 flex flex-col gap-5 flex-1' },
          el(
            'div',
            { className: 'flex flex-wrap items-center justify-between gap-2' },
            el('h2', { className: 'font-headline text-[18px] font-semibold text-[#181A1F]' }, 'Batch Table'),
            progressLabelEl
          ),
          activeBarBox,
          el(
            'div',
            { className: 'w-full overflow-x-auto rounded-[16px] border border-[#CFD3DA] bg-white' },
            el(
              'table',
              { className: 'w-full text-left border-collapse min-w-[740px]' },
              el(
                'thead',
                { className: 'bg-[#F2F3F5] border-b border-[#CFD3DA]' },
                el(
                  'tr',
                  null,
                  el('th', { className: 'px-3 py-2.5 text-[12px] font-semibold text-[#4B5058] w-10' }, '#'),
                  el('th', { className: 'px-3 py-2.5 text-[12px] font-semibold text-[#4B5058] w-20' }, 'Vial#'),
                  el('th', { className: 'px-3 py-2.5 text-[12px] font-semibold text-[#4B5058]' }, 'Sample Name'),
                  el('th', { className: 'px-3 py-2.5 text-[12px] font-semibold text-[#4B5058] w-28' }, 'Sample Type'),
                  el('th', { className: 'px-3 py-2.5 text-[12px] font-semibold text-[#4B5058]' }, 'Method File'),
                  el('th', { className: 'px-3 py-2.5 text-[12px] font-semibold text-[#4B5058]' }, 'Data File'),
                  el('th', { className: 'px-3 py-2.5 text-[12px] font-semibold text-[#4B5058] w-24' }, 'Inj. Vol (µL)'),
                  el('th', { className: 'px-3 py-2.5 text-[12px] font-semibold text-[#4B5058] w-24' }, 'Status'),
                  el('th', { className: 'px-3 py-2.5 text-[12px] font-semibold text-[#4B5058] text-right w-32' }, 'Actions')
                )
              ),
              tbody
            )
          ),
          previewWrap
        )
      ),
      statusPanel.element
    )
  );

  update(activeMethod, rows, instrument);

  return {
    element,
    update,
    destroy: () => {},
  };
}
