import { useMemo, useRef, useState } from 'react';

/**
 * @typedef {import('../types/lc20.js').ChromatogramPoint} ChromatogramPoint
 * @typedef {import('../types/lc20.js').PeakAnnotation} PeakAnnotation
 */

/**
 * @param {{
 *   points: ChromatogramPoint[],
 *   peaks?: PeakAnnotation[],
 *   stopTime: number,
 *   showGradient?: boolean,
 *   showPeakLabels?: boolean,
 *   heightClass?: string,
 *   currentTime?: number | null,
 *   ariaLabel?: string,
 *   leftMeta?: string,
 *   rightMeta?: string,
 *   rightMetaTone?: 'neutral' | 'success' | 'warning'
 * }} props
 */
export const ChromatogramChart = ({
  points,
  peaks = [],
  stopTime,
  showGradient = true,
  showPeakLabels = true,
  heightClass = 'h-56',
  currentTime = null,
  ariaLabel = 'HPLC chromatogram monitor',
  leftMeta,
  rightMeta,
  rightMetaTone = 'neutral',
}) => {
  /** @type {import('react').MutableRefObject<SVGSVGElement | null>} */
  const svgRef = useRef(null);
  /** @type {[number | null, import('react').Dispatch<import('react').SetStateAction<number | null>>]} */
  const [hoverIdx, setHoverIdx] = useState(null);

  const width = 820;
  const height = 240;
  const padLeft = 52;
  const padRight = showGradient ? 50 : 24;
  const padTop = 26;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { maxY, xTicks, yTicks, signalPath, areaPath, gradientPath } = useMemo(() => {
    const peakSignal = points.reduce((acc, p) => Math.max(acc, p.signal), 0);
    const computedMaxY = Math.max(120, Math.ceil((peakSignal * 1.15) / 20) * 20);
    const safeStop = Math.max(1, stopTime);

    /** @param {number} t */
    const toX = (t) => padLeft + (Math.min(safeStop, Math.max(0, t)) / safeStop) * plotW;
    /** @param {number} sig */
    const toY = (sig) =>
      padTop + plotH - (Math.min(computedMaxY, Math.max(0, sig)) / computedMaxY) * plotH;
    /** @param {number} b */
    const toGradY = (b) => padTop + plotH - (Math.min(100, Math.max(0, b)) / 100) * plotH;

    let sigPath = '';
    let aPath = '';
    let gradPath = '';

    if (points.length > 0) {
      sigPath = points
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.time).toFixed(1)} ${toY(p.signal).toFixed(1)}`)
        .join(' ');

      const firstX = toX(points[0].time).toFixed(1);
      const lastX = toX(points[points.length - 1].time).toFixed(1);
      const baseY = (padTop + plotH).toFixed(1);
      aPath = `${sigPath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;

      gradPath = points
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.time).toFixed(1)} ${toGradY(p.pumpB).toFixed(1)}`)
        .join(' ');
    }

    const xCount = 5;
    const ticksX = Array.from({ length: xCount + 1 }, (_, i) => (safeStop / xCount) * i);
    const yCount = 4;
    const ticksY = Array.from({ length: yCount + 1 }, (_, i) => (computedMaxY / yCount) * i);

    return {
      maxY: computedMaxY,
      xTicks: ticksX,
      yTicks: ticksY,
      signalPath: sigPath,
      areaPath: aPath,
      gradientPath: gradPath,
    };
  }, [points, stopTime, plotW, plotH, showGradient]);

  /** @param {number} t */
  const toX = (t) =>
    padLeft + (Math.min(Math.max(1, stopTime), Math.max(0, t)) / Math.max(1, stopTime)) * plotW;
  /** @param {number} sig */
  const toY = (sig) =>
    padTop + plotH - (Math.min(maxY, Math.max(0, sig)) / maxY) * plotH;

  /** @param {import('react').MouseEvent<SVGSVGElement>} e */
  const handleMouseMove = (e) => {
    if (!svgRef.current || points.length === 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clampedX = Math.max(padLeft, Math.min(padLeft + plotW, relX));
    const targetTime = ((clampedX - padLeft) / plotW) * Math.max(1, stopTime);

    let closest = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < points.length; i++) {
      const diff = Math.abs(points[i].time - targetTime);
      if (diff < bestDiff) {
        bestDiff = diff;
        closest = i;
      }
    }
    setHoverIdx(closest);
  };

  const hoveredPoint = hoverIdx !== null ? points[hoverIdx] : null;
  const rightToneClass =
    rightMetaTone === 'success'
      ? 'text-[#115E59]'
      : rightMetaTone === 'warning'
      ? 'text-[#713F12]'
      : 'text-[#4B5058]';

  return (
    <div className="rounded-[20px] bg-[#F2F3F5] border border-[#CFD3DA] p-4 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono tabular-nums min-h-[18px]">
        <span className="text-[#4B5058]">
          {leftMeta ?? `mAU (0.00 – ${maxY.toFixed(2)})`}
        </span>
        {hoveredPoint ? (
          <span className="text-[#181A1F] font-semibold">
            t={hoveredPoint.time.toFixed(2)} min · {hoveredPoint.signal.toFixed(2)} mAU · B:{' '}
            {hoveredPoint.pumpB.toFixed(1)}%
          </span>
        ) : rightMeta ? (
          <span className={rightToneClass}>{rightMeta}</span>
        ) : null}
      </div>

      <div className={`w-full ${heightClass} relative`}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full cursor-crosshair select-none"
          aria-label={ariaLabel}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="lc20AreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1F2329" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#1F2329" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines + Y ticks */}
          {yTicks.map((val, idx) => {
            const y = toY(val);
            return (
              <g key={`y-${idx}`}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={padLeft + plotW}
                  y2={y}
                  stroke={idx === 0 ? '#9EA4AE' : '#DCDFE4'}
                  strokeWidth={idx === 0 ? 1.2 : 1}
                  strokeDasharray={idx === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#4B5058] text-[10px] font-mono tabular-nums"
                >
                  {val.toFixed(0)}
                </text>
              </g>
            );
          })}

          {/* Vertical gridlines + X ticks */}
          {xTicks.map((val, idx) => {
            const x = toX(val);
            return (
              <g key={`x-${idx}`}>
                <line
                  x1={x}
                  y1={padTop}
                  x2={x}
                  y2={padTop + plotH}
                  stroke={idx === 0 ? '#9EA4AE' : '#E2E4E8'}
                  strokeWidth={idx === 0 ? 1.2 : 1}
                />
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-[#4B5058] text-[10px] font-mono tabular-nums"
                >
                  {val.toFixed(1)} min
                </text>
              </g>
            );
          })}

          {/* Right Y axis for Pump B % */}
          {showGradient && (
            <g>
              <line
                x1={padLeft + plotW}
                y1={padTop}
                x2={padLeft + plotW}
                y2={padTop + plotH}
                stroke="#CFD3DA"
                strokeWidth="1"
              />
              {[0, 50, 100].map((pct) => {
                const gy = padTop + plotH - (pct / 100) * plotH;
                return (
                  <text
                    key={`g-${pct}`}
                    x={padLeft + plotW + 8}
                    y={gy + 4}
                    textAnchor="start"
                    className="fill-[#6B707A] text-[10px] font-mono tabular-nums"
                  >
                    {pct}%
                  </text>
                );
              })}
            </g>
          )}

          {/* Area fill under chromatogram */}
          {areaPath && <path d={areaPath} fill="url(#lc20AreaGrad)" />}

          {/* Gradient %B overlay curve */}
          {showGradient && gradientPath && (
            <path
              d={gradientPath}
              fill="none"
              stroke="#737882"
              strokeWidth="1.5"
              strokeDasharray="5 4"
              strokeLinecap="round"
            />
          )}

          {/* Primary UV/PDA Absorbance Curve */}
          {signalPath && (
            <path
              d={signalPath}
              fill="none"
              stroke="#1F2329"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Live acquisition cursor */}
          {currentTime !== null && currentTime > 0 && currentTime <= stopTime && (
            <line
              x1={toX(currentTime)}
              y1={padTop}
              x2={toX(currentTime)}
              y2={padTop + plotH}
              stroke="#0F766E"
              strokeWidth="1.5"
              strokeDasharray="4 2"
            />
          )}

          {/* Peak retention time annotations */}
          {showPeakLabels &&
            peaks.map((peak) => {
              const px = toX(peak.retentionTime);
              const py = Math.max(padTop + 12, toY(peak.height) - 8);
              return (
                <g key={peak.name}>
                  <circle cx={px} cy={toY(peak.height)} r="2.6" fill="#1F2329" />
                  <text
                    x={px}
                    y={py}
                    textAnchor="middle"
                    className="fill-[#181A1F] text-[10px] font-mono tabular-nums font-medium"
                  >
                    {peak.retentionTime.toFixed(2)}
                  </text>
                  <text
                    x={px}
                    y={Math.max(padTop - 8, py - 11)}
                    textAnchor="middle"
                    className="fill-[#4B5058] text-[9px] font-sans"
                  >
                    {peak.name.replace('paraben', 'P.')}
                  </text>
                </g>
              );
            })}

          {/* Interactive Crosshair Probe */}
          {hoveredPoint && (
            <g>
              <line
                x1={toX(hoveredPoint.time)}
                y1={padTop}
                x2={toX(hoveredPoint.time)}
                y2={padTop + plotH}
                stroke="#1F2329"
                strokeWidth="1"
                strokeDasharray="3 3"
                opacity="0.65"
              />
              <circle
                cx={toX(hoveredPoint.time)}
                cy={toY(hoveredPoint.signal)}
                r="4"
                fill="#FFFFFF"
                stroke="#1F2329"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};
