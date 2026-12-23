import { getGradientProfile, validateMethod } from '../data/defaults.js';
import { clearChildren, el, svgEl } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import { createAssistantBar } from './AssistantBar.js';
import { createInstrumentStatusPanel } from './InstrumentStatusPanel.js';

/**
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
  const gradSvg = svgEl('svg', { viewBox: '0 0 680 126', className: 'w-full h-32' });
  const timeBody = el('tbody', { className: 'divide-y divide-[#E2E4E8]' });
  const pdaCh1Text = el('span', { className: 'text-[#181A1F] font-semibold' });
  const pdaRangeBar = el('div', { className: 'absolute top-0 bottom-0 bg-[#9EA4AE]' });
  const pdaMarkerBar = el('div', { className: 'absolute top-0 bottom-0 w-1 bg-[#1F2329]' });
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
    const gW = 680;
    const gH = 126;
    const gPadL = 42;
    const gPadR = 20;
    const gPadT = 14;
    const gPadB = 26;
    const gPlotW = gW - gPadL - gPadR;
    const gPlotH = gH - gPadT - gPadB;
    const safeStop = Math.max(1, draft.acq.stopTime);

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

    clearChildren(gradSvg);
    for (const pct of [0, 50, 100]) {
      const y = gPadT + gPlotH - (pct / 100) * gPlotH;
      gradSvg.append(
        svgEl('line', {
          x1: gPadL,
          y1: y,
          x2: gPadL + gPlotW,
          y2: y,
          stroke: '#DCDFE4',
          'stroke-dasharray': pct === 0 ? null : '3 3',
        }),
        svgEl(
          'text',
          {
            x: gPadL - 6,
            y: y + 4,
            'text-anchor': 'end',
            className: 'fill-[#4B5058] text-[10px] font-mono tabular-nums',
          },
          `${pct}%`
        )
      );
    }
    if (gradArea) {
      gradSvg.append(svgEl('path', { d: gradArea, fill: '#1F2329', 'fill-opacity': '0.09' }));
    }
    if (gradPoints) {
      gradSvg.append(
        svgEl('polyline', {
          points: gradPoints,
          fill: 'none',
          stroke: '#1F2329',
          'stroke-width': '2.2',
          'stroke-linejoin': 'round',
        })
      );
    }
    const ticks = [0, safeStop / 2, safeStop];
    ticks.forEach((t, i) => {
      gradSvg.append(
        svgEl(
          'text',
          {
            x: gPadL + (t / safeStop) * gPlotW,
            y: gH - 6,
            'text-anchor': i === 0 ? 'start' : i === 2 ? 'end' : 'middle',
            className: 'fill-[#4B5058] text-[10px] font-mono tabular-nums',
          },
          `${t.toFixed(1)} min`
        )
      );
    });
  };

  const syncPdaBar = () => {
    pdaCh1Text.textContent = `${draft.pda.ch1Wavelength} nm`;
    pdaRangeBar.style.left = `${Math.max(0, ((draft.pda.startWavelength - 190) / 610) * 100)}%`;
    pdaRangeBar.style.right = `${Math.max(0, ((800 - draft.pda.endWavelength) / 610) * 100)}%`;
    pdaMarkerBar.style.left = `${Math.max(0, Math.min(99, ((draft.pda.ch1Wavelength - 190) / 610) * 100))}%`;
  };

  const syncPurgeWidgets = () => {
    purgeTotalSpan.textContent = `${(
      draft.purge.pumpATime +
      draft.purge.pumpBTime +
      draft.purge.autosamplerTime
    ).toFixed(1)} min`;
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
    if (activeTab === 'pda') syncPdaBar();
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
    for (const row of draft.timeProgram) {
      timeBody.appendChild(
        el(
          'tr',
          { className: 'hover:bg-[#F6F6F7]' },
          el(
            'td',
            { className: 'px-3 py-2' },
            el('input', {
              type: 'number',
              step: '0.01',
              min: '0',
              value: row.time,
              className:
                'w-24 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[13px] tabular-nums',
              onInput: (e) =>
                updateTimeRow(row.id, {
                  time: Number(/** @type {HTMLInputElement} */ (e.target).value) || 0,
                }),
            })
          ),
          el(
            'td',
            { className: 'px-3 py-2' },
            el(
              'select',
              {
                value: row.module,
                className: 'px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[13px]',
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
            { className: 'px-3 py-2' },
            el('input', {
              type: 'text',
              value: row.command,
              className:
                'w-36 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[13px]',
              onInput: (e) =>
                updateTimeRow(row.id, {
                  command: /** @type {HTMLInputElement} */ (e.target).value,
                }),
            })
          ),
          el(
            'td',
            { className: 'px-3 py-2' },
            el('input', {
              type: 'text',
              value: row.value,
              className:
                'w-24 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[13px] tabular-nums',
              onInput: (e) =>
                updateTimeRow(row.id, {
                  value: /** @type {HTMLInputElement} */ (e.target).value,
                }),
            })
          ),
          el(
            'td',
            { className: 'px-4 py-2 text-right' },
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
    }
    renderGradientPreview();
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

    if (activeTab === 'acq') {
      panelHost.appendChild(
        el(
          'div',
          { role: 'tabpanel', id: 'panel-acq', 'aria-labelledby': 'tab-acq', className: 'flex flex-col gap-5' },
          panelHeading('Data Acquisition Parameters'),
          el(
            'div',
            { className: 'grid grid-cols-1 md:grid-cols-3 gap-4' },
            field(
              'LC Stop Time (min)',
              createNumberInput(
                { value: draft.acq.stopTime, step: '0.5', min: '1', max: '120', fallback: 0 },
                (v) => applyDraft({ ...draft, acq: { ...draft.acq, stopTime: v } })
              )
            ),
            field(
              'Sampling Rate (Hz)',
              createSelect(
                ['1.5625 Hz (640 ms)', '6.25 Hz (160 ms)', '12.5 Hz (80 ms)'],
                draft.acq.samplingRate,
                (v) => applyDraft({ ...draft, acq: { ...draft.acq, samplingRate: v } })
              )
            ),
            field(
              'Acquisition Mode',
              createSelect(
                ['Standard (Single Run)', 'Auto-Zero at Start'],
                draft.acq.mode,
                (v) => applyDraft({ ...draft, acq: { ...draft.acq, mode: v } })
              )
            )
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
            className: 'flex flex-col gap-5',
          },
          el(
            'div',
            {
              className:
                'flex flex-wrap items-center justify-between gap-2 border-b border-[#CFD3DA] pb-2.5',
            },
            el('h2', { className: 'font-headline text-[18px] font-semibold text-[#181A1F]' }, 'LC Time Program'),
            el(
              'button',
              {
                type: 'button',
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
                    value: '50.0 %',
                  };
                  applyDraft({ ...draft, timeProgram: [...draft.timeProgram, newRow] });
                  renderTimeRows();
                },
                className:
                  'clay-btn-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] bg-[#F2F3F5] text-[#181A1F] text-[12px] font-semibold cursor-pointer hover:bg-[#E9EBEE]',
              },
              icon('plus', 'w-3.5 h-3.5'),
              'Add Step'
            )
          ),
          el(
            'div',
            { className: 'w-full overflow-x-auto rounded-[16px] border border-[#CFD3DA] bg-white' },
            el(
              'table',
              { className: 'w-full text-left border-collapse' },
              el(
                'thead',
                { className: 'bg-[#F2F3F5] border-b border-[#CFD3DA]' },
                el(
                  'tr',
                  null,
                  el('th', { className: 'px-4 py-2.5 text-[12px] font-semibold text-[#4B5058]' }, 'Time (min)'),
                  el('th', { className: 'px-4 py-2.5 text-[12px] font-semibold text-[#4B5058]' }, 'Module'),
                  el('th', { className: 'px-4 py-2.5 text-[12px] font-semibold text-[#4B5058]' }, 'Command'),
                  el('th', { className: 'px-4 py-2.5 text-[12px] font-semibold text-[#4B5058]' }, 'Value'),
                  el('th', { className: 'px-4 py-2.5 text-[12px] font-semibold text-[#4B5058] text-right' }, 'Action')
                )
              ),
              timeBody
            )
          ),
          el(
            'div',
            { className: 'rounded-[16px] bg-[#F2F3F5] border border-[#CFD3DA] p-4' },
            gradSvg
          )
        )
      );
      return;
    }

    if (activeTab === 'pump') {
      panelHost.appendChild(
        el(
          'div',
          { role: 'tabpanel', id: 'panel-pump', 'aria-labelledby': 'tab-pump', className: 'flex flex-col gap-5' },
          panelHeading('Pump (LC-20AD)'),
          el(
            'div',
            { className: 'grid grid-cols-1 md:grid-cols-3 gap-4' },
            field(
              'Mode',
              createSelect(['Isocratic Flow', 'Binary Gradient'], draft.pump.mode, (v) =>
                applyDraft({ ...draft, pump: { ...draft.pump, mode: /** @type {PumpMode} */ (v) } })
              )
            ),
            field(
              'Total Flow (mL/min)',
              createNumberInput(
                { value: draft.pump.totalFlow, step: '0.05', min: '0.01', max: '5', fallback: 0 },
                (v) => applyDraft({ ...draft, pump: { ...draft.pump, totalFlow: v } })
              )
            ),
            field(
              'Initial Pump B Conc. (%)',
              createNumberInput(
                {
                  value: draft.pump.initialPumpB,
                  step: '1',
                  min: '0',
                  max: '100',
                  fallback: 0,
                  clamp: [0, 100],
                },
                (v) => applyDraft({ ...draft, pump: { ...draft.pump, initialPumpB: v } })
              )
            ),
            field(
              'Max Pressure Limit (MPa)',
              createNumberInput(
                { value: draft.pump.maxPressure, step: '0.5', min: '1', max: '40', fallback: 0 },
                (v) => applyDraft({ ...draft, pump: { ...draft.pump, maxPressure: v } })
              )
            ),
            field(
              'Min Pressure Limit (MPa)',
              createNumberInput(
                { value: draft.pump.minPressure, step: '0.5', min: '0', max: '35', fallback: 0 },
                (v) => applyDraft({ ...draft, pump: { ...draft.pump, minPressure: v } })
              )
            ),
            field(
              'Mobile Phase A / B',
              el('input', {
                type: 'text',
                value: draft.pump.mobilePhase,
                className: TEXT_INPUT_CLASS,
                onInput: (e) =>
                  applyDraft({
                    ...draft,
                    pump: {
                      ...draft.pump,
                      mobilePhase: /** @type {HTMLInputElement} */ (e.target).value,
                    },
                  }),
              })
            )
          )
        )
      );
      return;
    }

    if (activeTab === 'pda') {
      syncPdaBar();
      panelHost.appendChild(
        el(
          'div',
          { role: 'tabpanel', id: 'panel-pda', 'aria-labelledby': 'tab-pda', className: 'flex flex-col gap-5' },
          panelHeading('PDA Detector (SPD-M20A)'),
          el(
            'div',
            { className: 'grid grid-cols-1 md:grid-cols-3 gap-4' },
            field(
              'Start Wavelength (nm)',
              createNumberInput(
                { value: draft.pda.startWavelength, min: '190', max: '790', fallback: 190 },
                (v) => applyDraft({ ...draft, pda: { ...draft.pda, startWavelength: v } })
              )
            ),
            field(
              'End Wavelength (nm)',
              createNumberInput(
                { value: draft.pda.endWavelength, min: '200', max: '800', fallback: 400 },
                (v) => applyDraft({ ...draft, pda: { ...draft.pda, endWavelength: v } })
              )
            ),
            field(
              'Lamp',
              createSelect(['D2 (Deuterium)', 'D2 + W (Tungsten)'], draft.pda.lamp, (v) =>
                applyDraft({ ...draft, pda: { ...draft.pda, lamp: v } })
              )
            ),
            field(
              'Ch1 Monitor Wavelength (nm)',
              createNumberInput(
                { value: draft.pda.ch1Wavelength, min: '190', max: '800', fallback: 254 },
                (v) => applyDraft({ ...draft, pda: { ...draft.pda, ch1Wavelength: v } })
              )
            ),
            field(
              'Slit Width (nm)',
              createSelect(['1.2 nm', '8.0 nm'], draft.pda.slitWidth, (v) =>
                applyDraft({ ...draft, pda: { ...draft.pda, slitWidth: v } })
              )
            ),
            field(
              'Cell Temp (°C)',
              createNumberInput(
                { value: draft.pda.cellTemp, min: '19', max: '50', fallback: 40 },
                (v) => applyDraft({ ...draft, pda: { ...draft.pda, cellTemp: v } })
              )
            )
          ),
          el(
            'div',
            { className: 'p-4 rounded-[16px] bg-[#F2F3F5] flex flex-col gap-2' },
            el(
              'div',
              { className: 'flex items-center justify-between text-[12px] font-mono tabular-nums text-[#4B5058]' },
              el('span', null, '190 nm'),
              pdaCh1Text,
              el('span', null, '800 nm')
            ),
            el(
              'div',
              { className: 'relative h-2.5 rounded-full bg-[#DCDFE4] overflow-hidden' },
              pdaRangeBar,
              pdaMarkerBar
            )
          )
        )
      );
      return;
    }

    if (activeTab === 'oven') {
      panelHost.appendChild(
        el(
          'div',
          { role: 'tabpanel', id: 'panel-oven', 'aria-labelledby': 'tab-oven', className: 'flex flex-col gap-5' },
          panelHeading('Column Oven (CTO-20A)'),
          el(
            'div',
            { className: 'grid grid-cols-1 md:grid-cols-3 gap-4' },
            field(
              'Oven Temperature (°C)',
              createNumberInput(
                { value: draft.oven.temperature, step: '0.5', min: '4', max: '85', fallback: 0 },
                (v) => applyDraft({ ...draft, oven: { ...draft.oven, temperature: v } })
              )
            ),
            field(
              'Max Temperature (°C)',
              createNumberInput(
                { value: draft.oven.maxTemperature, step: '1', min: '25', max: '90', fallback: 0 },
                (v) => applyDraft({ ...draft, oven: { ...draft.oven, maxTemperature: v } })
              )
            ),
            field(
              'Column Selection',
              el('input', {
                type: 'text',
                value: draft.oven.columnName,
                className: TEXT_INPUT_CLASS,
                onInput: (e) =>
                  applyDraft({
                    ...draft,
                    oven: {
                      ...draft.oven,
                      columnName: /** @type {HTMLInputElement} */ (e.target).value,
                    },
                  }),
              })
            )
          )
        )
      );
      return;
    }

    if (activeTab === 'frc') {
      panelHost.appendChild(
        el(
          'div',
          { role: 'tabpanel', id: 'panel-frc', 'aria-labelledby': 'tab-frc', className: 'flex flex-col gap-5' },
          panelHeading('Fraction Collector (FRC-10A)'),
          el(
            'div',
            { className: 'grid grid-cols-1 md:grid-cols-3 gap-4' },
            field(
              'Collection Mode',
              createSelect(
                ['Disabled (Analytical Only)', 'Peak Slope + Level', 'Time Window'],
                draft.frc.mode,
                (v) => applyDraft({ ...draft, frc: { ...draft.frc, mode: v } })
              )
            ),
            field(
              'Initial Vial Number',
              createNumberInput(
                { value: draft.frc.initialVial, min: '1', max: '144', fallback: 1 },
                (v) => applyDraft({ ...draft, frc: { ...draft.frc, initialVial: v } })
              )
            ),
            field(
              'Max Vial Volume (mL)',
              createNumberInput(
                { value: draft.frc.maxVialVolume, step: '0.5', min: '0.5', max: '50', fallback: 1 },
                (v) => applyDraft({ ...draft, frc: { ...draft.frc, maxVialVolume: v } })
              )
            )
          )
        )
      );
      return;
    }

    if (activeTab === 'ctrl') {
      panelHost.appendChild(
        el(
          'div',
          { role: 'tabpanel', id: 'panel-ctrl', 'aria-labelledby': 'tab-ctrl', className: 'flex flex-col gap-5' },
          panelHeading('System Controller (CBM-20A)'),
          el(
            'div',
            { className: 'grid grid-cols-1 md:grid-cols-2 gap-4' },
            field(
              'Event / Relay 1',
              createSelect(['Start Signal (PDA Sync)', 'Off'], draft.ctrl.eventRelay1, (v) =>
                applyDraft({ ...draft, ctrl: { ...draft.ctrl, eventRelay1: v } })
              )
            ),
            field(
              'Power Control',
              createSelect(
                ['Keep Modules Active', 'Shutdown After Batch'],
                draft.ctrl.powerControl,
                (v) => applyDraft({ ...draft, ctrl: { ...draft.ctrl, powerControl: v } })
              )
            )
          )
        )
      );
      return;
    }

    if (activeTab === 'sil') {
      panelHost.appendChild(
        el(
          'div',
          { role: 'tabpanel', id: 'panel-sil', 'aria-labelledby': 'tab-sil', className: 'flex flex-col gap-5' },
          panelHeading('Autosampler (SIL-20A)'),
          el(
            'div',
            { className: 'grid grid-cols-1 md:grid-cols-3 gap-4' },
            field(
              'Rinsing Mode',
              createSelect(
                ['Before and After Aspiration', 'Before Aspiration', 'None'],
                draft.sil.rinsingMode,
                (v) => applyDraft({ ...draft, sil: { ...draft.sil, rinsingMode: v } })
              )
            ),
            field(
              'Rinsing Volume (µL)',
              createNumberInput(
                { value: draft.sil.rinsingVolume, step: '50', min: '0', max: '2000', fallback: 0 },
                (v) => applyDraft({ ...draft, sil: { ...draft.sil, rinsingVolume: v } })
              )
            ),
            field(
              'Sample Cooler Temp (°C)',
              createNumberInput(
                { value: draft.sil.coolerTemp, step: '0.5', min: '4', max: '40', fallback: 0 },
                (v) => applyDraft({ ...draft, sil: { ...draft.sil, coolerTemp: v } })
              )
            ),
            field(
              'Sampling Speed (µL/sec)',
              createNumberInput(
                { value: draft.sil.samplingSpeed, step: '0.5', min: '0.1', max: '50', fallback: 1 },
                (v) => applyDraft({ ...draft, sil: { ...draft.sil, samplingSpeed: v } })
              )
            ),
            field(
              'Needle Stroke (mm)',
              createNumberInput(
                { value: draft.sil.needleStroke, step: '1', min: '10', max: '55', fallback: 52 },
                (v) => applyDraft({ ...draft, sil: { ...draft.sil, needleStroke: v } })
              )
            )
          )
        )
      );
      return;
    }

    // AutoPurge tab
    syncPurgeWidgets();
    panelHost.appendChild(
      el(
        'div',
        { role: 'tabpanel', id: 'panel-purge', 'aria-labelledby': 'tab-purge', className: 'flex flex-col gap-5' },
        panelHeading('AutoPurge Sequence'),
        el(
          'div',
          { className: 'grid grid-cols-1 md:grid-cols-3 gap-4' },
          field(
            'Pump A Purge Time (min)',
            createNumberInput(
              { value: draft.purge.pumpATime, step: '0.5', min: '0', max: '30', fallback: 0 },
              (v) => applyDraft({ ...draft, purge: { ...draft.purge, pumpATime: v } })
            )
          ),
          field(
            'Pump B Purge Time (min)',
            createNumberInput(
              { value: draft.purge.pumpBTime, step: '0.5', min: '0', max: '30', fallback: 0 },
              (v) => applyDraft({ ...draft, purge: { ...draft.purge, pumpBTime: v } })
            )
          ),
          field(
            'Autosampler Purge (min)',
            createNumberInput(
              { value: draft.purge.autosamplerTime, step: '0.5', min: '0', max: '30', fallback: 0 },
              (v) => applyDraft({ ...draft, purge: { ...draft.purge, autosamplerTime: v } })
            )
          )
        ),
        el(
          'div',
          { className: 'p-4 rounded-[20px] bg-[#F2F3F5] flex flex-col gap-3' },
          el(
            'div',
            { className: 'flex flex-wrap items-center justify-between gap-3' },
            purgeTotalSpan,
            purgeStartBtn
          ),
          purgeProgressTrack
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
          { className: 'clay-card bg-white rounded-[24px] p-5 lg:p-6 flex flex-col gap-6 flex-1' },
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
