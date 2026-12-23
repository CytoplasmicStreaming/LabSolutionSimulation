/**
 * @typedef {import('../types/lc20.js').BatchRow} BatchRow
 * @typedef {import('../types/lc20.js').ChromatogramPoint} ChromatogramPoint
 * @typedef {import('../types/lc20.js').MethodParams} MethodParams
 * @typedef {import('../types/lc20.js').PeakAnnotation} PeakAnnotation
 * @typedef {import('../types/lc20.js').SampleType} SampleType
 * @typedef {import('../types/lc20.js').TimeProgramRow} TimeProgramRow
 * @typedef {import('../types/lc20.js').PumpMode} PumpMode
 */

/** @type {Array<{ hz: number, msec: number, maxAcqTime: number }>} */
export const SAMPLING_OPTIONS = [
  { hz: 1.5625, msec: 640, maxAcqTime: 2667.68 },
  { hz: 3.125, msec: 320, maxAcqTime: 1333.84 },
  { hz: 6.25, msec: 160, maxAcqTime: 666.92 },
  { hz: 12.5, msec: 80, maxAcqTime: 333.46 },
  { hz: 25, msec: 40, maxAcqTime: 166.73 },
  { hz: 50, msec: 20, maxAcqTime: 83.36 },
  { hz: 100, msec: 10, maxAcqTime: 41.68 },
];

/** @type {number[]} */
export const TIME_CONSTANT_OPTIONS = [0.04, 0.08, 0.16, 0.32, 0.64, 1.28, 2.56, 5.12];

