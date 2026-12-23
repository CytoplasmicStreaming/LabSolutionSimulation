import { clearChildren, el, svgEl } from '../utils/dom.js';

/**
 * @typedef {import('../types/lc20.js').ChromatogramPoint} ChromatogramPoint
 * @typedef {import('../types/lc20.js').PeakAnnotation} PeakAnnotation
 */

/**
 * @typedef {Object} ChromatogramChartOptions
 * @property {ChromatogramPoint[]} points
 * @property {PeakAnnotation[]} [peaks]
 * @property {number} stopTime
 * @property {boolean} [showGradient]
 * @property {boolean} [showPeakLabels]
 * @property {string} [heightClass]
 * @property {number | null} [currentTime]
 * @property {string} [ariaLabel]
 * @property {string} [leftMeta]
 * @property {string} [rightMeta]
 * @property {'neutral' | 'success' | 'warning'} [rightMetaTone]
 */

/**
 * Create an interactive SVG chromatogram chart with targeted updates and crosshair probe.
 * @param {ChromatogramChartOptions} initialOptions
 * @returns {{ element: HTMLElement, update: (opts: ChromatogramChartOptions) => void }}
 */
export function createChromatogramChart(initialOptions) {
  const width = 820;
  const height = 240;
  const padLeft = 52;
  const padTop = 26;
  const padBottom = 32;
  const plotH = height - padTop - padBottom;

  /** @type {ChromatogramChartOptions} */
  let opts = { ...initialOptions };
  /** @type {number | null} */
  let hoverIdx = null;
  let computedMaxY = 120;
  let plotW = width - padLeft - 50;

  const leftSpan = el('span', { className: 'text-[#4B5058]' });
  const rightSpan = el('span');

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    className: 'w-full h-full cursor-crosshair select-none',
    'aria-label': opts.ariaLabel ?? 'HPLC chromatogram monitor',
  });

  const defs = svgEl(
    'defs',
    null,
    svgEl(
      'linearGradient',
      { id: 'lc20AreaGrad', x1: 0, y1: 0, x2: 0, y2: 1 },
      svgEl('stop', { offset: '0%', 'stop-color': '#1F2329', 'stop-opacity': '0.14' }),
      svgEl('stop', { offset: '100%', 'stop-color': '#1F2329', 'stop-opacity': '0.01' })
    )
  );
  const gridLayer = svgEl('g');
  const dataLayer = svgEl('g');
  const hoverLayer = svgEl('g');
  svg.append(defs, gridLayer, dataLayer, hoverLayer);

  const svgWrap = el('div', { className: `w-full ${opts.heightClass ?? 'h-56'} relative` }, svg);

  /** @param {number} t */
  const toX = (t) =>
    padLeft + (Math.min(Math.max(1, opts.stopTime), Math.max(0, t)) / Math.max(1, opts.stopTime)) * plotW;
  /** @param {number} sig */
  const toY = (sig) =>
    padTop + plotH - (Math.min(computedMaxY, Math.max(0, sig)) / computedMaxY) * plotH;

  const renderMeta = () => {
    leftSpan.textContent = opts.leftMeta ?? `mAU (0.00 – ${computedMaxY.toFixed(2)})`;
    const hovered = hoverIdx !== null ? opts.points[hoverIdx] : null;
    if (hovered) {
      rightSpan.hidden = false;
      rightSpan.className = 'text-[#181A1F] font-semibold';
      rightSpan.textContent = `t=${hovered.time.toFixed(2)} min · ${hovered.signal.toFixed(2)} mAU · B: ${hovered.pumpB.toFixed(1)}%`;
    } else if (opts.rightMeta) {
      rightSpan.hidden = false;
      const tone = opts.rightMetaTone ?? 'neutral';
      rightSpan.className =
        tone === 'success'
          ? 'text-[#115E59]'
          : tone === 'warning'
          ? 'text-[#713F12]'
          : 'text-[#4B5058]';
      rightSpan.textContent = opts.rightMeta;
    } else {
      rightSpan.hidden = true;
      rightSpan.textContent = '';
    }
  };

  const renderHover = () => {
    clearChildren(hoverLayer);
    const hovered = hoverIdx !== null ? opts.points[hoverIdx] : null;
    if (hovered) {
      hoverLayer.append(
        svgEl('line', {
          x1: toX(hovered.time),
          y1: padTop,
          x2: toX(hovered.time),
          y2: padTop + plotH,
          stroke: '#1F2329',
          'stroke-width': 1,
          'stroke-dasharray': '3 3',
          opacity: '0.65',
        }),
        svgEl('circle', {
          cx: toX(hovered.time),
          cy: toY(hovered.signal),
          r: 4,
          fill: '#FFFFFF',
          stroke: '#1F2329',
          'stroke-width': 2,
        })
      );
    }
    renderMeta();
  };

  /** @param {ChromatogramChartOptions} nextOpts */
  const update = (nextOpts) => {
    opts = { ...nextOpts };
    const showGradient = opts.showGradient ?? true;
    const showPeakLabels = opts.showPeakLabels ?? true;
    const padRight = showGradient ? 50 : 24;
    plotW = width - padLeft - padRight;

    svgWrap.className = `w-full ${opts.heightClass ?? 'h-56'} relative`;
    svg.setAttribute('aria-label', opts.ariaLabel ?? 'HPLC chromatogram monitor');

    const points = opts.points ?? [];
    const peakSignal = points.reduce((acc, p) => Math.max(acc, p.signal), 0);
    computedMaxY = Math.max(120, Math.ceil((peakSignal * 1.15) / 20) * 20);
    const safeStop = Math.max(1, opts.stopTime);

    clearChildren(gridLayer);
    clearChildren(dataLayer);

    // Y gridlines + ticks
    for (let i = 0; i <= 4; i++) {
      const val = (computedMaxY / 4) * i;
      const y = toY(val);
      gridLayer.append(
        svgEl('line', {
          x1: padLeft,
          y1: y,
          x2: padLeft + plotW,
          y2: y,
          stroke: i === 0 ? '#9EA4AE' : '#DCDFE4',
          'stroke-width': i === 0 ? 1.2 : 1,
          'stroke-dasharray': i === 0 ? null : '3 3',
        }),
        svgEl(
          'text',
          {
            x: padLeft - 8,
            y: y + 4,
            'text-anchor': 'end',
            className: 'fill-[#4B5058] text-[10px] font-mono tabular-nums',
          },
          val.toFixed(0)
        )
      );
    }

    // X gridlines + ticks
    for (let i = 0; i <= 5; i++) {
      const val = (safeStop / 5) * i;
      const x = toX(val);
      gridLayer.append(
        svgEl('line', {
          x1: x,
          y1: padTop,
          x2: x,
          y2: padTop + plotH,
          stroke: i === 0 ? '#9EA4AE' : '#E2E4E8',
          'stroke-width': i === 0 ? 1.2 : 1,
        }),
        svgEl(
          'text',
          {
            x,
            y: height - 10,
            'text-anchor': 'middle',
            className: 'fill-[#4B5058] text-[10px] font-mono tabular-nums',
          },
          `${val.toFixed(1)} min`
        )
      );
    }

    // Right Y axis for Pump B %
    if (showGradient) {
      gridLayer.append(
        svgEl('line', {
          x1: padLeft + plotW,
          y1: padTop,
          x2: padLeft + plotW,
          y2: padTop + plotH,
          stroke: '#CFD3DA',
          'stroke-width': 1,
        })
      );
      for (const pct of [0, 50, 100]) {
        const gy = padTop + plotH - (pct / 100) * plotH;
        gridLayer.append(
          svgEl(
            'text',
            {
              x: padLeft + plotW + 8,
              y: gy + 4,
              'text-anchor': 'start',
              className: 'fill-[#6B707A] text-[10px] font-mono tabular-nums',
            },
            `${pct}%`
          )
        );
      }
    }

    if (points.length > 0) {
      const signalPath = points
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.time).toFixed(1)} ${toY(p.signal).toFixed(1)}`)
        .join(' ');
      const firstX = toX(points[0].time).toFixed(1);
      const lastX = toX(points[points.length - 1].time).toFixed(1);
      const baseY = (padTop + plotH).toFixed(1);
      const areaPath = `${signalPath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;

      dataLayer.append(svgEl('path', { d: areaPath, fill: 'url(#lc20AreaGrad)' }));

      if (showGradient) {
        const gradPath = points
          .map((p, i) => {
            const gy = padTop + plotH - (Math.min(100, Math.max(0, p.pumpB)) / 100) * plotH;
            return `${i === 0 ? 'M' : 'L'} ${toX(p.time).toFixed(1)} ${gy.toFixed(1)}`;
          })
          .join(' ');
        dataLayer.append(
          svgEl('path', {
            d: gradPath,
            fill: 'none',
            stroke: '#737882',
            'stroke-width': 1.5,
            'stroke-dasharray': '5 4',
            'stroke-linecap': 'round',
          })
        );
      }

      dataLayer.append(
        svgEl('path', {
          d: signalPath,
          fill: 'none',
          stroke: '#1F2329',
          'stroke-width': 2.4,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        })
      );
    }

    // Live acquisition cursor
    if (opts.currentTime !== null && opts.currentTime !== undefined && opts.currentTime > 0 && opts.currentTime <= opts.stopTime) {
      dataLayer.append(
        svgEl('line', {
          x1: toX(opts.currentTime),
          y1: padTop,
          x2: toX(opts.currentTime),
          y2: padTop + plotH,
          stroke: '#0F766E',
          'stroke-width': 1.5,
          'stroke-dasharray': '4 2',
        })
      );
    }

    // Peak annotations
    if (showPeakLabels && opts.peaks) {
      for (const peak of opts.peaks) {
        const px = toX(peak.retentionTime);
        const py = Math.max(padTop + 12, toY(peak.height) - 8);
        dataLayer.append(
          svgEl('circle', { cx: px, cy: toY(peak.height), r: 2.6, fill: '#1F2329' }),
          svgEl(
            'text',
            {
              x: px,
              y: py,
              'text-anchor': 'middle',
              className: 'fill-[#181A1F] text-[10px] font-mono tabular-nums font-medium',
            },
            peak.retentionTime.toFixed(2)
          ),
          svgEl(
            'text',
            {
              x: px,
              y: Math.max(padTop - 8, py - 11),
              'text-anchor': 'middle',
              className: 'fill-[#4B5058] text-[9px] font-sans',
            },
            peak.name.replace('paraben', 'P.')
          )
        );
      }
    }

    if (hoverIdx !== null && hoverIdx >= points.length) hoverIdx = null;
    renderHover();
  };

  svg.addEventListener('mousemove', (e) => {
    if (opts.points.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clampedX = Math.max(padLeft, Math.min(padLeft + plotW, relX));
    const targetTime = ((clampedX - padLeft) / plotW) * Math.max(1, opts.stopTime);

    let closest = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < opts.points.length; i++) {
      const diff = Math.abs(opts.points[i].time - targetTime);
      if (diff < bestDiff) {
        bestDiff = diff;
        closest = i;
      }
    }
    hoverIdx = closest;
    renderHover();
  });

  svg.addEventListener('mouseleave', () => {
    hoverIdx = null;
    renderHover();
  });

  const element = el(
    'div',
    { className: 'rounded-[20px] bg-[#F2F3F5] border border-[#CFD3DA] p-4 flex flex-col gap-2' },
    el(
      'div',
      { className: 'flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono tabular-nums min-h-[18px]' },
      leftSpan,
      rightSpan
    ),
    svgWrap
  );

  update(initialOptions);

  return { element, update };
}
