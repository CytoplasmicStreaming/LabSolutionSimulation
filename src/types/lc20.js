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
 * @property {string} [comment]
 */

/**
 * @typedef {Object} MethodAcqParams
 * @property {number} stopTime
 * @property {boolean} pdaAcqEnabled
 * @property {'hz' | 'msec'} samplingMode
 * @property {number} samplingHz
 * @property {number} samplingMsec
 * @property {number} startTime
 * @property {number} endTime
 * @property {number} timeConstant
 * @property {number} maxAcqTime
 */

/**
 * @typedef {'Binary gradient' | 'Isocratic flow' | 'Low pressure gradient' | 'High pressure gradient'} PumpMode
 */

/**
 * @typedef {Object} MethodPumpParams
 * @property {PumpMode} mode
 * @property {number} totalFlow
 * @property {number} initialPumpB
 * @property {number} pumpBCurve
 * @property {string} pumpAModel
 * @property {string} pumpBModel
 * @property {string} pumpCModel
 * @property {string} pumpDModel
 * @property {number} maxPressure
 * @property {number} minPressure
 * @property {string} mobilePhase
 */

/**
 * @typedef {Object} MethodPdaParams
 * @property {string} model
 * @property {'D2' | 'D2&W' | 'W'} lamp
 * @property {number} startWavelength
 * @property {number} endWavelength
 * @property {boolean} cellTempEnabled
 * @property {number} cellTemp
 * @property {'1.2' | '8.0'} slitWidth
 * @property {boolean} refCorrectionEnabled
 * @property {number} refWavelength
 * @property {number} refBandwidth
 * @property {number} ch1Wavelength
 */

/**
 * @typedef {Object} MethodOvenParams
 * @property {string} model
 * @property {boolean} enabled
 * @property {number} temperature
 * @property {number} maxTemperature
 * @property {'On' | 'Off'} readyCheck
 * @property {string} columnName
 */

/**
 * @typedef {Object} FrcTimeRow
 * @property {string} id
 * @property {number} time
 * @property {string} action
 * @property {string} value
 * @property {string} comment
 */

/**
 * @typedef {Object} MethodFrcParams
 * @property {string} model
 * @property {boolean} enabled
 * @property {string} channel
 * @property {number} width
 * @property {number} slope
 * @property {number} level
 * @property {number} vialVolume
 * @property {number} response
 * @property {string} mode
 * @property {boolean} autoDelayEnabled
 * @property {number} delayVolume
 * @property {number} sigDelayVolume
 * @property {number} pumpFlow
 * @property {string} rackType
 * @property {number} numVialY
 * @property {number} numVialX
 * @property {number} startVial
 * @property {number} endVial
 * @property {number} initialVial
 * @property {number} maxVialVolume
 * @property {FrcTimeRow[]} timeProgram
 */

/**
 * @typedef {Object} MethodCtrlParams
 * @property {string} model
 * @property {boolean} powerOn
 * @property {boolean} event1
 * @property {boolean} event2
 * @property {boolean} event3
 * @property {boolean} event4
 * @property {string} pretreatmentBeginning
 * @property {number} pretreatmentOverlapTime
 * @property {string} [eventRelay1]
 * @property {string} [powerControl]
 */

/**
 * @typedef {Object} MethodSilParams
 * @property {string} model
 * @property {boolean} enabled
 * @property {string} sampleRack
 * @property {number} rinsingVolume
 * @property {number} needleStroke
 * @property {number} controlVialNeedleStroke
 * @property {number} rinsingSpeed
 * @property {number} samplingSpeed
 * @property {number} purgeTime
 * @property {string} rinsingMode
 * @property {number} rinseDipTime
 * @property {boolean} coolerTempEnabled
 * @property {number} coolerTemp
 * @property {string} rinseMethod
 * @property {number} rinseTime
 */

/**
 * @typedef {Object} PurgeStep
 * @property {string} mobilePhase
 * @property {number} time
 */

/**
 * @typedef {Object} MethodPurgeParams
 * @property {PurgeStep[]} steps
 * @property {boolean} autosamplerEnabled
 * @property {number} autosamplerTime
 * @property {boolean} initConcEnabled
 * @property {number} initConcTime
 * @property {number} warmupWaitTime
 * @property {number} warmupTotalFlow
 * @property {boolean} activateAfterPurge
 * @property {number} pumpATime
 * @property {number} pumpBTime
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
