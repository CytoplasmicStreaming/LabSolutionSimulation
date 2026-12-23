import { useMemo } from 'react';
import { Droplets, Gauge, Thermometer } from 'lucide-react';
import {
  computeSimulatedPressure,
  getGradientProfile,
  samplePumpBAtTime,
} from '../data/defaults.js';

/**
 * @typedef {import('../types/lc20.js').InstrumentState} InstrumentState
 * @typedef {import('../types/lc20.js').MethodParams} MethodParams
 */

/**
 * @param {{
 *   activeMethod: MethodParams,
 *   instrument: InstrumentState,
 *   onTogglePump?: () => void,
 *   onToggleOven?: () => void
 * }} props
 */
export const InstrumentStatusPanel = ({
  activeMethod,
  instrument,
  onTogglePump,
  onToggleOven,
}) => {
  const profile = useMemo(
    () =>
      getGradientProfile(
        activeMethod.timeProgram,
        activeMethod.pump.initialPumpB,
        activeMethod.pump.mode,
        activeMethod.acq.stopTime
      ),
    [activeMethod]
  );

  const currentPumpB = useMemo(() => {
    if (instrument.mode === 'acquiring') {
      return samplePumpBAtTime(profile, instrument.currentTime);
    }
    return activeMethod.pump.initialPumpB;
  }, [activeMethod.pump.initialPumpB, instrument.currentTime, instrument.mode, profile]);

  const livePressure = computeSimulatedPressure(activeMethod, instrument.pumpOn, currentPumpB);
  const liveFlow = instrument.pumpOn ? activeMethod.pump.totalFlow : 0;
  const liveOvenTemp = instrument.ovenOn ? activeMethod.oven.temperature : 24.5;

  const overallState =
    instrument.mode === 'purging'
      ? `Purging ${instrument.purgeProgress.toFixed(0)}%`
      : instrument.mode === 'acquiring'
      ? 'Acquiring'
      : instrument.pumpOn && instrument.ovenOn
      ? 'Ready'
      : 'Not Ready';

  const overallClass =
    instrument.mode === 'acquiring' ||
    (instrument.pumpOn && instrument.ovenOn && instrument.mode !== 'purging')
      ? 'text-[#115E59]'
      : 'text-[#713F12]';

  return (
    <aside
      aria-label="Instrument Status"
      className="w-full lg:w-64 xl:w-72 shrink-0 clay-card bg-white rounded-[24px] p-4 flex flex-col gap-3.5"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E4E8]">
        <h2 className="font-headline text-[15px] font-semibold text-[#181A1F]">
          Instrument Status
        </h2>
        <span className={`text-[12px] font-semibold whitespace-nowrap ${overallClass}`}>
          {overallState}
        </span>
      </div>

      {/* Quick Hardware Power Toggles */}
      {(onTogglePump || onToggleOven) && (
        <div className="grid grid-cols-2 gap-2">
          {onTogglePump && (
            <button
              type="button"
              onClick={onTogglePump}
              className={`clay-btn-surface inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-[12px] text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
                instrument.pumpOn
                  ? 'bg-[#1F2329] text-white'
                  : 'bg-[#F2F3F5] text-[#4B5058] hover:bg-[#E9EBEE]'
              }`}
            >
              <Gauge className="w-3.5 h-3.5 shrink-0" />
              {instrument.pumpOn ? 'Pump ON' : 'Pump OFF'}
            </button>
          )}
          {onToggleOven && (
            <button
              type="button"
              onClick={onToggleOven}
              className={`clay-btn-surface inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-[12px] text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
                instrument.ovenOn
                  ? 'bg-[#1F2329] text-white'
                  : 'bg-[#F2F3F5] text-[#4B5058] hover:bg-[#E9EBEE]'
              }`}
            >
              <Thermometer className="w-3.5 h-3.5 shrink-0" />
              {instrument.ovenOn ? 'Oven ON' : 'Oven OFF'}
            </button>
          )}
        </div>
      )}

      {/* AutoPurge Progress */}
      {instrument.mode === 'purging' && (
        <div className="rounded-[16px] bg-[#F7F1E1] p-3 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[12px] font-semibold text-[#713F12]">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Droplets className="w-3.5 h-3.5 shrink-0" />
              Purging
            </span>
            <span className="font-mono tabular-nums">{instrument.purgeProgress.toFixed(0)}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/80 overflow-hidden">
            <div
              className="h-full bg-[#A16207] transition-all duration-150"
              style={{ width: `${Math.min(100, instrument.purgeProgress)}%` }}
            />
          </div>
        </div>
      )}

      {/* 4 Stacked Module Readout Cards */}
      <div className="flex flex-col gap-2.5">
        <article className="rounded-[16px] bg-[#F2F3F5] p-3.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-[#181A1F]">Pump (LC-20AD)</span>
            <span
              className={`text-[12px] font-semibold whitespace-nowrap ${
                instrument.pumpOn ? 'text-[#115E59]' : 'text-[#713F12]'
              }`}
            >
              {instrument.mode === 'purging'
                ? 'Purging'
                : instrument.pumpOn
                ? 'Running'
                : 'Standby'}
            </span>
          </div>
          <p className="font-mono text-[20px] leading-[26px] font-semibold text-[#181A1F] tabular-nums">
            {liveFlow.toFixed(3)}{' '}
            <span className="text-[11px] font-normal text-[#4B5058]">mL/min</span>
          </p>
          <p className="font-mono text-[12px] text-[#4B5058] tabular-nums">
            {livePressure.toFixed(1)} MPa · B {currentPumpB.toFixed(1)}%
          </p>
        </article>

        <article className="rounded-[16px] bg-[#F2F3F5] p-3.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-[#181A1F]">Autosampler (SIL-20A)</span>
            <span className="text-[12px] font-semibold text-[#115E59] whitespace-nowrap">
              {instrument.mode === 'acquiring' ? 'Injecting' : 'Ready'}
            </span>
          </div>
          <p className="font-mono text-[20px] leading-[26px] font-semibold text-[#181A1F] tabular-nums">
            {activeMethod.sil.coolerTemp.toFixed(1)}{' '}
            <span className="text-[11px] font-normal text-[#4B5058]">°C</span>
          </p>
          <p className="font-mono text-[12px] text-[#4B5058] tabular-nums">
            Vial #{instrument.activeVial} · {activeMethod.sil.rinsingVolume} µL
          </p>
        </article>

        <article className="rounded-[16px] bg-[#F2F3F5] p-3.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-[#181A1F]">Column Oven (CTO-20A)</span>
            <span
              className={`text-[12px] font-semibold whitespace-nowrap ${
                instrument.ovenOn ? 'text-[#115E59]' : 'text-[#713F12]'
              }`}
            >
              {instrument.ovenOn ? 'Ready' : 'Ambient'}
            </span>
          </div>
          <p className="font-mono text-[20px] leading-[26px] font-semibold text-[#181A1F] tabular-nums">
            {liveOvenTemp.toFixed(1)}{' '}
            <span className="text-[11px] font-normal text-[#4B5058]">°C</span>
          </p>
          <p className="font-mono text-[12px] text-[#4B5058] tabular-nums">
            Target {activeMethod.oven.temperature.toFixed(1)} °C
          </p>
        </article>

        <article className="rounded-[16px] bg-[#F2F3F5] p-3.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-[#181A1F]">PDA (SPD-M20A)</span>
            <span className="text-[12px] font-semibold text-[#115E59] whitespace-nowrap">
              D2 ON
            </span>
          </div>
          <p className="font-mono text-[20px] leading-[26px] font-semibold text-[#181A1F] tabular-nums">
            {activeMethod.pda.ch1Wavelength}{' '}
            <span className="text-[11px] font-normal text-[#4B5058]">nm</span>
          </p>
          <p className="font-mono text-[12px] text-[#4B5058] tabular-nums">
            {activeMethod.pda.startWavelength}–{activeMethod.pda.endWavelength} nm ·{' '}
            {activeMethod.pda.cellTemp.toFixed(1)} °C
          </p>
        </article>
      </div>
    </aside>
  );
};
