/**
 * @typedef {import('../types/lc20.js').BatchRow} BatchRow
 * @typedef {import('../types/lc20.js').ChromatogramPoint} ChromatogramPoint
 * @typedef {import('../types/lc20.js').MethodParams} MethodParams
 * @typedef {import('../types/lc20.js').PeakAnnotation} PeakAnnotation
 * @typedef {import('../types/lc20.js').SampleType} SampleType
 * @typedef {import('../types/lc20.js').TimeProgramRow} TimeProgramRow
 * @typedef {import('../types/lc20.js').PumpMode} PumpMode
 */

/** @type {MethodParams} */
export const DEFAULT_METHOD = {
  fileName: 'Paraben_Gradient_LC20.lcm',
  acq: {
    stopTime: 15.0,
    samplingRate: '6.25 Hz (160 ms)',
    mode: 'Standard (Single Run)',
  },
  timeProgram: [
    { id: 'tp-1', time: 0.01, module: 'Pumps', command: 'Pump B Conc.', value: '15.0 %' },
    { id: 'tp-2', time: 8.0, module: 'Pumps', command: 'Pump B Conc.', value: '85.0 %' },
    { id: 'tp-3', time: 10.0, module: 'Pumps', command: 'Pump B Conc.', value: '85.0 %' },
    { id: 'tp-4', time: 10.01, module: 'Pumps', command: 'Pump B Conc.', value: '15.0 %' },
    { id: 'tp-5', time: 15.0, module: 'Controller', command: 'Stop', value: '—' },
  ],
  pump: {
    mode: 'Binary Gradient',
    totalFlow: 1.0,
    initialPumpB: 15.0,
    maxPressure: 35.0,
    minPressure: 0.0,
    mobilePhase: '0.1% H3PO4 / Acetonitrile',
  },
  pda: {
    startWavelength: 190,
    endWavelength: 400,
    lamp: 'D2 (Deuterium)',
    ch1Wavelength: 254,
    slitWidth: '1.2 nm',
    cellTemp: 40,
  },
  oven: {
    temperature: 40.0,
    maxTemperature: 85.0,
    columnName: 'Shim-pack VP-ODS (150 × 4.6 mm)',
  },
  frc: {
    mode: 'Disabled (Analytical Only)',
    initialVial: 1,
    maxVialVolume: 4.0,
  },
  ctrl: {
    eventRelay1: 'Start Signal (PDA Sync)',
    powerControl: 'Keep Modules Active',
  },
  sil: {
    rinsingMode: 'Before and After Aspiration',
    rinsingVolume: 500,
    coolerTemp: 15.0,
    samplingSpeed: 15.0,
    needleStroke: 52,
  },
  purge: {
    pumpATime: 3.0,
    pumpBTime: 3.0,
    autosamplerTime: 5.0,
  },
};

/** @type {BatchRow[]} */
export const DEFAULT_BATCH_ROWS = [
  {
    id: 'row-1',
    vial: 1,
    sampleName: 'Blank_MeOH',
    sampleType: 'Blank',
    methodFile: 'Paraben_Gradient_LC20.lcm',
    dataFile: 'Blank_001.lcd',
    injVol: 10.0,
    status: 'pending',
  },
  {
    id: 'row-2',
    vial: 2,
    sampleName: 'STD_Paraben_10ppm',
    sampleType: 'Standard',
    methodFile: 'Paraben_Gradient_LC20.lcm',
    dataFile: 'STD_10ppm_002.lcd',
    injVol: 10.0,
    status: 'pending',
  },
  {
    id: 'row-3',
    vial: 3,
    sampleName: 'Sample_LotA_01',
    sampleType: 'Unknown',
    methodFile: 'Paraben_Gradient_LC20.lcm',
    dataFile: 'LotA_003.lcd',
    injVol: 10.0,
    status: 'pending',
  },
  {
    id: 'row-4',
    vial: 4,
    sampleName: 'Sample_LotA_02',
    sampleType: 'Unknown',
    methodFile: 'Paraben_Gradient_LC20.lcm',
    dataFile: 'LotA_004.lcd',
    injVol: 10.0,
    status: 'pending',
  },
];

/**
 * Parse a percentage value from a time program string.
 * @param {string} raw
 * @returns {number | null}
 */
function parseNumericPercent(raw) {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : null;
}

/**
 * Build the gradient concentration profile (%B vs time).
 * @param {TimeProgramRow[]} timeProgram
 * @param {number} initialPumpB
 * @param {PumpMode} mode
 * @param {number} stopTime
 * @returns {Array<{ time: number, pumpB: number }>}
 */
