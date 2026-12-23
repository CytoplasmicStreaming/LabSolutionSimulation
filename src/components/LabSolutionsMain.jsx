import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Droplets,
  ExternalLink,
  FlaskConical,
  LayoutGrid,
  LineChart,
  ListChecks,
  Microscope,
  Settings2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { InstrumentStatusPanel } from './InstrumentStatusPanel.jsx';

/**
 * @typedef {import('../types/lc20.js').InstrumentState} InstrumentState
 * @typedef {import('../types/lc20.js').MethodParams} MethodParams
 * @typedef {import('../types/lc20.js').MethodTabId} MethodTabId
 * @typedef {import('../types/lc20.js').ScreenId} ScreenId
 * @typedef {'all' | 'instruments' | 'postrun'} FilterCategory
 */

/**
 * @param {{
 *   onNavigate: (screen: ScreenId, initialMethodTab?: MethodTabId) => void,
 *   activeMethod: MethodParams,
 *   instrument: InstrumentState,
 *   onTogglePump: () => void,
 *   onToggleOven: () => void
 * }} props
 */
export const LabSolutionsMain = ({
  onNavigate,
  activeMethod,
  instrument,
  onTogglePump,
  onToggleOven,
}) => {
  /** @type {[FilterCategory, import('react').Dispatch<import('react').SetStateAction<FilterCategory>>]} */
  const [filter, setFilter] = useState('all');
  const [postrunOpen, setPostrunOpen] = useState(false);

  const showPda = filter === 'all' || filter === 'instruments';
  const showPostrun = filter === 'all' || filter === 'postrun';

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F7] text-[#181A1F]">
      {/* Top Window Bar */}
      <header className="bg-white border-b border-[#CFD3DA] px-5 lg:px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-[12px] bg-[#1F2329] text-white flex items-center justify-center clay-btn-primary shrink-0">
            <FlaskConical className="w-5 h-5" strokeWidth={2} />
          </div>
          <h1 className="font-title text-[16px] leading-[22px] font-semibold text-[#181A1F] truncate">
            LabSolutions Main
          </h1>
        </div>

        <span className="font-mono text-[12px] text-[#4B5058] whitespace-nowrap tabular-nums">
          Operator: Admin
        </span>
      </header>

      {/* 3-Column Layout: Left Controls — Center Content — Right Instrument Status */}
      <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 lg:p-5 max-w-[1480px] w-full mx-auto">
        {/* Left Navigation Panel */}
        <aside className="w-full lg:w-52 shrink-0 clay-card bg-white rounded-[24px] p-4 flex flex-col gap-2">
          <nav aria-label="Workspace filter" className="grid grid-cols-3 lg:grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`w-full flex items-center justify-center lg:justify-start gap-2.5 px-3 py-2.5 rounded-[12px] text-[13px] font-semibold transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
                filter === 'all'
                  ? 'bg-[#1F2329] text-white clay-btn-primary'
                  : 'text-[#4B5058] hover:bg-[#F2F3F5] hover:text-[#181A1F]'
              }`}
            >
              <LayoutGrid className="w-4 h-4 shrink-0" />
              <span className="truncate">Instruments &amp; Analysis</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter('instruments')}
              className={`w-full flex items-center justify-center lg:justify-start gap-2.5 px-3 py-2.5 rounded-[12px] text-[13px] font-semibold transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
                filter === 'instruments'
                  ? 'bg-[#1F2329] text-white clay-btn-primary'
                  : 'text-[#4B5058] hover:bg-[#F2F3F5] hover:text-[#181A1F]'
              }`}
            >
              <Microscope className="w-4 h-4 shrink-0" />
              <span className="truncate">Realtime Instruments</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter('postrun')}
              className={`w-full flex items-center justify-center lg:justify-start gap-2.5 px-3 py-2.5 rounded-[12px] text-[13px] font-semibold transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
                filter === 'postrun'
                  ? 'bg-[#1F2329] text-white clay-btn-primary'
                  : 'text-[#4B5058] hover:bg-[#F2F3F5] hover:text-[#181A1F]'
              }`}
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span className="truncate">Postrun Analysis</span>
            </button>
          </nav>
        </aside>

        {/* Center Launcher Content */}
        <main className="flex-1 flex flex-col gap-5 min-w-0">
          <h2 className="font-headline text-[24px] leading-[30px] font-semibold tracking-[-0.2px] text-[#181A1F]">
            프로그램 선택
          </h2>

          <div
            className={`grid gap-5 items-stretch ${
              showPda && showPostrun ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-lg'
            }`}
          >
            {showPda && (
              <button
                type="button"
                onClick={() => onNavigate('realtime')}
                className="clay-card bg-white rounded-[24px] p-6 flex flex-col justify-between gap-8 text-left transition-transform duration-150 ease-out hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329]"
              >
                <div className="flex flex-col gap-5">
                  <div className="w-14 h-14 rounded-[20px] bg-[#1F2329] text-white flex items-center justify-center clay-btn-primary shrink-0">
                    <Settings2 className="w-7 h-7" strokeWidth={1.8} />
                  </div>
                  <h3 className="font-headline text-[22px] leading-[28px] font-semibold text-[#181A1F]">
                    PDA (Prominence LC-20)
                  </h3>
                </div>

                <div className="pt-4 border-t border-[#CFD3DA] flex items-center justify-end">
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] bg-[#1F2329] text-white text-[13px] font-semibold clay-btn-primary whitespace-nowrap">
                    기기 사용 시작
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </button>
            )}

            {showPostrun && (
              <button
                type="button"
                onClick={() => setPostrunOpen(true)}
                className="clay-card bg-white rounded-[24px] p-6 flex flex-col justify-between gap-8 text-left transition-transform duration-150 ease-out hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329]"
              >
                <div className="flex flex-col gap-5">
                  <div className="w-14 h-14 rounded-[20px] bg-[#E9EBEE] text-[#343942] flex items-center justify-center clay-btn-surface shrink-0">
                    <LineChart className="w-7 h-7" strokeWidth={1.8} />
                  </div>
                  <h3 className="font-headline text-[22px] leading-[28px] font-semibold text-[#181A1F]">
                    Postrun
                  </h3>
                </div>

                <div className="pt-4 border-t border-[#CFD3DA] flex items-center justify-end">
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] bg-[#E9EBEE] text-[#181A1F] text-[13px] font-semibold clay-btn-surface whitespace-nowrap">
                    Postrun 열기
                    <ExternalLink className="w-4 h-4" />
                  </span>
                </div>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('method', 'acq')}
              className="clay-card bg-white rounded-[20px] p-4 flex items-center gap-3 text-left hover:bg-[#F2F3F5] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329]"
            >
              <SlidersHorizontal className="w-5 h-5 text-[#1F2329] shrink-0" strokeWidth={2} />
              <span className="text-[14px] font-semibold text-[#181A1F] truncate">
                1. Method 작성
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('batch')}
              className="clay-card bg-white rounded-[20px] p-4 flex items-center gap-3 text-left hover:bg-[#F2F3F5] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329]"
            >
              <ListChecks className="w-5 h-5 text-[#1F2329] shrink-0" strokeWidth={2} />
              <span className="text-[14px] font-semibold text-[#181A1F] truncate">
                2. Batch 시퀀스
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('method', 'purge')}
              className="clay-card bg-white rounded-[20px] p-4 flex items-center gap-3 text-left hover:bg-[#F2F3F5] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329]"
            >
              <Droplets className="w-5 h-5 text-[#1F2329] shrink-0" strokeWidth={2} />
              <span className="text-[14px] font-semibold text-[#181A1F] truncate">
                3. AutoPurge
              </span>
            </button>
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

      {/* Postrun Preview Modal */}
      {postrunOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="postrun-modal-title"
          className="fixed inset-0 bg-[#181A1F]/40 flex items-center justify-center p-4 z-50"
          onClick={() => setPostrunOpen(false)}
        >
          <div
            className="clay-card bg-white rounded-[24px] p-6 max-w-lg w-full flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-[#E9EBEE] text-[#343942] flex items-center justify-center shrink-0">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h3
                  id="postrun-modal-title"
                  className="font-headline text-[18px] leading-[24px] font-semibold text-[#181A1F]"
                >
                  Postrun Analysis
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close Postrun preview"
                onClick={() => setPostrunOpen(false)}
                className="w-9 h-9 rounded-[12px] bg-[#F2F3F5] text-[#4B5058] hover:text-[#181A1F] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-[18px] bg-[#F2F3F5] text-[14px] leading-[21px] text-[#181A1F]">
              본 시뮬레이터는 <strong>기기 사용(PDA · Realtime Analysis)</strong> 학습에 집중하기 위해 데이터 분석(Postrun) 기능은 기본 진입 화면으로만 제공됩니다.
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPostrunOpen(false)}
                className="px-4 py-2 rounded-[14px] bg-[#E9EBEE] text-[#181A1F] text-[13px] font-semibold cursor-pointer hover:bg-[#DCDFE4] transition-colors"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={() => {
                  setPostrunOpen(false);
                  onNavigate('realtime');
                }}
                className="px-4 py-2 rounded-[14px] bg-[#1F2329] text-white text-[13px] font-semibold clay-btn-primary cursor-pointer hover:bg-[#343942] transition-colors"
              >
                PDA 기기 사용으로 이동
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
