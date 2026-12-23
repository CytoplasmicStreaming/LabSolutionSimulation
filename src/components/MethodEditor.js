import {
  SAMPLING_OPTIONS,
  TIME_CONSTANT_OPTIONS,
  generateChromatogram,
  getGradientProfile,
  validateMethod,
} from '../data/defaults.js';
import { clearChildren, el, svgEl } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import { createAssistantBar } from './AssistantBar.js';
import { createInstrumentStatusPanel } from './InstrumentStatusPanel.js';

/**
 * @typedef {import('../types/lc20.js').FrcTimeRow} FrcTimeRow
 * @typedef {import('../types/lc20.js').InstrumentState} InstrumentState
 * @typedef {import('../types/lc20.js').MethodParams} MethodParams
 * @typedef {import('../types/lc20.js').MethodTabId} MethodTabId
 * @typedef {import('../types/lc20.js').PumpMode} PumpMode
 * @typedef {import('../types/lc20.js').ScreenId} ScreenId
 * @typedef {import('../types/lc20.js').StatusTone} StatusTone
 * @typedef {import('../types/lc20.js').TimeProgramModule} TimeProgramModule
 * @typedef {import('../types/lc20.js').TimeProgramRow} TimeProgramRow
 */

/** @type {Array<{ id: MethodTabId, label: string }>} */
const METHOD_TABS = [
  { id: 'acq', label: 'Data Acquisition' },
  { id: 'timeprog', label: 'LC Time Prog.' },
  { id: 'pump', label: 'Pump' },
  { id: 'pda', label: 'PDA' },
  { id: 'oven', label: 'Column Oven' },
  { id: 'frc', label: 'Fraction Collector' },
  { id: 'ctrl', label: 'Controller' },
  { id: 'sil', label: 'Autosampler' },
  { id: 'purge', label: 'AutoPurge' },
];

const INPUT_CLASS =
  'w-full px-3 py-2 rounded-[12px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[14px] text-[#181A1F] focus:outline-none focus:ring-2 focus:ring-[#1F2329] focus:border-[#1F2329] tabular-nums';
const TEXT_INPUT_CLASS =
  'w-full px-3 py-2 rounded-[12px] bg-[#F2F3F5] border border-[#CFD3DA] text-[14px] text-[#181A1F] focus:outline-none focus:ring-2 focus:ring-[#1F2329]';
const SELECT_CLASS =
  'w-full px-3 py-2 rounded-[12px] bg-[#F2F3F5] border border-[#CFD3DA] text-[14px] text-[#181A1F] focus:outline-none focus:ring-2 focus:ring-[#1F2329] focus:border-[#1F2329]';
const LABEL_CLASS = 'text-[12px] font-semibold text-[#4B5058]';

/**
 * Helper to wrap a labeled input/select.
 * @param {string} labelText
 * @param {HTMLElement} control
 */
function field(labelText, control) {
  return el('label', { className: 'flex flex-col gap-1.5' }, el('span', { className: LABEL_CLASS }, labelText), control);
}

/**
 * Helper to create a <select> with string options.
 * @param {string[]} options
 * @param {string} value
 * @param {(nextVal: string) => void} onChange
 */
function createSelect(options, value, onChange) {
  return el(
    'select',
    {
      className: SELECT_CLASS,
      value,
      onChange: (e) => onChange(/** @type {HTMLSelectElement} */ (e.target).value),
    },
    options.map((opt) => el('option', { value: opt }, opt))
  );
}

/**
 * Helper to create a numeric <input>.
 * @param {{ value: number, min?: string, max?: string, step?: string, fallback?: number, clamp?: [number, number] }} cfg
 * @param {(nextVal: number) => void} onInput
 */
function createNumberInput(cfg, onInput) {
  return el('input', {
    type: 'number',
    step: cfg.step,
    min: cfg.min,
    max: cfg.max,
    value: cfg.value,
    className: INPUT_CLASS,
    onInput: (e) => {
      let num = Number(/** @type {HTMLInputElement} */ (e.target).value);
      if (!Number.isFinite(num)) num = cfg.fallback ?? 0;
      if (cfg.clamp) num = Math.max(cfg.clamp[0], Math.min(cfg.clamp[1], num));
      onInput(num);
    },
  });
}

/**
 * Create the 9-tab Method Editor screen in pure DOM JS.
 * Preserves input focus on edits and uses targeted updates for AutoPurge ticks.
 * @param {{
 *   onNavigate: (screen: ScreenId) => void,
 *   draftMethod: MethodParams,
 *   activeMethod: MethodParams,
 *   onChangeDraft: (next: MethodParams) => void,
 *   activeTab: MethodTabId,
 *   onChangeTab: (tab: MethodTabId) => void,
 *   isDirty: boolean,
 *   statusMessage?: string,
 *   statusTone: StatusTone,
 *   onDownload: () => void,
 *   onSave: () => void,
 *   onResetDefaults: () => void,
 *   instrument: InstrumentState,
 *   onTogglePump: () => void,
 *   onToggleOven: () => void,
 *   onStartAutoPurge: () => void
 * }} options
 * @returns {{
 *   element: HTMLElement,
 *   update: (next: {
 *     draftMethod: MethodParams,
 *     activeMethod: MethodParams,
 *     activeTab: MethodTabId,
 *     isDirty: boolean,
 *     statusMessage?: string,
 *     statusTone: StatusTone,
 *     instrument: InstrumentState
 *   }) => void,
 *   resetPanels: (nextDraft: MethodParams) => void,
 *   destroy: () => void
 * }}
 */