export function getGradientProfile(timeProgram, initialPumpB, mode, stopTime) {
  if (mode === 'Isocratic Flow') {
    return [
      { time: 0, pumpB: initialPumpB },
      { time: stopTime, pumpB: initialPumpB },
    ];
  }

  const pumpEvents = timeProgram
    .filter((row) => row.module === 'Pumps' && row.command.toLowerCase().includes('conc'))
    .map((row) => ({
      time: Math.max(0, row.time),
      pumpB: parseNumericPercent(row.value) ?? initialPumpB,
    }))
    .sort((a, b) => a.time - b.time);

  if (pumpEvents.length === 0) {
    return [
      { time: 0, pumpB: initialPumpB },
      { time: stopTime, pumpB: initialPumpB },
    ];
  }

  /** @type {Array<{ time: number, pumpB: number }>} */
  const points = [];
  if (pumpEvents[0].time > 0) {
    points.push({ time: 0, pumpB: initialPumpB });
  }
  points.push(...pumpEvents);

  const last = points[points.length - 1];
  if (last.time < stopTime) {
    points.push({ time: stopTime, pumpB: last.pumpB });
  }
  return points;
}

/**
 * Interpolate Pump B% concentration at a given run time.
 * @param {Array<{ time: number, pumpB: number }>} profile
 * @param {number} t
 * @returns {number}
 */
export function samplePumpBAtTime(profile, t) {
  if (profile.length === 0) return 15;
  if (t <= profile[0].time) return profile[0].pumpB;
  for (let i = 1; i < profile.length; i++) {
    const prev = profile[i - 1];
    const curr = profile[i];
    if (t <= curr.time) {
      const span = curr.time - prev.time;
      if (span <= 0.0001) return curr.pumpB;
      const ratio = (t - prev.time) / span;
      return prev.pumpB + (curr.pumpB - prev.pumpB) * ratio;
    }
  }
  return profile[profile.length - 1].pumpB;
}

/**
 * Compute simulated system backpressure in MPa.
 * @param {MethodParams} method
 * @param {boolean} pumpOn
 * @param {number} pumpB
 * @returns {number}
 */
export function computeSimulatedPressure(method, pumpOn, pumpB) {
  if (!pumpOn || method.pump.totalFlow <= 0) return 0.0;
  // Realistic acetonitrile/water viscosity curve peaks around ~30-40% B
  const viscosityFactor = 1.0 + 0.14 * Math.sin((Math.min(100, pumpB) / 100) * Math.PI);
  // Higher column temperature lowers viscosity & backpressure
  const tempFactor = 1.0 - (method.oven.temperature - 40.0) * 0.009;
  const raw = 12.1 * method.pump.totalFlow * viscosityFactor * Math.max(0.65, tempFactor);
  return Math.max(0.2, Math.min(method.pump.maxPressure + 2, Number(raw.toFixed(1))));
}

/**
 * Generate deterministic baseline noise.
 * @param {number} t
 * @param {number} seed
 * @returns {number}
 */
function deterministicNoise(t, seed) {
  return (
    Math.sin(t * 23.7 + seed * 3.1) * 0.25 +
    Math.cos(t * 51.3 + seed * 1.7) * 0.14
  );
}

/**
 * Simulate an HPLC chromatogram responsive to flow rate, oven temp, wavelength, and injection volume.
 * @param {MethodParams} method
 * @param {SampleType} [sampleType='Standard']
 * @param {number} [injVol=10.0]
 * @param {number} [sampleSeed=1]
 * @param {number} [maxTime]
 * @returns {{ points: ChromatogramPoint[], peaks: PeakAnnotation[] }}
 */
