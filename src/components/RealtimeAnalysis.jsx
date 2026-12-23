import { useMemo, useState } from 'react';
import {
  Home,
  ListChecks,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Square,
} from 'lucide-react';
import { generateChromatogram, generatePreviewBaseline } from '../data/defaults.js';
import { AssistantBar } from './AssistantBar.jsx';
import { ChromatogramChart } from './ChromatogramChart.jsx';
import { InstrumentStatusPanel } from './InstrumentStatusPanel.jsx';

/**
 * @typedef {import('../types/lc20.js').InstrumentState} InstrumentState
 * @typedef {import('../types/lc20.js').MethodParams} MethodParams
 * @typedef {import('../types/lc20.js').MethodTabId} MethodTabId
 * @typedef {import('../types/lc20.js').ScreenId} ScreenId
 */

/**
 * @param {{
 *   onNavigate: (screen: ScreenId, initialMethodTab?: MethodTabId) => void,
 *   activeMethod: MethodParams,
 *   instrument: InstrumentState,
 *   onTogglePump: () => void,
 *   onToggleOven: () => void,
 *   onStartSingleRun: () => void,
 *   onStopRun: () => void,
 *   onResetRun: () => void
 * }} props
 */
export const RealtimeAnalysis = ({
  onNavigate,
  activeMethod,
  instrument,
  onTogglePump,
  onToggleOven,
  onStartSingleRun,
  onStopRun,
  onResetRun,
}) => {
  const [showGradient, setShowGradient] = useState(true);

  const chartData = useMemo(() => {
    if (instrument.mode === 'acquiring' || instrument.currentTime > 0) {
      return generateChromatogram(
        activeMethod,
        instrument.activeSampleType ?? 'Standard',
        instrument.activeInjVol || 10.0,
        instrument.activeVial || 1,
        Math.max(0.2, instrument.currentTime)
      );
    }
    return generatePreviewBaseline(activeMethod);
  }, [activeMethod, instrument]);

  const sideStatusMessage =
    instrument.mode === 'purging'
      ? `${instrument.purgeStage} (${instrument.purgeProgress.toFixed(0)}%)`
      : instrument.mode === 'acquiring'
      ? `${instrument.activeSampleName ?? 'Single_Run'} (${instrument.currentTime.toFixed(2)} / ${activeMethod.acq.stopTime.toFixed(2)} min)`
      : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F7] text-[#181A1F]">
      {/* Header */}
      <header className="bg-white border-b border-[#CFD3DA] px-4 lg:px-6 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('main')}
            aria-label="Back to LabSolutions Main"
            className="clay-btn-surface inline-flex items-center justify-center w-9 h-9 rounded-[12px] bg-[#F2F3F5] text-[#4B5058] hover:text-[#181A1F] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329]"
          >
            <Home className="w-4 h-4" />
          </button>
          <h1 className="font-title text-[15px] leading-[20px] font-semibold text-[#181A1F] truncate">
            Realtime Analysis — Prominence LC-20 (PDA)
          </h1>
        </div>

        <span className="font-mono text-[12px] text-[#4B5058] whitespace-nowrap truncate max-w-[240px]">
          {activeMethod.fileName}
        </span>
      </header>

      {/* 3-Column Layout: Left Nav — Center Main Content — Right Instrument Status */}
      <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 lg:p-5 max-w-[1480px] w-full mx-auto">
        <AssistantBar
          currentScreen="realtime"
          onNavigate={(s) => onNavigate(s)}
          statusMessage={sideStatusMessage}
          statusTone={
            instrument.mode === 'purging'
              ? 'warning'
              : instrument.mode === 'acquiring'
              ? 'success'
              : 'neutral'
          }
        />

        {/* Center Main Panel: Chromatogram Monitor */}
        <main className="flex-1 flex flex-col gap-4 min-w-0">
          <section className="flex-1 clay-card bg-white rounded-[24px] p-5 lg:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-headline text-[19px] leading-[24px] font-semibold text-[#181A1F]">
                Chromatogram Monitor (Ch1: {activeMethod.pda.ch1Wavelength} nm)
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('method')}
                  className="clay-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] bg-[#1F2329] text-white text-[13px] font-semibold cursor-pointer hover:bg-[#343942] transition-colors whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Method 작성
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('batch')}
                  className="clay-btn-surface inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] bg-[#E9EBEE] text-[#181A1F] text-[13px] font-semibold cursor-pointer hover:bg-[#DCDFE4] transition-colors whitespace-nowrap"
                >
                  <ListChecks className="w-4 h-4" />
                  Batch 작성
                </button>
              </div>
            </div>

            {/* Simulation Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-y border-[#E2E4E8]">
              <div className="flex flex-wrap items-center gap-2">
                {instrument.mode !== 'acquiring' ? (
                  <button
                    type="button"
                    disabled={!instrument.pumpOn || instrument.mode === 'purging'}
                    onClick={onStartSingleRun}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[12px] bg-[#1F2329] text-white text-[12px] font-semibold cursor-pointer hover:bg-[#343942] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Single Run
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onStopRun}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[12px] bg-[#F9E5E5] text-[#7F1D1D] text-[12px] font-semibold cursor-pointer hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5" />
                    Stop Run
                  </button>
                )}

                <button
                  type="button"
                  onClick={onResetRun}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] bg-[#F2F3F5] text-[#4B5058] text-[12px] font-semibold cursor-pointer hover:text-[#181A1F] hover:bg-[#E9EBEE] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>

                <button
                  type="button"
                  onClick={() => setShowGradient((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    showGradient
                      ? 'bg-[#E2E4E8] text-[#181A1F]'
                      : 'bg-[#F2F3F5] text-[#4B5058] hover:bg-[#E9EBEE]'
                  }`}
                >
                  %B Gradient {showGradient ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center gap-4 text-[12px] font-mono text-[#4B5058] tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#1F2329] inline-block" />
                  Ch1 {activeMethod.pda.ch1Wavelength} nm
                </span>
                {showGradient && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 border-t-2 border-dashed border-[#737882] inline-block" />
                    Pump B (%)
                  </span>
                )}
              </div>
            </div>

            <ChromatogramChart
              points={chartData.points}
              peaks={chartData.peaks}
              stopTime={activeMethod.acq.stopTime}
              showGradient={showGradient}
              showPeakLabels={true}
              heightClass="h-80"
              currentTime={
                instrument.mode === 'acquiring' ? instrument.currentTime : null
              }
              ariaLabel="Live Prominence LC-20 HPLC Chromatogram"
              rightMeta={
                instrument.mode === 'acquiring'
                  ? `${instrument.currentTime.toFixed(2)} / ${activeMethod.acq.stopTime.toFixed(2)} min`
                  : undefined
              }
              rightMetaTone="warning"
            />

            {chartData.peaks.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[12px] font-mono tabular-nums text-[#4B5058]">
                {chartData.peaks.map((p) => (
                  <span key={p.name}>
                    {p.name}{' '}
                    <span className="text-[#181A1F] font-semibold">
                      {p.retentionTime.toFixed(2)} min
                    </span>{' '}
                    ({p.height.toFixed(1)} mAU)
                  </span>
                ))}
              </div>
            )}
          </section>
        </main>

        {/* Right Instrument Status Panel */}
        <InstrumentStatusPanel
          activeMethod={activeMethod}
          instrument={instrument}
          onTogglePump={onTogglePump}
          onToggleOven={onToggleOven}
        />
      </div>
    </div>
  );
};
