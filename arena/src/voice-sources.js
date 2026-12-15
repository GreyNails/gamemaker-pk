// Trim points in seconds in the three local reference videos. Keys are shared
// by the player, the audition room and the exported voice sheet.
export const samples={
 'cai-select':[1.30,2.61],'cai-6':[6.182,7.934],'cai-8':[2.987,4.214],
 'lu-6':[36.43,38.746],'lu-8':[26.826,29.456],'lu-win':[32.976,33.986],
 'zhuge-select':[147.806,149.45],'zhuge-10':[149.88,152.01],'zhuge-break':[226.799,227.59]
}
export const voiceSource=key=>samples[key]?'原声剪辑':'合成配音'