export function generateChromatogram(
  method,
  sampleType = 'Standard',
  injVol = 10.0,
  sampleSeed = 1,
  maxTime
) {
  const stopTime = Math.max(2, method.acq.stopTime || 15);
  const limitTime = maxTime !== undefined ? Math.min(stopTime, maxTime) : stopTime;
  const profile = getGradientProfile(
    method.timeProgram,
    method.pump.initialPumpB,
    method.pump.mode,
    stopTime
  );

  // Flow & temperature shift retention time physically
  const flowScale = 1.0 / Math.max(0.25, method.pump.totalFlow);
  const tempScale = 1.0 - (method.oven.temperature - 40.0) * 0.005;
  const rtFactor = Math.max(0.45, Math.min(2.2, flowScale * tempScale));

  // PDA wavelength response around paraben UV max (~254 nm)
  const wlDelta = Math.abs(method.pda.ch1Wavelength - 254);
  const wlFactor = Math.max(0.18, Math.exp(-(wlDelta * wlDelta) / (2 * 38 * 38)));

  // Injection volume scales peak height linearly around 10 µL reference
  const volFactor = Math.max(0.1, injVol / 10.0);

  /** @type {Array<{ name: string, rt: number, height: number, sigma: number }>} */
  const basePeaks = [];

  if (sampleType === 'Blank') {
    basePeaks.push({ name: 'Solvent Front', rt: 1.42 * rtFactor, height: 8, sigma: 0.11 });
  } else {
    const concScale =
      sampleType === 'Standard'
        ? 1.0
        : sampleType === 'QC'
        ? 0.88
        : 0.65 + (sampleSeed % 4) * 0.14;

    basePeaks.push(
      { name: 'Methylparaben', rt: 2.85 * rtFactor, height: 74 * concScale, sigma: 0.14 },
      { name: 'Ethylparaben', rt: 4.92 * rtFactor, height: 102 * concScale, sigma: 0.16 },
      { name: 'Propylparaben', rt: 7.45 * rtFactor, height: 61 * concScale, sigma: 0.18 },
      { name: 'Butylparaben', rt: 9.18 * rtFactor, height: 42 * concScale, sigma: 0.19 }
    );
  }

  const scaledPeaks = basePeaks
    .map((p) => ({
      name: p.name,
      rt: Number(p.rt.toFixed(2)),
      height: Number((p.height * wlFactor * volFactor).toFixed(1)),
      sigma: p.sigma * Math.sqrt(rtFactor),
    }))
    .filter((p) => p.rt <= stopTime + 0.3);

  const steps = Math.max(60, Math.min(360, Math.round((limitTime / stopTime) * 260)));
  /** @type {ChromatogramPoint[]} */
  const points = [];

  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : (i / steps) * limitTime;
    const pumpB = samplePumpBAtTime(profile, t);
    // Subtle gradient baseline rise proportional to %B + deterministic noise
    let signal = 1.8 + (pumpB - method.pump.initialPumpB) * 0.045 + deterministicNoise(t, sampleSeed);

    for (const p of scaledPeaks) {
      const dist = t - p.rt;
      signal += p.height * Math.exp(-(dist * dist) / (2 * p.sigma * p.sigma));
    }

    points.push({
      time: Number(t.toFixed(2)),
      signal: Number(Math.max(0, signal).toFixed(2)),
      pumpB: Number(pumpB.toFixed(1)),
    });
  }

  /** @type {PeakAnnotation[]} */
  const annotations = scaledPeaks
    .filter((p) => p.rt <= limitTime && p.height >= 10)
    .map((p) => ({
      name: p.name,
      retentionTime: p.rt,
      height: p.height,
    }));

  return { points, peaks: annotations };
}

/**
 * Generate the baseline preview chromatogram for the Realtime Analysis view.
 * @param {MethodParams} method
 * @returns {{ points: ChromatogramPoint[], peaks: PeakAnnotation[] }}
 */
export function generatePreviewBaseline(method) {
  return generateChromatogram(method, 'Standard', 9.0, 2);
}

/**
 * Validate method parameters and return localized warning messages.
 * @param {MethodParams} method
 * @returns {string[]}
 */
export function validateMethod(method) {
  /** @type {string[]} */
  const warnings = [];
  if (method.acq.stopTime <= 0) warnings.push('LC Stop Time은 0보다 커야 합니다.');
  if (method.pump.totalFlow <= 0 || method.pump.totalFlow > 5) {
    warnings.push('Total Flow는 0.01–5.00 mL/min 범위로 설정하세요.');
  }
  if (method.pump.maxPressure <= method.pump.minPressure) {
    warnings.push('Max Pressure는 Min Pressure보다 커야 합니다.');
  }
  if (method.pda.endWavelength <= method.pda.startWavelength) {
    warnings.push('PDA End Wavelength는 Start Wavelength보다 커야 합니다.');
  }
  if (
    method.pda.ch1Wavelength < method.pda.startWavelength ||
    method.pda.ch1Wavelength > method.pda.endWavelength
  ) {
    warnings.push('Ch1 Monitor Wavelength가 스캔 파장 범위를 벗어났습니다.');
  }
  if (method.oven.temperature > method.oven.maxTemperature) {
    warnings.push('Oven Temperature가 Max Temperature 제한을 초과했습니다.');
  }
  return warnings;
}
