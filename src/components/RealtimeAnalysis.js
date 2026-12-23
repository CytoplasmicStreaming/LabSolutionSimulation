import { generateChromatogram, generatePreviewBaseline } from '../data/defaults.js';
import { clearChildren, el } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import { createAssistantBar } from './AssistantBar.js';
import { createChromatogramChart } from './ChromatogramChart.js';
import { createInstrumentStatusPanel } from './InstrumentStatusPanel.js';

/**
 * @typedef {import('../types/lc20.js').InstrumentState} InstrumentState
 * @typedef {import('../types/lc20.js').MethodParams} MethodParams
 * @typedef {import('../types/lc20.js').MethodTabId} MethodTabId
 * @typedef {import('../types/lc20.js').ScreenId} ScreenId
 */

/**
 * Create the Realtime Analysis monitor screen in pure DOM JS with targeted live updates.
 * @param {{
 *   onNavigate: (screen: ScreenId, initialMethodTab?: MethodTabId) => void,
 *   activeMethod: MethodParams,
 *   instrument: InstrumentState,
 *   onTogglePump: () => void,
 *   onToggleOven: () => void,
 *   onStartSingleRun: () => void,
 *   onStopRun: () => void,
 *   onResetRun: () => void
 * }} options
 * @returns {{
 *   element: HTMLElement,
 *   update: (activeMethod: MethodParams, instrument: InstrumentState) => void,
 *   destroy: () => void
 * }}
 */
