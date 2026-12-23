import {
  computeSimulatedPressure,
  getGradientProfile,
  samplePumpBAtTime,
} from '../data/defaults.js';
import { el } from '../utils/dom.js';
import { icon } from '../utils/icons.js';

/**
 * @typedef {import('../types/lc20.js').InstrumentState} InstrumentState
 * @typedef {import('../types/lc20.js').MethodParams} MethodParams
 */

/**
 * Create the right-side Instrument Status panel with targeted live DOM updates.
 * @param {{
 *   activeMethod: MethodParams,
 *   instrument: InstrumentState,
 *   onTogglePump?: () => void,
 *   onToggleOven?: () => void
 * }} options
 * @returns {{
 *   element: HTMLElement,
 *   update: (activeMethod: MethodParams, instrument: InstrumentState) => void
 * }}
 */
export function createInstrumentStatusPanel({
  activeMethod,
  instrument,
  onTogglePump,
  onToggleOven,
}) {
  const overallSpan = el('span', { className: 'text-[12px] font-semibold whitespace-nowrap' });

  const pumpBtn = onTogglePump
    ? el('button', { type: 'button', onClick: onTogglePump })
    : null;
  const ovenBtn = onToggleOven
    ? el('button', { type: 'button', onClick: onToggleOven })
    : null;

  const purgePctSpan = el('span', { className: 'font-mono tabular-nums' });
  const purgeFill = el('div', {
    className: 'h-full bg-[#A16207] transition-all duration-150',
  });
  const purgeBox = el(
    'div',
    { className: 'rounded-[16px] bg-[#F7F1E1] p-3 flex flex-col gap-1.5', hidden: true },
    el(
      'div',
      { className: 'flex items-center justify-between text-[12px] font-semibold text-[#713F12]' },
      el('span', { className: 'inline-flex items-center gap-1.5 truncate' }, icon('droplets', 'w-3.5 h-3.5 shrink-0'), 'Purging'),
      purgePctSpan
    ),
    el('div', { className: 'h-1.5 rounded-full bg-white/80 overflow-hidden' }, purgeFill)
  );

  // Module value refs
  const pumpState = el('span', { className: 'text-[12px] font-semibold whitespace-nowrap' });
  const pumpVal = el('span');
  const pumpMeta = el('p', { className: 'font-mono text-[12px] text-[#4B5058] tabular-nums' });

  const silState = el('span', { className: 'text-[12px] font-semibold text-[#115E59] whitespace-nowrap' });
  const silVal = el('span');
  const silMeta = el('p', { className: 'font-mono text-[12px] text-[#4B5058] tabular-nums' });

  const ovenState = el('span', { className: 'text-[12px] font-semibold whitespace-nowrap' });
  const ovenVal = el('span');
  const ovenMeta = el('p', { className: 'font-mono text-[12px] text-[#4B5058] tabular-nums' });

  const pdaVal = el('span');
  const pdaMeta = el('p', { className: 'font-mono text-[12px] text-[#4B5058] tabular-nums' });

  /**
   * @param {MethodParams} method
   * @param {InstrumentState} state
   */
  const update = (method, state) => {
    const profile = getGradientProfile(
      method.timeProgram,
      method.pump.initialPumpB,
      method.pump.mode,
      method.acq.stopTime
    );
    const currentPumpB =
      state.mode === 'acquiring'
        ? samplePumpBAtTime(profile, state.currentTime)
        : method.pump.initialPumpB;

    const livePressure = computeSimulatedPressure(method, state.pumpOn, currentPumpB);
    const liveFlow = state.pumpOn ? method.pump.totalFlow : 0;
    const liveOvenTemp = state.ovenOn ? method.oven.temperature : 24.5;

    const overallText =
      state.mode === 'purging'
        ? `Purging ${state.purgeProgress.toFixed(0)}%`
        : state.mode === 'acquiring'
        ? 'Acquiring'
        : state.pumpOn && state.ovenOn
        ? 'Ready'
        : 'Not Ready';
    const overallOk =
      state.mode === 'acquiring' ||
      (state.pumpOn && state.ovenOn && state.mode !== 'purging');

    overallSpan.textContent = overallText;
    overallSpan.className = `text-[12px] font-semibold whitespace-nowrap ${
      overallOk ? 'text-[#115E59]' : 'text-[#713F12]'
    }`;

    if (pumpBtn) {
      pumpBtn.className = `clay-btn-surface inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-[12px] text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
        state.pumpOn
          ? 'bg-[#1F2329] text-white'
          : 'bg-[#F2F3F5] text-[#4B5058] hover:bg-[#E9EBEE]'
      }`;
      pumpBtn.replaceChildren(
        icon('gauge', 'w-3.5 h-3.5 shrink-0'),
        state.pumpOn ? 'Pump ON' : 'Pump OFF'
      );
    }

    if (ovenBtn) {
      ovenBtn.className = `clay-btn-surface inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-[12px] text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
        state.ovenOn
          ? 'bg-[#1F2329] text-white'
          : 'bg-[#F2F3F5] text-[#4B5058] hover:bg-[#E9EBEE]'
      }`;
      ovenBtn.replaceChildren(
        icon('thermometer', 'w-3.5 h-3.5 shrink-0'),
        state.ovenOn ? 'Oven ON' : 'Oven OFF'
      );
    }

    if (state.mode === 'purging') {
      purgeBox.hidden = false;
      purgePctSpan.textContent = `${state.purgeProgress.toFixed(0)}%`;
      purgeFill.style.width = `${Math.min(100, state.purgeProgress)}%`;
    } else {
      purgeBox.hidden = true;
    }

    pumpState.textContent =
      state.mode === 'purging' ? 'Purging' : state.pumpOn ? 'Running' : 'Standby';
    pumpState.className = `text-[12px] font-semibold whitespace-nowrap ${
      state.pumpOn ? 'text-[#115E59]' : 'text-[#713F12]'
    }`;
    pumpVal.textContent = `${liveFlow.toFixed(3)} `;
    pumpMeta.textContent = `${livePressure.toFixed(1)} MPa · B ${currentPumpB.toFixed(1)}%`;

    silState.textContent = state.mode === 'acquiring' ? 'Injecting' : 'Ready';
    silVal.textContent = `${method.sil.coolerTemp.toFixed(1)} `;
    silMeta.textContent = `Vial #${state.activeVial} · ${method.sil.rinsingVolume} µL`;

    ovenState.textContent = state.ovenOn ? 'Ready' : 'Ambient';
    ovenState.className = `text-[12px] font-semibold whitespace-nowrap ${
      state.ovenOn ? 'text-[#115E59]' : 'text-[#713F12]'
    }`;
    ovenVal.textContent = `${liveOvenTemp.toFixed(1)} `;
    ovenMeta.textContent = `Target ${method.oven.temperature.toFixed(1)} °C`;

    pdaVal.textContent = `${method.pda.ch1Wavelength} `;
    pdaMeta.textContent = `${method.pda.startWavelength}–${method.pda.endWavelength} nm · ${method.pda.cellTemp.toFixed(1)} °C`;
  };

  /**
   * @param {string} title
   * @param {HTMLElement} stateEl
   * @param {HTMLElement} valEl
   * @param {string} unit
   * @param {HTMLElement} metaEl
   */
  const card = (title, stateEl, valEl, unit, metaEl) =>
    el(
      'article',
      { className: 'rounded-[16px] bg-[#F2F3F5] p-3.5 flex flex-col gap-1.5' },
      el(
        'div',
        { className: 'flex items-center justify-between gap-2' },
        el('span', { className: 'text-[12px] font-semibold text-[#181A1F]' }, title),
        stateEl
      ),
      el(
        'p',
        { className: 'font-mono text-[20px] leading-[26px] font-semibold text-[#181A1F] tabular-nums' },
        valEl,
        el('span', { className: 'text-[11px] font-normal text-[#4B5058]' }, unit)
      ),
      metaEl
    );

  const element = el(
    'aside',
    {
      'aria-label': 'Instrument Status',
      className:
        'w-full lg:w-64 xl:w-72 shrink-0 clay-card bg-white rounded-[24px] p-4 flex flex-col gap-3.5',
    },
    el(
      'div',
      { className: 'flex items-center justify-between gap-2 pb-2 border-b border-[#E2E4E8]' },
      el('h2', { className: 'font-headline text-[15px] font-semibold text-[#181A1F]' }, 'Instrument Status'),
      overallSpan
    ),
    pumpBtn || ovenBtn
      ? el('div', { className: 'grid grid-cols-2 gap-2' }, pumpBtn, ovenBtn)
      : null,
    purgeBox,
    el(
      'div',
      { className: 'flex flex-col gap-2.5' },
      card('Pump (LC-20AD)', pumpState, pumpVal, 'mL/min', pumpMeta),
      card('Autosampler (SIL-20A)', silState, silVal, '°C', silMeta),
      card('Column Oven (CTO-20A)', ovenState, ovenVal, '°C', ovenMeta),
      card(
        'PDA (SPD-M20A)',
        el('span', { className: 'text-[12px] font-semibold text-[#115E59] whitespace-nowrap' }, 'D2 ON'),
        pdaVal,
        'nm',
        pdaMeta
      )
    )
  );

  update(activeMethod, instrument);

  return { element, update };
}