export function createMethodEditor(options) {
  const {
    onNavigate,
    onChangeDraft,
    onChangeTab,
    onDownload,
    onSave,
    onResetDefaults,
    onTogglePump,
    onToggleOven,
    onStartAutoPurge,
  } = options;

  let draft = options.draftMethod;
  let activeMethod = options.activeMethod;
  let activeTab = options.activeTab;
  let isDirty = options.isDirty;
  let statusMessage = options.statusMessage;
  let statusTone = options.statusTone;
  let instrument = options.instrument;

  const titleEl = el('h1', {
    className: 'font-title text-[15px] leading-[20px] font-semibold text-[#181A1F] truncate',
  });

  const downloadBtn = el(
    'button',
    {
      type: 'button',
      onClick: onDownload,
      className:
        'clay-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[14px] bg-[#1F2329] text-white text-[13px] font-semibold cursor-pointer hover:bg-[#343942] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap',
    },
    icon('download', 'w-4 h-4'),
    'Download'
  );

  const sideBar = createAssistantBar({
    currentScreen: 'method',
    onNavigate: (s) => onNavigate(s),
    statusMessage,
    statusTone,
  });

  const statusPanel = createInstrumentStatusPanel({
    activeMethod,
    instrument,
    onTogglePump,
    onToggleOven,
  });

  const warningsList = el('div', { className: 'flex flex-col gap-0.5' });
  const warningsBanner = el(
    'div',
    {
      className:
        'rounded-[16px] bg-[#F9E5E5] text-[#7F1D1D] px-4 py-3 flex items-start gap-2.5 text-[13px]',
      hidden: true,
    },
    icon('alertTriangle', 'w-4 h-4 shrink-0 mt-0.5'),
    warningsList
  );

  /** @type {HTMLButtonElement[]} */
  const tabBtns = [];
  const tabList = el(
    'div',
    {
      role: 'tablist',
      'aria-label': 'Instrument Parameters Tabs',
      className: 'flex flex-wrap items-center gap-1 p-1.5 rounded-[16px] bg-[#E9EBEE]',
    },
    METHOD_TABS.map((tab, idx) => {
      const btn = el(
        'button',
        {
          type: 'button',
          role: 'tab',
          id: `tab-${tab.id}`,
          'aria-controls': `panel-${tab.id}`,
          onClick: () => {
            activeTab = tab.id;
            onChangeTab(tab.id);
            syncTabs();
          },
          onKeydown: (e) => {
            /** @type {number | null} */
            let nextIdx = null;
            if (e.key === 'ArrowRight') nextIdx = (idx + 1) % METHOD_TABS.length;
            else if (e.key === 'ArrowLeft')
              nextIdx = (idx - 1 + METHOD_TABS.length) % METHOD_TABS.length;
            else if (e.key === 'Home') nextIdx = 0;
            else if (e.key === 'End') nextIdx = METHOD_TABS.length - 1;
            if (nextIdx !== null) {
              e.preventDefault();
              activeTab = METHOD_TABS[nextIdx].id;
              onChangeTab(activeTab);
              syncTabs();
              tabBtns[nextIdx]?.focus();
            }
          },
        },
        tab.label
      );
      tabBtns.push(btn);
      return btn;
    })
  );

  const panelHost = el('div', { className: 'flex flex-col' });

  // Live reactive refs inside specific panels
  let viewMode = 'advanced';
  let analogOutputOpen = false;
  const endTimeBadge = el('span', {
    className:
      'px-3 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[12px] font-semibold text-[#181A1F] tabular-nums whitespace-nowrap',
  });
  const normalModeBtn = el('button', { type: 'button' }, 'Normal');
  const advancedModeBtn = el('button', { type: 'button' }, 'Advanced');
  const syncViewModeBtns = () => {
    const base =
      'px-3 py-1 rounded-[8px] text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap';
    normalModeBtn.className = `${base} ${
      viewMode === 'normal'
        ? 'bg-[#1F2329] text-white'
        : 'bg-[#F2F3F5] text-[#4B5058] hover:text-[#181A1F]'
    }`;
    advancedModeBtn.className = `${base} ${
      viewMode === 'advanced'
        ? 'bg-[#1F2329] text-white'
        : 'bg-[#F2F3F5] text-[#4B5058] hover:text-[#181A1F]'
    }`;
  };
  normalModeBtn.addEventListener('click', () => {
    viewMode = 'normal';
    syncViewModeBtns();
  });
  advancedModeBtn.addEventListener('click', () => {
    viewMode = 'advanced';
    syncViewModeBtns();
  });
  syncViewModeBtns();

  let timeCurveDrawn = false;
  let frcSimulated = false;
  const gradSvg = svgEl('svg', { viewBox: '0 0 760 148', className: 'w-full h-32' });
  const frcSvg = svgEl('svg', { viewBox: '0 0 420 132', className: 'w-full h-32' });
  const timeBody = el('tbody', { className: 'divide-y divide-[#E2E4E8]' });
  const frcTimeBody = el('tbody', { className: 'divide-y divide-[#E2E4E8]' });
  const purgeTotalSpan = el('span', {
    className: 'font-mono text-[13px] font-semibold text-[#181A1F] tabular-nums',
  });
  const purgeStartBtn = el('button', {
    type: 'button',
    onClick: onStartAutoPurge,
    className:
      'clay-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] bg-[#1F2329] text-white text-[13px] font-semibold cursor-pointer hover:bg-[#343942] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap',
  });
  const purgeProgressFill = el('div', {
    className: 'h-full bg-[#1F2329] transition-all duration-150',
  });
  const purgeProgressTrack = el(
    'div',
    { className: 'h-2 rounded-full bg-white overflow-hidden', hidden: true },
    purgeProgressFill
  );

  const syncHeaderAndValidation = () => {
    const warnings = validateMethod(draft);
    titleEl.textContent = `Method View — ${draft.fileName}${isDirty ? ' *' : ''}`;
    endTimeBadge.textContent = `End Time : ${Number(draft.acq.endTime ?? draft.acq.stopTime).toFixed(2)} min`;
    downloadBtn.disabled = warnings.length > 0;

    clearChildren(warningsList);
    if (warnings.length > 0) {
      warningsBanner.hidden = false;
      for (const w of warnings) {
        warningsList.appendChild(el('span', null, w));
      }
    } else {
      warningsBanner.hidden = true;
    }

    sideBar.setStatus(statusMessage, warnings.length > 0 ? 'error' : statusTone);
  };

  const renderGradientPreview = () => {
    const gW = 760;
    const gH = 148;
    const gPadL = 40;
    const gPadR = 132;
    const gPadT = 20;
    const gPadB = 26;
    const gPlotW = gW - gPadL - gPadR;
    const gPlotH = gH - gPadT - gPadB;
    const safeStop = timeCurveDrawn ? Math.max(1, draft.acq.stopTime) : 1.0;

    clearChildren(gradSvg);

    // Outer plot frame
    gradSvg.append(
      svgEl('rect', {
        x: gPadL,
        y: gPadT,
        width: gPlotW,
        height: gPlotH,
        fill: '#FFFFFF',
        stroke: '#CFD3DA',
        'stroke-width': '1',
      })
    );

    // Max Intensity header label
    const maxPct = timeCurveDrawn
      ? Math.max(
          draft.pump.initialPumpB,
          ...getGradientProfile(
            draft.timeProgram,
            draft.pump.initialPumpB,
            draft.pump.mode,
            safeStop
          ).map((p) => p.pumpB)
        )
      : 0;
    gradSvg.append(
      svgEl(
        'text',
        {
          x: gPadL + gPlotW - 4,
          y: gPadT - 6,
          'text-anchor': 'end',
          className: 'fill-[#4B5058] text-[10px] font-mono tabular-nums',
        },
        `Max Intensity : ${Math.round(maxPct)}`
      )
    );

    // Horizontal gridlines & left Y-axis (0 / 50 / 100)
    for (const pct of [0, 50, 100]) {
      const y = gPadT + gPlotH - (pct / 100) * gPlotH;
      gradSvg.append(
        svgEl('line', {
          x1: gPadL,
          y1: y,
          x2: gPadL + gPlotW,
          y2: y,
          stroke: '#DCDFE4',
          'stroke-dasharray': pct === 0 || pct === 100 ? null : '3 3',
        }),
        svgEl(
          'text',
          {
            x: gPadL - 6,
            y: y + 3,
            'text-anchor': 'end',
            className: 'fill-[#4B5058] text-[10px] font-mono tabular-nums',
          },
          `${pct}`
        )
      );
    }

    // Vertical gridlines & X-axis ticks (10 intervals like real screenshot)
    const numCols = 10;
    for (let i = 0; i <= numCols; i++) {
      const x = gPadL + (i / numCols) * gPlotW;
      const t = (i / numCols) * safeStop;
      if (i > 0 && i < numCols) {
        gradSvg.append(
          svgEl('line', {
            x1: x,
            y1: gPadT,
            x2: x,
            y2: gPadT + gPlotH,
            stroke: '#E2E4E8',
            'stroke-dasharray': '2 3',
          })
        );
      }
      gradSvg.append(
        svgEl(
          'text',
          {
            x,
            y: gPadT + gPlotH + 14,
            'text-anchor': 'middle',
            className: 'fill-[#4B5058] text-[10px] font-mono tabular-nums',
          },
          t.toFixed(1)
        )
      );
    }

    // Right 3 axes matching real LC Time Prog. screenshot: %, mL/min, C
    const rightAxes = [
      { x: gPadL + gPlotW, unit: '%', labels: ['0', '50', '100'] },
      { x: gPadL + gPlotW + 42, unit: 'mL/min', labels: ['0', '50', '100'] },
      { x: gPadL + gPlotW + 88, unit: 'C', labels: ['25.0', '50.0', '75.0'] },
    ];
    for (const ax of rightAxes) {
      gradSvg.append(
        svgEl(
          'text',
          {
            x: ax.x + 12,
            y: gPadT - 6,
            'text-anchor': 'middle',
            className: 'fill-[#4B5058] text-[10px] font-mono',
          },
          ax.unit
        ),
        svgEl('line', {
          x1: ax.x,
          y1: gPadT,
          x2: ax.x,
          y2: gPadT + gPlotH,
          stroke: '#CFD3DA',
          'stroke-width': '1',
        })
      );
      [0, 50, 100].forEach((val, idx) => {
        const y = gPadT + gPlotH - (val / 100) * gPlotH;
        gradSvg.append(
          svgEl('line', { x1: ax.x, y1: y, x2: ax.x + 4, y2: y, stroke: '#4B5058' }),
          svgEl(
            'text',
            {
              x: ax.x + 7,
              y: y + 3,
              'text-anchor': 'start',
              className: 'fill-[#4B5058] text-[10px] font-mono tabular-nums',
            },
            ax.labels[idx]
          )
        );
      });
    }

    // Curve overlay when "Draw curve" has been pressed
    if (timeCurveDrawn) {
      const profile = getGradientProfile(
        draft.timeProgram,
        draft.pump.initialPumpB,
        draft.pump.mode,
        safeStop
      );
      const gradPoints = profile
        .map(
          (pt) =>
            `${(gPadL + (Math.min(safeStop, Math.max(0, pt.time)) / safeStop) * gPlotW).toFixed(1)},${(
              gPadT +
              gPlotH -
              (pt.pumpB / 100) * gPlotH
            ).toFixed(1)}`
        )
        .join(' ');
      const gradArea =
        profile.length > 0
          ? `M ${gPadL},${gPadT + gPlotH} L ${gradPoints.replace(/ /g, ' L ')} L ${gPadL + gPlotW},${
              gPadT + gPlotH
            } Z`
          : '';
      if (gradArea) {
        gradSvg.append(svgEl('path', { d: gradArea, fill: '#1F2329', 'fill-opacity': '0.08' }));
      }
      if (gradPoints) {
        gradSvg.append(
          svgEl('polyline', {
            points: gradPoints,
            fill: 'none',
            stroke: '#1F2329',
            'stroke-width': '2',
            'stroke-linejoin': 'round',
          })
        );
      }
    }
  };

  const renderFrcPreview = () => {
    const fW = 420;
    const fH = 132;
    const fPadL = 34;
    const fPadR = 14;
    const fPadT = 22;
    const fPadB = 24;
    const fPlotW = fW - fPadL - fPadR;
    const fPlotH = fH - fPadT - fPadB;
    const safeStop = frcSimulated ? Math.max(1, draft.acq.stopTime) : 1.0;

    clearChildren(frcSvg);

    const sim = frcSimulated ? generateChromatogram(draft, 'Standard', 10.0, 1) : null;
    const maxSig = sim ? Math.max(10, ...sim.points.map((p) => p.signal)) : 0;

    frcSvg.append(
      svgEl(
        'text',
        {
          x: fPadL - 4,
          y: fPadT - 8,
          'text-anchor': 'end',
          className: 'fill-[#4B5058] text-[10px] font-mono',
        },
        'uV'
      ),
      svgEl(
        'text',
        {
          x: fPadL + fPlotW,
          y: fPadT - 8,
          'text-anchor': 'end',
          className: 'fill-[#4B5058] text-[10px] font-mono tabular-nums',
        },
        `Max Intensity : ${Math.round(maxSig)}`
      ),
      svgEl('rect', {
        x: fPadL,
        y: fPadT,
        width: fPlotW,
        height: fPlotH,
        fill: '#FFFFFF',
        stroke: '#CFD3DA',
        'stroke-width': '1',
      }),
      svgEl(
        'text',
        {
          x: fPadL + fPlotW - 58,
          y: fPadT + 12,
          'text-anchor': 'end',
          className: 'fill-[#4B5058] text-[10px] font-mono',
        },
        'Time'
      ),
      svgEl(
        'text',
        {
          x: fPadL + fPlotW - 14,
          y: fPadT + 12,
          'text-anchor': 'end',
          className: 'fill-[#4B5058] text-[10px] font-mono',
        },
        'Inten.'
      )
    );

    const yScaleMax = sim ? Math.ceil(maxSig / 10) * 10 : 100;
    for (const frac of [0, 0.5, 1]) {
      const y = fPadT + fPlotH - frac * fPlotH;
      const val = Math.round(frac * yScaleMax);
      frcSvg.append(
        svgEl('line', {
          x1: fPadL,
          y1: y,
          x2: fPadL + fPlotW,
          y2: y,
          stroke: '#DCDFE4',
          'stroke-dasharray': frac === 0 || frac === 1 ? null : '3 3',
        }),
        svgEl(
          'text',
          {
            x: fPadL - 5,
            y: y + 3,
            'text-anchor': 'end',
            className: 'fill-[#4B5058] text-[10px] font-mono tabular-nums',
          },
          `${val}`
        )
      );
    }

    const xTicks = 5;
    for (let i = 0; i <= xTicks; i++) {
      const x = fPadL + (i / xTicks) * fPlotW;
      const t = (i / xTicks) * safeStop;
      if (i > 0 && i < xTicks) {
        frcSvg.append(
          svgEl('line', {
            x1: x,
            y1: fPadT,
            x2: x,
            y2: fPadT + fPlotH,
            stroke: '#E2E4E8',
            'stroke-dasharray': '2 3',
          })
        );
      }
      frcSvg.append(
        svgEl(
          'text',
          {
            x,
            y: fPadT + fPlotH + 14,
            'text-anchor': 'middle',
            className: 'fill-[#4B5058] text-[10px] font-mono tabular-nums',
          },
          t.toFixed(1)
        )
      );
    }

    if (sim && sim.points.length > 0) {
      const tracePts = sim.points
        .map(
          (pt) =>
            `${(fPadL + (Math.min(safeStop, pt.time) / safeStop) * fPlotW).toFixed(1)},${(
              fPadT +
              fPlotH -
              (pt.signal / yScaleMax) * fPlotH
            ).toFixed(1)}`
        )
        .join(' ');
      frcSvg.append(
        svgEl('polyline', {
          points: tracePts,
          fill: 'none',
          stroke: '#1F2329',
          'stroke-width': '1.6',
          'stroke-linejoin': 'round',
        })
      );
      for (const pk of sim.peaks) {
        const px = fPadL + (Math.min(safeStop, pk.retentionTime) / safeStop) * fPlotW;
        frcSvg.append(
          svgEl('line', {
            x1: px,
            y1: fPadT,
            x2: px,
            y2: fPadT + fPlotH,
            stroke: '#4B5058',
            'stroke-width': '1',
            'stroke-dasharray': '2 2',
          })
        );
      }
    }
  };

  const syncPurgeWidgets = () => {
    const stepSum = (draft.purge.steps ?? []).reduce(
      (sum, s) => sum + (s.mobilePhase !== 'None' ? Number(s.time) || 0 : 0),
      0
    );
    const total =
      stepSum +
      (draft.purge.autosamplerEnabled ? Number(draft.purge.autosamplerTime) || 0 : 0) +
      (draft.purge.initConcEnabled ? Number(draft.purge.initConcTime) || 0 : 0) +
      (Number(draft.purge.warmupWaitTime) || 0);
    purgeTotalSpan.textContent = `Total: ${total.toFixed(1)} min`;
    purgeStartBtn.disabled = instrument.mode === 'purging' || instrument.mode === 'acquiring';
    purgeStartBtn.replaceChildren(
      icon('droplets', 'w-4 h-4'),
      instrument.mode === 'purging' ? 'Purging...' : 'Start AutoPurge'
    );
    if (instrument.mode === 'purging') {
      purgeProgressTrack.hidden = false;
      purgeProgressFill.style.width = `${Math.min(100, instrument.purgeProgress)}%`;
    } else {
      purgeProgressTrack.hidden = true;
    }
  };

  /** @param {MethodParams} next */
  const applyDraft = (next) => {
    draft = next;
    onChangeDraft(next);
    syncHeaderAndValidation();
    if (activeTab === 'timeprog') renderGradientPreview();
    if (activeTab === 'frc') renderFrcPreview();
    if (activeTab === 'purge') syncPurgeWidgets();
  };

  /**
   * @param {string} id
   * @param {Partial<TimeProgramRow>} patch
   */
  const updateTimeRow = (id, patch) => {
    applyDraft({
      ...draft,
      timeProgram: draft.timeProgram.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  };

  const renderTimeRows = () => {
    clearChildren(timeBody);
    const totalDisplayRows = Math.max(6, draft.timeProgram.length);
    for (let idx = 0; idx < totalDisplayRows; idx++) {
      const row = draft.timeProgram[idx];
      if (row) {
        timeBody.appendChild(
          el(
            'tr',
            { className: 'hover:bg-[#F6F6F7]' },
            el(
              'td',
              {
                className:
                  'w-10 px-2 py-1 text-center font-mono text-[12px] text-[#4B5058] bg-[#F2F3F5] tabular-nums',
              },
              `${idx + 1}`
            ),
            el(
              'td',
              { className: 'px-2 py-1' },
              el('input', {
                type: 'number',
                step: '0.01',
                min: '0',
                value: Number(row.time).toFixed(2),
                className:
                  'w-20 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[12px] text-right text-[#181A1F] tabular-nums',
                onInput: (e) =>
                  updateTimeRow(row.id, {
                    time: Number(/** @type {HTMLInputElement} */ (e.target).value) || 0,
                  }),
              })
            ),
            el(
              'td',
              { className: 'px-2 py-1' },
              el(
                'select',
                {
                  value: row.module,
                  className:
                    'w-32 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[12px] text-[#181A1F]',
                  onChange: (e) =>
                    updateTimeRow(row.id, {
                      module: /** @type {TimeProgramModule} */ (
                        /** @type {HTMLSelectElement} */ (e.target).value
                      ),
                    }),
                },
                ['Pumps', 'Controller', 'Column Oven', 'PDA', 'Fraction Collector'].map((m) =>
                  el('option', { value: m }, m)
                )
              )
            ),
            el(
              'td',
              { className: 'px-2 py-1' },
              el('input', {
                type: 'text',
                value: row.command,
                className:
                  'w-36 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[12px] text-[#181A1F]',
                onInput: (e) =>
                  updateTimeRow(row.id, {
                    command: /** @type {HTMLInputElement} */ (e.target).value,
                  }),
              })
            ),
            el(
              'td',
              { className: 'px-2 py-1' },
              el('input', {
                type: 'text',
                value: row.value,
                className:
                  'w-20 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[12px] text-right text-[#181A1F] tabular-nums',
                onInput: (e) =>
                  updateTimeRow(row.id, {
                    value: /** @type {HTMLInputElement} */ (e.target).value,
                  }),
              })
            ),
            el(
              'td',
              { className: 'px-2 py-1' },
              el('input', {
                type: 'text',
                value: row.comment ?? '',
                className:
                  'w-full px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[12px] text-[#181A1F]',
                onInput: (e) =>
                  updateTimeRow(row.id, {
                    comment: /** @type {HTMLInputElement} */ (e.target).value,
                  }),
              })
            ),
            el(
              'td',
              { className: 'px-2 py-1 text-right' },
              el(
                'button',
                {
                  type: 'button',
                  'aria-label': 'Delete time program step',
                  className:
                    'inline-flex items-center justify-center w-8 h-8 rounded-[8px] text-[#4B5058] hover:bg-[#F9E5E5] hover:text-[#7F1D1D] cursor-pointer',
                  onClick: () => {
                    applyDraft({
                      ...draft,
                      timeProgram: draft.timeProgram.filter((r) => r.id !== row.id),
                    });
                    renderTimeRows();
                  },
                },
                icon('trash', 'w-4 h-4')
              )
            )
          )
        );
      } else {
        timeBody.appendChild(
          el(
            'tr',
            { className: 'bg-white' },
            el(
              'td',
              {
                className:
                  'w-10 px-2 py-1 text-center font-mono text-[12px] text-[#4B5058] bg-[#F2F3F5] tabular-nums',
              },
              `${idx + 1}`
            ),
            el(
              'td',
              { className: 'px-2 py-1 text-right font-mono text-[12px] text-[#4B5058] tabular-nums' },
              '0.00'
            ),
            el('td', { className: 'px-2 py-1 text-[12px] text-[#4B5058]' }, ''),
            el('td', { className: 'px-2 py-1 text-[12px] text-[#4B5058]' }, ''),
            el('td', { className: 'px-2 py-1 text-[12px] text-[#4B5058]' }, ''),
            el('td', { className: 'px-2 py-1 text-[12px] text-[#4B5058]' }, ''),
            el('td', { className: 'px-2 py-1' }, '')
          )
        );
      }
    }
    renderGradientPreview();
  };

  /**
   * @param {string} id
   * @param {Partial<FrcTimeRow>} patch
   */
  const updateFrcTimeRow = (id, patch) => {
    applyDraft({
      ...draft,
      frc: {
        ...draft.frc,
        timeProgram: draft.frc.timeProgram.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      },
    });
  };

  const renderFrcTimeRows = () => {
    clearChildren(frcTimeBody);
    const disabled = !draft.frc.enabled;
    draft.frc.timeProgram.forEach((row, idx) => {
      frcTimeBody.appendChild(
        el(
          'tr',
          { className: 'hover:bg-[#F6F6F7]' },
          el(
            'td',
            {
              className:
                'w-8 px-2 py-1 text-center font-mono text-[12px] text-[#4B5058] bg-[#F2F3F5] tabular-nums',
            },
            `${idx + 1}`
          ),
          el(
            'td',
            { className: 'px-2 py-1' },
            el('input', {
              type: 'number',
              step: '0.01',
              min: '0',
              disabled,
              value: Number(row.time).toFixed(2),
              className:
                'w-16 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[12px] text-right text-[#181A1F] tabular-nums disabled:opacity-45 disabled:cursor-not-allowed',
              onInput: (e) =>
                updateFrcTimeRow(row.id, {
                  time: Number(/** @type {HTMLInputElement} */ (e.target).value) || 0,
                }),
            })
          ),
          el(
            'td',
            { className: 'px-2 py-1' },
            el('input', {
              type: 'text',
              disabled,
              value: row.action,
              className:
                'w-24 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[12px] text-[#181A1F] disabled:opacity-45 disabled:cursor-not-allowed',
              onInput: (e) =>
                updateFrcTimeRow(row.id, {
                  action: /** @type {HTMLInputElement} */ (e.target).value,
                }),
            })
          ),
          el(
            'td',
            { className: 'px-2 py-1' },
            el('input', {
              type: 'text',
              disabled,
              value: row.value,
              className:
                'w-16 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[12px] text-[#181A1F] disabled:opacity-45 disabled:cursor-not-allowed',
              onInput: (e) =>
                updateFrcTimeRow(row.id, {
                  value: /** @type {HTMLInputElement} */ (e.target).value,
                }),
            })
          ),
          el(
            'td',
            { className: 'px-2 py-1' },
            el('input', {
              type: 'text',
              disabled,
              value: row.comment,
              className:
                'w-full px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[12px] text-[#181A1F] disabled:opacity-45 disabled:cursor-not-allowed',
              onInput: (e) =>
                updateFrcTimeRow(row.id, {
                  comment: /** @type {HTMLInputElement} */ (e.target).value,
                }),
            })
          )
        )
      );
    });
    renderFrcPreview();
  };

  /** @param {string} title */
  const panelHeading = (title) =>
    el(
      'h2',
      {
        className:
          'font-headline text-[18px] font-semibold text-[#181A1F] border-b border-[#CFD3DA] pb-2.5',
      },
      title
    );

  const renderActivePanel = () => {
    clearChildren(panelHost);

    const compactInputClass =
      'w-24 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[13px] text-[#181A1F] focus:outline-none focus:ring-2 focus:ring-[#1F2329] focus:border-[#1F2329] tabular-nums disabled:opacity-45 disabled:cursor-not-allowed';
    const compactSelectClass =
      'w-28 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[13px] text-[#181A1F] focus:outline-none focus:ring-2 focus:ring-[#1F2329] focus:border-[#1F2329] tabular-nums disabled:opacity-45 disabled:cursor-not-allowed';
    const actionBtnClass =
      'clay-btn-surface inline-flex items-center justify-center px-3.5 py-1.5 rounded-[8px] bg-[#E9EBEE] border border-[#CFD3DA] text-[#181A1F] text-[12px] font-semibold cursor-pointer hover:bg-[#DCDFE4] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap';

    /**
     * @param {string | HTMLElement} legendContent
     * @param {...any} children
     */
    const groupBox = (legendContent, ...children) =>
      el(
        'fieldset',
        {
          className:
            'rounded-[14px] border border-[#CFD3DA] bg-[#F6F6F7] p-4 flex flex-col gap-2.5',
        },
        el(
          'legend',
          { className: 'px-2 text-[12px] font-semibold text-[#181A1F] inline-flex items-center gap-1.5' },
          legendContent
        ),
        ...children
      );

    /**
     * @param {string | HTMLElement} labelContent
     * @param {HTMLElement} control
     * @param {string} [unit]
     */
    const paramRow = (labelContent, control, unit = '') =>
      el(
        'div',
        { className: 'flex items-center gap-2.5 text-[13px]' },
        el('span', { className: 'w-36 shrink-0 text-[#4B5058] font-medium leading-tight' }, labelContent),
        control,
        unit ? el('span', { className: 'text-[12px] text-[#4B5058] whitespace-nowrap' }, unit) : null
      );

    if (activeTab === 'acq') {
      const acqEndInput = el('input', {
        type: 'number',
        step: '0.5',
        min: '0',
        max: '2667',
        value: Number(draft.acq.endTime).toFixed(2),
        disabled: !draft.acq.pdaAcqEnabled,
        className: compactInputClass,
        onInput: (e) => {
          const val = Number(/** @type {HTMLInputElement} */ (e.target).value) || 0;
          applyDraft({ ...draft, acq: { ...draft.acq, endTime: val } });
        },
      });

      const hzRadio = el('input', {
        type: 'radio',
        name: 'pda-sampling-mode',
        value: 'hz',
        checked: draft.acq.samplingMode === 'hz',
        disabled: !draft.acq.pdaAcqEnabled,
        className: 'cursor-pointer disabled:cursor-not-allowed',
      });
      const msecRadio = el('input', {
        type: 'radio',
        name: 'pda-sampling-mode',
        value: 'msec',
        checked: draft.acq.samplingMode === 'msec',
        disabled: !draft.acq.pdaAcqEnabled,
        className: 'cursor-pointer disabled:cursor-not-allowed',
      });

      const hzSelect = el(
        'select',
        {
          value: String(draft.acq.samplingHz),
          disabled: !draft.acq.pdaAcqEnabled || draft.acq.samplingMode !== 'hz',
          className: compactSelectClass,
          onChange: (e) => {
            const hz = Number(/** @type {HTMLSelectElement} */ (e.target).value);
            const matched = SAMPLING_OPTIONS.find((o) => o.hz === hz) ?? SAMPLING_OPTIONS[0];
            msecSelect.value = String(matched.msec);
            maxAcqInput.value = matched.maxAcqTime.toFixed(2);
            applyDraft({
              ...draft,
              acq: {
                ...draft.acq,
                samplingHz: matched.hz,
                samplingMsec: matched.msec,
                maxAcqTime: matched.maxAcqTime,
              },
            });
          },
        },
        SAMPLING_OPTIONS.map((o) => el('option', { value: String(o.hz) }, String(o.hz)))
      );

      const msecSelect = el(
        'select',
        {
          value: String(draft.acq.samplingMsec),
          disabled: !draft.acq.pdaAcqEnabled || draft.acq.samplingMode !== 'msec',
          className: compactSelectClass,
          onChange: (e) => {
            const msec = Number(/** @type {HTMLSelectElement} */ (e.target).value);
            const matched = SAMPLING_OPTIONS.find((o) => o.msec === msec) ?? SAMPLING_OPTIONS[0];
            hzSelect.value = String(matched.hz);
            maxAcqInput.value = matched.maxAcqTime.toFixed(2);
            applyDraft({
              ...draft,
              acq: {
                ...draft.acq,
                samplingHz: matched.hz,
                samplingMsec: matched.msec,
                maxAcqTime: matched.maxAcqTime,
              },
            });
          },
        },
        SAMPLING_OPTIONS.map((o) => el('option', { value: String(o.msec) }, String(o.msec)))
      );

      const acqStartInput = el('input', {
        type: 'number',
        step: '0.5',
        min: '0',
        max: '120',
        value: Number(draft.acq.startTime).toFixed(2),
        disabled: !draft.acq.pdaAcqEnabled,
        className: compactInputClass,
        onInput: (e) => {
          const val = Number(/** @type {HTMLInputElement} */ (e.target).value) || 0;
          applyDraft({ ...draft, acq: { ...draft.acq, startTime: val } });
        },
      });

      const timeConstantSelect = el(
        'select',
        {
          value: Number(draft.acq.timeConstant).toFixed(3),
          disabled: !draft.acq.pdaAcqEnabled,
          className: compactSelectClass,
          onChange: (e) => {
            const val = Number(/** @type {HTMLSelectElement} */ (e.target).value);
            applyDraft({ ...draft, acq: { ...draft.acq, timeConstant: val } });
          },
        },
        TIME_CONSTANT_OPTIONS.map((tc) => el('option', { value: tc.toFixed(3) }, tc.toFixed(3)))
      );

      const maxAcqInput = el('input', {
        type: 'text',
        readOnly: true,
        value: Number(draft.acq.maxAcqTime).toFixed(2),
        disabled: !draft.acq.pdaAcqEnabled,
        className: compactInputClass,
      });

      const syncAcqDisabled = () => {
        const enabled = draft.acq.pdaAcqEnabled;
        hzRadio.disabled = !enabled;
        msecRadio.disabled = !enabled;
        hzSelect.disabled = !enabled || draft.acq.samplingMode !== 'hz';
        msecSelect.disabled = !enabled || draft.acq.samplingMode !== 'msec';
        acqStartInput.disabled = !enabled;
        acqEndInput.disabled = !enabled;
        timeConstantSelect.disabled = !enabled;
        maxAcqInput.disabled = !enabled;
      };

      hzRadio.addEventListener('change', () => {
        if (!hzRadio.checked) return;
        applyDraft({ ...draft, acq: { ...draft.acq, samplingMode: 'hz' } });
        syncAcqDisabled();
      });

      msecRadio.addEventListener('change', () => {
        if (!msecRadio.checked) return;
        applyDraft({ ...draft, acq: { ...draft.acq, samplingMode: 'msec' } });
        syncAcqDisabled();
      });

      const pdaAcqCheckbox = el('input', {
        type: 'checkbox',
        checked: draft.acq.pdaAcqEnabled,
        className: 'cursor-pointer',
        onChange: (e) => {
          const checked = /** @type {HTMLInputElement} */ (e.target).checked;
          applyDraft({ ...draft, acq: { ...draft.acq, pdaAcqEnabled: checked } });
          syncAcqDisabled();
        },
      });

      panelHost.appendChild(
        el(
          'div',
          {
            role: 'tabpanel',
            id: 'panel-acq',
            'aria-labelledby': 'tab-acq',
            className: 'flex flex-col gap-4 max-w-lg',
          },
          groupBox(
            'LC Time Program',
            paramRow(
              'LC Stop Time:',
              el('input', {
                type: 'number',
                step: '0.5',
                min: '1',
                max: '120',
                value: Number(draft.acq.stopTime).toFixed(2),
                className: compactInputClass,
                onInput: (e) => {
                  const val = Number(/** @type {HTMLInputElement} */ (e.target).value) || 0;
                  applyDraft({ ...draft, acq: { ...draft.acq, stopTime: val } });
                },
              }),
              'min'
            ),
            el(
              'button',
              {
                type: 'button',
                className: `${actionBtnClass} w-full`,
                onClick: () => {
                  const stop = Number(draft.acq.stopTime) || 0;
                  acqEndInput.value = stop.toFixed(2);
                  statusMessage = `Acquisition End Time이 ${stop.toFixed(2)} min으로 동기화되었습니다.`;
                  statusTone = 'success';
                  applyDraft({ ...draft, acq: { ...draft.acq, endTime: stop } });
                },
              },
              'Apply to All acquisition time'
            )
          ),
          groupBox(
            el('label', { className: 'inline-flex items-center gap-1.5 cursor-pointer' }, pdaAcqCheckbox, 'Acquisition Time (PDA)'),
            el(
              'div',
              { className: 'flex items-start gap-2.5 text-[13px]' },
              el('span', { className: 'w-36 shrink-0 text-[#4B5058] font-medium pt-1' }, 'Sampling:'),
              el(
                'div',
                { className: 'flex flex-col gap-2' },
                el('label', { className: 'inline-flex items-center gap-2' }, hzRadio, hzSelect, el('span', { className: 'text-[12px] text-[#4B5058]' }, 'Hz')),
                el('label', { className: 'inline-flex items-center gap-2' }, msecRadio, msecSelect, el('span', { className: 'text-[12px] text-[#4B5058]' }, 'msec'))
              )
            ),
            paramRow('Start Time:', acqStartInput, 'min'),
            paramRow('End Time:', acqEndInput, 'min'),
            paramRow('Time Constant:', timeConstantSelect, 'sec'),
            paramRow('Max Acquisition Time:', maxAcqInput, 'min')
          )
        )
      );
      return;
    }

    if (activeTab === 'timeprog') {
      renderTimeRows();
      panelHost.appendChild(
        el(
          'div',
          {
            role: 'tabpanel',
            id: 'panel-timeprog',
            'aria-labelledby': 'tab-timeprog',
            className: 'flex flex-col gap-3',
          },
          el(
            'div',
            { className: 'rounded-[12px] bg-[#F6F6F7] border border-[#CFD3DA] p-3' },
            gradSvg
          ),
          el(
            'div',
            { className: 'flex flex-wrap items-end gap-3' },
            el(
              'div',
              {
                className:
                  'flex-1 min-w-0 overflow-x-auto rounded-[12px] border border-[#CFD3DA] bg-white',
              },
              el(
                'table',
                { className: 'w-full text-left border-collapse' },
                el(
                  'thead',
                  { className: 'bg-[#F2F3F5] border-b border-[#CFD3DA]' },
                  el(
                    'tr',
                    null,
                    el('th', { className: 'w-10 px-2 py-2 text-[12px] font-semibold text-[#4B5058]' }, ''),
                    el(
                      'th',
                      { className: 'px-2 py-2 text-[12px] font-semibold text-[#181A1F]' },
                      'Time'
                    ),
                    el(
                      'th',
                      { className: 'px-2 py-2 text-[12px] font-semibold text-[#181A1F]' },
                      'Module'
                    ),
                    el(
                      'th',
                      { className: 'px-2 py-2 text-[12px] font-semibold text-[#181A1F]' },
                      'Command'
                    ),
                    el(
                      'th',
                      { className: 'px-2 py-2 text-[12px] font-semibold text-[#181A1F]' },
                      'Value'
                    ),
                    el(
                      'th',
                      { className: 'px-2 py-2 text-[12px] font-semibold text-[#181A1F]' },
                      'Comment'
                    ),
                    el('th', { className: 'w-10 px-2 py-2 text-[12px] font-semibold text-[#4B5058]' }, '')
                  )
                ),
                timeBody
              )
            ),
            el(
              'div',
              { className: 'flex flex-col gap-2 shrink-0 w-32' },
              el(
                'button',
                {
                  type: 'button',
                  className: actionBtnClass,
                  onClick: () => {
                    const lastTime =
                      draft.timeProgram.length > 0
                        ? Math.max(...draft.timeProgram.map((r) => r.time))
                        : 0;
                    /** @type {TimeProgramRow} */
                    const newRow = {
                      id: `tp-${Date.now()}`,
                      time: Number(Math.min(draft.acq.stopTime, lastTime + 1).toFixed(2)),
                      module: 'Pumps',
                      command: 'Pump B Conc.',
                      value: '50',
                      comment: '',
                    };
                    applyDraft({ ...draft, timeProgram: [...draft.timeProgram, newRow] });
                    renderTimeRows();
                  },
                },
                'Add Step'
              ),
              el(
                'button',
                {
                  type: 'button',
                  className: actionBtnClass,
                  onClick: () => {
                    applyDraft({
                      ...draft,
                      timeProgram: [
                        { id: 'tp-l1', time: 0.01, module: 'Pumps', command: 'Pump B Conc.', value: '60', comment: '' },
                        { id: 'tp-l2', time: 10.0, module: 'Pumps', command: 'Pump B Conc.', value: '85', comment: '' },
                        { id: 'tp-l3', time: 14.0, module: 'Pumps', command: 'Pump B Conc.', value: '85', comment: '' },
                        { id: 'tp-l4', time: 14.01, module: 'Pumps', command: 'Pump B Conc.', value: '60', comment: '' },
                        { id: 'tp-l5', time: 20.0, module: 'Controller', command: 'Stop', value: '', comment: '' },
                      ],
                    });
                    timeCurveDrawn = true;
                    renderTimeRows();
                    sideBar.setStatus('Loaded sample LC Time Program (5 steps).', 'success');
                  },
                },
                'Load Data...'
              ),
              el(
                'button',
                {
                  type: 'button',
                  className: actionBtnClass,
                  onClick: () => {
                    timeCurveDrawn = true;
                    renderGradientPreview();
                    sideBar.setStatus('LC Time Program curve updated.', 'success');
                  },
                },
                'Draw curve'
              )
            )
          )
        )
      );
      return;
    }

    if (activeTab === 'pump') {
      const configuredPumpRow = (/** @type {string} */ label, /** @type {string} */ model) =>
        el(
          'div',
          { className: 'flex items-center gap-3 text-[13px]' },
          el('span', { className: 'w-20 shrink-0 text-[#4B5058] font-medium' }, label),
          el('span', { className: 'font-mono text-[#181A1F] font-semibold' }, model || '')
        );

      panelHost.appendChild(
        el(
          'div',
          {
            role: 'tabpanel',
            id: 'panel-pump',
            'aria-labelledby': 'tab-pump',
            className: 'flex flex-col gap-4',
          },
          el(
            'div',
            { className: 'flex flex-wrap items-center gap-3 text-[13px]' },
            el('span', { className: 'w-20 shrink-0 text-[#4B5058] font-semibold' }, 'Mode'),
            el(
              'select',
              {
                value: draft.pump.mode,
                className:
                  'px-3 py-1.5 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[13px] font-medium text-[#181A1F] focus:outline-none focus:ring-2 focus:ring-[#1F2329]',
                onChange: (e) =>
                  applyDraft({
                    ...draft,
                    pump: {
                      ...draft.pump,
                      mode: /** @type {PumpMode} */ (
                        /** @type {HTMLSelectElement} */ (e.target).value
                      ),
                    },
                  }),
              },
              [
                'Binary gradient',
                'Isocratic flow',
                'Low pressure gradient',
                'High pressure gradient',
              ].map((m) => el('option', { value: m }, m))
            )
          ),
          el(
            'div',
            { className: 'grid grid-cols-1 md:grid-cols-2 gap-4 items-start' },
            el(
              'div',
              {
                className:
                  'rounded-[14px] border border-[#CFD3DA] bg-[#F6F6F7] p-4 flex flex-col gap-3',
              },
              paramRow(
                'Total Flow:',
                el('input', {
                  type: 'number',
                  step: '0.01',
                  min: '0.01',
                  max: '5',
                  value: Number(draft.pump.totalFlow).toFixed(4),
                  className: compactInputClass,
                  onInput: (e) =>
                    applyDraft({
                      ...draft,
                      pump: {
                        ...draft.pump,
                        totalFlow: Number(/** @type {HTMLInputElement} */ (e.target).value) || 0,
                      },
                    }),
                }),
                'mL/min'
              ),
              paramRow(
                'Pump B Conc.:',
                el('input', {
                  type: 'number',
                  step: '0.1',
                  min: '0',
                  max: '100',
                  value: Number(draft.pump.initialPumpB).toFixed(1),
                  className: compactInputClass,
                  onInput: (e) => {
                    const num = Number(/** @type {HTMLInputElement} */ (e.target).value);
                    const clamped = Math.max(0, Math.min(100, Number.isFinite(num) ? num : 0));
                    applyDraft({ ...draft, pump: { ...draft.pump, initialPumpB: clamped } });
                  },
                }),
                '%'
              ),
              paramRow(
                'Pump B Curve:',
                el('input', {
                  type: 'number',
                  step: '1',
                  min: '-10',
                  max: '10',
                  value: draft.pump.pumpBCurve ?? 0,
                  className: compactInputClass,
                  onInput: (e) =>
                    applyDraft({
                      ...draft,
                      pump: {
                        ...draft.pump,
                        pumpBCurve: Number(/** @type {HTMLInputElement} */ (e.target).value) || 0,
                      },
                    }),
                })
              )
            ),
            el(
              'div',
              { className: 'flex flex-col gap-4' },
              groupBox(
                'Configured Pumps',
                configuredPumpRow('Pump A:', draft.pump.pumpAModel || 'LC-20AD'),
                configuredPumpRow('Pump B:', draft.pump.pumpBModel || 'LC-20AD'),
                configuredPumpRow('Pump C:', draft.pump.pumpCModel || ''),
                configuredPumpRow('Pump D:', draft.pump.pumpDModel || '')
              ),
              groupBox(
                'Pressure Limits (Pump A, B)',
                paramRow(
                  'Maximum:',
                  el('input', {
                    type: 'number',
                    step: '1',
                    min: '1',
                    max: '400',
                    value: draft.pump.maxPressure,
                    className: compactInputClass,
                    onInput: (e) =>
                      applyDraft({
                        ...draft,
                        pump: {
                          ...draft.pump,
                          maxPressure: Number(/** @type {HTMLInputElement} */ (e.target).value) || 0,
                        },
                      }),
                  }),
                  'bar'
                ),
                paramRow(
                  'Minimum:',
                  el('input', {
                    type: 'number',
                    step: '1',
                    min: '0',
                    max: '350',
                    value: draft.pump.minPressure,
                    className: compactInputClass,
                    onInput: (e) =>
                      applyDraft({
                        ...draft,
                        pump: {
                          ...draft.pump,
                          minPressure: Number(/** @type {HTMLInputElement} */ (e.target).value) || 0,
                        },
                      }),
                  }),
                  'bar'
                )
              )
            )
          )
        )
      );
      return;
    }

    if (activeTab === 'pda') {
      const cellTempInput = el('input', {
        type: 'number',
        step: '1',
        min: '19',
        max: '50',
        value: draft.pda.cellTemp,
        disabled: !draft.pda.cellTempEnabled,
        className: compactInputClass,
        onInput: (e) =>
          applyDraft({
            ...draft,
            pda: {
              ...draft.pda,
              cellTemp: Number(/** @type {HTMLInputElement} */ (e.target).value) || 40,
            },
          }),
      });

      const cellTempCheckbox = el('input', {
        type: 'checkbox',
        checked: draft.pda.cellTempEnabled,
        className: 'cursor-pointer',
        onChange: (e) => {
          const checked = /** @type {HTMLInputElement} */ (e.target).checked;
          cellTempInput.disabled = !checked;
          applyDraft({ ...draft, pda: { ...draft.pda, cellTempEnabled: checked } });
        },
      });

      const refWlInput = el('input', {
        type: 'number',
        step: '1',
        min: '190',
        max: '800',
        value: draft.pda.refWavelength,
        disabled: !draft.pda.refCorrectionEnabled,
        className: compactInputClass,
        onInput: (e) =>
          applyDraft({
            ...draft,
            pda: {
              ...draft.pda,
              refWavelength: Number(/** @type {HTMLInputElement} */ (e.target).value) || 350,
            },
          }),
      });

      const refBwInput = el('input', {
        type: 'number',
        step: '1',
        min: '1',
        max: '100',
        value: draft.pda.refBandwidth,
        disabled: !draft.pda.refCorrectionEnabled,
        className: compactInputClass,
        onInput: (e) =>
          applyDraft({
            ...draft,
            pda: {
              ...draft.pda,
              refBandwidth: Number(/** @type {HTMLInputElement} */ (e.target).value) || 20,
            },
          }),
      });

      const refCheckbox = el('input', {
        type: 'checkbox',
        checked: draft.pda.refCorrectionEnabled,
        className: 'cursor-pointer',
        onChange: (e) => {
          const checked = /** @type {HTMLInputElement} */ (e.target).checked;
          refWlInput.disabled = !checked;
          refBwInput.disabled = !checked;
          applyDraft({ ...draft, pda: { ...draft.pda, refCorrectionEnabled: checked } });
        },
      });

      const analogOutputBox = el(
        'div',
        {
          className:
            'rounded-[14px] border border-[#CFD3DA] bg-[#F2F3F5] p-3.5 flex flex-col gap-2.5',
          hidden: !analogOutputOpen,
        },
        paramRow(
          'Ch1 Wavelength:',
          el('input', {
            type: 'number',
            step: '1',
            min: '190',
            max: '800',
            value: draft.pda.ch1Wavelength,
            className: compactInputClass,
            onInput: (e) =>
              applyDraft({
                ...draft,
                pda: {
                  ...draft.pda,
                  ch1Wavelength: Number(/** @type {HTMLInputElement} */ (e.target).value) || 254,
                },
              }),
          }),
          'nm'
        )
      );

      panelHost.appendChild(
        el(
          'div',
          {
            role: 'tabpanel',
            id: 'panel-pda',
            'aria-labelledby': 'tab-pda',
            className: 'flex flex-col gap-4 max-w-lg',
          },
          el(
            'div',
            { className: 'text-[13px] font-semibold text-[#181A1F]' },
            `Model: ${draft.pda.model || 'SPD-M20A'}`
          ),
          paramRow(
            'Lamp:',
            el(
              'select',
              {
                value: draft.pda.lamp,
                className: compactSelectClass,
                onChange: (e) =>
                  applyDraft({
                    ...draft,
                    pda: {
                      ...draft.pda,
                      lamp: /** @type {'D2' | 'D2&W' | 'W'} */ (
                        /** @type {HTMLSelectElement} */ (e.target).value
                      ),
                    },
                  }),
              },
              ['D2', 'D2&W', 'W'].map((l) => el('option', { value: l }, l))
            )
          ),
          groupBox(
            'Wavelength',
            paramRow(
              'Start Wavelength:',
              el('input', {
                type: 'number',
                step: '1',
                min: '190',
                max: '790',
                value: draft.pda.startWavelength,
                className: compactInputClass,
                onInput: (e) =>
                  applyDraft({
                    ...draft,
                    pda: {
                      ...draft.pda,
                      startWavelength: Number(/** @type {HTMLInputElement} */ (e.target).value) || 190,
                    },
                  }),
              }),
              'nm'
            ),
            paramRow(
              'End Wavelength:',
              el('input', {
                type: 'number',
                step: '1',
                min: '200',
                max: '800',
                value: draft.pda.endWavelength,
                className: compactInputClass,
                onInput: (e) =>
                  applyDraft({
                    ...draft,
                    pda: {
                      ...draft.pda,
                      endWavelength: Number(/** @type {HTMLInputElement} */ (e.target).value) || 350,
                    },
                  }),
              }),
              'nm'
            )
          ),
          paramRow(
            el('label', { className: 'inline-flex items-center gap-1.5 cursor-pointer' }, cellTempCheckbox, 'Cell Temperature:'),
            cellTempInput,
            'C'
          ),
          paramRow(
            'Slit Width:',
            el(
              'select',
              {
                value: draft.pda.slitWidth,
                className: compactSelectClass,
                onChange: (e) =>
                  applyDraft({
                    ...draft,
                    pda: {
                      ...draft.pda,
                      slitWidth: /** @type {'1.2' | '8.0'} */ (
                        /** @type {HTMLSelectElement} */ (e.target).value
                      ),
                    },
                  }),
              },
              ['1.2', '8.0'].map((s) => el('option', { value: s }, s))
            ),
            'nm'
          ),
          groupBox(
            el('label', { className: 'inline-flex items-center gap-1.5 cursor-pointer' }, refCheckbox, 'Reference Correction'),
            paramRow('Ref. Wavelength:', refWlInput, 'nm'),
            paramRow('Ref. Bandwidth:', refBwInput, 'nm'),
            el(
              'div',
              { className: 'flex flex-col gap-2 pt-1' },
              el(
                'button',
                {
                  type: 'button',
                  className: `${actionBtnClass} w-full`,
                  onClick: () => {
                    statusMessage = `Reference Correction (${draft.pda.refWavelength} nm / ±${draft.pda.refBandwidth} nm) 파라미터가 적용되었습니다.`;
                    statusTone = 'success';
                    syncHeaderAndValidation();
                  },
                },
                'Apply to Data Processing Parameters'
              ),
              el(
                'button',
                {
                  type: 'button',
                  className: `${actionBtnClass} w-full`,
                  onClick: () => {
                    refWlInput.value = '350';
                    refBwInput.value = '20';
                    statusMessage = 'Data Processing Parameters에서 Reference Correction 값을 불러왔습니다.';
                    statusTone = 'neutral';
                    applyDraft({
                      ...draft,
                      pda: { ...draft.pda, refWavelength: 350, refBandwidth: 20 },
                    });
                  },
                },
                'Obtain from Data Processing Parameters'
              )
            )
          ),
          el(
            'div',
            { className: 'flex flex-col gap-2.5' },
            el(
              'div',
              { className: 'flex items-center justify-end' },
              el(
                'button',
                {
                  type: 'button',
                  className: actionBtnClass,
                  onClick: () => {
                    analogOutputOpen = !analogOutputOpen;
                    analogOutputBox.hidden = !analogOutputOpen;
                  },
                },
                'Analog Output'
              )
            ),
            analogOutputBox
          )
        )
      );
      return;
    }

    if (activeTab === 'oven') {
      const ovenDisabled = !draft.oven.enabled;
      const ovenTempInput = el('input', {
        type: 'number',
        step: '1',
        min: '4',
        max: '90',
        disabled: ovenDisabled,
        value: draft.oven.temperature,
        className: compactInputClass,
        onInput: (e) => {
          const v = Number(/** @type {HTMLInputElement} */ (e.target).value) || 0;
          applyDraft({ ...draft, oven: { ...draft.oven, temperature: v } });
        },
      });
      const readyCheckSelect = el(
        'select',
        {
          disabled: ovenDisabled,
          value: draft.oven.readyCheck,
          className: compactSelectClass,
          onChange: (e) => {
            const val = /** @type {'On' | 'Off'} */ (
              /** @type {HTMLSelectElement} */ (e.target).value
            );
            applyDraft({ ...draft, oven: { ...draft.oven, readyCheck: val } });
          },
        },
        el('option', { value: 'On' }, 'On'),
        el('option', { value: 'Off' }, 'Off')
      );
      const maxTempInput = el('input', {
        type: 'number',
        step: '1',
        min: '25',
        max: '100',
        disabled: ovenDisabled,
        value: draft.oven.maxTemperature,
        className: compactInputClass,
        onInput: (e) => {
          const v = Number(/** @type {HTMLInputElement} */ (e.target).value) || 0;
          applyDraft({ ...draft, oven: { ...draft.oven, maxTemperature: v } });
        },
      });
      const readyCheckBtn = el(
        'button',
        {
          type: 'button',
          disabled: ovenDisabled,
          className: actionBtnClass,
          onClick: () => {
            sideBar.setStatus(
              `CTO-20AC Ready Check: ${draft.oven.readyCheck} — Target ${draft.oven.temperature}°C (Max ${draft.oven.maxTemperature}°C)`,
              'success'
            );
          },
        },
        'Ready Check...'
      );
      const ovenCheck = el('input', {
        type: 'checkbox',
        checked: draft.oven.enabled,
        className: 'cursor-pointer',
        onChange: (e) => {
          const checked = /** @type {HTMLInputElement} */ (e.target).checked;
          applyDraft({ ...draft, oven: { ...draft.oven, enabled: checked } });
          ovenTempInput.disabled = !checked;
          readyCheckSelect.disabled = !checked;
          maxTempInput.disabled = !checked;
          readyCheckBtn.disabled = !checked;
        },
      });

      panelHost.appendChild(
        el(
          'div',
          {
            role: 'tabpanel',
            id: 'panel-oven',
            'aria-labelledby': 'tab-oven',
            className: 'flex flex-col gap-3',
          },
          el(
            'div',
            { className: 'text-[13px] font-semibold text-[#181A1F] font-mono' },
            `Model: ${draft.oven.model || 'CTO-20AC'}`
          ),
          el(
            'div',
            { className: 'max-w-lg' },
            groupBox(
              el('label', { className: 'inline-flex items-center gap-1.5 cursor-pointer' }, ovenCheck, 'Column Oven'),
              el(
                'div',
                { className: 'grid grid-cols-1 md:grid-cols-2 gap-4 items-start' },
                el(
                  'div',
                  { className: 'flex flex-col gap-2.5' },
                  el(
                    'div',
                    { className: 'flex items-center gap-2 text-[13px]' },
                    el('span', { className: 'w-28 shrink-0 text-[#4B5058] font-medium leading-tight' }, 'Oven Temperature:'),
                    ovenTempInput,
                    el('span', { className: 'text-[12px] text-[#4B5058]' }, 'C')
                  ),
                  el(
                    'div',
                    { className: 'flex items-center gap-2 text-[13px]' },
                    el('span', { className: 'w-28 shrink-0 text-[#4B5058] font-medium leading-tight' }, 'Ready Check:'),
                    readyCheckSelect
                  )
                ),
                el(
                  'div',
                  { className: 'flex flex-col gap-2.5 items-start' },
                  el(
                    'div',
                    { className: 'flex items-center gap-2 text-[13px]' },
                    el('span', { className: 'w-24 shrink-0 text-[#4B5058] font-medium leading-tight' }, 'Temperature'),
                    maxTempInput,
                    el('span', { className: 'text-[12px] text-[#4B5058]' }, 'C')
                  ),
                  readyCheckBtn
                )
              )
            )
          )
        )
      );
      return;
    }

    if (activeTab === 'frc') {
      renderFrcTimeRows();
      const frcDisabled = !draft.frc.enabled;
      const delayDisabled = frcDisabled || !draft.frc.autoDelayEnabled;

      /** @type {HTMLInputElement[]} */
      const frcInputs = [];
      /** @type {HTMLSelectElement[]} */
      const frcSelects = [];
      /** @type {HTMLInputElement[]} */
      const delayInputs = [];

      /**
       * @param {number} val
       * @param {string} step
       * @param {(v: number) => void} onVal
       * @param {boolean} isDelay
       * @param {number} [decimals]
       */
      const makeFrcNum = (val, step, onVal, isDelay = false, decimals = 0) => {
        const inp = el('input', {
          type: 'number',
          step,
          disabled: isDelay ? delayDisabled : frcDisabled,
          value: decimals > 0 ? Number(val).toFixed(decimals) : String(val),
          className: compactInputClass,
          onInput: (e) => onVal(Number(/** @type {HTMLInputElement} */ (e.target).value) || 0),
        });
        if (isDelay) delayInputs.push(inp);
        else frcInputs.push(inp);
        return inp;
      };

      const widthInput = makeFrcNum(draft.frc.width, '1', (v) =>
        applyDraft({ ...draft, frc: { ...draft.frc, width: v } })
      );
      const slopeInput = makeFrcNum(draft.frc.slope, '10', (v) =>
        applyDraft({ ...draft, frc: { ...draft.frc, slope: v } })
      );
      const levelInput = makeFrcNum(draft.frc.level, '1000', (v) =>
        applyDraft({ ...draft, frc: { ...draft.frc, level: v } })
      );
      const vialVolInput = makeFrcNum(
        draft.frc.vialVolume,
        '0.1',
        (v) => applyDraft({ ...draft, frc: { ...draft.frc, vialVolume: v } }),
        false,
        3
      );
      const responseInput = makeFrcNum(
        draft.frc.response,
        '0.1',
        (v) => applyDraft({ ...draft, frc: { ...draft.frc, response: v } }),
        false,
        2
      );

      const modeSelect = el(
        'select',
        {
          disabled: frcDisabled,
          value: draft.frc.mode,
          className:
            'w-36 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[13px] text-[#181A1F] disabled:opacity-45 disabled:cursor-not-allowed',
          onChange: (e) =>
            applyDraft({
              ...draft,
              frc: { ...draft.frc, mode: /** @type {HTMLSelectElement} */ (e.target).value },
            }),
        },
        ['Volume', 'Time', 'Slope + Level', 'Manual', 'Disabled'].map((m) =>
          el('option', { value: m }, m)
        )
      );
      frcSelects.push(modeSelect);

      const delayVolInput = makeFrcNum(
        draft.frc.delayVolume,
        '1',
        (v) => applyDraft({ ...draft, frc: { ...draft.frc, delayVolume: v } }),
        true
      );
      const sigDelayInput = makeFrcNum(
        draft.frc.sigDelayVolume,
        '1',
        (v) => applyDraft({ ...draft, frc: { ...draft.frc, sigDelayVolume: v } }),
        true
      );
      const pumpFlowInput = makeFrcNum(
        draft.frc.pumpFlow,
        '0.1',
        (v) => applyDraft({ ...draft, frc: { ...draft.frc, pumpFlow: v } }),
        true,
        3
      );

      const autoDelayCheck = el('input', {
        type: 'checkbox',
        checked: draft.frc.autoDelayEnabled,
        disabled: frcDisabled,
        className: 'cursor-pointer disabled:cursor-not-allowed',
        onChange: (e) => {
          const checked = /** @type {HTMLInputElement} */ (e.target).checked;
          applyDraft({ ...draft, frc: { ...draft.frc, autoDelayEnabled: checked } });
          for (const inp of delayInputs) inp.disabled = !draft.frc.enabled || !checked;
        },
      });

      const rackSelect = el(
        'select',
        {
          disabled: frcDisabled,
          value: draft.frc.rackType,
          className: compactSelectClass,
          onChange: (e) =>
            applyDraft({
              ...draft,
              frc: { ...draft.frc, rackType: /** @type {HTMLSelectElement} */ (e.target).value },
            }),
        },
        ['Rack1', 'Rack2', 'Rack3', 'Rack4', '96-Well'].map((r) => el('option', { value: r }, r))
      );
      frcSelects.push(rackSelect);

      const endVialInput = el('input', {
        type: 'number',
        disabled: frcDisabled,
        value: draft.frc.endVial,
        className:
          'w-16 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[13px] text-[#181A1F] tabular-nums disabled:opacity-45 disabled:cursor-not-allowed',
        onInput: (e) => {
          const v = Number(/** @type {HTMLInputElement} */ (e.target).value) || 0;
          applyDraft({ ...draft, frc: { ...draft.frc, endVial: v } });
        },
      });
      frcInputs.push(endVialInput);

      const syncEndVial = () => {
        const computed =
          draft.frc.startVial + Math.max(1, draft.frc.numVialY) * Math.max(1, draft.frc.numVialX) - 1;
        endVialInput.value = String(computed);
        applyDraft({ ...draft, frc: { ...draft.frc, endVial: computed } });
      };

      const numYInput = el('input', {
        type: 'number',
        min: '1',
        disabled: frcDisabled,
        value: draft.frc.numVialY,
        className:
          'w-16 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[13px] text-[#181A1F] tabular-nums disabled:opacity-45 disabled:cursor-not-allowed',
        onInput: (e) => {
          draft = {
            ...draft,
            frc: {
              ...draft.frc,
              numVialY: Number(/** @type {HTMLInputElement} */ (e.target).value) || 1,
            },
          };
          syncEndVial();
        },
      });
      const numXInput = el('input', {
        type: 'number',
        min: '1',
        disabled: frcDisabled,
        value: draft.frc.numVialX,
        className:
          'w-16 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[13px] text-[#181A1F] tabular-nums disabled:opacity-45 disabled:cursor-not-allowed',
        onInput: (e) => {
          draft = {
            ...draft,
            frc: {
              ...draft.frc,
              numVialX: Number(/** @type {HTMLInputElement} */ (e.target).value) || 1,
            },
          };
          syncEndVial();
        },
      });
      const startVialInput = el('input', {
        type: 'number',
        min: '0',
        disabled: frcDisabled,
        value: draft.frc.startVial,
        className:
          'w-16 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[13px] text-[#181A1F] tabular-nums disabled:opacity-45 disabled:cursor-not-allowed',
        onInput: (e) => {
          draft = {
            ...draft,
            frc: {
              ...draft.frc,
              startVial: Number(/** @type {HTMLInputElement} */ (e.target).value) || 0,
            },
          };
          syncEndVial();
        },
      });
      frcInputs.push(numYInput, numXInput, startVialInput);

      const frcCheck = el('input', {
        type: 'checkbox',
        checked: draft.frc.enabled,
        className: 'cursor-pointer',
        onChange: (e) => {
          const checked = /** @type {HTMLInputElement} */ (e.target).checked;
          applyDraft({ ...draft, frc: { ...draft.frc, enabled: checked } });
          for (const inp of frcInputs) inp.disabled = !checked;
          for (const sel of frcSelects) sel.disabled = !checked;
          autoDelayCheck.disabled = !checked;
          for (const inp of delayInputs) inp.disabled = !checked || !draft.frc.autoDelayEnabled;
          renderFrcTimeRows();
        },
      });

      const chSelect = el(
        'select',
        {
          value: draft.frc.channel,
          className:
            'w-36 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[12px] text-[#181A1F]',
          onChange: (e) =>
            applyDraft({
              ...draft,
              frc: { ...draft.frc, channel: /** @type {HTMLSelectElement} */ (e.target).value },
            }),
        },
        el('option', { value: '' }, ''),
        el('option', { value: 'Ch1 (254 nm)' }, 'Ch1 (254 nm)'),
        el('option', { value: 'Ch2 (280 nm)' }, 'Ch2 (280 nm)'),
        el('option', { value: 'PDA Analog 1' }, 'PDA Analog 1')
      );

      panelHost.appendChild(
        el(
          'div',
          {
            role: 'tabpanel',
            id: 'panel-frc',
            'aria-labelledby': 'tab-frc',
            className: 'flex flex-col gap-3',
          },
          el(
            'div',
            { className: 'flex flex-wrap items-center justify-between gap-3' },
            el(
              'div',
              { className: 'text-[13px] font-semibold text-[#181A1F] font-mono' },
              `Model: ${draft.frc.model || 'FRC-10A'}`
            ),
            el(
              'div',
              { className: 'flex items-center gap-2 text-[13px]' },
              el('span', { className: 'text-[#4B5058] font-medium' }, 'Ch#:'),
              chSelect
            )
          ),
          el(
            'div',
            { className: 'grid grid-cols-1 md:grid-cols-2 gap-4 items-start' },
            groupBox(
              el('label', { className: 'inline-flex items-center gap-1.5 cursor-pointer' }, frcCheck, 'Fraction collector'),
              paramRow('Width:', widthInput, 'sec'),
              paramRow('Slope:', slopeInput, 'uV/sec'),
              paramRow('Level:', levelInput, 'uV'),
              paramRow('Vial Volume:', vialVolInput, 'mL'),
              paramRow('Response:', responseInput, 'sec'),
              el('div', { className: 'flex items-center gap-2' }, modeSelect),
              groupBox(
                el(
                  'label',
                  { className: 'inline-flex items-center gap-1.5 cursor-pointer' },
                  autoDelayCheck,
                  'Auto-delay Offset'
                ),
                paramRow('Delay Volume:', delayVolInput, 'uL'),
                paramRow('Sig. Delay Volume:', sigDelayInput, 'uL'),
                paramRow('Pump Flow:', pumpFlowInput, 'mL/min')
              ),
              paramRow('Rack Type:', rackSelect),
              el(
                'div',
                { className: 'flex flex-wrap items-center gap-2 text-[13px]' },
                el('span', { className: 'w-28 shrink-0 text-[#4B5058] font-medium leading-tight' }, 'Number of Vial Y:'),
                numYInput,
                el('span', { className: 'text-[#4B5058] font-medium' }, 'X:'),
                numXInput
              ),
              el(
                'div',
                { className: 'flex flex-wrap items-center gap-2 text-[13px]' },
                el('span', { className: 'w-28 shrink-0 text-[#4B5058] font-medium leading-tight' }, 'Start Vial No.:'),
                startVialInput,
                el('span', { className: 'text-[#4B5058] font-medium' }, 'End:'),
                endVialInput
              )
            ),
            el(
              'div',
              { className: 'flex flex-col gap-3 min-w-0' },
              el(
                'div',
                { className: 'rounded-[12px] border border-[#CFD3DA] bg-[#F6F6F7] p-3' },
                frcSvg
              ),
              el(
                'div',
                { className: 'flex items-center gap-2' },
                el(
                  'button',
                  {
                    type: 'button',
                    className: actionBtnClass,
                    onClick: () => {
                      applyDraft({
                        ...draft,
                        frc: {
                          ...draft.frc,
                          timeProgram: [
                            { id: 'frc-1', time: 2.5, action: 'Collect', value: '1', comment: '' },
                            { id: 'frc-2', time: 5.5, action: 'Waste', value: '', comment: '' },
                            { id: 'frc-3', time: 7.0, action: 'Collect', value: '2', comment: '' },
                            { id: 'frc-4', time: 10.0, action: 'Stop', value: '', comment: '' },
                            { id: 'frc-5', time: 0.0, action: '', value: '', comment: '' },
                            { id: 'frc-6', time: 0.0, action: '', value: '', comment: '' },
                          ],
                        },
                      });
                      frcSimulated = true;
                      renderFrcTimeRows();
                      sideBar.setStatus('Loaded sample fraction collection schedule.', 'success');
                    },
                  },
                  'Load data...'
                ),
                el(
                  'button',
                  {
                    type: 'button',
                    className: actionBtnClass,
                    onClick: () => {
                      frcSimulated = true;
                      renderFrcPreview();
                      sideBar.setStatus('Fraction Collector simulation updated.', 'success');
                    },
                  },
                  'Simulate'
                )
              ),
              el(
                'div',
                { className: 'w-full overflow-x-auto rounded-[12px] border border-[#CFD3DA] bg-white' },
                el(
                  'table',
                  { className: 'w-full text-left border-collapse' },
                  el(
                    'thead',
                    { className: 'bg-[#F2F3F5] border-b border-[#CFD3DA]' },
                    el(
                      'tr',
                      null,
                      el('th', { className: 'w-8 px-2 py-1.5 text-[12px] font-semibold text-[#4B5058]' }, ''),
                      el('th', { className: 'px-2 py-1.5 text-[12px] font-semibold text-[#181A1F]' }, 'Time'),
                      el('th', { className: 'px-2 py-1.5 text-[12px] font-semibold text-[#181A1F]' }, 'Action'),
                      el('th', { className: 'px-2 py-1.5 text-[12px] font-semibold text-[#181A1F]' }, 'Value'),
                      el('th', { className: 'px-2 py-1.5 text-[12px] font-semibold text-[#181A1F]' }, 'Comment')
                    )
                  ),
                  frcTimeBody
                )
              )
            )
          )
        )
      );
      return;
    }

    if (activeTab === 'ctrl') {
      /**
       * @param {string} label
       * @param {boolean} checked
       * @param {(v: boolean) => void} onToggle
       */
      const ctrlCheck = (label, checked, onToggle) =>
        el(
          'label',
          { className: 'inline-flex items-center gap-2 text-[13px] text-[#181A1F] cursor-pointer' },
          el('input', {
            type: 'checkbox',
            checked,
            className: 'cursor-pointer',
            onChange: (e) => onToggle(/** @type {HTMLInputElement} */ (e.target).checked),
          }),
          label
        );

      panelHost.appendChild(
        el(
          'div',
          {
            role: 'tabpanel',
            id: 'panel-ctrl',
            'aria-labelledby': 'tab-ctrl',
            className: 'flex flex-col gap-4 max-w-lg',
          },
          el(
            'div',
            { className: 'text-[13px] font-semibold text-[#181A1F] font-mono' },
            `Model: ${draft.ctrl.model || 'CBM-20A'}`
          ),
          groupBox(
            'External output',
            el(
              'div',
              { className: 'flex flex-col gap-2' },
              ctrlCheck('Power On', draft.ctrl.powerOn, (v) =>
                applyDraft({ ...draft, ctrl: { ...draft.ctrl, powerOn: v } })
              ),
              ctrlCheck('Event 1', draft.ctrl.event1, (v) =>
                applyDraft({ ...draft, ctrl: { ...draft.ctrl, event1: v } })
              ),
              ctrlCheck('Event 2', draft.ctrl.event2, (v) =>
                applyDraft({ ...draft, ctrl: { ...draft.ctrl, event2: v } })
              ),
              ctrlCheck('Event 3', draft.ctrl.event3, (v) =>
                applyDraft({ ...draft, ctrl: { ...draft.ctrl, event3: v } })
              ),
              ctrlCheck('Event 4', draft.ctrl.event4, (v) =>
                applyDraft({ ...draft, ctrl: { ...draft.ctrl, event4: v } })
              )
            )
          ),
          groupBox(
            'Acquisition cycle time optimization',
            el(
              'div',
              { className: 'flex items-center gap-2.5 text-[13px]' },
              el(
                'span',
                { className: 'w-36 shrink-0 text-[#4B5058] font-medium leading-tight' },
                'Autosampler pretreatment beginning :'
              ),
              el(
                'select',
                {
                  value: draft.ctrl.pretreatmentBeginning,
                  className:
                    'w-36 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[13px] text-[#181A1F]',
                  onChange: (e) =>
                    applyDraft({
                      ...draft,
                      ctrl: {
                        ...draft.ctrl,
                        pretreatmentBeginning: /** @type {HTMLSelectElement} */ (e.target).value,
                      },
                    }),
                },
                ['Off', 'On', 'Before end of analysis'].map((opt) =>
                  el('option', { value: opt }, opt)
                )
              )
            ),
            paramRow(
              'Pretreatment overlap time :',
              el('input', {
                type: 'number',
                step: '0.01',
                min: '0',
                value: Number(draft.ctrl.pretreatmentOverlapTime).toFixed(2),
                className: compactInputClass,
                onInput: (e) => {
                  const v = Number(/** @type {HTMLInputElement} */ (e.target).value) || 0;
                  applyDraft({ ...draft, ctrl: { ...draft.ctrl, pretreatmentOverlapTime: v } });
                },
              }),
              'min'
            )
          )
        )
      );
      return;
    }

    if (activeTab === 'sil') {
      const silDisabled = !draft.sil.enabled;
      /** @type {Array<HTMLInputElement | HTMLSelectElement | HTMLButtonElement>} */
      const silControls = [];

      /**
       * @param {number} val
       * @param {string} step
       * @param {(v: number) => void} onVal
       * @param {number} [decimals]
       * @param {boolean} [extraDisabled]
       */
      const makeSilNum = (val, step, onVal, decimals = 0, extraDisabled = false) => {
        const inp = el('input', {
          type: 'number',
          step,
          disabled: silDisabled || extraDisabled,
          value: decimals > 0 ? Number(val).toFixed(decimals) : String(val),
          className: compactInputClass,
          onInput: (e) => onVal(Number(/** @type {HTMLInputElement} */ (e.target).value) || 0),
        });
        silControls.push(inp);
        return inp;
      };

      const rackSelect = el(
        'select',
        {
          disabled: silDisabled,
          value: draft.sil.sampleRack,
          className:
            'w-36 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[12px] text-[#181A1F] disabled:opacity-45 disabled:cursor-not-allowed',
          onChange: (e) =>
            applyDraft({
              ...draft,
              sil: { ...draft.sil, sampleRack: /** @type {HTMLSelectElement} */ (e.target).value },
            }),
        },
        [
          'Rack 1.5 mL 105 vials',
          'Rack 1.5 mL 70 vials',
          'Rack 4 mL 50 vials',
          '96-well plate',
        ].map((r) => el('option', { value: r }, r))
      );
      const detectRackBtn = el(
        'button',
        {
          type: 'button',
          disabled: silDisabled,
          className: actionBtnClass,
          onClick: () => {
            sideBar.setStatus(`Detected rack: ${draft.sil.sampleRack}`, 'success');
          },
        },
        'Detect Rack'
      );
      const rinsingVolInput = makeSilNum(draft.sil.rinsingVolume, '50', (v) =>
        applyDraft({ ...draft, sil: { ...draft.sil, rinsingVolume: v } })
      );
      const needleStrokeInput = makeSilNum(draft.sil.needleStroke, '1', (v) =>
        applyDraft({ ...draft, sil: { ...draft.sil, needleStroke: v } })
      );
      const controlNeedleInput = makeSilNum(draft.sil.controlVialNeedleStroke, '1', (v) =>
        applyDraft({ ...draft, sil: { ...draft.sil, controlVialNeedleStroke: v } })
      );
      const rinsingSpeedInput = makeSilNum(draft.sil.rinsingSpeed, '1', (v) =>
        applyDraft({ ...draft, sil: { ...draft.sil, rinsingSpeed: v } })
      );
      const samplingSpeedInput = makeSilNum(draft.sil.samplingSpeed, '1', (v) =>
        applyDraft({ ...draft, sil: { ...draft.sil, samplingSpeed: v } })
      );
      const purgeTimeInput = makeSilNum(
        draft.sil.purgeTime,
        '0.5',
        (v) => applyDraft({ ...draft, sil: { ...draft.sil, purgeTime: v } }),
        1
      );
      const rinseModeSelect = el(
        'select',
        {
          disabled: silDisabled,
          value: draft.sil.rinsingMode,
          className:
            'w-36 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[12px] text-[#181A1F] disabled:opacity-45 disabled:cursor-not-allowed',
          onChange: (e) =>
            applyDraft({
              ...draft,
              sil: { ...draft.sil, rinsingMode: /** @type {HTMLSelectElement} */ (e.target).value },
            }),
        },
        [
          'Before and after aspiration',
          'Before aspiration',
          'After aspiration',
          'No rinse',
        ].map((m) => el('option', { value: m }, m))
      );
      const rinseDipInput = makeSilNum(draft.sil.rinseDipTime, '1', (v) =>
        applyDraft({ ...draft, sil: { ...draft.sil, rinseDipTime: v } })
      );
      const coolerTempInput = makeSilNum(
        draft.sil.coolerTemp,
        '1',
        (v) => applyDraft({ ...draft, sil: { ...draft.sil, coolerTemp: v } }),
        0,
        !draft.sil.coolerTempEnabled
      );
      const coolerCheck = el('input', {
        type: 'checkbox',
        checked: draft.sil.coolerTempEnabled,
        disabled: silDisabled,
        className: 'cursor-pointer disabled:cursor-not-allowed',
        onChange: (e) => {
          const checked = /** @type {HTMLInputElement} */ (e.target).checked;
          applyDraft({ ...draft, sil: { ...draft.sil, coolerTempEnabled: checked } });
          coolerTempInput.disabled = !draft.sil.enabled || !checked;
        },
      });
      const rinseMethodSelect = el(
        'select',
        {
          disabled: silDisabled,
          value: draft.sil.rinseMethod,
          className:
            'w-36 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[12px] text-[#181A1F] disabled:opacity-45 disabled:cursor-not-allowed',
          onChange: (e) =>
            applyDraft({
              ...draft,
              sil: { ...draft.sil, rinseMethod: /** @type {HTMLSelectElement} */ (e.target).value },
            }),
        },
        ['Rinse port only', 'External rinse', 'None'].map((m) =>
          el('option', { value: m }, m)
        )
      );
      const rinseTimeInput = makeSilNum(draft.sil.rinseTime, '1', (v) =>
        applyDraft({ ...draft, sil: { ...draft.sil, rinseTime: v } })
      );
      silControls.push(rackSelect, detectRackBtn, rinseModeSelect, coolerCheck, rinseMethodSelect);

      const silCheck = el('input', {
        type: 'checkbox',
        checked: draft.sil.enabled,
        className: 'cursor-pointer',
        onChange: (e) => {
          const checked = /** @type {HTMLInputElement} */ (e.target).checked;
          applyDraft({ ...draft, sil: { ...draft.sil, enabled: checked } });
          for (const ctrl of silControls) ctrl.disabled = !checked;
          coolerTempInput.disabled = !checked || !draft.sil.coolerTempEnabled;
        },
      });

      panelHost.appendChild(
        el(
          'div',
          {
            role: 'tabpanel',
            id: 'panel-sil',
            'aria-labelledby': 'tab-sil',
            className: 'flex flex-col gap-3 max-w-lg',
          },
          el(
            'div',
            { className: 'text-[13px] font-semibold text-[#181A1F] font-mono' },
            `Model: ${draft.sil.model || 'SIL-20A'}`
          ),
          groupBox(
            el(
              'label',
              { className: 'inline-flex items-center gap-1.5 cursor-pointer' },
              silCheck,
              'Autosampler'
            ),
            el(
              'div',
              { className: 'flex flex-wrap items-center gap-2 text-[13px]' },
              el('span', { className: 'w-36 shrink-0 text-[#4B5058] font-medium leading-tight' }, 'Sample Rack:'),
              rackSelect,
              detectRackBtn
            ),
            paramRow('Rinsing Volume:', rinsingVolInput, 'uL'),
            paramRow('Needle Stroke:', needleStrokeInput, 'mm'),
            paramRow('Control Vial Needle Stroke:', controlNeedleInput, 'mm'),
            paramRow('Rinsing Speed:', rinsingSpeedInput, 'uL/sec'),
            paramRow('Sampling Speed:', samplingSpeedInput, 'uL/sec'),
            paramRow('Purge Time:', purgeTimeInput, 'min'),
            paramRow('Rinse Mode:', rinseModeSelect),
            paramRow('Rinse Dip Time:', rinseDipInput, 'sec'),
            paramRow(
              el(
                'label',
                { className: 'inline-flex items-center gap-1.5 cursor-pointer' },
                coolerCheck,
                'Cooler Temperature:'
              ),
              coolerTempInput,
              'C'
            ),
            groupBox(
              'Rinse Pump',
              paramRow('Rinse Method:', rinseMethodSelect),
              paramRow('Rinse Time:', rinseTimeInput, 'sec')
            )
          )
        )
      );
      return;
    }

    // AutoPurge tab
    syncPurgeWidgets();
    const ordLabels = ['1st:', '2nd:', '3rd:', '4th:'];
    const purgeStepRows = ordLabels.map((lbl, idx) => {
      const step = draft.purge.steps[idx] ?? { mobilePhase: 'None', time: 5 };
      return el(
        'div',
        { className: 'flex items-center gap-2.5 text-[13px]' },
        el('span', { className: 'w-14 shrink-0 text-[#4B5058] font-medium' }, lbl),
        el(
          'select',
          {
            value: step.mobilePhase,
            className:
              'w-36 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[12px] text-[#181A1F]',
            onChange: (e) => {
              const nextSteps = draft.purge.steps.map((s, i) =>
                i === idx
                  ? { ...s, mobilePhase: /** @type {HTMLSelectElement} */ (e.target).value }
                  : s
              );
              applyDraft({ ...draft, purge: { ...draft.purge, steps: nextSteps } });
            },
          },
          ['None', 'Pump A', 'Pump B', 'Pump A/B'].map((opt) =>
            el('option', { value: opt }, opt)
          )
        ),
        el('input', {
          type: 'number',
          step: '0.5',
          min: '0',
          max: '60',
          value: step.time,
          className:
            'w-16 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[12px] text-right text-[#181A1F] tabular-nums',
          onInput: (e) => {
            const v = Number(/** @type {HTMLInputElement} */ (e.target).value) || 0;
            const nextSteps = draft.purge.steps.map((s, i) =>
              i === idx ? { ...s, time: v } : s
            );
            applyDraft({ ...draft, purge: { ...draft.purge, steps: nextSteps } });
          },
        }),
        el('span', { className: 'text-[12px] text-[#4B5058]' }, 'min')
      );
    });

    panelHost.appendChild(
      el(
        'div',
        {
          role: 'tabpanel',
          id: 'panel-purge',
          'aria-labelledby': 'tab-purge',
          className: 'flex flex-col gap-4',
        },
        el(
          'div',
          { className: 'grid grid-cols-1 md:grid-cols-2 gap-6 items-start' },
          el(
            'div',
            { className: 'flex flex-col gap-3' },
            el(
              'div',
              { className: 'flex items-center gap-2.5 text-[12px] font-semibold text-[#4B5058]' },
              el('span', { className: 'w-14 shrink-0' }, 'Purge Order'),
              el('span', { className: 'w-36 shrink-0' }, 'Mobile Phase'),
              el('span', { className: 'w-16 text-right' }, 'Purge')
            ),
            ...purgeStepRows,
            el(
              'div',
              { className: 'flex items-center gap-2.5 text-[13px]' },
              el(
                'label',
                { className: 'w-36 shrink-0 inline-flex items-center gap-1.5 text-[#181A1F] cursor-pointer' },
                el('input', {
                  type: 'checkbox',
                  checked: draft.purge.autosamplerEnabled,
                  className: 'cursor-pointer',
                  onChange: (e) =>
                    applyDraft({
                      ...draft,
                      purge: {
                        ...draft.purge,
                        autosamplerEnabled: /** @type {HTMLInputElement} */ (e.target).checked,
                      },
                    }),
                }),
                'Autosampler:'
              ),
              el('input', {
                type: 'number',
                step: '0.5',
                min: '0',
                max: '60',
                value: Number(draft.purge.autosamplerTime).toFixed(1),
                className:
                  'w-16 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[12px] text-right text-[#181A1F] tabular-nums',
                onInput: (e) =>
                  applyDraft({
                    ...draft,
                    purge: {
                      ...draft.purge,
                      autosamplerTime: Number(/** @type {HTMLInputElement} */ (e.target).value) || 0,
                    },
                  }),
              }),
              el('span', { className: 'text-[12px] text-[#4B5058]' }, 'min')
            ),
            el(
              'div',
              { className: 'flex items-center gap-2.5 text-[13px]' },
              el(
                'label',
                { className: 'w-36 shrink-0 inline-flex items-center gap-1.5 text-[#181A1F] cursor-pointer' },
                el('input', {
                  type: 'checkbox',
                  checked: draft.purge.initConcEnabled,
                  className: 'cursor-pointer',
                  onChange: (e) =>
                    applyDraft({
                      ...draft,
                      purge: {
                        ...draft.purge,
                        initConcEnabled: /** @type {HTMLInputElement} */ (e.target).checked,
                      },
                    }),
                }),
                'Init. Conc.-Replacement:'
              ),
              el('input', {
                type: 'number',
                step: '0.5',
                min: '0',
                max: '60',
                value: draft.purge.initConcTime,
                className:
                  'w-16 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[12px] text-right text-[#181A1F] tabular-nums',
                onInput: (e) =>
                  applyDraft({
                    ...draft,
                    purge: {
                      ...draft.purge,
                      initConcTime: Number(/** @type {HTMLInputElement} */ (e.target).value) || 0,
                    },
                  }),
              }),
              el('span', { className: 'text-[12px] text-[#4B5058]' }, 'min')
            ),
            groupBox(
              'Warm up',
              paramRow(
                'Wait time:',
                el('input', {
                  type: 'number',
                  step: '1',
                  min: '0',
                  value: draft.purge.warmupWaitTime,
                  className: compactInputClass,
                  onInput: (e) =>
                    applyDraft({
                      ...draft,
                      purge: {
                        ...draft.purge,
                        warmupWaitTime: Number(/** @type {HTMLInputElement} */ (e.target).value) || 0,
                      },
                    }),
                }),
                'min'
              ),
              paramRow(
                'Total Flow:',
                el('input', {
                  type: 'number',
                  step: '0.01',
                  min: '0',
                  value: Number(draft.purge.warmupTotalFlow).toFixed(4),
                  className: compactInputClass,
                  onInput: (e) =>
                    applyDraft({
                      ...draft,
                      purge: {
                        ...draft.purge,
                        warmupTotalFlow: Number(/** @type {HTMLInputElement} */ (e.target).value) || 0,
                      },
                    }),
                }),
                'mL/min'
              )
            ),
            el(
              'label',
              { className: 'inline-flex items-center gap-2 text-[13px] text-[#181A1F] cursor-pointer' },
              el('input', {
                type: 'checkbox',
                checked: draft.purge.activateAfterPurge,
                className: 'cursor-pointer',
                onChange: (e) =>
                  applyDraft({
                    ...draft,
                    purge: {
                      ...draft.purge,
                      activateAfterPurge: /** @type {HTMLInputElement} */ (e.target).checked,
                    },
                  }),
              }),
              'Activate system after AutoPurge'
            )
          ),
          el(
            'div',
            { className: 'flex flex-col gap-4' },
            groupBox(
              'Purging Pump',
              el(
                'div',
                { className: 'flex flex-col gap-2 text-[13px] text-[#181A1F]' },
                el('span', { className: 'font-mono' }, `Pump A: ${draft.pump.pumpAModel || 'LC-20AD'}`),
                el('span', { className: 'font-mono' }, `Pump B: ${draft.pump.pumpBModel || 'LC-20AD'}`)
              )
            ),
            el(
              'div',
              { className: 'p-4 rounded-[14px] bg-[#F2F3F5] border border-[#CFD3DA] flex flex-col gap-3' },
              el(
                'div',
                { className: 'flex flex-wrap items-center justify-between gap-3' },
                purgeTotalSpan,
                purgeStartBtn
              ),
              purgeProgressTrack
            )
          )
        )
      )
    );
  };

  const syncTabs = () => {
    METHOD_TABS.forEach((tab, idx) => {
      const selected = activeTab === tab.id;
      const btn = tabBtns[idx];
      btn.setAttribute('aria-selected', String(selected));
      btn.tabIndex = selected ? 0 : -1;
      btn.className = `px-3 py-2 rounded-[12px] text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
        selected
          ? 'bg-[#1F2329] text-white clay-btn-primary'
          : 'text-[#4B5058] hover:bg-white hover:text-[#181A1F]'
      }`;
    });
    renderActivePanel();
  };

  /**
   * Targeted update for ticks, dirty state, status messages, and right status panel without stealing focus.
   * @param {{
   *   draftMethod: MethodParams,
   *   activeMethod: MethodParams,
   *   activeTab: MethodTabId,
   *   isDirty: boolean,
   *   statusMessage?: string,
   *   statusTone: StatusTone,
   *   instrument: InstrumentState
   * }} next
   */
  const update = (next) => {
    const tabChanged = next.activeTab !== activeTab;
    draft = next.draftMethod;
    activeMethod = next.activeMethod;
    activeTab = next.activeTab;
    isDirty = next.isDirty;
    statusMessage = next.statusMessage;
    statusTone = next.statusTone;
    instrument = next.instrument;

    syncHeaderAndValidation();
    if (tabChanged) syncTabs();
    else if (activeTab === 'purge') syncPurgeWidgets();
    statusPanel.update(activeMethod, instrument);
  };

  /**
   * Rebuild the current tab panel after a full defaults reset.
   * @param {MethodParams} nextDraft
   */
  const resetPanels = (nextDraft) => {
    draft = nextDraft;
    syncHeaderAndValidation();
    renderActivePanel();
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
        titleEl
      ),
      el(
        'div',
        { className: 'flex flex-wrap items-center gap-2 shrink-0' },
        el(
          'button',
          {
            type: 'button',
            onClick: onResetDefaults,
            className:
              'clay-btn-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[14px] bg-[#F2F3F5] text-[#4B5058] hover:text-[#181A1F] text-[12px] font-semibold cursor-pointer whitespace-nowrap',
          },
          icon('rotateCcw', 'w-3.5 h-3.5'),
          'Reset'
        ),
        downloadBtn,
        el(
          'button',
          {
            type: 'button',
            onClick: onSave,
            className:
              'clay-btn-surface inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[14px] bg-white text-[#181A1F] text-[13px] font-semibold cursor-pointer hover:bg-[#F2F3F5] transition-colors whitespace-nowrap',
          },
          icon('save', 'w-4 h-4 text-[#1F2329]'),
          'Save Method'
        )
      )
    ),
    el(
      'div',
      { className: 'flex-1 flex flex-col lg:flex-row gap-4 p-4 lg:p-5 max-w-[1480px] w-full mx-auto' },
      sideBar.element,
      el(
        'main',
        { className: 'flex-1 flex flex-col gap-4 min-w-0' },
        warningsBanner,
        el(
          'div',
          { className: 'clay-card bg-white rounded-[24px] p-5 lg:p-6 flex flex-col gap-5 flex-1' },
          el(
            'div',
            { className: 'flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E4E8]' },
            el('div', { className: 'inline-flex items-center gap-1.5' }, normalModeBtn, advancedModeBtn),
            endTimeBadge
          ),
          tabList,
          panelHost
        )
      ),
      statusPanel.element
    )
  );

  syncHeaderAndValidation();
  syncTabs();

  return {
    element,
    update,
    resetPanels,
    destroy: () => {},
  };
}