export function createRealtimeAnalysis({
  onNavigate,
  activeMethod,
  instrument,
  onTogglePump,
  onToggleOven,
  onStartSingleRun,
  onStopRun,
  onResetRun,
}) {
  let showGradient = true;
  let currentMethod = activeMethod;
  let currentInstrument = instrument;

  const fileNameSpan = el('span', {
    className: 'font-mono text-[12px] text-[#4B5058] whitespace-nowrap truncate max-w-[240px]',
  });
  const monitorTitle = el('h2', {
    className: 'font-headline text-[19px] leading-[24px] font-semibold text-[#181A1F]',
  });

  const sideBar = createAssistantBar({
    currentScreen: 'realtime',
    onNavigate: (s) => onNavigate(s),
  });
  const statusPanel = createInstrumentStatusPanel({
    activeMethod,
    instrument,
    onTogglePump,
    onToggleOven,
  });

  const singleRunBtn = el(
    'button',
    {
      type: 'button',
      onClick: onStartSingleRun,
      className:
        'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[12px] bg-[#1F2329] text-white text-[12px] font-semibold cursor-pointer hover:bg-[#343942] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap',
    },
    icon('play', 'w-3.5 h-3.5'),
    'Single Run'
  );

  const stopRunBtn = el(
    'button',
    {
      type: 'button',
      onClick: onStopRun,
      className:
        'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[12px] bg-[#F9E5E5] text-[#7F1D1D] text-[12px] font-semibold cursor-pointer hover:opacity-90 transition-opacity whitespace-nowrap',
    },
    icon('square', 'w-3.5 h-3.5'),
    'Stop Run'
  );

  const gradToggleBtn = el('button', {
    type: 'button',
    onClick: () => {
      showGradient = !showGradient;
      update(currentMethod, currentInstrument);
    },
  });

  const ch1LegendText = el('span');
  const gradLegend = el(
    'span',
    { className: 'inline-flex items-center gap-1.5' },
    el('span', { className: 'w-3 border-t-2 border-dashed border-[#737882] inline-block' }),
    'Pump B (%)'
  );

  const chart = createChromatogramChart({
    points: [],
    peaks: [],
    stopTime: activeMethod.acq.stopTime,
    showGradient,
    showPeakLabels: true,
    heightClass: 'h-80',
    currentTime: null,
    ariaLabel: 'Live Prominence LC-20 HPLC Chromatogram',
  });

  const peakSummary = el('div', {
    className:
      'flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[12px] font-mono tabular-nums text-[#4B5058]',
  });

  /**
   * @param {MethodParams} method
   * @param {InstrumentState} state
   */
  const update = (method, state) => {
    currentMethod = method;
    currentInstrument = state;

    fileNameSpan.textContent = method.fileName;
    monitorTitle.textContent = `Chromatogram Monitor (Ch1: ${method.pda.ch1Wavelength} nm)`;
    ch1LegendText.textContent = `Ch1 ${method.pda.ch1Wavelength} nm`;

    const sideStatusMessage =
      state.mode === 'purging'
        ? `${state.purgeStage} (${state.purgeProgress.toFixed(0)}%)`
        : state.mode === 'acquiring'
        ? `${state.activeSampleName ?? 'Single_Run'} (${state.currentTime.toFixed(2)} / ${method.acq.stopTime.toFixed(2)} min)`
        : undefined;
    sideBar.setStatus(
      sideStatusMessage,
      state.mode === 'purging' ? 'warning' : state.mode === 'acquiring' ? 'success' : 'neutral'
    );

    const isAcquiring = state.mode === 'acquiring';
    singleRunBtn.hidden = isAcquiring;
    singleRunBtn.disabled = !state.pumpOn || state.mode === 'purging';
    stopRunBtn.hidden = !isAcquiring;

    gradToggleBtn.textContent = `%B Gradient ${showGradient ? 'ON' : 'OFF'}`;
    gradToggleBtn.className = `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
      showGradient
        ? 'bg-[#E2E4E8] text-[#181A1F]'
        : 'bg-[#F2F3F5] text-[#4B5058] hover:bg-[#E9EBEE]'
    }`;
    gradLegend.hidden = !showGradient;

    const chartData =
      isAcquiring || state.currentTime > 0
        ? generateChromatogram(
            method,
            state.activeSampleType ?? 'Standard',
            state.activeInjVol || 10.0,
            state.activeVial || 1,
            Math.max(0.2, state.currentTime)
          )
        : generatePreviewBaseline(method);

    chart.update({
      points: chartData.points,
      peaks: chartData.peaks,
      stopTime: method.acq.stopTime,
      showGradient,
      showPeakLabels: true,
      heightClass: 'h-80',
      currentTime: isAcquiring ? state.currentTime : null,
      ariaLabel: 'Live Prominence LC-20 HPLC Chromatogram',
      rightMeta: isAcquiring
        ? `${state.currentTime.toFixed(2)} / ${method.acq.stopTime.toFixed(2)} min`
        : undefined,
      rightMetaTone: 'warning',
    });

    clearChildren(peakSummary);
    if (chartData.peaks.length > 0) {
      peakSummary.hidden = false;
      for (const p of chartData.peaks) {
        peakSummary.appendChild(
          el(
            'span',
            null,
            `${p.name} `,
            el('span', { className: 'text-[#181A1F] font-semibold' }, `${p.retentionTime.toFixed(2)} min`),
            ` (${p.height.toFixed(1)} mAU)`
          )
        );
      }
    } else {
      peakSummary.hidden = true;
    }

    statusPanel.update(method, state);
  };

  const element = el(
    'div',
    { className: 'min-h-screen flex flex-col bg-[#F6F6F7] text-[#181A1F]' },
    el(
      'header',
      {
        className:
          'bg-white border-b border-[#CFD3DA] px-4 lg:px-6 py-2.5 flex items-center justify-between gap-3',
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
          'Realtime Analysis — Prominence LC-20 (PDA)'
        )
      ),
      fileNameSpan
    ),
    el(
      'div',
      { className: 'flex-1 flex flex-col lg:flex-row gap-4 p-4 lg:p-5 max-w-[1480px] w-full mx-auto' },
      sideBar.element,
      el(
        'main',
        { className: 'flex-1 flex flex-col gap-4 min-w-0' },
        el(
          'section',
          { className: 'flex-1 clay-card bg-white rounded-[24px] p-5 lg:p-6 flex flex-col gap-4' },
          el(
            'div',
            { className: 'flex flex-wrap items-center justify-between gap-3' },
            monitorTitle,
            el(
              'div',
              { className: 'flex flex-wrap items-center gap-2' },
              el(
                'button',
                {
                  type: 'button',
                  onClick: () => onNavigate('method'),
                  className:
                    'clay-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] bg-[#1F2329] text-white text-[13px] font-semibold cursor-pointer hover:bg-[#343942] transition-colors whitespace-nowrap',
                },
                icon('sliders', 'w-4 h-4'),
                'Method 작성'
              ),
              el(
                'button',
                {
                  type: 'button',
                  onClick: () => onNavigate('batch'),
                  className:
                    'clay-btn-surface inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] bg-[#E9EBEE] text-[#181A1F] text-[13px] font-semibold cursor-pointer hover:bg-[#DCDFE4] transition-colors whitespace-nowrap',
                },
                icon('listChecks', 'w-4 h-4'),
                'Batch 작성'
              )
            )
          ),
          el(
            'div',
            {
              className:
                'flex flex-wrap items-center justify-between gap-3 py-2.5 border-y border-[#E2E4E8]',
            },
            el(
              'div',
              { className: 'flex flex-wrap items-center gap-2' },
              singleRunBtn,
              stopRunBtn,
              el(
                'button',
                {
                  type: 'button',
                  onClick: onResetRun,
                  className:
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] bg-[#F2F3F5] text-[#4B5058] text-[12px] font-semibold cursor-pointer hover:text-[#181A1F] hover:bg-[#E9EBEE] transition-colors whitespace-nowrap',
                },
                icon('rotateCcw', 'w-3.5 h-3.5'),
                'Reset'
              ),
              gradToggleBtn
            ),
            el(
              'div',
              { className: 'flex items-center gap-4 text-[12px] font-mono text-[#4B5058] tabular-nums' },
              el(
                'span',
                { className: 'inline-flex items-center gap-1.5' },
                el('span', { className: 'w-3 h-0.5 bg-[#1F2329] inline-block' }),
                ch1LegendText
              ),
              gradLegend
            )
          ),
          chart.element,
          peakSummary
        )
      ),
      statusPanel.element
    )
  );

  update(activeMethod, instrument);

  return {
    element,
    update,
    destroy: () => {},
  };
}