/** @type {MethodParams} */
export const DEFAULT_METHOD = {
  fileName: 'Paraben_Gradient_LC20.lcm',
  acq: {
    stopTime: 20.0,
    pdaAcqEnabled: true,
    samplingMode: 'hz',
    samplingHz: 1.5625,
    samplingMsec: 640,
    startTime: 0.0,
    endTime: 20.0,
    timeConstant: 0.64,
    maxAcqTime: 2667.68,
  },
  timeProgram: [
    { id: 'tp-1', time: 10.0, module: 'Pumps', command: 'Pump B Conc.', value: '60', comment: '' },
    { id: 'tp-2', time: 20.0, module: 'Controller', command: 'Stop', value: '', comment: '' },
  ],
  pump: {
    mode: 'Binary gradient',
    totalFlow: 1.0,
    initialPumpB: 60.0,
    pumpBCurve: 0,
    pumpAModel: 'LC-20AD',
    pumpBModel: 'LC-20AD',
    pumpCModel: '',
    pumpDModel: '',
    maxPressure: 200,
    minPressure: 0,
    mobilePhase: '0.1% H3PO4 / Acetonitrile',
  },
  pda: {
    model: 'SPD-M20A',
    lamp: 'D2',
    startWavelength: 190,
    endWavelength: 350,
    cellTempEnabled: false,
    cellTemp: 40,
    slitWidth: '1.2',
    refCorrectionEnabled: false,
    refWavelength: 350,
    refBandwidth: 20,
    ch1Wavelength: 254,
  },
  oven: {
    model: 'CTO-20AC',
    enabled: true,
    temperature: 30,
    maxTemperature: 90,
    readyCheck: 'On',
    columnName: 'Shim-pack VP-ODS (150 × 4.6 mm)',
  },
  frc: {
    model: 'FRC-10A',
    enabled: false,
    channel: '',
    width: 2,
    slope: 100,
    level: 1000000,
    vialVolume: 0.0,
    response: 1.0,
    mode: 'Volume',
    autoDelayEnabled: true,
    delayVolume: 0,
    sigDelayVolume: 0,
    pumpFlow: 1.0,
    rackType: 'Rack1',
    numVialY: 12,
    numVialX: 12,
    startVial: 0,
    endVial: 143,
    initialVial: 1,
    maxVialVolume: 4.0,
    timeProgram: [
      { id: 'frc-1', time: 0.0, action: '', value: '', comment: '' },
      { id: 'frc-2', time: 0.0, action: '', value: '', comment: '' },
      { id: 'frc-3', time: 0.0, action: '', value: '', comment: '' },
      { id: 'frc-4', time: 0.0, action: '', value: '', comment: '' },
      { id: 'frc-5', time: 0.0, action: '', value: '', comment: '' },
      { id: 'frc-6', time: 0.0, action: '', value: '', comment: '' },
    ],
  },
  ctrl: {
    model: 'CBM-20A',
    powerOn: true,
    event1: false,
    event2: false,
    event3: false,
    event4: false,
    pretreatmentBeginning: 'Off',
    pretreatmentOverlapTime: 0.0,
    eventRelay1: 'Start Signal (PDA Sync)',
    powerControl: 'Keep Modules Active',
  },
  sil: {
    model: 'SIL-20A',
    enabled: true,
    sampleRack: 'Rack 1.5 mL 105 vials',
    rinsingVolume: 500,
    needleStroke: 52,
    controlVialNeedleStroke: 52,
    rinsingSpeed: 35,
    samplingSpeed: 15,
    purgeTime: 25.0,
    rinsingMode: 'Before and after aspiration',
    rinseDipTime: 0,
    coolerTempEnabled: false,
    coolerTemp: 15,
    rinseMethod: 'Rinse port only',
    rinseTime: 2,
  },
  purge: {
    steps: [
      { mobilePhase: 'None', time: 5 },
      { mobilePhase: 'None', time: 5 },
      { mobilePhase: 'None', time: 5 },
      { mobilePhase: 'None', time: 5 },
    ],
    autosamplerEnabled: false,
    autosamplerTime: 25.0,
    initConcEnabled: false,
    initConcTime: 5,
    warmupWaitTime: 0,
    warmupTotalFlow: 0.0,
    activateAfterPurge: true,
    pumpATime: 3.0,
    pumpBTime: 3.0,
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
 * Merge persisted method data with current defaults to stay backward-compatible.
 * @param {any} raw
 * @returns {MethodParams}
 */
export function normalizeMethod(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_METHOD;
  const rawPumpMode = String(raw.pump?.mode ?? DEFAULT_METHOD.pump.mode);
  /** @type {PumpMode} */
  const mode = rawPumpMode.toLowerCase().includes('isocratic')
    ? 'Isocratic flow'
    : rawPumpMode.toLowerCase().includes('low')
    ? 'Low pressure gradient'
    : rawPumpMode.toLowerCase().includes('high')
    ? 'High pressure gradient'
    : 'Binary gradient';

  const rawMaxP = Number(raw.pump?.maxPressure);
  const rawMinP = Number(raw.pump?.minPressure);
  // Migrate legacy MPa values (<= 45) to bar
  const maxPressure = Number.isFinite(rawMaxP)
    ? rawMaxP > 0 && rawMaxP <= 45
      ? Math.round(rawMaxP * 10)
      : rawMaxP
    : DEFAULT_METHOD.pump.maxPressure;
  const minPressure = Number.isFinite(rawMinP)
    ? rawMinP > 0 && rawMinP <= 45 && rawMaxP <= 45
      ? Math.round(rawMinP * 10)
      : rawMinP
    : DEFAULT_METHOD.pump.minPressure;

  const rawLamp = String(raw.pda?.lamp ?? DEFAULT_METHOD.pda.lamp);
  /** @type {'D2' | 'D2&W' | 'W'} */
  const lamp = rawLamp.includes('W') && rawLamp.includes('D2')
    ? 'D2&W'
    : rawLamp === 'W'
    ? 'W'
    : 'D2';

  const rawSlit = String(raw.pda?.slitWidth ?? DEFAULT_METHOD.pda.slitWidth);
  /** @type {'1.2' | '8.0'} */
  const slitWidth = rawSlit.startsWith('8') ? '8.0' : '1.2';

  const stopTime = Number(raw.acq?.stopTime) || DEFAULT_METHOD.acq.stopTime;

  return {
    ...DEFAULT_METHOD,
    ...raw,
    acq: {
      ...DEFAULT_METHOD.acq,
      ...(raw.acq ?? {}),
      stopTime,
      endTime: Number(raw.acq?.endTime) || stopTime,
      samplingMode: raw.acq?.samplingMode === 'msec' ? 'msec' : 'hz',
      pdaAcqEnabled:
        typeof raw.acq?.pdaAcqEnabled === 'boolean'
          ? raw.acq.pdaAcqEnabled
          : DEFAULT_METHOD.acq.pdaAcqEnabled,
    },
    pump: {
      ...DEFAULT_METHOD.pump,
      ...(raw.pump ?? {}),
      mode,
      maxPressure,
      minPressure,
      pumpBCurve: Number.isFinite(Number(raw.pump?.pumpBCurve))
        ? Number(raw.pump.pumpBCurve)
        : DEFAULT_METHOD.pump.pumpBCurve,
    },
    pda: {
      ...DEFAULT_METHOD.pda,
      ...(raw.pda ?? {}),
      lamp,
      slitWidth,
      cellTempEnabled:
        typeof raw.pda?.cellTempEnabled === 'boolean'
          ? raw.pda.cellTempEnabled
          : DEFAULT_METHOD.pda.cellTempEnabled,
      refCorrectionEnabled:
        typeof raw.pda?.refCorrectionEnabled === 'boolean'
          ? raw.pda.refCorrectionEnabled
          : DEFAULT_METHOD.pda.refCorrectionEnabled,
    },
    oven: {
      ...DEFAULT_METHOD.oven,
      ...(raw.oven ?? {}),
      enabled:
        typeof raw.oven?.enabled === 'boolean'
          ? raw.oven.enabled
          : DEFAULT_METHOD.oven.enabled,
      readyCheck: raw.oven?.readyCheck === 'Off' ? 'Off' : 'On',
    },
    frc: {
      ...DEFAULT_METHOD.frc,
      ...(raw.frc ?? {}),
      enabled:
        typeof raw.frc?.enabled === 'boolean'
          ? raw.frc.enabled
          : DEFAULT_METHOD.frc.enabled,
      autoDelayEnabled:
        typeof raw.frc?.autoDelayEnabled === 'boolean'
          ? raw.frc.autoDelayEnabled
          : DEFAULT_METHOD.frc.autoDelayEnabled,
      mode: (() => {
        const m = String(raw.frc?.mode ?? DEFAULT_METHOD.frc.mode);
        if (m.toLowerCase().includes('disabled')) return 'Disabled';
        if (m.toLowerCase().includes('slope')) return 'Slope + Level';
        if (m.toLowerCase().includes('time')) return 'Time';
        if (m.toLowerCase().includes('manual')) return 'Manual';
        return 'Volume';
      })(),
      timeProgram: Array.isArray(raw.frc?.timeProgram)
        ? raw.frc.timeProgram.map((/** @type {any} */ r, /** @type {number} */ i) => ({
            id: String(r?.id ?? `frc-${i + 1}`),
            time: Number(r?.time) || 0,
            action: String(r?.action ?? ''),
            value: String(r?.value ?? ''),
            comment: String(r?.comment ?? ''),
          }))
        : DEFAULT_METHOD.frc.timeProgram,
    },
    ctrl: {
      ...DEFAULT_METHOD.ctrl,
      ...(raw.ctrl ?? {}),
      powerOn:
        typeof raw.ctrl?.powerOn === 'boolean'
          ? raw.ctrl.powerOn
          : DEFAULT_METHOD.ctrl.powerOn,
      event1: typeof raw.ctrl?.event1 === 'boolean' ? raw.ctrl.event1 : false,
      event2: typeof raw.ctrl?.event2 === 'boolean' ? raw.ctrl.event2 : false,
      event3: typeof raw.ctrl?.event3 === 'boolean' ? raw.ctrl.event3 : false,
      event4: typeof raw.ctrl?.event4 === 'boolean' ? raw.ctrl.event4 : false,
    },
    sil: {
      ...DEFAULT_METHOD.sil,
      ...(raw.sil ?? {}),
      enabled:
        typeof raw.sil?.enabled === 'boolean'
          ? raw.sil.enabled
          : DEFAULT_METHOD.sil.enabled,
      coolerTempEnabled:
        typeof raw.sil?.coolerTempEnabled === 'boolean'
          ? raw.sil.coolerTempEnabled
          : DEFAULT_METHOD.sil.coolerTempEnabled,
      rinsingMode: (() => {
        const m = String(raw.sil?.rinsingMode ?? DEFAULT_METHOD.sil.rinsingMode);
        const low = m.toLowerCase();
        if (low.includes('before') && low.includes('after')) return 'Before and after aspiration';
        if (low.includes('before')) return 'Before aspiration';
        if (low.includes('after')) return 'After aspiration';
        if (low.includes('none') || low.includes('no rinse')) return 'No rinse';
        return DEFAULT_METHOD.sil.rinsingMode;
      })(),
    },
    purge: {
      ...DEFAULT_METHOD.purge,
      ...(raw.purge ?? {}),
      steps:
        Array.isArray(raw.purge?.steps) && raw.purge.steps.length === 4
          ? raw.purge.steps.map((/** @type {any} */ s) => ({
              mobilePhase: String(s?.mobilePhase ?? 'None'),
              time: Number(s?.time) || 0,
            }))
          : DEFAULT_METHOD.purge.steps,
      autosamplerEnabled:
        typeof raw.purge?.autosamplerEnabled === 'boolean'
          ? raw.purge.autosamplerEnabled
          : DEFAULT_METHOD.purge.autosamplerEnabled,
      initConcEnabled:
        typeof raw.purge?.initConcEnabled === 'boolean'
          ? raw.purge.initConcEnabled
          : DEFAULT_METHOD.purge.initConcEnabled,
      activateAfterPurge:
        typeof raw.purge?.activateAfterPurge === 'boolean'
          ? raw.purge.activateAfterPurge
          : DEFAULT_METHOD.purge.activateAfterPurge,
    },
    timeProgram: Array.isArray(raw.timeProgram)
      ? raw.timeProgram.map((/** @type {any} */ r, /** @type {number} */ i) => ({
          id: String(r?.id ?? `tp-${i + 1}`),
          time: Number(r?.time) || 0,
          module: r?.module ?? 'Pumps',
          command: String(r?.command ?? ''),
          value: String(r?.value ?? ''),
          comment: String(r?.comment ?? ''),
        }))
      : DEFAULT_METHOD.timeProgram,
  };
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
  if (mode.toLowerCase().includes('isocratic')) {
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
 * Compute simulated system backpressure in bar.
 * @param {MethodParams} method
 * @param {boolean} pumpOn
 * @param {number} pumpB
 * @returns {number}
 */
export function computeSimulatedPressure(method, pumpOn, pumpB) {
  if (!pumpOn || method.pump.totalFlow <= 0) return 0;
  // Realistic acetonitrile/water viscosity curve peaks around ~30-40% B
  const viscosityFactor = 1.0 + 0.14 * Math.sin((Math.min(100, pumpB) / 100) * Math.PI);
  // Higher column temperature lowers viscosity & backpressure
  const tempFactor = 1.0 - (method.oven.temperature - 40.0) * 0.009;
  const raw = 121 * method.pump.totalFlow * viscosityFactor * Math.max(0.65, tempFactor);
  return Math.max(2, Math.min(method.pump.maxPressure + 20, Math.round(raw)));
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
  if (method.acq.pdaAcqEnabled && method.acq.endTime <= method.acq.startTime) {
    warnings.push('PDA End Time은 Start Time보다 커야 합니다.');
  }
  if (method.pump.totalFlow <= 0 || method.pump.totalFlow > 5) {
    warnings.push('Total Flow는 0.01–5.00 mL/min 범위로 설정하세요.');
  }
  if (method.pump.maxPressure <= method.pump.minPressure) {
    warnings.push('Pressure Limit Maximum은 Minimum보다 커야 합니다.');
  }
  if (method.pda.endWavelength <= method.pda.startWavelength) {
    warnings.push('PDA End Wavelength는 Start Wavelength보다 커야 합니다.');
  }
  if (
    method.pda.ch1Wavelength < method.pda.startWavelength ||
    method.pda.ch1Wavelength > method.pda.endWavelength
  ) {
    warnings.push('Analog Output Ch1 파장이 스캔 파장 범위를 벗어났습니다.');
  }
  if (method.oven.temperature > method.oven.maxTemperature) {
    warnings.push('Oven Temperature가 Max Temperature 제한을 초과했습니다.');
  }
  return warnings;
}
