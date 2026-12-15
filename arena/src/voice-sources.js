// Source intervals in seconds, as consecutive in/out pairs. Local ref videos
// except cai-10 and lu-13 (public recordings credited in 新增角色.md).
export const samples={
 'cai-select':[1.30,2.61],'cai-6':[6.182,7.934],'cai-8':[2.987,4.214],
 'cai-10':[0,1.558],
 'cai-12':[8.126,8.712,23.915,26.309],
 'cai-13':[1.288,2.073,55.79,56.965],
 'zhuge-12':[0,4.646],
 'zhuge-13':[131.392,132.672,139.074,140.32],
 'lu-6':[36.43,38.746],'lu-8':[26.826,29.456],'lu-win':[32.976,33.986],
 'lu-13':[0,.876,1.713,3.622],
 'zhuge-select':[147.806,149.45],'zhuge-break':[226.799,227.59],
 // Keep a 235 ms pause between 如此 and 厚颜, after suppressing the song.
 'zhuge-10':[284.441,285.260,285.423,286.161,286.541,288.706]
}
export const voiceSource=key=>samples[key]?'原声剪辑':'合成配音'
