export type ScreenId = 'main' | 'realtime' | 'method' | 'batch';

export type MethodTabId =
  | 'acq'
  | 'timeprog'
  | 'pump'
  | 'pda'
  | 'oven'
  | 'frc'
  | 'ctrl'
  | 'sil'
  | 'purge';

export interface TimeProgramRow {
  id: string;
  time: number;
  module: 'Pumps' | 'Controller' | 'Column Oven' | 'PDA' | 'Fraction Collector';
  command: string;
  value: string;
}

export interface MethodParams {
  fileName: string;
  acq: {
    stopTime: number;
    samplingRate: string;
    mode: string;
  };
  timeProgram: TimeProgramRow[];
  pump: {
    mode: 'Isocratic Flow' | 'Binary Gradient';
    totalFlow: number;
    initialPumpB: number;
    maxPressure: number;
    minPressure: number;
    mobilePhase: string;
  };
  pda: {
    startWavelength: number;
    endWavelength: number;
    lamp: string;
    ch1Wavelength: number;
    slitWidth: string;
    cellTemp: number;
  };
  oven: {
    temperature: number;
    maxTemperature: number;
    columnName: string;
  };
  frc: {
    mode: string;
    initialVial: number;
    maxVialVolume: number;
  };
  ctrl: {
    eventRelay1: string;
    powerControl: string;
  };
  sil: {
    rinsingMode: string;
    rinsingVolume: number;
    coolerTemp: number;
    samplingSpeed: number;
    needleStroke: number;
  };
  purge: {
    pumpATime: number;
    pumpBTime: number;
    autosamplerTime: number;
  };
}

export type SampleType = 'Unknown' | 'Standard' | 'Blank' | 'QC';

export type BatchRowStatus = 'pending' | 'running' | 'completed';

export interface BatchRow {
  id: string;
  vial: number;
  sampleName: string;
  sampleType: SampleType;
  methodFile: string;
  dataFile: string;
  injVol: number;
  status: BatchRowStatus;
}

export interface ChromatogramPoint {
  time: number; // minutes
  signal: number; // mAU
  pumpB: number; // %B concentration
}

export interface PeakAnnotation {
  name: string;
  retentionTime: number; // min
  height: number; // mAU
}

export interface InstrumentState {
  pumpOn: boolean;
  ovenOn: boolean;
  lampOn: boolean;
  mode: 'ready' | 'standby' | 'acquiring' | 'purging';
  currentTime: number; // elapsed run time (min)
  activeSampleName: string | null;
  activeSampleType: SampleType | null;
  activeInjVol: number;
  activeVial: number;
  batchRunning: boolean;
  batchPaused: boolean;
  activeBatchRowId: string | null;
  purgeProgress: number; // 0..100
  purgeStage: string;
}
