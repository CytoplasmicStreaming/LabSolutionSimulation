import { el } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import { createInstrumentStatusPanel } from './InstrumentStatusPanel.js';

/**
 * @typedef {import('../types/lc20.js').InstrumentState} InstrumentState
 * @typedef {import('../types/lc20.js').MethodParams} MethodParams
 * @typedef {import('../types/lc20.js').MethodTabId} MethodTabId
 * @typedef {import('../types/lc20.js').ScreenId} ScreenId
 * @typedef {'all' | 'instruments' | 'postrun'} FilterCategory
 */

/**
 * Create the LabSolutions Main launcher screen in pure DOM JS.
 * @param {{
 *   onNavigate: (screen: ScreenId, initialMethodTab?: MethodTabId) => void,
 *   activeMethod: MethodParams,
 *   instrument: InstrumentState,
 *   onTogglePump: () => void,
 *   onToggleOven: () => void
 * }} options
 * @returns {{
 *   element: HTMLElement,
 *   updateStatus: (activeMethod: MethodParams, instrument: InstrumentState) => void,
 *   destroy: () => void
 * }}
 */
export function createLabSolutionsMain({
  onNavigate,
  activeMethod,
  instrument,
  onTogglePump,
  onToggleOven,
}) {
  /** @type {FilterCategory} */
  let filter = 'all';
  let postrunOpen = false;

  const statusPanel = createInstrumentStatusPanel({
    activeMethod,
    instrument,
    onTogglePump,
    onToggleOven,
  });

  const baseFilterClass =
    'w-full flex items-center justify-center lg:justify-start gap-2.5 px-3 py-2.5 rounded-[12px] text-[13px] font-semibold transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329]';

  /** @type {Record<FilterCategory, HTMLButtonElement>} */
  const filterBtns = {
    all: el(
      'button',
      { type: 'button', onClick: () => setFilter('all') },
      icon('layoutGrid', 'w-4 h-4 shrink-0'),
      el('span', { className: 'truncate' }, 'Instruments & Analysis')
    ),
    instruments: el(
      'button',
      { type: 'button', onClick: () => setFilter('instruments') },
      icon('microscope', 'w-4 h-4 shrink-0'),
      el('span', { className: 'truncate' }, 'Realtime Instruments')
    ),
    postrun: el(
      'button',
      { type: 'button', onClick: () => setFilter('postrun') },
      icon('barChart', 'w-4 h-4 shrink-0'),
      el('span', { className: 'truncate' }, 'Postrun Analysis')
    ),
  };

  const pdaCard = el(
    'button',
    {
      type: 'button',
      onClick: () => onNavigate('realtime'),
      className:
        'clay-card bg-white rounded-[24px] p-6 flex flex-col justify-between gap-8 text-left transition-transform duration-150 ease-out hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329]',
    },
    el(
      'div',
      { className: 'flex flex-col gap-5' },
      el(
        'div',
        {
          className:
            'w-14 h-14 rounded-[20px] bg-[#1F2329] text-white flex items-center justify-center clay-btn-primary shrink-0',
        },
        icon('settings', 'w-7 h-7', 1.8)
      ),
      el(
        'h3',
        { className: 'font-headline text-[22px] leading-[28px] font-semibold text-[#181A1F]' },
        'PDA (Prominence LC-20)'
      )
    ),
    el(
      'div',
      { className: 'pt-4 border-t border-[#CFD3DA] flex items-center justify-end' },
      el(
        'span',
        {
          className:
            'inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] bg-[#1F2329] text-white text-[13px] font-semibold clay-btn-primary whitespace-nowrap',
        },
        '기기 사용 시작',
        icon('arrowRight', 'w-4 h-4')
      )
    )
  );

  const postrunCard = el(
    'button',
    {
      type: 'button',
      onClick: () => setPostrunOpen(true),
      className:
        'clay-card bg-white rounded-[24px] p-6 flex flex-col justify-between gap-8 text-left transition-transform duration-150 ease-out hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329]',
    },
    el(
      'div',
      { className: 'flex flex-col gap-5' },
      el(
        'div',
        {
          className:
            'w-14 h-14 rounded-[20px] bg-[#E9EBEE] text-[#343942] flex items-center justify-center clay-btn-surface shrink-0',
        },
        icon('lineChart', 'w-7 h-7', 1.8)
      ),
      el(
        'h3',
        { className: 'font-headline text-[22px] leading-[28px] font-semibold text-[#181A1F]' },
        'Postrun'
      )
    ),
    el(
      'div',
      { className: 'pt-4 border-t border-[#CFD3DA] flex items-center justify-end' },
      el(
        'span',
        {
          className:
            'inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] bg-[#E9EBEE] text-[#181A1F] text-[13px] font-semibold clay-btn-surface whitespace-nowrap',
        },
        'Postrun 열기',
        icon('externalLink', 'w-4 h-4')
      )
    )
  );

  const cardsGrid = el('div', null, pdaCard, postrunCard);

  const modal = el(
    'div',
    {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'postrun-modal-title',
      className: 'fixed inset-0 bg-[#181A1F]/40 flex items-center justify-center p-4 z-50',
      hidden: true,
      onClick: () => setPostrunOpen(false),
    },
    el(
      'div',
      {
        className: 'clay-card bg-white rounded-[24px] p-6 max-w-lg w-full flex flex-col gap-5',
        onClick: (e) => e.stopPropagation(),
      },
      el(
        'div',
        { className: 'flex items-center justify-between gap-4' },
        el(
          'div',
          { className: 'flex items-center gap-3' },
          el(
            'div',
            {
              className:
                'w-10 h-10 rounded-[12px] bg-[#E9EBEE] text-[#343942] flex items-center justify-center shrink-0',
            },
            icon('barChart', 'w-5 h-5')
          ),
          el(
            'h3',
            {
              id: 'postrun-modal-title',
              className: 'font-headline text-[18px] leading-[24px] font-semibold text-[#181A1F]',
            },
            'Postrun Analysis'
          )
        ),
        el(
          'button',
          {
            type: 'button',
            'aria-label': 'Close Postrun preview',
            onClick: () => setPostrunOpen(false),
            className:
              'w-9 h-9 rounded-[12px] bg-[#F2F3F5] text-[#4B5058] hover:text-[#181A1F] flex items-center justify-center cursor-pointer',
          },
          icon('x', 'w-4 h-4')
        )
      ),
      el(
        'div',
        { className: 'p-4 rounded-[18px] bg-[#F2F3F5] text-[14px] leading-[21px] text-[#181A1F]' },
        '본 시뮬레이터는 ',
        el('strong', null, '기기 사용(PDA · Realtime Analysis)'),
        ' 학습에 집중하기 위해 데이터 분석(Postrun) 기능은 기본 진입 화면으로만 제공됩니다.'
      ),
      el(
        'div',
        { className: 'flex items-center justify-end gap-2.5' },
        el(
          'button',
          {
            type: 'button',
            onClick: () => setPostrunOpen(false),
            className:
              'px-4 py-2 rounded-[14px] bg-[#E9EBEE] text-[#181A1F] text-[13px] font-semibold cursor-pointer hover:bg-[#DCDFE4] transition-colors',
          },
          '닫기'
        ),
        el(
          'button',
          {
            type: 'button',
            onClick: () => {
              setPostrunOpen(false);
              onNavigate('realtime');
            },
            className:
              'px-4 py-2 rounded-[14px] bg-[#1F2329] text-white text-[13px] font-semibold clay-btn-primary cursor-pointer hover:bg-[#343942] transition-colors',
          },
          'PDA 기기 사용으로 이동'
        )
      )
    )
  );

  const syncFilter = () => {
    /** @type {FilterCategory[]} */
    const keys = ['all', 'instruments', 'postrun'];
    for (const k of keys) {
      filterBtns[k].className = `${baseFilterClass} ${
        filter === k
          ? 'bg-[#1F2329] text-white clay-btn-primary'
          : 'text-[#4B5058] hover:bg-[#F2F3F5] hover:text-[#181A1F]'
      }`;
    }
    const showPda = filter === 'all' || filter === 'instruments';
    const showPostrun = filter === 'all' || filter === 'postrun';
    pdaCard.hidden = !showPda;
    postrunCard.hidden = !showPostrun;
    cardsGrid.className = `grid gap-5 items-stretch ${
      showPda && showPostrun ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-lg'
    }`;
  };

  /** @param {FilterCategory} next */
  const setFilter = (next) => {
    filter = next;
    syncFilter();
  };

  /** @param {boolean} open */
  const setPostrunOpen = (open) => {
    postrunOpen = open;
    modal.hidden = !postrunOpen;
  };

  /** @param {KeyboardEvent} e */
  const onKeyDown = (e) => {
    if (e.key === 'Escape' && postrunOpen) {
      setPostrunOpen(false);
    }
  };
  document.addEventListener('keydown', onKeyDown);

  syncFilter();

  /**
   * @param {string} label
   * @param {'sliders' | 'listChecks' | 'droplets'} iconName
   * @param {() => void} onClick
   */
  const quickBtn = (label, iconName, onClick) =>
    el(
      'button',
      {
        type: 'button',
        onClick,
        className:
          'clay-card bg-white rounded-[20px] p-4 flex items-center gap-3 text-left hover:bg-[#F2F3F5] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2329]',
      },
      icon(iconName, 'w-5 h-5 text-[#1F2329] shrink-0', 2),
      el('span', { className: 'text-[14px] font-semibold text-[#181A1F] truncate' }, label)
    );

  const element = el(
    'div',
    { className: 'min-h-screen flex flex-col bg-[#F6F6F7] text-[#181A1F]' },
    el(
      'header',
      {
        className:
          'bg-white border-b border-[#CFD3DA] px-5 lg:px-6 py-3 flex items-center justify-between gap-4',
      },
      el(
        'div',
        { className: 'flex items-center gap-3 min-w-0' },
        el(
          'div',
          {
            className:
              'w-9 h-9 rounded-[12px] bg-[#1F2329] text-white flex items-center justify-center clay-btn-primary shrink-0',
          },
          icon('flask', 'w-5 h-5', 2)
        ),
        el(
          'h1',
          { className: 'font-title text-[16px] leading-[22px] font-semibold text-[#181A1F] truncate' },
          'LabSolutions Main'
        )
      ),
      el(
        'span',
        { className: 'font-mono text-[12px] text-[#4B5058] whitespace-nowrap tabular-nums' },
        'Operator: Admin'
      )
    ),
    el(
      'div',
      { className: 'flex-1 flex flex-col lg:flex-row gap-4 p-4 lg:p-5 max-w-[1480px] w-full mx-auto' },
      el(
        'aside',
        { className: 'w-full lg:w-52 shrink-0 clay-card bg-white rounded-[24px] p-4 flex flex-col gap-2' },
        el(
          'nav',
          { 'aria-label': 'Workspace filter', className: 'grid grid-cols-3 lg:grid-cols-1 gap-1.5' },
          filterBtns.all,
          filterBtns.instruments,
          filterBtns.postrun
        )
      ),
      el(
        'main',
        { className: 'flex-1 flex flex-col gap-5 min-w-0' },
        el(
          'h2',
          {
            className:
              'font-headline text-[24px] leading-[30px] font-semibold tracking-[-0.2px] text-[#181A1F]',
          },
          '프로그램 선택'
        ),
        cardsGrid,
        el(
          'div',
          { className: 'grid grid-cols-1 md:grid-cols-3 gap-4' },
          quickBtn('1. Method 작성', 'sliders', () => onNavigate('method', 'acq')),
          quickBtn('2. Batch 시퀀스', 'listChecks', () => onNavigate('batch')),
          quickBtn('3. AutoPurge', 'droplets', () => onNavigate('method', 'purge'))
        )
      ),
      statusPanel.element
    ),
    modal
  );

  return {
    element,
    updateStatus: (nextMethod, nextInstrument) => statusPanel.update(nextMethod, nextInstrument),
    destroy: () => document.removeEventListener('keydown', onKeyDown),
  };
}
