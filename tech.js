/* ===== Technician settings screen (offline build) =====
   v97: clean layout -- collapsible sections with a status chip each, compact live tiles, current limits with
   capacity-scaled safe limits and suggested ranges, one edit sheet (with the from/to change and why it matters) and a
   tidy result sheet instead of a raw alert. The write path itself (edWrite, shared with the dashboard) is unchanged. */
var TK_VERSION = 'v104';
const TK_SEC = [
  ['Cell voltage', [
    ['Cell over-voltage', [0x8B, 0x8C, 0x1C3, 0x132]], ['Cell under-voltage', [0x8D, 0x8E, 0x1C6, 0x136]]]],
  ['Pack voltage', [
    ['Pack over-voltage', [0x8F, 0x90, 0x1C9, 0x13A]], ['Pack under-voltage', [0x91, 0x92, 0x1CC, 0x13E]]]],
  // v97: moved up from the bottom of the page -- these now write reliably (v96) and are among the most-used settings.
  ['Current limits', [
    ['Charge over-current', [0x140, 0x141, 0x143]], ['Discharge over-current', [0x145, 0x146, 0x148]]]],
  ['Temperature', [
    ['Charge high temperature', [0x97, 0x98, 0x1CF, 0x14C]], ['Charge low temperature', [0x99, 0x9A, 0x1D2, 0x150]],
    ['Discharge high temperature', [0x9B, 0x9C, 0x1D5, 0x154]], ['Discharge low temperature', [0x9D, 0x9E, 0x1D8, 0x158]]]],
  ['Cell and temperature balance', [
    ['Cell voltage difference', [0x9F, 0xA0, 0x1DB, 0x15C]], ['Temperature difference', [0xA1, 0xA2, 0x1DE, 0x160]]]],
  ['Charge level', [['Low charge level', [0x162, 0x163, 0x1E1, 0x164]]]],
  ['Balancing', [
    ['Balancing', [0x119]], ['Start voltage', [0x11A]], ['Start difference', [0x11B]],
    ['Balance current', [0x11C]], ['Cut-off voltage', [0x1FB]]]],
  ['SOC calibration', [
    ['0% voltage', [0x227]], ['0% delay', [0x228]], ['100% voltage', [0x229]], ['100% delay', [0x22A]]]],
  // v101: protection trip delays -- how long a fault must last before the BMS acts. Too short = nuisance cut-offs on
  // inverter surges; too long = the protection reacts too late.
  ['Protection delays', [
    ['Cell over-voltage', [0x133, 0x1C5], ['Level 2 delay', 'Level 3 delay']], ['Cell under-voltage', [0x137, 0x1C8], ['Level 2 delay', 'Level 3 delay']],
    ['Pack over-voltage', [0x13B, 0x1CB], ['Level 2 delay', 'Level 3 delay']], ['Pack under-voltage', [0x13F, 0x1CE], ['Level 2 delay', 'Level 3 delay']],
    ['Charge over-current', [0x142, 0x144], ['Level 2 delay', 'Level 3 delay']], ['Discharge over-current', [0x147, 0x149], ['Level 2 delay', 'Level 3 delay']],
    ['Charge high temperature', [0x14D, 0x1D1], ['Level 2 delay', 'Level 3 delay']], ['Charge low temperature', [0x151, 0x1D4], ['Level 2 delay', 'Level 3 delay']],
    ['Discharge high temperature', [0x155, 0x1D7], ['Level 2 delay', 'Level 3 delay']], ['Discharge low temperature', [0x159, 0x1DA], ['Level 2 delay', 'Level 3 delay']],
    ['Cell voltage difference', [0x15D, 0x1DD], ['Level 2 delay', 'Level 3 delay']], ['Temperature difference', [0x161, 0x1E0], ['Level 2 delay', 'Level 3 delay']],
    ['Low charge level', [0x165, 0x1E3], ['Level 2 delay', 'Level 3 delay']]]],
  ['Current sampling', [['Sampling resistor', [0x11E]]]],
  ['Battery state (use with care)', [['Manual SOC override', [0x116]]]]
];
const TK_LBL = ['Level 1 · Warning', 'Level 2 · Protection', 'Level 3 · Hard limit', 'Comes back at'];
const TK_LBL_SOC = ['Alarm 1', 'Alarm 2', 'Level 3 · Hard limit', 'Comes back at'];
// Suggested ranges, per cell, in the units shown on screen (v91 longevity-tuned cell over-voltage bands kept as-is).
// Pack-level entries are worked out live from the connected battery's own cell count (PACK_FROM_CELL / tkPref).
const TK_PREF = {
  0x8B: [3500, 3550], 0x8C: [3550, 3600], 0x1C3: [3600, 3650], 0x132: [3350, 3420],
  0x8D: [2900, 3000], 0x8E: [2700, 2850], 0x1C6: [2500, 2700], 0x136: [3000, 3100],
  // v99 temperatures re-based on LiFePO4 cell datasheets (EVE LF105/LF280K class): charge 0-55 °C (1C only up to
  // 45 °C), discharge -20-55/60 °C, and on ageing studies showing capacity fade climbing steeply above ~40 °C.
  // Charging: alarm from 40 °C, cut at 45-50 °C, hard limit at the 55 °C datasheet maximum; never charge below 0 °C.
  0x97: [40, 45], 0x98: [45, 50], 0x1CF: [50, 55], 0x14C: [35, 40],
  0x99: [5, 10], 0x9A: [2, 5], 0x1D2: [0, 2], 0x150: [10, 15],
  0x9B: [45, 50], 0x9C: [50, 55], 0x1D5: [55, 58], 0x154: [40, 45],
  0x9D: [-10, -5], 0x9E: [-18, -15], 0x1D8: [-20, -18], 0x158: [-5, 0],
  0x9F: [150, 300], 0xA0: [400, 600], 0x1DB: [600, 1000], 0x15C: [80, 150],
  0xA1: [8, 12], 0xA2: [15, 20], 0x1DE: [20, 30], 0x160: [5, 8],
  // Cell makers' recommended SOC window is 10-90%: alarm at 20-25%, protection at the 10% edge, hard stop at 5-10%.
  0x162: [20, 25], 0x163: [10, 15], 0x1E1: [5, 10], 0x164: [25, 30],
  // v101 delays (ms): voltage L2 1-2 s (over) / 2-4 s (under, rides through load sag), L3 faster; current L2 tolerates
  // inverter start-up surges, L3 short; temperature changes slowly so a few seconds avoids sensor noise.
  0x133: [1000, 2000], 0x1C5: [500, 1000], 0x137: [2000, 4000], 0x1C8: [1000, 2000],
  0x13B: [1000, 2000], 0x1CB: [500, 1000], 0x13F: [2000, 4000], 0x1CE: [1000, 2000],
  0x142: [1000, 3000], 0x144: [200, 1000], 0x147: [2000, 5000], 0x149: [500, 1000],
  0x14D: [2000, 5000], 0x1D1: [1000, 3000], 0x151: [2000, 5000], 0x1D4: [1000, 3000],
  0x155: [2000, 5000], 0x1D7: [1000, 3000], 0x159: [2000, 5000], 0x1DA: [1000, 3000],
  0x15D: [5000, 10000], 0x1DD: [3000, 5000], 0x161: [5000, 10000], 0x1E0: [3000, 5000],
  0x165: [2000, 5000], 0x1E3: [1000, 3000],
  0x11A: [3.4, 3.45], 0x11B: [0.02, 0.05], 0x11C: [0.5, 2.0],
  // v98: 0x1FB is Daly's "balance cut-off voltage" (balanced_close_voltage). Balancing only runs between the start
  // voltage and this ceiling, and the cell that most needs bleeding is the one running high at the top of charge, so
  // the ceiling must reach the top-of-charge cell voltage (the cell over-voltage Level 2 band), not sit just above start.
  0x1FB: [3.55, 3.6]
};
// v104: the exact value "Use recommended" and "Set best values" write, one per setting, always inside the range above. It was the
// middle of each range, which put the cell warning at 3.53 V: a healthy pack passes that at the end of most full charges,
// so it raised needless alarms. Pack over-voltage Level 1 is kept at 3.50 V per cell because inverters that follow the BMS
// taper the charge there, which leaves the cell levels free to catch one high cell. Settings not listed use the middle.
var TK_BEST = {
  0x8B: 3550, 0x8C: 3600, 0x1C3: 3650, 0x132: 3400, 0x8D: 3000, 0x8E: 2800, 0x1C6: 2600, 0x136: 3100,
  0x97: 45, 0x98: 50, 0x1CF: 55, 0x14C: 40, 0x99: 5, 0x9A: 2, 0x1D2: 0, 0x150: 10,
  0x9B: 50, 0x9C: 55, 0x1D5: 58, 0x154: 45, 0x9D: -10, 0x9E: -15, 0x1D8: -20, 0x158: -5,
  0x9F: 200, 0xA0: 500, 0x1DB: 800, 0x15C: 100, 0xA1: 10, 0xA2: 15, 0x1DE: 25, 0x160: 7,
  0x162: 20, 0x163: 10, 0x1E1: 5, 0x164: 25,
  0x11A: 3.4, 0x11B: 0.02, 0x11C: 1, 0x1FB: 3.6
};
var TK_BEST_PACK = { 0x8F: 3500 };                                  // per cell, where the pack differs from the cell value
var TK_BEST_CUR = { 0x140: 0.7, 0x141: 0.8, 0x143: 0.9, 0x145: 1.0, 0x146: 1.1, 0x148: 1.2 };   // x rated capacity
function tkBestRaw(k){
  if (TK_BEST_CUR[k]) return tkCapKnown() ? tkCap() * TK_BEST_CUR[k] : undefined;
  const ck = PACK_FROM_CELL[k]; if (ck === undefined) return TK_BEST[k];
  if (!tkCellsKnown()) return undefined;
  const c = TK_BEST_PACK[k] || TK_BEST[ck]; return c === undefined ? undefined : c * tkCellCount() / 1000;
}
// v99: hard safe limits tightened to the cell datasheet where the shared table was wider (offline app only; the online
// dashboard keeps its own ED limits). Display units (mV, °C). Values outside these show red and need confirmation.
var TK_SAFE = {
  0x8C: [3550, 3650], 0x1C3: [3550, 3650],                       // datasheet charge cut-off 3.65 V
  0x97: [35, 50], 0x98: [40, 55], 0x1CF: [45, 55],               // charging: 1C up to 45 °C, absolute max 55 °C
  0x9A: [0, 8], 0x1D2: [0, 5],                                   // never charge below 0 °C
  0x9C: [50, 60], 0x1D5: [50, 60],                               // discharging max 55-60 °C
  0x9D: [-20, 0], 0x9E: [-20, -10], 0x1D8: [-20, -10],           // discharging min -20 °C
  // v101 delays (ms)
  0x133: [200, 5000], 0x1C5: [100, 3000], 0x137: [500, 10000], 0x1C8: [200, 5000],
  0x13B: [200, 5000], 0x1CB: [100, 3000], 0x13F: [500, 10000], 0x1CE: [200, 5000],
  0x142: [200, 10000], 0x144: [50, 3000], 0x147: [200, 10000], 0x149: [50, 3000],
  0x14D: [500, 30000], 0x1D1: [200, 10000], 0x151: [500, 30000], 0x1D4: [200, 10000],
  0x155: [500, 30000], 0x1D7: [200, 10000], 0x159: [500, 30000], 0x1DA: [200, 10000],
  0x15D: [1000, 60000], 0x1DD: [500, 30000], 0x161: [1000, 60000], 0x1E0: [500, 30000],
  0x165: [500, 60000], 0x1E3: [200, 30000]
};
// v100: CRITICAL limits -- values beyond these are BLOCKED outright (no override), because they would let the BMS allow
// real damage or a fire risk: overcharge above 3.70 V/cell, over-discharge below 2.40 V/cell, charging below 0 °C (lithium
// plating) or above 60 °C, discharging above 65 °C or below -30 °C, charge current above 1.5C, discharge above 3C (the
// cell's 30 s pulse rating). Between the safe limit and these, a value is red but still saveable after confirmation.
// [min, max] in display units; null = no bound on that side. Pack voltages are derived from the cell values.
var TK_CRIT = {
  0x8B: [null, 3700], 0x8C: [null, 3700], 0x1C3: [null, 3700], 0x132: [null, 3600],
  0x8D: [2400, null], 0x8E: [2400, null], 0x1C6: [2400, null],
  0x97: [null, 60], 0x98: [null, 60], 0x1CF: [null, 60], 0x14C: [null, 55],
  0x9A: [0, null], 0x1D2: [0, null], 0x150: [0, null],
  0x9B: [null, 65], 0x9C: [null, 65], 0x1D5: [null, 65],
  0x9E: [-30, null], 0x1D8: [-30, null],
  0x1FB: [null, 3.7], 0x11C: [null, 5],
  // v101: a delay this long means the protection effectively does not act in time
  0x133: [null, 10000], 0x1C5: [null, 5000], 0x137: [null, 20000], 0x1C8: [null, 10000],
  0x13B: [null, 10000], 0x1CB: [null, 5000], 0x13F: [null, 20000], 0x1CE: [null, 10000],
  0x142: [null, 30000], 0x144: [null, 10000], 0x147: [null, 30000], 0x149: [null, 10000],
  0x14D: [null, 60000], 0x1D1: [null, 30000], 0x155: [null, 60000], 0x1D7: [null, 30000]
};
var TK_CUR_CRIT = { ca: 1.5, da: 3.0 };   // x rated capacity
function tkCritLim(e){
  const k = e[0], lo = -Infinity, hi = Infinity;
  if (edCur(e)) return tkCapKnown() ? [lo, Math.round(tkCap() * TK_CUR_CRIT[e[2]])] : null;
  const ck = PACK_FROM_CELL[k];
  if (ck !== undefined && !tkCellsKnown()) return null;
  const c = TK_CRIT[ck !== undefined ? ck : k]; if (!c) return null;
  const sc = ck !== undefined ? tkCellCount() / 1000 : 1;
  return [c[0] === null ? lo : Math.round(c[0] * sc * 10) / 10, c[1] === null ? hi : Math.round(c[1] * sc * 10) / 10];
}
function tkIsCrit(e, v){ const c = tkCritLim(e); return !!(c && Number.isFinite(v) && (v < c[0] - 1e-9 || v > c[1] + 1e-9)); }
var PACK_FROM_CELL = { 0x8F: 0x8B, 0x90: 0x8C, 0x1C9: 0x1C3, 0x13A: 0x132, 0x91: 0x8D, 0x92: 0x8E, 0x1CC: 0x1C6, 0x13E: 0x136 };
// v97: current limits as multiples of the battery's rated capacity (C-rate), so they suit any pack size:
// [safe min, safe max, suggested min, suggested max]. LiFePO4 cells are typically rated for 0.5C standard / 1C maximum
// continuous charge and 1C continuous discharge (short peaks higher), so charge trips above 1C (1.1C for the hard
// limit) are flagged unsafe, and discharge leaves headroom for inverter surges. The BMS's own rated current (on its
// label) is a separate ceiling the app cannot read -- never set above it.
var TK_CUR = {
  0x140: [0.2, 1.0, 0.5, 0.8], 0x141: [0.3, 1.0, 0.6, 0.9], 0x143: [0.4, 1.1, 0.7, 1.0],
  0x145: [0.5, 1.5, 1.0, 1.2], 0x146: [0.6, 1.6, 1.1, 1.3], 0x148: [0.7, 2.0, 1.2, 1.5]
};
var TK_CUR_GRP = { ca: [0x140, 0x141, 0x143], da: [0x145, 0x146, 0x148] };
function tkCap(){ const c = ratedAhNow(); return Number.isFinite(c) && c > 0 ? c : 100; }
function tkCapKnown(){ const h = regAt(0x0109), l = regAt(0x010A); if (h === undefined || l === undefined) return false; const c = (h * 65536 + l) / 1000; return c >= 10 && c <= 1000; }
// v102: cell count is known only once live cell voltages have arrived -- until then pack-voltage checks are not
// judged at all (a 16S guess would wrongly mark a 24S pack's normal values as critical).
function tkCellsKnown(){ return (typeof live !== 'undefined' && live && Array.isArray(live.cells) ? live.cells : []).filter(x => x > 0).length >= 3; }
const tkIsPack = k => PACK_FROM_CELL[k] !== undefined;
function tkCurLim(e){ if (!tkCapKnown()) return [1, 1000]; const c = TK_CUR && TK_CUR[e[0]], cap = tkCap(); return c ? [Math.round(cap * c[0]), Math.round(cap * c[1])] : [e[3], e[4]]; }
// v99: pack safe limits = matching cell safe limit x actual cell count (was a fixed 16S table that allowed up to
// 3.75 V/cell), so they stay consistent with the cell datasheet limits on any pack size.
function tkPackLim(e){
  const ck = PACK_FROM_CELL[e[0]], ce = ED.find(x => x[0] === ck); if (!ce) return [e[3] / 10, e[4] / 10];
  const cl = (TK_SAFE && TK_SAFE[ck]) || [ce[3], ce[4]], n = tkCellCount();
  return [Math.round(cl[0] * n / 100) / 10, Math.round(cl[1] * n / 100) / 10];
}
function tkCellCount(){
  const c = (typeof live !== 'undefined' && live && Array.isArray(live.cells) ? live.cells : []).filter(x => x > 0);
  return c.length >= 3 ? c.length : 16;   // 16S assumed only until the battery has actually been read
}
function tkPref(k){
  const cr = TK_CUR[k]; if (cr) { if (!tkCapKnown()) return undefined; const cap = tkCap(); return [Math.round(cap * cr[2]), Math.round(cap * cr[3])]; }
  const ck = PACK_FROM_CELL[k];
  if (ck === undefined) return TK_PREF[k];
  if (!tkCellsKnown()) return undefined;
  const cp = TK_PREF[ck]; if (!cp) return undefined;
  const n = tkCellCount();
  return [Math.round(cp[0] * n / 100) / 10, Math.round(cp[1] * n / 100) / 10];   // 0.1 V: same rounding as tkPackLim
}
// Why each group matters -- now shown inside the edit sheet for that setting, not as a paragraph on the main list.
const TK_NOTE = {
  'Cell voltage': 'Too high and the cells are stressed and age faster; at the extreme, overcharging a LiFePO4 cell can cause swelling, venting or fire. Too low and the cell is over-discharged, which permanently loses capacity and can make it unsafe to recharge.',
  'Pack voltage': 'Same risk as cell voltage, measured across the whole pack. These should trip at about the cell-level value times the number of cells, as a backup to the cell-level alarms.',
  'Current limits': 'These are the BMS trip currents, not the inverter\'s charge setting. Charging a LiFePO4 pack much above 1C (its capacity in amps) stresses the cells; a discharge limit set too low can switch the house off when the inverter draws a surge. Never set above the BMS\'s own rated current printed on its label.',
  'Temperature': 'Cell makers allow charging only from 0 to 55 °C (full 1C only up to 45 °C) and discharging from -20 to 55-60 °C, and capacity loss speeds up sharply above about 40 °C, so alarms start at 40-45 °C. Charging a cold LiFePO4 cell (below about 0-5 °C) plates lithium inside it, which does not come back and can short the cell later. Charging or discharging a hot cell speeds up ageing and, taken far enough, can lead to thermal runaway.',
  'Cell and temperature balance': 'A growing voltage gap means a cell is wearing out or out of balance -- the weakest cell then hits its limit first and the BMS cuts the whole pack short. A big temperature gap usually means a loose connection or a sensor fault.',
  'Charge level': 'Running the pack flat regularly is one of the fastest ways to shorten a LiFePO4 pack\'s life. This alarm is the early warning before the hard low-voltage cut-off.',
  'Balancing': 'The BMS balances (bleeds the highest cells) only while charging, only when a cell is above the start voltage AND the gap between cells is above the start difference, and stops at the cut-off voltage. So start sits on the steep top of the LiFePO4 curve (about 3.40-3.45 V) and cut-off must reach the top-of-charge cell voltage (about 3.55-3.60 V): a cut-off just above start shuts balancing off exactly when the high cell needs it. If balancing never switches on, small cell differences grow until one cell limits the whole pack. A balance current much above what Daly ships (usually 1-2 A) makes more heat than it is worth.',
  'SOC calibration': 'Tells the BMS which voltage means 0% and 100%. Wrong values make the percentage (and the low-charge alarm) wrong, though the cells themselves are treated the same.',
  'Protection delays': 'How long a fault must last before the BMS acts. Too short and normal inverter start-up surges or a brief voltage dip trip the battery off; too long and the protection reacts after the damage has started. These ranges are engineering practice, not a cell-maker figure: keep the hard-limit (Level 3) delays short.',
  'Current sampling': 'How the BMS converts its shunt reading into amps. Wrong, every current and Ah reading will be wrong, even though the battery is fine.',
  'Battery state (use with care)': 'Forces the displayed charge percentage without touching the cells. Fine for correcting a wrong reading -- never use it to hide a battery that is really low or high.'
};
const TK_SEC_OF = {}; TK_SEC.forEach(s => s[1].forEach(it => it[1].forEach(k => { TK_SEC_OF[k] = s[0]; })));
const tkE = k => ED.find(x => x[0] === k);
const tkStep = e => e[2] === 'ms' ? 100 : e[2] === 'mv' ? 10 : e[2] === 'dv' ? 0.1 : e[2] === 'p' ? 1 : e[2] === 'v3' ? 0.01 : e[2] === 'a10' ? 0.1 : e[2] === 'uo' ? 10 : 1;
const tkFmt = (e, v) => (e[2] === 'dv' || e[2] === 'p' || e[2] === 'a10' ? Number(v).toFixed(1) : e[2] === 'v3' ? Number(v).toFixed(3) : String(Math.round(v)));
// On/off switches ('b'): edShow() returns 'On'/'Off' text, so read the raw 0/1 directly or every check sees NaN.
const tkVal = e => edVals[e[0]] === undefined ? undefined : (e[2] === 'b' ? Number(edVals[e[0]]) : Number(edShow(e[2], edVals[e[0]])));
const tkShow = (e, v) => e[2] === 'b' ? (v ? 'On' : 'Off') : tkFmt(e, v) + edUnit(e[2]);
const tkRng = (e, r) => tkFmt(e, r[0]) + '–' + tkFmt(e, r[1]) + edUnit(e[2]);
// Three tiers: 'ok' (recommended), 'warn' (inside the safe limit, outside the suggested range), 'bad' (outside the safe
// limit -- still saveable after an explicit confirmation), plus 'lock' for input that would break the level order.
function tkCheck(e, shown){
  if (!Number.isFinite(shown)) return { l: 'lock', m: 'Type a number.' };
  if (tkIsPack(e[0]) && !tkCellsKnown()) return { l: 'lock', m: 'Waiting for the cell voltages, so the pack limits can be worked out for this battery. Try again in a few seconds.' };
  if (['hi', 'hi2', 'lo', 'lo2'].indexOf(e[6]) >= 0 && edVals[e[5]] === undefined) return { l: 'lock', m: 'The matching level of this setting was not read, so the order cannot be checked. Tap Read again.' };
  const lim = edLim(e), u = edUnit(e[2]);
  const raw = edToRaw(e[2], String(shown)), nm = k => (tkE(k) || [0, ''])[1], sh = (k, r) => edShow(tkE(k)[2], r) + edUnit(tkE(k)[2]);
  // v98: balance cut-off must sit above balance start (Daly's app does not check this; a cut-off at or below start
  // leaves no window in which balancing can run).
  if (e[0] === 0x1FB || e[0] === 0x11A) {
    const other = tkE(e[0] === 0x1FB ? 0x11A : 0x1FB), ov = other ? tkVal(other) : undefined;
    if (ov !== undefined && e[0] === 0x1FB && shown <= ov + 0.02) return { l: 'lock', m: 'Not allowed: cut-off must be at least 0.03 V above the start voltage (' + ov.toFixed(3) + ' V).' };
    if (ov !== undefined && e[0] === 0x11A && shown >= ov - 0.02) return { l: 'lock', m: 'Not allowed: start must be at least 0.03 V below the cut-off voltage (' + ov.toFixed(3) + ' V).' };
  }
  if (edCur(e)) {
    // v97: current levels compared in amps (raw values run backwards for charge, so raw compares would be wrong).
    const g = TK_CUR_GRP[e[2]], i = g.indexOf(e[0]), vOf = k => { const x = tkE(k); return x ? tkVal(x) : undefined; };
    const lo = i > 0 ? vOf(g[i - 1]) : undefined, hi = i < g.length - 1 ? vOf(g[i + 1]) : undefined;
    if (lo !== undefined && shown < lo) return { l: 'lock', m: 'Not allowed: Level ' + (i + 1) + ' must not be below Level ' + i + ' (' + lo + ' A).' };
    // Level 2 must be strictly below Level 3 -- exactly the rule edWrite enforces (shown >= L3 is refused there)
    if (hi !== undefined && (i === 1 ? shown >= hi : shown > hi)) return { l: 'lock', m: 'Not allowed: Level ' + (i + 1) + ' must be ' + (i === 1 ? 'below' : 'not above') + ' Level ' + (i + 2) + ' (' + hi + ' A).' };
  } else if (e[8] && e[9]) {
    const rf = e[9], rv = edVals[rf[0]];
    if (rv === undefined) return { l: 'lock', m: 'Read the settings first.' };
    const above = (rf[2] === 'rec') === (rf[1] === 'lo');
    if (above && raw < rv) return { l: 'lock', m: 'Not allowed: must not be below ' + nm(rf[0]) + ' (' + sh(rf[0], rv) + ').' };
    if (!above && raw > rv) return { l: 'lock', m: 'Not allowed: must not be above ' + nm(rf[0]) + ' (' + sh(rf[0], rv) + ').' };
  } else {
    const pr = edVals[e[5]];
    if (pr !== undefined) {
      if (e[6] === 'hi' && raw > pr) return { l: 'lock', m: 'Not allowed: Level 1 must not be above Level 2 (' + sh(e[5], pr) + ').' };
      if (e[6] === 'hi2' && raw < pr) return { l: 'lock', m: 'Not allowed: Level 2 must not be below Level 1 (' + sh(e[5], pr) + ').' };
      if (e[6] === 'lo' && raw < pr) return { l: 'lock', m: 'Not allowed: Level 1 must not be below Level 2 (' + sh(e[5], pr) + ').' };
      if (e[6] === 'lo2' && raw > pr) return { l: 'lock', m: 'Not allowed: Level 2 must not be above Level 1 (' + sh(e[5], pr) + ').' };
    }
    const tp = edTop[e[0]], tv = tp !== undefined ? edVals[tp] : undefined;
    if (tv !== undefined) {
      if (e[6] === 'hi2' && raw > tv) return { l: 'lock', m: 'Not allowed: Level 2 must stay below Level 3 (' + sh(tp, tv) + ').' };
      if (e[6] === 'lo2' && raw < tv) return { l: 'lock', m: 'Not allowed: Level 2 must stay above Level 3 (' + sh(tp, tv) + ').' };
    }
  }
  if (tkIsCrit(e, shown)) { const c = tkCritLim(e); return { l: 'lock', m: 'Blocked: critical value. ' + (shown > c[1] ? 'Must not be above ' + tkFmt(e, c[1]) : 'Must not be below ' + tkFmt(e, c[0])) + edUnit(e[2]) + ' -- beyond this the BMS would allow cell damage or a fire risk.' }; }
  if (shown < lim[0] - 1e-9 || shown > lim[1] + 1e-9) return { l: 'bad', m: 'Unsafe: outside the safe limit (' + tkRng(e, lim) + '). Only save if you really intend this.' };
  if (edCur(e) && !tkCapKnown()) return { l: 'warn', m: 'The battery capacity is not set in this BMS, so only the level order can be checked. Make sure this suits the cells and the BMS rating.' };
  const pf = tkPref(e[0]);
  if (pf && (shown < pf[0] - 1e-9 || shown > pf[1] + 1e-9)) return { l: 'warn', m: 'Acceptable: within the safe limit, but outside the suggested ' + tkRng(e, pf) + '.' };
  return { l: 'ok', m: pf ? 'Recommended: inside the suggested range.' : 'Within the safe limit.' };
}
function tkState(e){
  const v = tkVal(e); if (v === undefined) return '';
  if ((tkIsPack(e[0]) && !tkCellsKnown()) || (edCur(e) && !tkCapKnown())) return '';
  if (tkIsCrit(e, v)) return 'crit';
  const lim = edLim(e), pf = tkPref(e[0]);
  return (v < lim[0] - 1e-9 || v > lim[1] + 1e-9) ? 'bad' : (pf && (v < pf[0] - 1e-9 || v > pf[1] + 1e-9)) ? 'warn' : 'ok';
}
const tkLoaded = () => ED.some(e => !edCur(e) && edVals[e[0]] !== undefined);
const tkSecOpen = new Set();
var tkPreOk = false;   // set by the edit sheet's Save: edWrite then skips its own second confirmation dialog
// Status bar: one short line while saving/reading; the full result goes to the result sheet instead.
function tkMsg(t, bad){
  const m = $('tkMsg'); if (!m) return;
  if (/^(Trying |Waiting for the BMS|Writing|Unlocking)/.test(t || '')) t = 'Saving to the battery…';
  m.textContent = t || ''; m.className = 'tkmsg' + (bad ? ' bad' : ''); m.hidden = !t;
}
function tkEsc(s){ return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
// Result of a save, in place of alert(): short headline + message, with the step-by-step BMS trail behind "Details".
function tkResult(t, bad){
  t = String(t || '').replace(/^Stopped: /, '');
  let main = t, det = '';
  const cut = t.search(/\n\nWhat the BMS did|\. Last bytes received/);
  if (cut >= 0) { main = t.slice(0, cut); det = t.slice(cut).replace(/^\.\s*/, '').trim(); }
  main = main.replace(/^Done: /, '').replace(/, checked by reading it back\.?$/, '.');
  const ok = !bad, test = /^Test passed/.test(main);
  const ov = document.createElement('div'); ov.className = 'tkov';
  ov.innerHTML = '<div class="tksheet tkres ' + (ok ? 'ok' : 'bad') + '"><div class="tkico">' + (ok ? '✓' : '!') + '</div>' +
    '<h3>' + (ok ? (test ? 'Test passed' : 'Saved') : 'Not saved') + '</h3><p>' + tkEsc(main) + '</p>' +
    (ok ? '<p class="tksub">Confirmed by reading it back from the BMS.</p>' : '') +
    (det ? '<details class="tkdet"><summary>Details</summary><pre>' + tkEsc(det.replace(/^What the BMS did, step by step:\n/, '')) + '</pre></details>' : '') +
    '<div class="tkbtn"><button class="btn" type="button" id="tkResOk">OK</button></div></div>';
  document.body.appendChild(ov);
  const close = () => { ov.remove(); tkMsg('', false); };
  ov.querySelector('#tkResOk').onclick = close;
  ov.onclick = ev => { if (ev.target === ov) close(); };
  if (ok) setTimeout(() => { if (ov.isConnected) close(); }, 4000);
}
function tkLiveCard(){
  const Lv = (typeof live !== 'undefined') ? live : null; if (!Lv) return '';
  const cells = (Array.isArray(Lv.cells) ? Lv.cells : []).filter(x => x > 0);
  const n = cells.length, mx = n ? Math.max.apply(null, cells) : NaN, mn = n ? Math.min.apply(null, cells) : NaN, diff = n ? mx - mn : NaN;
  const soc = Number(Lv.soc), a = Number(Lv.a), tMax = Number(Lv.tMax), tMin = Number(Lv.tMin), v = Number(Lv.v);
  const tile = (val, lbl, cls) => '<div class="tkt"><b class="' + (cls || '') + '">' + val + '</b><span>' + lbl + '</span></div>';
  const cl = !n ? '' : diff > 300 ? 'bad' : diff > 100 ? 'warn' : 'ok';
  const cr = !n ? '' : (mn < 2500 || mx > 3650) ? 'bad' : '';
  const tl = !Number.isFinite(tMax) ? '' : tMax > 55 || tMin < -10 ? 'bad' : tMax > 45 || tMin < 0 ? 'warn' : 'ok';
  let h = '<div class="tkgrid">';
  h += tile(Number.isFinite(v) ? v.toFixed(1) + ' V' : '—', 'Pack voltage');
  h += tile(Number.isFinite(soc) ? soc.toFixed(0) + ' %' : '—', 'Charge', soc < 10 ? 'bad' : soc < 20 ? 'warn' : '');
  h += tile(Number.isFinite(a) ? Math.abs(a).toFixed(1) + ' A' : '—', Number.isFinite(a) ? (a > 0.5 ? 'Charging' : a < -0.5 ? 'Discharging' : 'Idle') : 'Current');
  h += tile(n ? (mn / 1000).toFixed(3) + '–' + (mx / 1000).toFixed(3) : '—', 'Cells (V)', cr);
  h += tile(n ? diff + ' mV' : '—', 'Cell difference', cl);
  h += tile(Number.isFinite(tMax) ? tMax + (tMin !== tMax ? '/' + tMin : '') + ' °C' : '—', 'Temperature', tl);
  h += '</div>';
  // v103: Daly's own names, not the raw code. Status messages (Battery Fully Charged, Balancing Activation Conditions
  // Not Met) are not faults: shown as a plain note, never in the red box.
  { const al = (typeof bmsAlarms === 'function') ? bmsAlarms(Lv) : [], bad = al.filter(x => x.sev !== 'info'), info = al.filter(x => x.sev === 'info');
    if (bad.length) h += '<div class="tkfault">The BMS is reporting: ' + bad.map(x => tkEsc(x.text)).join(', ') + '</div>';
    if (info.length) h += '<div class="tknote">' + info.map(x => tkEsc(x.text)).join(' · ') + '</div>'; }
  return h;
}
function techRender(){
  const b = $('tkBody'); if (!b) return;
  if (!directOn) { b.innerHTML = '<div class="dcard tk tkempty"><h3>Connect to the battery</h3><p class="dnote">Switch on Bluetooth and stand next to the battery. Unplug the ESP32 and close the Daly app first: the BMS accepts one Bluetooth connection only.</p><button class="btn" type="button" data-tk="connect">Connect</button></div>'; return; }
  if (!tkLoaded()) { b.innerHTML = '<div class="dcard tk tkempty"><h3>Reading the settings…</h3><p class="dnote">About 20 seconds. Keep the phone next to the battery.</p>' + (edBusy ? '' : '<button class="btn" type="button" data-tk="read">Read the settings</button>') + '</div>'; return; }
  let total = 0, h = '', tkCritN = 0;
  const probs = [], critSecs = [];
  TK_SEC.forEach((sec, si) => {
    let warn = 0, bad = 0, crit = 0, body = '';
    sec[1].forEach(it => {
      const multi = it[1].length > 1;
      let rows = '';
      it[1].forEach((k, i) => {
        const e = tkE(k); if (!e) return;
        const v = tkVal(e), pf = tkPref(k), st = tkState(e);
        if (st === 'warn') warn++; if (st === 'bad') bad++; if (st === 'crit') crit++;
        const lbl = multi ? (it[2] ? it[2][i] : (it[0] === 'Low charge level' ? TK_LBL_SOC : TK_LBL)[i]) : it[0];
        const val = v === undefined ? '<b class="na">' + (edCur(e) ? 'Not set' : '—') + '</b>' : '<b class="' + (st === 'crit' ? 'bad' : st) + '">' + (st === 'crit' ? '⚠ ' : '') + tkShow(e, v) + '</b>';
        rows += '<div class="tkr" data-tk="open" data-k="' + k + '"><span>' + lbl + (pf ? '<small>suggested ' + tkRng(e, pf) + (tkBestRaw(k) !== undefined ? ', best ' + tkShow(e, tkMid(e, pf)) : '') + '</small>' : '') + '</span>' + val + '<i>›</i></div>';
      });
      body += multi ? '<div class="tki"><div class="tkit">' + it[0] + '</div>' + rows + '</div>' : rows;
    });
    total += warn + bad + crit; tkCritN += crit;
    if (crit) critSecs.push(sec[0]); else if (warn + bad) probs.push(sec[0]);
    const chip = crit ? '<em class="chip bad">' + crit + ' critical</em>' : bad ? '<em class="chip bad">' + bad + ' unsafe</em>' : warn ? '<em class="chip warn">' + warn + ' to check</em>' : '<em class="chip ok">Good</em>';
    const open = tkSecOpen.has(si);
    h += '<div class="tks' + (open ? ' open' : '') + '"><button type="button" class="tksh" data-tk="sec" data-i="' + si + '"><span>' + sec[0] + '</span>' + chip + '<i>' + (open ? '−' : '+') + '</i></button>' +
      (open ? '<div class="tksb">' + body + '</div>' : '') + '</div>';
  });
  const cap = tkCap(), cells = tkCellCount();
  const sum = '<div class="tksum"><div class="tksumt"><b>Battery settings</b><span>' + (tkCellsKnown() ? cells + 'S' : 'cells ?') + ' · ' + (tkCapKnown() ? Math.round(cap) + ' Ah' : 'capacity not set in BMS') + '</span></div>' +
    '<p class="' + (tkCritN ? 'bad' : total ? 'warn' : 'ok') + '">' + (tkCritN ? '⚠ ' + tkCritN + ' critical value' + (tkCritN > 1 ? 's' : '') + ' -- fix first: ' + critSecs.join(', ') + (probs.length ? '. Also check: ' + probs.join(', ') : '') : total ? total + ' value' + (total > 1 ? 's' : '') + ' to check: ' + probs.join(', ') : 'Everything is inside the suggested range') + '</p>' +
    (tkFixPlanKeys().length ? '<button type="button" class="btn tkfix" data-tk="fixall">Fix ' + tkFixPlanKeys().length + ' to recommended</button>' : '') +
    (tkBestKeys().length > tkFixPlanKeys().length ? '<button type="button" class="tkb tkbest" data-tk="bestall" style="width:100%;margin:8px 0 10px">Set all best values (' + tkBestKeys().length + ')</button>' : '') +
    '<div class="tkacts"><button type="button" class="tkb" data-tk="read">Read again</button><button type="button" class="tkb" data-tk="backups">Backups</button><button type="button" class="tkb" data-tk="report">Report</button></div></div>';
  b.innerHTML = sum + tkLiveCard() + h + '<p class="tkfoot">Tap a section to open it, then tap a value to change it. · App ' + TK_VERSION + '</p>';
}
function tkOpen(k){
  const e = tkE(k); if (!e || edVals[k] === undefined) return;
  const lim = edLim(e), pf = tkPref(k), u = edUnit(e[2]), st = tkStep(e), now = tkVal(e), sec = TK_SEC_OF[k];
  const ov = document.createElement('div'); ov.className = 'tkov';
  const pct = v => Math.max(0, Math.min(100, (v - lim[0]) / (lim[1] - lim[0]) * 100));
  const name = e[1].replace(/ \(.*\)$/, '');
  ov.innerHTML = '<div class="tksheet"><div class="tkgrab"></div><h3>' + name + '</h3>' +
    '<p class="tknow">Now <b>' + tkShow(e, now) + '</b> · safe ' + tkRng(e, lim) + (pf ? ' · suggested ' + tkRng(e, pf) : '') + '</p>' +
    '<div class="tkstep"><button type="button" id="tkM">−</button><input id="tkIn" inputmode="decimal" value="' + tkFmt(e, now) + '"><span>' + (e[2] === 'b' ? '0/1' : u.trim()) + '</span><button type="button" id="tkP">+</button></div>' +
    '<div class="tkbar"><div class="pf" style="left:' + (pf ? pct(pf[0]) : 0) + '%;width:' + (pf ? pct(pf[1]) - pct(pf[0]) : 0) + '%"></div><div class="mk" id="tkMk"></div></div>' +
    (pf ? '<button type="button" class="tkuse" id="tkUse">Use recommended: ' + tkShow(e, tkMid(e, pf)) + '</button>' : '') +
    '<p class="tkchk" id="tkChk"></p><label class="tkok" id="tkOkL" hidden><input type="checkbox" id="tkOk"> I understand and want this value</label>' +
    (TK_NOTE[sec] ? '<details class="tkwhy"><summary>Why this matters</summary><p>' + TK_NOTE[sec] + '</p></details>' : '') +
    '<button type="button" class="tkpwl" id="tkPwL">BMS asks for a password?</button><input type="password" id="tkPw" autocomplete="off" placeholder="BMS password" hidden>' +
    '<div class="tkbtn"><button class="tkb" type="button" id="tkCancel">Cancel</button><button class="btn" type="button" id="tkSave">Save</button></div></div>';
  document.body.appendChild(ov);
  const q = id => ov.querySelector('#' + id);
  const upd = () => {
    const x = Number(String(q('tkIn').value).replace(',', '.')), r = Number.isFinite(x) ? tkStepOk(k, tkRawOf(e, x)) : tkCheck(e, x);
    q('tkChk').textContent = r.m; q('tkChk').className = 'tkchk ' + r.l;
    q('tkMk').style.left = pct(Number.isFinite(x) ? x : now) + '%'; q('tkMk').className = 'mk ' + r.l;
    q('tkOkL').hidden = r.l === 'ok' || r.l === 'lock';
    const same = Number.isFinite(x) && edToRaw(e[2], String(x)) === edVals[k];
    q('tkSave').disabled = r.l === 'lock' || same || (r.l !== 'ok' && !q('tkOk').checked);
    q('tkSave').textContent = same ? 'No change' : 'Save ' + tkShow(e, x);
  };
  const bump = d => { const x = Number(String(q('tkIn').value).replace(',', '.')); const n = (Number.isFinite(x) ? x : now) + d * st; q('tkIn').value = tkFmt(e, Math.round(n * 1000) / 1000); upd(); };
  q('tkM').onclick = () => bump(-1); q('tkP').onclick = () => bump(1);
  q('tkIn').oninput = upd; q('tkOk').onchange = upd; q('tkCancel').onclick = () => ov.remove();
  if (q('tkUse')) q('tkUse').onclick = () => { q('tkIn').value = e[2] === 'b' ? String(tkMid(e, pf)) : tkFmt(e, tkMid(e, pf)); upd(); };
  q('tkPwL').onclick = () => { q('tkPw').hidden = false; q('tkPwL').hidden = true; q('tkPw').focus(); };
  ov.onclick = ev => { if (ev.target === ov) ov.remove(); };
  q('tkSave').onclick = () => {
    const x = Number(String(q('tkIn').value).replace(',', '.')), r = Number.isFinite(x) ? tkStepOk(k, tkRawOf(e, x)) : tkCheck(e, x); if (r.l === 'lock') return;
    let inp = $('ed' + k); if (!inp) { try { edRender(); } catch (x2) {} inp = $('ed' + k); }
    if (!inp) { ov.remove(); tkResult('Could not prepare the save. Tap Read the settings, then try again. Nothing was written.', true); return; }
    inp.value = String(x);
    if ($('edPw')) $('edPw').value = q('tkPw').value.trim();
    ov.remove(); tkMsg('', false); tkAutoBackup();
    // v103: if the save stops before reaching the BMS, show why in a popup (it used to appear only in the small status line)
    const want = tkRawOf(e, x); tkPopped = false; tkLastSay = null; tkPreOk = true;
    Promise.resolve(edWrite(k)).catch(() => {}).then(() => {
      tkPreOk = false;
      if (!tkPopped && edVals[k] !== want) { tkMsg('', false); tkResult((tkLastSay && tkLastSay.t) || 'Nothing was written to the battery.', true); }
    });
  };
  upd();
}
// v100: on connect, read all settings automatically and show a summary card at the top of Home -- the user should not
// have to open the Settings tab to learn the battery has a critical or unsafe setting.
function tkCounts(){
  const c = { crit: 0, bad: 0, warn: 0 };
  TK_SEC.forEach(sec => sec[1].forEach(it => it[1].forEach(k => { const e = tkE(k); if (!e) return; const st = tkState(e); if (st && st !== 'ok') c[st]++; })));
  return c;
}
function tkHomeRender(){
  const el = $('tkHome'); if (!el) return;
  if (!directOn) { el.innerHTML = ''; return; }
  if (!tkLoaded()) { el.innerHTML = '<div class="tkhome"><b>Checking the battery settings…</b><span>About 20 seconds. Keep the phone next to the battery.</span></div>'; return; }
  const c = tkCounts(), cls = c.crit ? 'bad' : c.bad ? 'bad' : c.warn ? 'warn' : 'ok';
  const msg = c.crit ? '⚠ ' + c.crit + ' critical setting' + (c.crit > 1 ? 's' : '') + ' -- could damage the battery' : c.bad ? c.bad + ' setting' + (c.bad > 1 ? 's are' : ' is') + ' outside the safe limit' : c.warn ? c.warn + ' setting' + (c.warn > 1 ? 's' : '') + ' could be better for battery life' : 'All settings are in the recommended range';
  const sub = c.crit || c.bad || c.warn ? [c.crit ? c.crit + ' critical' : '', c.bad ? c.bad + ' unsafe' : '', c.warn ? c.warn + ' to improve' : ''].filter(Boolean).join(' · ') : 'Checked just now from the BMS';
  const html = '<a class="tkhome ' + cls + '" href="#tech"><b>' + msg + '</b><span>' + sub + (cls === 'ok' ? '' : ' · tap to review') + '</span></a>' + tkHealthHtml();
  if (el.__h !== html) { el.innerHTML = html; el.__h = html; }
}
var tkAuto = false;
{ const th = $('tkHome'); if (th) th.addEventListener('click', ev => { const t = ev.target.closest('[data-tk]'); if (t && t.dataset.tk === 'report') tkReport(); }); }
setInterval(() => {
  try {
    if (!directOn) { tkAuto = false; tkBackedThisSession = false; }
    else if (!tkLoaded() && !edBusy && !tkAuto) { tkAuto = true; setTimeout(() => { if (directOn && !tkLoaded() && !edBusy) edReadAll(); }, 4000); }
    tkHomeRender();
  } catch (x) {}
}, 1500);
/* ===== v101: shared helpers for planned, multi-value writes ===== */
var tkBatch = null;            // set while a plan runs: edSay is captured instead of popping one sheet per value
function tkMid(e, pf){
  const st = tkStep(e), bv = tkBestRaw(e[0]);
  if (bv !== undefined) return Number(tkFmt(e, Math.min(pf[1], Math.max(pf[0], bv))));
  const m = (pf[0] + pf[1]) / 2;
  if (e[2] === 'b') return Math.round(m);
  return Number(tkFmt(e, Math.round(m / st) * st));
}
const tkRawOf = (e, shown) => edToRaw(e[2], String(shown));
const tkShownOfRaw = (e, raw) => e[2] === 'b' ? Number(raw) : Number(edShow(e[2], raw));
// Keys whose order rules involve k: every level of the same setting (incl. "comes back at") plus the balancing
// start/cut-off pair. A write is only safe if none of these is newly put in the wrong order by it.
function tkRelated(k){ const it = tkItemOf(k), out = it ? it[1].slice() : [k]; if (k === 0x11A) out.push(0x1FB); if (k === 0x1FB) out.push(0x11A); return out; }
function tkOrderBad(keys){ return keys.filter(x => { const e = tkE(x), v = e ? tkVal(e) : undefined; if (v === undefined) return false; const c = tkCheck(e, v); return c.l === 'lock' && /^Not allowed/.test(c.m || ''); }); }
// Would writing raw to k (on top of the current edVals) be a valid step? Own check plus no new order problem.
function tkStepOk(k, raw){
  const e = tkE(k), own = tkCheck(e, tkShownOfRaw(e, raw)); if (own.l === 'lock') return own;
  const rel = tkRelated(k), before = tkOrderBad(rel), keep = edVals[k];
  edVals[k] = raw; const after = tkOrderBad(rel); edVals[k] = keep;
  const added = after.filter(x => before.indexOf(x) < 0);
  return added.length ? { l: 'lock', m: 'Would put ' + tkE(added[0])[1].replace(/ \(.*\)$/, '') + ' in the wrong order.' } : own;
}
function tkItemOf(k){ for (const sec of TK_SEC) for (const it of sec[1]) if (it[1].indexOf(k) >= 0) return it; return null; }
// Values that need attention and have a recommended range
function tkFixPlanKeys(){
  const ks = [];
  TK_SEC.forEach(sec => sec[1].forEach(it => it[1].forEach(k => { const e = tkE(k); if (!e || edVals[k] === undefined) return; const st = tkState(e); if ((st === 'warn' || st === 'bad' || st === 'crit') && tkPref(k)) ks.push(k); })));
  return ks;
}
// Values inside their range but not at the best value. Protection delays and anything without a best value are left alone.
function tkBestKeys(){
  const ks = tkFixPlanKeys();
  TK_SEC.forEach(sec => sec[1].forEach(it => it[1].forEach(k => { const e = tkE(k), pf = e && tkPref(k); if (!pf || edVals[k] === undefined || ks.indexOf(k) >= 0 || tkBestRaw(k) === undefined || !tkState(e)) return; if (Math.abs(tkVal(e) - tkMid(e, pf)) > 1e-6) ks.push(k); })));
  return ks;
}
function tkBestAll(){
  const keys = tkBestKeys(); if (!keys.length) return;
  tkPlanSheet('Set the best values', 'Every value below moves to the single best value for this battery, worked out from its cell count and capacity. Untick anything you want to keep. Check that the current limits are not above the rating on the BMS label.', tkBuildFixPlan(keys), () => techRender());
}
// Dry run on the in-memory values: find a write order in which every single step passes tkCheck (so level order is
// never broken mid-change). Returns { order: [{k, raw}], blocked: [{k, raw, why}] }. edVals is restored afterwards.
function tkSimulate(targets){
  const keep = {}; Object.keys(targets).forEach(k => { keep[k] = edVals[k]; });
  const order = [], left = Object.keys(targets).map(Number).filter(k => targets[k] !== edVals[k]);
  try {
    let progress = true;
    while (left.length && progress) {
      progress = false;
      for (let i = 0; i < left.length; i++) {
        const k = left[i], r = tkStepOk(k, targets[k]);
        if (r.l === 'lock') continue;
        edVals[k] = targets[k]; order.push({ k: k, raw: targets[k], lvl: r.l }); left.splice(i, 1); i--; progress = true;
      }
    }
    const blocked = left.map(k => ({ k: k, raw: targets[k], why: tkStepOk(k, targets[k]).m }));
    return { order: order, blocked: blocked };
  } finally { Object.keys(keep).forEach(k => { if (keep[k] === undefined) delete edVals[k]; else edVals[k] = keep[k]; }); }
}
// Build a "set to recommended" plan; if a value can only move by also moving a neighbouring level of the same setting,
// bring that whole setting to its recommended values too (and say so).
function tkBuildFixPlan(keys){
  const targets = {}, added = {};
  keys.forEach(k => { const e = tkE(k); targets[k] = tkRawOf(e, tkMid(e, tkPref(k))); });
  let sim = tkSimulate(targets);
  if (sim.blocked.length) {
    sim.blocked.forEach(b => { tkRelated(b.k).forEach(k0 => { const it = tkItemOf(k0); if (!it) return; it[1].forEach(k => { const e = tkE(k); if (!e || targets[k] !== undefined || edVals[k] === undefined || !tkPref(k)) return; targets[k] = tkRawOf(e, tkMid(e, tkPref(k))); added[k] = 1; }); }); });
    sim = tkSimulate(targets);
  }
  return { order: sim.order, blocked: sim.blocked, added: added };
}
// Confirmation sheet listing every change, then run it
function tkPlanSheet(title, intro, plan, onDone){
  const row = (it, extra, tick) => { const e = tkE(it.k), now = edVals[it.k]; return '<li>' + (tick ? '<label class="tkpick"><input type="checkbox" checked data-pk="' + it.k + '"' + (e[2] === 'ms' ? ' data-delay="1"' : '') + '></label>' : '') + '<b>' + tkEsc(e[1].replace(/ \(.*\)$/, '')) + '</b><span>' + (now === undefined ? '—' : tkShow(e, tkShownOfRaw(e, now))) + ' → ' + tkShow(e, tkShownOfRaw(e, it.raw)) + (extra || '') + '</span></li>'; };
  const ov = document.createElement('div'); ov.className = 'tkov';
  ov.innerHTML = '<div class="tksheet"><div class="tkgrab"></div><h3>' + title + '</h3><p class="tknow">' + intro + '</p>' +
    (plan.order.some(it => tkE(it.k)[2] === 'ms') ? '<label class="tkok"><input type="checkbox" id="tkSkipD"> Skip protection delays (keep the BMS\'s own timings)</label>' : '') +
    (plan.order.length ? '<ol class="tkplan">' + plan.order.map(it => row(it, (plan.added && plan.added[it.k] ? ' <em>kept in order</em>' : '') + (it.lvl === 'bad' ? ' <em class="r">outside safe range</em>' : ''), true)).join('') + '</ol>' : '<p class="tknow">Nothing to change.</p>') +
    (plan.blocked.length ? '<p class="tkchk lock">Not included (blocked):</p><ul class="tkplan">' + plan.blocked.map(it => row(it, '<br><small>' + tkEsc(it.why) + '</small>')).join('') + '</ul>' : '') +
    '<p class="tknow">Changes are written one at a time in this order and each is read back. A backup of all current settings is saved on this phone first.</p>' +
    '<div class="tkbtn"><button class="tkb" type="button" id="tkPC">Cancel</button>' + (plan.order.length ? '<button class="btn" type="button" id="tkPGo">Apply ' + plan.order.length + ' change' + (plan.order.length > 1 ? 's' : '') + '</button>' : '') + '</div></div>';
  document.body.appendChild(ov);
  ov.querySelector('#tkPC').onclick = () => ov.remove();
  const boxes = () => Array.from(ov.querySelectorAll('[data-pk]'));
  const recount = () => { const n = boxes().filter(b => b.checked).length, go = ov.querySelector('#tkPGo'); if (go) { go.disabled = !n; go.textContent = n ? 'Apply ' + n + ' change' + (n > 1 ? 's' : '') : 'Nothing selected'; } };
  boxes().forEach(b => b.onchange = recount);
  if (ov.querySelector('#tkSkipD')) ov.querySelector('#tkSkipD').onchange = ev => { boxes().filter(b => b.dataset.delay).forEach(b => { b.checked = !ev.target.checked; }); recount(); };
  if (ov.querySelector('#tkPGo')) ov.querySelector('#tkPGo').onclick = () => {
    // Only the ticked changes: re-plan them so the write order is still safe without the unticked ones; anything that
    // can no longer be applied on its own (it needed an unticked level to move first) is reported as skipped.
    const keep = {}; boxes().filter(b => b.checked).forEach(b => { keep[b.dataset.pk] = 1; });
    const targets = {}; plan.order.forEach(it => { if (keep[it.k]) targets[it.k] = it.raw; });
    const sim = tkSimulate(targets);
    ov.remove(); tkRunPlan({ order: sim.order, blocked: plan.blocked.concat(sim.blocked), added: plan.added }, title).then(onDone || (() => {}));
  };
}
async function tkRunPlan(plan, title){
  if (!directOn) { tkResult('Connect to the battery first.', true); return; }
  if (edBusy) { tkResult('The app is still reading the battery. Wait a few seconds and try again.', true); return; }
  tkAutoBackup();
  const done = [], fail = [], skipped = [];
  const total = plan.order.length;
  let stopped = -1;
  for (let i = 0; i < plan.order.length; i++) {
    if (!directOn) { stopped = i; break; }
    const it = plan.order[i], e = tkE(it.k), shown = tkShownOfRaw(e, it.raw), name = e[1].replace(/ \(.*\)$/, '');
    const chk = tkStepOk(it.k, it.raw);   // re-check against the live values right before writing
    if (chk.l === 'lock') { skipped.push(name + ': ' + chk.m); stopped = i + 1; break; }
    const inp = $('ed' + it.k); if (!inp) { skipped.push(name + ': not available'); continue; }
    inp.value = e[2] === 'b' ? String(it.raw) : String(edShow(e[2], it.raw));
    tkBatch = { label: 'Saving ' + (i + 1) + ' of ' + total + ': ' + name + '…', last: null };
    tkMsg(tkBatch.label, false);
    tkPreOk = true;
    try { await edWrite(it.k); } catch (x) {}
    const last = tkBatch.last; tkBatch = null; tkPreOk = false;
    if (edVals[it.k] === it.raw) done.push(name + ' = ' + tkShow(e, shown)); else { fail.push(name + ': ' + (last && last.t ? last.t.split('\n')[0].replace(/^Stopped: /, '') : 'not confirmed')); stopped = i + 1; break; }
  }
  // v102: stop at the first problem -- the remaining changes are left untouched (every step already made is a valid state)
  if (stopped >= 0) plan.order.slice(stopped).forEach(it => skipped.push(tkE(it.k)[1].replace(/ \(.*\)$/, '') + ': not attempted (stopped after a problem)'));
  plan.blocked.forEach(b => skipped.push(tkE(b.k)[1].replace(/ \(.*\)$/, '') + ': ' + b.why));
  tkMsg('', false); edRender();
  const bad = fail.length > 0;
  const skipTxt = skipped.length ? ' ' + skipped.length + ' skipped (see Details).' : '';
  tkResult((bad ? 'Done: ' + done.length + ' of ' + total + ' changed. ' + fail.length + ' failed.' + skipTxt : skipped.length ? 'Done: ' + done.length + ' change' + (done.length === 1 ? '' : 's') + ' saved and read back.' + skipTxt : 'Done: all ' + done.length + ' changes saved and read back.') +
    '\n\nWhat the BMS did, step by step:\n• ' + [].concat(done.map(x => '✓ ' + x), fail.map(x => '✗ ' + x), skipped.map(x => '– skipped ' + x)).join('\n• '), bad);
}
function tkFixAll(){
  const keys = tkFixPlanKeys(); if (!keys.length) return;
  const plan = tkBuildFixPlan(keys);
  tkPlanSheet('Fix to recommended', 'Sets each flagged value to the best value in its recommended range. Values marked "kept in order" are other levels of the same setting that must move too, so Level 1, 2 and 3 never clash.', plan, () => techRender());
}

/* ===== v101: automatic backups on the phone (last 5) + restore ===== */
function tkBackups(){ try { return JSON.parse(store.get('tkBackups') || '[]'); } catch (x) { return []; } }
function tkSaveBackup(why){
  const vals = {}; ED.forEach(e => { if (edVals[e[0]] !== undefined) vals[e[0]] = edVals[e[0]]; });
  if (!Object.keys(vals).length) return false;
  const L = tkBackups(); L.unshift({ t: Date.now(), why: why, cells: tkCellCount(), cap: Math.round(tkCap()), vals: vals });
  try { store.set('tkBackups', JSON.stringify(L.slice(0, 5))); } catch (x) { return false; }
  return true;
}
var tkBackedThisSession = false;
function tkAutoBackup(){ if (tkBackedThisSession || !tkLoaded()) return; if (tkSaveBackup('Automatic, before the first change')) tkBackedThisSession = true; }
function tkBackupSheet(){
  const L = tkBackups(), fmt = t => new Date(t).toLocaleString();
  const diffs = b => Object.keys(b.vals).filter(k => edVals[k] !== undefined && edVals[k] !== b.vals[k]).length;
  const ov = document.createElement('div'); ov.className = 'tkov';
  ov.innerHTML = '<div class="tksheet"><div class="tkgrab"></div><h3>Backups</h3><p class="tknow">The app saves every setting on this phone automatically before the first change each time you connect, and keeps the last 5.</p>' +
    (L.length ? '<ul class="tkplan">' + L.map((b, i) => '<li><b>' + fmt(b.t) + '</b><span>' + tkEsc(b.why || '') + ' · ' + b.cells + 'S ' + b.cap + ' Ah · ' + diffs(b) + ' differ from now</span><button type="button" class="tkb tksm" data-i="' + i + '"' + (diffs(b) ? '' : ' disabled') + '>Restore</button></li>').join('') + '</ul>' : '<p class="tknow">No backups yet.</p>') +
    '<div class="tkbtn"><button class="tkb" type="button" id="tkBC">Close</button><button class="tkb" type="button" id="tkBF">Download file</button><button class="btn" type="button" id="tkBN">Back up now</button></div></div>';
  document.body.appendChild(ov);
  ov.querySelector('#tkBC').onclick = () => ov.remove();
  ov.querySelector('#tkBF').onclick = () => edBackup();
  ov.querySelector('#tkBN').onclick = () => { const ok = tkSaveBackup('Saved by hand'); ov.remove(); if (ok) tkBackupSheet(); else tkResult('Read the settings first.', true); };
  ov.querySelectorAll('[data-i]').forEach(btn => btn.onclick = () => {
    const b = L[Number(btn.dataset.i)]; ov.remove();
    if (b.cells !== tkCellCount()) { tkResult('This backup is from a ' + b.cells + 'S battery but this one is ' + tkCellCount() + 'S. Not restored.', true); return; }
    const targets = {}; Object.keys(b.vals).forEach(k => { if (edVals[k] !== undefined && edVals[k] !== b.vals[k] && tkE(Number(k))) targets[k] = b.vals[k]; });
    const sim = tkSimulate(targets);
    tkPlanSheet('Restore ' + fmt(b.t), 'Puts these settings back to how they were in this backup. Critical values are never restored.', sim, () => techRender());
  });
}

/* ===== v101: battery health card ===== */
function tkHealthHtml(){
  const Lv = (typeof live !== 'undefined') ? live : null; if (!Lv) return '';
  const u32 = a => { const h = regAt(a), l = regAt(a + 1); return (h === undefined || l === undefined) ? undefined : (h * 65536 + l) / 1000; };
  const cap = tkCap(), cyc = Number(Lv.cycles), tc = u32(0x010D), td = u32(0x010F);   // Daly mapping: 0x10D charged, 0x10F discharged
  const cells = (Array.isArray(Lv.cells) ? Lv.cells : []).filter(x => x > 0), soc = Number(Lv.soc);
  const rows = [], notes = [];
  let grade = 'ok';
  const up = g => { if (g === 'bad' || (g === 'warn' && grade === 'ok')) grade = g; };
  if (Number.isFinite(cyc)) { const used = cyc / CYCLE_RATING * 100; rows.push(['Charge cycles', cyc + ' (about ' + used.toFixed(0) + '% of a ' + CYCLE_RATING + '-cycle life)', used > 80 ? 'warn' : 'ok']); if (used > 80) up('warn'); }
  if (td !== undefined && tkCapKnown()) rows.push(['Energy through the battery', Math.round(td) + ' Ah out = ' + (td / cap).toFixed(0) + ' full cycles', '']);
  if (tc !== undefined && td !== undefined && tc > 0) { const r = td / tc; if (r > 1.02) { rows.push(['Charged vs discharged', 'Discharged ' + ((r - 1) * 100).toFixed(1) + '% more than charged', 'bad']); notes.push('More out than in is impossible for a real battery: the BMS current sensor reads wrong, so the % charge will drift. Recalibrate the current reading.'); up('bad'); } else rows.push(['Charged vs discharged', (r * 100).toFixed(1) + '% (normal is a little under 100%)', 'ok']); }
  if (cells.length >= 3) {
    const mx = Math.max.apply(null, cells), mn = Math.min.apply(null, cells), diff = mx - mn, hi = cells.indexOf(mx) + 1, lo = cells.indexOf(mn) + 1;
    const sorted = cells.slice().sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)];
    const top = Number.isFinite(soc) && soc >= 90;
    const lim = top ? 50 : 30, g = diff > lim * 2 ? 'bad' : diff > lim ? 'warn' : 'ok'; up(g);
    rows.push(['Cell balance', diff + ' mV between cell ' + hi + ' (highest) and cell ' + lo + ' (lowest)', g]);
    const out = cells.map((v, i) => [i + 1, v - med]).filter(x => Math.abs(x[1]) >= Math.max(20, diff * 0.6) && diff >= 20);
    if (out.length === 1) notes.push('Cell ' + out[0][0] + ' sits ' + Math.abs(out[0][1]) + ' mV ' + (out[0][1] > 0 ? 'above' : 'below') + ' the others. ' + (out[0][1] > 0 ? 'A cell that keeps running high near full charge is the first to trip over-voltage and limits the whole pack; check it after a full charge.' : 'A cell that keeps running low may be weaker (lower capacity) or have a poor connection; check its busbar and balance lead.'));
    if (!top && diff > lim) notes.push('Cell differences are most meaningful near full charge. Re-check after the battery reaches 95-100%.');
  }
  const tMax = Number(Lv.tMax), tMin = Number(Lv.tMin);
  if (Number.isFinite(tMax)) { const g = tMax > 45 ? 'bad' : tMax > 35 ? 'warn' : 'ok'; up(g); rows.push(['Cell temperature', tMax + (Number.isFinite(tMin) && tMin !== tMax ? ' / ' + tMin : '') + ' °C', g]); if (tMax > 35) notes.push('Batteries age much faster above 35-40 °C. Improve ventilation or move the battery somewhere cooler.'); }
  if (!rows.length) return '';
  const head = grade === 'bad' ? 'Needs attention' : grade === 'warn' ? 'Worth watching' : 'Looks healthy';
  return '<div class="tkhealth ' + grade + '"><div class="tkhh"><b>Battery health</b><em class="chip ' + grade + '">' + head + '</em></div>' +
    rows.map(r => '<div class="tkhr"><span>' + r[0] + '</span><b class="' + (r[2] || '') + '">' + r[1] + '</b></div>').join('') +
    (notes.length ? '<ul class="tkhn">' + notes.map(n => '<li>' + n + '</li>').join('') + '</ul>' : '') +
    '<p class="tkhf">This BMS does not measure true capacity (state of health); it only knows the rated capacity set in it' + (tkCapKnown() ? ' (' + Math.round(cap) + ' Ah)' : ', which is not set') + '.</p>' +
    '<button type="button" class="tkb" data-tk="report">Service report</button></div>';
}

