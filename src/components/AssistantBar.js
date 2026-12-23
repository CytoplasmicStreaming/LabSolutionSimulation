import { el } from '../utils/dom.js';
import { icon } from '../utils/icons.js';

/**
 * @typedef {import('../types/lc20.js').ScreenId} ScreenId
 * @typedef {import('../types/lc20.js').StatusTone} StatusTone
 */

/** @type {Record<StatusTone, string>} */
const TONE_CLASSES = {
  neutral: 'bg-[#F2F3F5] text-[#4B5058]',
  success: 'bg-[#E4F2F0] text-[#115E59]',
  warning: 'bg-[#F7F1E1] text-[#713F12]',
  error: 'bg-[#F9E5E5] text-[#7F1D1D]',
};

/**
 * Create the left-hand navigation panel with targeted status message updates.
 * @param {{
 *   currentScreen: Exclude<ScreenId, 'main'>,
 *   onNavigate: (screen: ScreenId) => void,
 *   statusMessage?: string,
 *   statusTone?: StatusTone
 * }} options
 * @returns {{ element: HTMLElement, setStatus: (message?: string, tone?: StatusTone) => void }}
 */
export function createAssistantBar({
  currentScreen,
  onNavigate,
  statusMessage,
  statusTone = 'neutral',
}) {
  /**
   * @param {Exclude<ScreenId, 'main'>} screen
   * @param {string} label
   * @param {'activity' | 'sliders' | 'table'} iconName
   */
  const navBtn = (screen, label, iconName) => {
    const active = currentScreen === screen;
    return el(
      'button',
      {
        type: 'button',
        onClick: () => onNavigate(screen),
        className: `flex flex-col items-center gap-2 px-3 py-3.5 rounded-[18px] text-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329] ${
          active
            ? 'clay-btn-primary bg-[#1F2329] text-white'
            : 'clay-btn-surface bg-[#F2F3F5] text-[#181A1F] hover:bg-[#1F2329] hover:text-white group'
        }`,
      },
      icon(
        iconName,
        `w-5 h-5 ${active ? 'text-white' : 'text-[#1F2329] group-hover:text-white'}`,
        2
      ),
      el(
        'span',
        { className: 'text-[13px] font-semibold leading-tight whitespace-nowrap' },
        label
      )
    );
  };

  const statusBox = el('div', {
    className: `p-3 rounded-[14px] text-[12px] leading-[17px] transition-colors duration-150 ${TONE_CLASSES[statusTone]}`,
  });

  /**
   * @param {string} [message]
   * @param {StatusTone} [tone='neutral']
   */
  const setStatus = (message, tone = 'neutral') => {
    if (!message) {
      statusBox.hidden = true;
      statusBox.textContent = '';
      return;
    }
    statusBox.hidden = false;
    statusBox.className = `p-3 rounded-[14px] text-[12px] leading-[17px] transition-colors duration-150 ${TONE_CLASSES[tone]}`;
    statusBox.textContent = message;
  };

  setStatus(statusMessage, statusTone);

  const element = el(
    'aside',
    {
      className:
        'w-full lg:w-52 shrink-0 clay-card bg-white rounded-[24px] p-4 flex flex-col justify-between gap-4',
    },
    el(
      'nav',
      {
        'aria-label': 'Workspace navigation',
        className: 'grid grid-cols-3 lg:grid-cols-1 gap-2',
      },
      navBtn('realtime', 'Instrument Monitor', 'activity'),
      navBtn('method', 'Data Acquisition', 'sliders'),
      navBtn('batch', 'Realtime Batch', 'table')
    ),
    statusBox
  );

  return { element, setStatus };
}
