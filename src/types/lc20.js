/**
 * @typedef {'main' | 'realtime' | 'method' | 'batch'} ScreenId
 */

/**
 * @typedef {'acq' | 'timeprog' | 'pump' | 'pda' | 'oven' | 'frc' | 'ctrl' | 'sil' | 'purge'} MethodTabId
 */

/**
 * @typedef {'Pumps' | 'Controller' | 'Column Oven' | 'PDA' | 'Fraction Collector'} TimeProgramModule
 */

/**
 * @typedef {Object} TimeProgramRow
 * @property {string} id
 * @property {number} time
 * @property {TimeProgramModule} module
 * @property {string} command
 * @property {string} value
 */

/**
 * @typedef {Object} MethodAcqParams
 * @property {number} stopTime
 * @property {string} samplingRate
 * @property {string} mode
 */

/**
 * @typedef {'Isocratic Flow' | 'Binary Gradient'} PumpMode
 */

/**
 * @typedef {Object} MethodPumpParams
 * @property {PumpMode} mode
 * @property {number} totalFlow
 * @property {number} initialPumpB
 * @property {number} maxPressure
 * @property {number} minPressure
 * @property {string} mobilePhase
 */

/**
 * @typedef {Object} MethodPdaParams
 * @property {number} startWavelength
 * @property {number} endWavelength
 * @property {string} lamp
 * @property {number} ch1Wavelength
 * @property {string} slitWidth
 * @property {number} cellTemp
 */

/**
 * @typedef {Object} MethodOvenParams
 * @property {number} temperature
 * @property {number} maxTemperature
 * @property {string} columnName
 */

/**
 * @typedef {Object} MethodFrcParams
 * @property {string} mode
 * @property {number} initialVial
 * @property {number} maxVialVolume
 */

/**
 * @typedef {Object} MethodCtrlParams
 * @property {string} eventRelay1
 * @property {string} powerControl
 */

/**
 * @typedef {Object} MethodSilParams
 * @property {string} rinsingMode
 * @property {number} rinsingVolume
 * @property {number} coolerTemp
 * @property {number} samplingSpeed
 * @property {number} needleStroke
 */

/**
 * @typedef {Object} MethodPurgeParams
 * @property {number} pumpATime
 * @property {number} pumpBTime
 * @property {number} autosamplerTime
 */

/**
 * @typedef {Object} MethodParams
 * @property {string} fileName
 * @property {MethodAcqParams} acq
 * @property {TimeProgramRow[]} timeProgram
 * @property {MethodPumpParams} pump
 * @property {MethodPdaParams} pda
 * @property {MethodOvenParams} oven
 * @property {MethodFrcParams} frc
 * @property {MethodCtrlParams} ctrl
 * @property {MethodSilParams} sil
 * @property {MethodPurgeParams} purge
 */

/**
 * @typedef {'Unknown' | 'Standard' | 'Blank' | 'QC'} SampleType
 */

/**
 * @typedef {'pending' | 'running' | 'completed'} BatchRowStatus
 */

/**
 * @typedef {Object} BatchRow
 * @property {string} id
 * @property {number} vial
 * @property {string} sampleName
 * @property {SampleType} sampleType
 * @property {string} methodFile
 * @property {string} dataFile
 * @property {number} injVol
 * @property {BatchRowStatus} status
 */

/**
 * @typedef {Object} ChromatogramPoint
 * @property {number} time
 * @property {number} signal
 * @property {number} pumpB
 */

/**
 * @typedef {Object} PeakAnnotation
 * @property {string} name
 * @property {number} retentionTime
 * @property {number} height
 */

/**
 * @typedef {'ready' | 'standby' | 'acquiring' | 'purging'} InstrumentMode
 */

/**
 * @typedef {'neutral' | 'success' | 'warning' | 'error'} StatusTone
 */

/**
 * @typedef {Object} InstrumentState
 * @property {boolean} pumpOn
 * @property {boolean} ovenOn
 * @property {boolean} lampOn
 * @property {InstrumentMode} mode
 * @property {number} currentTime
 * @property {string | null} activeSampleName
 * @property {SampleType | null} activeSampleType
 * @property {number} activeInjVol
 * @property {number} activeVial
 * @property {boolean} batchRunning
 * @property {boolean} batchPaused
 * @property {string | null} activeBatchRowId
 * @property {number} purgeProgress
 * @property {string} purgeStage
 */

export {};