/* ===== v101: service report ===== */
function tkReportText(){
  const Lv = (typeof live !== 'undefined' && live) ? live : {}, L = [], cells = (Array.isArray(Lv.cells) ? Lv.cells : []).filter(x => x > 0);
  const u32 = a => { const h = regAt(a), l = regAt(a + 1); return (h === undefined || l === undefined) ? undefined : (h * 65536 + l) / 1000; };
  L.push('DALY BMS SERVICE REPORT', new Date().toLocaleString() + '   (app ' + TK_VERSION + ')', '');
  L.push('BATTERY', 'Cells: ' + (tkCellsKnown() ? tkCellCount() + 'S' : 'unknown') + '   Rated: ' + (tkCapKnown() ? Math.round(tkCap()) + ' Ah' : 'not set in BMS') + '   Cycles: ' + (Lv.cycles !== undefined ? Lv.cycles : '—'));
  L.push('Pack: ' + (Number.isFinite(Number(Lv.v)) ? Number(Lv.v).toFixed(2) + ' V' : '—') + '   Current: ' + (Number.isFinite(Number(Lv.a)) ? Number(Lv.a).toFixed(1) + ' A' : '—') + '   Charge: ' + (Number.isFinite(Number(Lv.soc)) ? Number(Lv.soc).toFixed(0) + ' %' : '—') + '   Temp: ' + (Lv.tMax !== undefined ? Lv.tMax + '/' + Lv.tMin + ' °C' : '—'));
  const tc = u32(0x010D), td = u32(0x010F); if (tc !== undefined && td !== undefined) L.push('Lifetime: ' + Math.round(tc) + ' Ah charged / ' + Math.round(td) + ' Ah discharged');
  if (cells.length) { const mx = Math.max.apply(null, cells), mn = Math.min.apply(null, cells); L.push('Cells (mV): ' + cells.map((v, i) => (i + 1) + ':' + v).join('  '), 'Cell difference: ' + (mx - mn) + ' mV (high cell ' + (cells.indexOf(mx) + 1) + ', low cell ' + (cells.indexOf(mn) + 1) + ')'); }
  if (Lv.fault) L.push('BMS FAULT: ' + Lv.fault);
  const c = tkCounts(); L.push('', 'SETTINGS CHECK', c.crit + ' critical, ' + c.bad + ' unsafe, ' + c.warn + ' to improve');
  const word = { crit: 'CRITICAL', bad: 'UNSAFE', warn: 'improve', ok: 'ok' };
  TK_SEC.forEach(sec => {
    const lines = [];
    sec[1].forEach(it => it[1].forEach((k, i) => {
      const e = tkE(k); if (!e) return; const v = tkVal(e); if (v === undefined) return;
      const st = tkState(e), pf = tkPref(k), lbl = it[1].length > 1 ? it[0] + ' ' + (it[2] ? it[2][i] : (it[0] === 'Low charge level' ? TK_LBL_SOC : TK_LBL)[i]) : it[0];
      lines.push((st && st !== 'ok' ? '! ' : '  ') + lbl + ': ' + tkShow(e, v) + (pf ? '  [suggested ' + tkRng(e, pf) + ']' : '') + (st && st !== 'ok' ? '  ' + word[st] : ''));
    }));
    if (lines.length) L.push('', sec[0].toUpperCase()); L.push.apply(L, lines);
  });
  let log = []; try { log = JSON.parse(store.get('dalyEdits') || '[]'); } catch (x) {}
  if (log.length) { L.push('', 'CHANGES MADE FROM THIS PHONE (latest 15)'); log.slice(-15).forEach(x => L.push('  ' + x)); }
  L.push('', 'Suggested ranges: LiFePO4 cell datasheets (e.g. EVE LF105) and published ageing studies. Generated by the Daly BMS technician app.');
  return L.join('\n');
}
function tkReport(){
  if (!tkLoaded()) { tkResult('Read the settings first.', true); return; }
  const txt = tkReportText(), ov = document.createElement('div'); ov.className = 'tkov';
  ov.innerHTML = '<div class="tksheet tkrep"><div class="tkgrab"></div><h3>Service report</h3><pre id="tkRepT"></pre>' +
    '<div class="tkbtn"><button class="tkb" type="button" id="tkRC">Close</button><button class="tkb" type="button" id="tkRF">Save file</button><button class="btn" type="button" id="tkRCp">Copy text</button></div><p class="tknow" id="tkRM"></p></div>';
  document.body.appendChild(ov);
  ov.querySelector('#tkRepT').textContent = txt;
  ov.querySelector('#tkRC').onclick = () => ov.remove();
  ov.querySelector('#tkRF').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = 'bms-service-report-' + new Date().toISOString().slice(0, 10) + '.txt'; a.click(); };
  ov.querySelector('#tkRCp').onclick = async () => {
    let ok = false; try { await navigator.clipboard.writeText(txt); ok = true; } catch (x) {}
    if (!ok) { const r = document.createRange(); r.selectNodeContents(ov.querySelector('#tkRepT')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); try { ok = document.execCommand('copy'); } catch (x) {} }
    ov.querySelector('#tkRM').textContent = ok ? 'Copied. Paste it into WhatsApp, email or notes.' : 'Could not copy automatically: the text is selected, use your phone\'s Copy.';
  };
}

