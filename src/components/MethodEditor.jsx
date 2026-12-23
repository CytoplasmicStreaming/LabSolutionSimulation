import { useMemo, useRef } from 'react';
import {
  AlertTriangle,
  Download,
  Droplets,
  Home,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { getGradientProfile, validateMethod } from '../data/defaults.js';
import { AssistantBar } from './AssistantBar.jsx';
import { InstrumentStatusPanel } from './InstrumentStatusPanel.jsx';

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

/**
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
 * }} props
 */
export const MethodEditor = ({
  onNavigate,
  draftMethod,
  activeMethod,
  onChangeDraft,
  activeTab,
  onChangeTab,
  isDirty,
  statusMessage,
  statusTone,
  onDownload,
  onSave,
  onResetDefaults,
  instrument,
  onTogglePump,
  onToggleOven,
  onStartAutoPurge,
}) => {
  /** @type {import('react').MutableRefObject<Array<HTMLButtonElement | null>>} */
  const tabRefs = useRef([]);
  const warnings = useMemo(() => validateMethod(draftMethod), [draftMethod]);

  const gradientProfile = useMemo(
    () =>
      getGradientProfile(
        draftMethod.timeProgram,
        draftMethod.pump.initialPumpB,
        draftMethod.pump.mode,
        Math.max(1, draftMethod.acq.stopTime)
      ),
    [draftMethod]
  );

  /**
   * @param {import('react').KeyboardEvent} e
   * @param {number} idx
   */
  const handleTabKeyDown = (e, idx) => {
    /** @type {number | null} */
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % METHOD_TABS.length;
    else if (e.key === 'ArrowLeft')
      nextIdx = (idx - 1 + METHOD_TABS.length) % METHOD_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = METHOD_TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      onChangeTab(METHOD_TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  /**
   * @param {string} id
   * @param {Partial<TimeProgramRow>} patch
   */
  const updateTimeRow = (id, patch) => {
    onChangeDraft({
      ...draftMethod,
      timeProgram: draftMethod.timeProgram.map((r) =>
        r.id === id ? { ...r, ...patch } : r
      ),
    });
  };

  const addTimeRow = () => {
    const lastTime =
      draftMethod.timeProgram.length > 0
        ? Math.max(...draftMethod.timeProgram.map((r) => r.time))
        : 0;
    /** @type {TimeProgramRow} */
    const newRow = {
      id: `tp-${Date.now()}`,
      time: Number(Math.min(draftMethod.acq.stopTime, lastTime + 1).toFixed(2)),
      module: 'Pumps',
      command: 'Pump B Conc.',
      value: '50.0 %',
    };
    onChangeDraft({
      ...draftMethod,
      timeProgram: [...draftMethod.timeProgram, newRow],
    });
  };

  /** @param {string} id */
  const deleteTimeRow = (id) => {
    onChangeDraft({
      ...draftMethod,
      timeProgram: draftMethod.timeProgram.filter((r) => r.id !== id),
    });
  };

  // SVG Gradient Preview Geometry
  const gW = 680;
  const gH = 126;
  const gPadL = 42;
  const gPadR = 20;
  const gPadT = 14;
  const gPadB = 26;
  const gPlotW = gW - gPadL - gPadR;
  const gPlotH = gH - gPadT - gPadB;
  const safeStop = Math.max(1, draftMethod.acq.stopTime);
  const gradPoints = gradientProfile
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
    gradientProfile.length > 0
      ? `M ${gPadL},${gPadT + gPlotH} L ${gradPoints.replace(/ /g, ' L ')} L ${
          gPadL + gPlotW
        },${gPadT + gPlotH} Z`
      : '';

  const inputClass =
    'w-full px-3 py-2 rounded-[12px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[14px] text-[#181A1F] focus:outline-none focus:ring-2 focus:ring-[#1F2329] focus:border-[#1F2329] tabular-nums';
  const selectClass =
    'w-full px-3 py-2 rounded-[12px] bg-[#F2F3F5] border border-[#CFD3DA] text-[14px] text-[#181A1F] focus:outline-none focus:ring-2 focus:ring-[#1F2329] focus:border-[#1F2329]';
  const labelTextClass = 'text-[12px] font-semibold text-[#4B5058]';

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F7] text-[#181A1F]">
      {/* Header */}
      <header className="bg-white border-b border-[#CFD3DA] px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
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
            Method View — {draftMethod.fileName}
            {isDirty ? ' *' : ''}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetDefaults}
            className="clay-btn-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[14px] bg-[#F2F3F5] text-[#4B5058] hover:text-[#181A1F] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={onDownload}
            disabled={warnings.length > 0}
            className="clay-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[14px] bg-[#1F2329] text-white text-[13px] font-semibold cursor-pointer hover:bg-[#343942] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Download
          </button>
          <button
            type="button"
            onClick={onSave}
            className="clay-btn-surface inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[14px] bg-white text-[#181A1F] text-[13px] font-semibold cursor-pointer hover:bg-[#F2F3F5] transition-colors whitespace-nowrap"
          >
            <Save className="w-4 h-4 text-[#1F2329]" />
            Save Method
          </button>
        </div>
      </header>

      {/* 3-Column Layout: Left Nav — Center Method Editor — Right Instrument Status */}
      <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 lg:p-5 max-w-[1480px] w-full mx-auto">
        <AssistantBar
          currentScreen="method"
          onNavigate={(s) => onNavigate(s)}
          statusMessage={statusMessage}
          statusTone={warnings.length > 0 ? 'error' : statusTone}
        />

        <main className="flex-1 flex flex-col gap-4 min-w-0">
          {warnings.length > 0 && (
            <div className="rounded-[16px] bg-[#F9E5E5] text-[#7F1D1D] px-4 py-3 flex items-start gap-2.5 text-[13px]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex flex-col gap-0.5">
                {warnings.map((w, i) => (
                  <span key={i}>{w}</span>
                ))}
              </div>
            </div>
          )}

          <div className="clay-card bg-white rounded-[24px] p-5 lg:p-6 flex flex-col gap-6 flex-1">
            {/* 9-Tab Horizontal Bar */}
            <div
              role="tablist"
              aria-label="Instrument Parameters Tabs"
              className="flex flex-wrap items-center gap-1 p-1.5 rounded-[16px] bg-[#E9EBEE]"
            >
              {METHOD_TABS.map((tab, idx) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={selected}
                    aria-controls={`panel-${tab.id}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => onChangeTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`px-3 py-2 rounded-[12px] text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
                      selected
                        ? 'bg-[#1F2329] text-white clay-btn-primary'
                        : 'text-[#4B5058] hover:bg-white hover:text-[#181A1F]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Panel 1: Data Acquisition */}
            {activeTab === 'acq' && (
              <div role="tabpanel" id="panel-acq" aria-labelledby="tab-acq" className="flex flex-col gap-5">
                <h2 className="font-headline text-[18px] font-semibold text-[#181A1F] border-b border-[#CFD3DA] pb-2.5">
                  Data Acquisition Parameters
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>LC Stop Time (min)</span>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      max="120"
                      value={draftMethod.acq.stopTime}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          acq: {
                            ...draftMethod.acq,
                            stopTime: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Sampling Rate (Hz)</span>
                    <select
                      value={draftMethod.acq.samplingRate}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          acq: { ...draftMethod.acq, samplingRate: e.target.value },
                        })
                      }
                      className={selectClass}
                    >
                      <option>1.5625 Hz (640 ms)</option>
                      <option>6.25 Hz (160 ms)</option>
                      <option>12.5 Hz (80 ms)</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Acquisition Mode</span>
                    <select
                      value={draftMethod.acq.mode}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          acq: { ...draftMethod.acq, mode: e.target.value },
                        })
                      }
                      className={selectClass}
                    >
                      <option>Standard (Single Run)</option>
                      <option>Auto-Zero at Start</option>
                    </select>
                  </label>
                </div>
              </div>
            )}

            {/* Panel 2: LC Time Prog. */}
            {activeTab === 'timeprog' && (
              <div
                role="tabpanel"
                id="panel-timeprog"
                aria-labelledby="tab-timeprog"
                className="flex flex-col gap-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFD3DA] pb-2.5">
                  <h2 className="font-headline text-[18px] font-semibold text-[#181A1F]">
                    LC Time Program
                  </h2>
                  <button
                    type="button"
                    onClick={addTimeRow}
                    className="clay-btn-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] bg-[#F2F3F5] text-[#181A1F] text-[12px] font-semibold cursor-pointer hover:bg-[#E9EBEE]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Step
                  </button>
                </div>

                <div className="w-full overflow-x-auto rounded-[16px] border border-[#CFD3DA] bg-white">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-[#F2F3F5] border-b border-[#CFD3DA]">
                      <tr>
                        <th className="px-4 py-2.5 text-[12px] font-semibold text-[#4B5058]">Time (min)</th>
                        <th className="px-4 py-2.5 text-[12px] font-semibold text-[#4B5058]">Module</th>
                        <th className="px-4 py-2.5 text-[12px] font-semibold text-[#4B5058]">Command</th>
                        <th className="px-4 py-2.5 text-[12px] font-semibold text-[#4B5058]">Value</th>
                        <th className="px-4 py-2.5 text-[12px] font-semibold text-[#4B5058] text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E4E8]">
                      {draftMethod.timeProgram.map((row) => (
                        <tr key={row.id} className="hover:bg-[#F6F6F7]">
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={row.time}
                              onChange={(e) =>
                                updateTimeRow(row.id, { time: Number(e.target.value) || 0 })
                              }
                              className="w-24 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[13px] tabular-nums"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <select
                              value={row.module}
                              onChange={(e) =>
                                updateTimeRow(row.id, {
                                  module: /** @type {TimeProgramModule} */ (e.target.value),
                                })
                              }
                              className="px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[13px]"
                            >
                              <option>Pumps</option>
                              <option>Controller</option>
                              <option>Column Oven</option>
                              <option>PDA</option>
                              <option>Fraction Collector</option>
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              value={row.command}
                              onChange={(e) =>
                                updateTimeRow(row.id, { command: e.target.value })
                              }
                              className="w-36 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] text-[13px]"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              value={row.value}
                              onChange={(e) =>
                                updateTimeRow(row.id, { value: e.target.value })
                              }
                              className="w-24 px-2 py-1 rounded-[8px] bg-[#F2F3F5] border border-[#CFD3DA] font-mono text-[13px] tabular-nums"
                            />
                          </td>
                          <td className="px-4 py-2 text-right">
                            <button
                              type="button"
                              aria-label="Delete time program step"
                              onClick={() => deleteTimeRow(row.id)}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-[8px] text-[#4B5058] hover:bg-[#F9E5E5] hover:text-[#7F1D1D] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Live Gradient Curve Preview */}
                <div className="rounded-[16px] bg-[#F2F3F5] border border-[#CFD3DA] p-4">
                  <svg viewBox={`0 0 ${gW} ${gH}`} className="w-full h-32">
                    {[0, 50, 100].map((pct) => {
                      const y = gPadT + gPlotH - (pct / 100) * gPlotH;
                      return (
                        <g key={pct}>
                          <line
                            x1={gPadL}
                            y1={y}
                            x2={gPadL + gPlotW}
                            y2={y}
                            stroke="#DCDFE4"
                            strokeDasharray={pct === 0 ? undefined : '3 3'}
                          />
                          <text
                            x={gPadL - 6}
                            y={y + 4}
                            textAnchor="end"
                            className="fill-[#4B5058] text-[10px] font-mono tabular-nums"
                          >
                            {pct}%
                          </text>
                        </g>
                      );
                    })}
                    {gradArea && <path d={gradArea} fill="#1F2329" fillOpacity="0.09" />}
                    {gradPoints && (
                      <polyline
                        points={gradPoints}
                        fill="none"
                        stroke="#1F2329"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                      />
                    )}
                    {[0, safeStop / 2, safeStop].map((t, i) => (
                      <text
                        key={i}
                        x={gPadL + (t / safeStop) * gPlotW}
                        y={gH - 6}
                        textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}
                        className="fill-[#4B5058] text-[10px] font-mono tabular-nums"
                      >
                        {t.toFixed(1)} min
                      </text>
                    ))}
                  </svg>
                </div>
              </div>
            )}

            {/* Panel 3: Pump */}
            {activeTab === 'pump' && (
              <div role="tabpanel" id="panel-pump" aria-labelledby="tab-pump" className="flex flex-col gap-5">
                <h2 className="font-headline text-[18px] font-semibold text-[#181A1F] border-b border-[#CFD3DA] pb-2.5">
                  Pump (LC-20AD)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Mode</span>
                    <select
                      value={draftMethod.pump.mode}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          pump: {
                            ...draftMethod.pump,
                            mode: /** @type {PumpMode} */ (e.target.value),
                          },
                        })
                      }
                      className={selectClass}
                    >
                      <option>Isocratic Flow</option>
                      <option>Binary Gradient</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Total Flow (mL/min)</span>
                    <input
                      type="number"
                      step="0.05"
                      min="0.01"
                      max="5"
                      value={draftMethod.pump.totalFlow}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          pump: {
                            ...draftMethod.pump,
                            totalFlow: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Initial Pump B Conc. (%)</span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      max="100"
                      value={draftMethod.pump.initialPumpB}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          pump: {
                            ...draftMethod.pump,
                            initialPumpB: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Max Pressure Limit (MPa)</span>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      max="40"
                      value={draftMethod.pump.maxPressure}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          pump: {
                            ...draftMethod.pump,
                            maxPressure: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Min Pressure Limit (MPa)</span>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="35"
                      value={draftMethod.pump.minPressure}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          pump: {
                            ...draftMethod.pump,
                            minPressure: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Mobile Phase A / B</span>
                    <input
                      type="text"
                      value={draftMethod.pump.mobilePhase}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          pump: { ...draftMethod.pump, mobilePhase: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-[12px] bg-[#F2F3F5] border border-[#CFD3DA] text-[14px] text-[#181A1F] focus:outline-none focus:ring-2 focus:ring-[#1F2329]"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Panel 4: PDA */}
            {activeTab === 'pda' && (
              <div role="tabpanel" id="panel-pda" aria-labelledby="tab-pda" className="flex flex-col gap-5">
                <h2 className="font-headline text-[18px] font-semibold text-[#181A1F] border-b border-[#CFD3DA] pb-2.5">
                  PDA Detector (SPD-M20A)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Start Wavelength (nm)</span>
                    <input
                      type="number"
                      min="190"
                      max="790"
                      value={draftMethod.pda.startWavelength}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          pda: {
                            ...draftMethod.pda,
                            startWavelength: Number(e.target.value) || 190,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>End Wavelength (nm)</span>
                    <input
                      type="number"
                      min="200"
                      max="800"
                      value={draftMethod.pda.endWavelength}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          pda: {
                            ...draftMethod.pda,
                            endWavelength: Number(e.target.value) || 400,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Lamp</span>
                    <select
                      value={draftMethod.pda.lamp}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          pda: { ...draftMethod.pda, lamp: e.target.value },
                        })
                      }
                      className={selectClass}
                    >
                      <option>D2 (Deuterium)</option>
                      <option>D2 + W (Tungsten)</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Ch1 Monitor Wavelength (nm)</span>
                    <input
                      type="number"
                      min="190"
                      max="800"
                      value={draftMethod.pda.ch1Wavelength}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          pda: {
                            ...draftMethod.pda,
                            ch1Wavelength: Number(e.target.value) || 254,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Slit Width (nm)</span>
                    <select
                      value={draftMethod.pda.slitWidth}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          pda: { ...draftMethod.pda, slitWidth: e.target.value },
                        })
                      }
                      className={selectClass}
                    >
                      <option>1.2 nm</option>
                      <option>8.0 nm</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Cell Temp (°C)</span>
                    <input
                      type="number"
                      min="19"
                      max="50"
                      value={draftMethod.pda.cellTemp}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          pda: {
                            ...draftMethod.pda,
                            cellTemp: Number(e.target.value) || 40,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
                <div className="p-4 rounded-[16px] bg-[#F2F3F5] flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[12px] font-mono tabular-nums text-[#4B5058]">
                    <span>190 nm</span>
                    <span className="text-[#181A1F] font-semibold">
                      {draftMethod.pda.ch1Wavelength} nm
                    </span>
                    <span>800 nm</span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-[#DCDFE4] overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 bg-[#9EA4AE]"
                      style={{
                        left: `${Math.max(0, ((draftMethod.pda.startWavelength - 190) / 610) * 100)}%`,
                        right: `${Math.max(0, ((800 - draftMethod.pda.endWavelength) / 610) * 100)}%`,
                      }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-1 bg-[#1F2329]"
                      style={{
                        left: `${Math.max(0, Math.min(99, ((draftMethod.pda.ch1Wavelength - 190) / 610) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Panel 5: Column Oven */}
            {activeTab === 'oven' && (
              <div role="tabpanel" id="panel-oven" aria-labelledby="tab-oven" className="flex flex-col gap-5">
                <h2 className="font-headline text-[18px] font-semibold text-[#181A1F] border-b border-[#CFD3DA] pb-2.5">
                  Column Oven (CTO-20A)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Oven Temperature (°C)</span>
                    <input
                      type="number"
                      step="0.5"
                      min="4"
                      max="85"
                      value={draftMethod.oven.temperature}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          oven: {
                            ...draftMethod.oven,
                            temperature: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Max Temperature (°C)</span>
                    <input
                      type="number"
                      step="1"
                      min="25"
                      max="90"
                      value={draftMethod.oven.maxTemperature}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          oven: {
                            ...draftMethod.oven,
                            maxTemperature: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Column Selection</span>
                    <input
                      type="text"
                      value={draftMethod.oven.columnName}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          oven: { ...draftMethod.oven, columnName: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-[12px] bg-[#F2F3F5] border border-[#CFD3DA] text-[14px] text-[#181A1F] focus:outline-none focus:ring-2 focus:ring-[#1F2329]"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Panel 6: Fraction Collector */}
            {activeTab === 'frc' && (
              <div role="tabpanel" id="panel-frc" aria-labelledby="tab-frc" className="flex flex-col gap-5">
                <h2 className="font-headline text-[18px] font-semibold text-[#181A1F] border-b border-[#CFD3DA] pb-2.5">
                  Fraction Collector (FRC-10A)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Collection Mode</span>
                    <select
                      value={draftMethod.frc.mode}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          frc: { ...draftMethod.frc, mode: e.target.value },
                        })
                      }
                      className={selectClass}
                    >
                      <option>Disabled (Analytical Only)</option>
                      <option>Peak Slope + Level</option>
                      <option>Time Window</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Initial Vial Number</span>
                    <input
                      type="number"
                      min="1"
                      max="144"
                      value={draftMethod.frc.initialVial}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          frc: {
                            ...draftMethod.frc,
                            initialVial: Number(e.target.value) || 1,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Max Vial Volume (mL)</span>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="50"
                      value={draftMethod.frc.maxVialVolume}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          frc: {
                            ...draftMethod.frc,
                            maxVialVolume: Number(e.target.value) || 1,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Panel 7: Controller */}
            {activeTab === 'ctrl' && (
              <div role="tabpanel" id="panel-ctrl" aria-labelledby="tab-ctrl" className="flex flex-col gap-5">
                <h2 className="font-headline text-[18px] font-semibold text-[#181A1F] border-b border-[#CFD3DA] pb-2.5">
                  System Controller (CBM-20A)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Event / Relay 1</span>
                    <select
                      value={draftMethod.ctrl.eventRelay1}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          ctrl: { ...draftMethod.ctrl, eventRelay1: e.target.value },
                        })
                      }
                      className={selectClass}
                    >
                      <option>Start Signal (PDA Sync)</option>
                      <option>Off</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Power Control</span>
                    <select
                      value={draftMethod.ctrl.powerControl}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          ctrl: { ...draftMethod.ctrl, powerControl: e.target.value },
                        })
                      }
                      className={selectClass}
                    >
                      <option>Keep Modules Active</option>
                      <option>Shutdown After Batch</option>
                    </select>
                  </label>
                </div>
              </div>
            )}

            {/* Panel 8: Autosampler */}
            {activeTab === 'sil' && (
              <div role="tabpanel" id="panel-sil" aria-labelledby="tab-sil" className="flex flex-col gap-5">
                <h2 className="font-headline text-[18px] font-semibold text-[#181A1F] border-b border-[#CFD3DA] pb-2.5">
                  Autosampler (SIL-20A)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Rinsing Mode</span>
                    <select
                      value={draftMethod.sil.rinsingMode}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          sil: { ...draftMethod.sil, rinsingMode: e.target.value },
                        })
                      }
                      className={selectClass}
                    >
                      <option>Before and After Aspiration</option>
                      <option>Before Aspiration</option>
                      <option>None</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Rinsing Volume (µL)</span>
                    <input
                      type="number"
                      step="50"
                      min="0"
                      max="2000"
                      value={draftMethod.sil.rinsingVolume}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          sil: {
                            ...draftMethod.sil,
                            rinsingVolume: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Sample Cooler Temp (°C)</span>
                    <input
                      type="number"
                      step="0.5"
                      min="4"
                      max="40"
                      value={draftMethod.sil.coolerTemp}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          sil: {
                            ...draftMethod.sil,
                            coolerTemp: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Sampling Speed (µL/sec)</span>
                    <input
                      type="number"
                      step="0.5"
                      min="0.1"
                      max="50"
                      value={draftMethod.sil.samplingSpeed}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          sil: {
                            ...draftMethod.sil,
                            samplingSpeed: Number(e.target.value) || 1,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Needle Stroke (mm)</span>
                    <input
                      type="number"
                      step="1"
                      min="10"
                      max="55"
                      value={draftMethod.sil.needleStroke}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          sil: {
                            ...draftMethod.sil,
                            needleStroke: Number(e.target.value) || 52,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Panel 9: AutoPurge */}
            {activeTab === 'purge' && (
              <div role="tabpanel" id="panel-purge" aria-labelledby="tab-purge" className="flex flex-col gap-5">
                <h2 className="font-headline text-[18px] font-semibold text-[#181A1F] border-b border-[#CFD3DA] pb-2.5">
                  AutoPurge Sequence
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Pump A Purge Time (min)</span>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="30"
                      value={draftMethod.purge.pumpATime}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          purge: {
                            ...draftMethod.purge,
                            pumpATime: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Pump B Purge Time (min)</span>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="30"
                      value={draftMethod.purge.pumpBTime}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          purge: {
                            ...draftMethod.purge,
                            pumpBTime: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={labelTextClass}>Autosampler Purge (min)</span>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="30"
                      value={draftMethod.purge.autosamplerTime}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draftMethod,
                          purge: {
                            ...draftMethod.purge,
                            autosamplerTime: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                </div>

                <div className="p-4 rounded-[20px] bg-[#F2F3F5] flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-[13px] font-semibold text-[#181A1F] tabular-nums">
                      {(
                        draftMethod.purge.pumpATime +
                        draftMethod.purge.pumpBTime +
                        draftMethod.purge.autosamplerTime
                      ).toFixed(1)}{' '}
                      min
                    </span>
                    <button
                      type="button"
                      disabled={instrument.mode === 'purging' || instrument.mode === 'acquiring'}
                      onClick={onStartAutoPurge}
                      className="clay-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] bg-[#1F2329] text-white text-[13px] font-semibold cursor-pointer hover:bg-[#343942] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <Droplets className="w-4 h-4" />
                      {instrument.mode === 'purging' ? 'Purging...' : 'Start AutoPurge'}
                    </button>
                  </div>

                  {instrument.mode === 'purging' && (
                    <div className="h-2 rounded-full bg-white overflow-hidden">
                      <div
                        className="h-full bg-[#1F2329] transition-all duration-150"
                        style={{ width: `${Math.min(100, instrument.purgeProgress)}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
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
