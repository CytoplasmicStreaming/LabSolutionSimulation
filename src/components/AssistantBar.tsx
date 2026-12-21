import React from 'react';
import { Activity, SlidersHorizontal, Table2 } from 'lucide-react';
import { ScreenId } from '../types/lc20';

interface AssistantBarProps {
  currentScreen: Exclude<ScreenId, 'main'>;
  onNavigate: (screen: ScreenId) => void;
  statusMessage?: string;
  statusTone?: 'neutral' | 'success' | 'warning' | 'error';
}

export const AssistantBar: React.FC<AssistantBarProps> = ({
  currentScreen,
  onNavigate,
  statusMessage,
  statusTone = 'neutral',
}) => {
  const toneClasses: Record<NonNullable<AssistantBarProps['statusTone']>, string> = {
    neutral: 'bg-[#F2F3F5] text-[#4B5058]',
    success: 'bg-[#E4F2F0] text-[#115E59]',
    warning: 'bg-[#F7F1E1] text-[#713F12]',
    error: 'bg-[#F9E5E5] text-[#7F1D1D]',
  };

  return (
    <aside className="w-full lg:w-52 shrink-0 clay-card bg-white rounded-[24px] p-4 flex flex-col justify-between gap-4">
      <nav aria-label="Workspace navigation" className="grid grid-cols-3 lg:grid-cols-1 gap-2">
        <button
          type="button"
          onClick={() => onNavigate('realtime')}
          className={`flex flex-col items-center gap-2 px-3 py-3.5 rounded-[18px] text-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
            currentScreen === 'realtime'
              ? 'clay-btn-primary bg-[#1F2329] text-white'
              : 'clay-btn-surface bg-[#F2F3F5] text-[#181A1F] hover:bg-[#1F2329] hover:text-white group'
          }`}
        >
          <Activity
            className={`w-5 h-5 ${
              currentScreen === 'realtime'
                ? 'text-white'
                : 'text-[#1F2329] group-hover:text-white'
            }`}
            strokeWidth={2}
          />
          <span className="text-[13px] font-semibold leading-tight whitespace-nowrap">
            Instrument Monitor
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('method')}
          className={`flex flex-col items-center gap-2 px-3 py-3.5 rounded-[18px] text-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
            currentScreen === 'method'
              ? 'clay-btn-primary bg-[#1F2329] text-white'
              : 'clay-btn-surface bg-[#F2F3F5] text-[#181A1F] hover:bg-[#1F2329] hover:text-white group'
          }`}
        >
          <SlidersHorizontal
            className={`w-5 h-5 ${
              currentScreen === 'method'
                ? 'text-white'
                : 'text-[#1F2329] group-hover:text-white'
            }`}
            strokeWidth={2}
          />
          <span className="text-[13px] font-semibold leading-tight whitespace-nowrap">
            Data Acquisition
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('batch')}
          className={`flex flex-col items-center gap-2 px-3 py-3.5 rounded-[18px] text-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
            currentScreen === 'batch'
              ? 'clay-btn-primary bg-[#1F2329] text-white'
              : 'clay-btn-surface bg-[#F2F3F5] text-[#181A1F] hover:bg-[#1F2329] hover:text-white group'
          }`}
        >
          <Table2
            className={`w-5 h-5 ${
              currentScreen === 'batch'
                ? 'text-white'
                : 'text-[#1F2329] group-hover:text-white'
            }`}
            strokeWidth={2}
          />
          <span className="text-[13px] font-semibold leading-tight whitespace-nowrap">
            Realtime Batch
          </span>
        </button>
      </nav>

      {statusMessage && (
        <div
          className={`p-3 rounded-[14px] text-[12px] leading-[17px] transition-colors duration-150 ${toneClasses[statusTone]}`}
        >
          {statusMessage}
        </div>
      )}
    </aside>
  );
};