function techEnter(){ techRender(); if (directOn && !tkLoaded() && !edBusy) edReadAll(); }
$('tkBody').addEventListener('click', ev => {
  const t = ev.target.closest('[data-tk]'); if (!t) return; const a = t.dataset.tk;
  if (a === 'open') tkOpen(Number(t.dataset.k));
  else if (a === 'sec') { const i = Number(t.dataset.i); if (tkSecOpen.has(i)) tkSecOpen.delete(i); else tkSecOpen.add(i); techRender(); }
  else if (a === 'read') edReadAll();
  else if (a === 'backup') edBackup();
  else if (a === 'fixall') tkFixAll();
  else if (a === 'bestall') tkBestAll();
  else if (a === 'backups') tkBackupSheet();
  else if (a === 'report') tkReport();
  else if (a === 'connect') directToggle().then(() => { techEnter(); });
});
{ const _er = edRender; edRender = function(){ _er(); try { techRender(); tkHomeRender(); } catch (x) {} }; }
// Final messages (pop) go to the result sheet instead of alert(); progress lines go to the one-line status bar.
var tkPopped = false, tkLastSay = null;
{ const _es = edSay; edSay = function(t, bad, pop){ _es(t, bad, false); try { tkLastSay = { t: t, bad: bad }; if (pop) tkPopped = true; if (tkBatch) { tkBatch.last = { t: t, bad: bad }; if (!pop) tkMsg(tkBatch.label, false); return; } if (pop) { tkMsg('', false); tkResult(t, bad); } else tkMsg(t, bad); } catch (x) {} }; }
