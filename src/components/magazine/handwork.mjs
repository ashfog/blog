// Pure state models for weaving, packing and courtyard channels.

/** @param {number} rows @param {number} cols @param {"plain"|"twill"|"basket"} kind */
export function weavePattern(rows, cols, kind) {
  return Array.from({length: rows}, (_, r) => Array.from({length: cols}, (_, c) => {
    if (kind === "plain") return (r + c) % 2 === 0 ? "1" : "0";
    if (kind === "twill") return (((c - r) % 4) + 4) % 4 < 2 ? "1" : "0";
    return (Math.floor(r / 2) + Math.floor(c / 2)) % 2 === 0 ? "1" : "0";
  }).join(""));
}

/** @param {string[]} pattern @param {number} r @param {number} c */
export function flipCrossing(pattern, r, c) {
  if (!pattern[r] || c < 0 || c >= pattern[r].length) return pattern.slice();
  return pattern.map((row, i) => i === r ? row.slice(0,c) + (row[c] === "1" ? "0" : "1") + row.slice(c+1) : row);
}

/** The reverse, as seen after turning the mat over around its vertical axis. */
/** @param {string[]} pattern */
export function reverseWeave(pattern) {
  return pattern.map(row => Array.from(row).reverse().map(v => v === "1" ? "0" : "1").join(""));
}

/**
 * Measure exposed runs where the same strip remains on top.
 * @param {string[]} pattern
 */
export function weaveStats(pattern) {
  let changes = 0;
  let longest = 0;
  const horizontal = pattern;
  const vertical = Array.from({length: pattern[0]?.length ?? 0}, (_, c) => pattern.map(row => row[c]).join(""));
  for (const [lines, exposed] of [[horizontal,"1"],[vertical,"0"]]) {
    for (const row of /** @type {string[]} */ (lines)) {
      let run = 0;
      for (let i=0;i<row.length;i++) {
        run = row[i] === exposed ? run + 1 : 0;
        longest = Math.max(longest, run);
        if (i>0 && row[i] !== row[i-1]) changes++;
      }
    }
  }
  return { changes, longest };
}

/**
 * @typedef {{id:string,size:number}} PackItem
 * @param {PackItem[]} items @param {number} capacity @param {string[]} selected @param {string} id
 */
export function togglePack(items, capacity, selected, id) {
  const item = items.find(i => i.id === id);
  if (!item) return {selected: selected.slice(), ok:false, missing:0};
  if (selected.includes(id)) return {selected:selected.filter(s=>s!==id),ok:true,missing:0};
  const used = packUsed(items, selected);
  if (used + item.size > capacity) return {selected:selected.slice(),ok:false,missing:used+item.size-capacity};
  return {selected:[...selected,id],ok:true,missing:0};
}

/** @param {PackItem[]} items @param {string[]} selected */
export function packUsed(items, selected) {
  return items.filter(i=>selected.includes(i.id)).reduce((n,i)=>n+i.size,0);
}

// Clockwise directions: north, east, south, west.
export const directions = [1,2,4,8];
const baseShapes = {s:1|4, l:1|2, t:8|1|2, x:15, "#":0};

/** @param {string} code @param {number} turns */
export function rotateChannel(code, turns=1) {
  if (code === "#" || code === "x") return code;
  const turn = (Number(code[1]) + turns) % 4;
  return code[0] + ((turn+4)%4);
}

/** @param {string} code */
export function channelMask(code) {
  if (!(code[0] in baseShapes)) return 0;
  let mask = baseShapes[/** @type {keyof typeof baseShapes} */ (code[0])];
  const turns = code === "#" || code === "x" ? 0 : Number(code[1]);
  for (let i=0;i<turns;i++) mask = ((mask << 1) & 15) | (mask >> 3);
  return mask;
}

/**
 * @param {string[][]} grid @param {number} inlet @param {{row:number}[]} outlets
 */
export function channelFlow(grid, inlet, outlets) {
  const rows=grid.length, cols=grid[0]?.length ?? 0;
  const wet=new Set();
  const queue=[];
  if (channelMask(grid[inlet]?.[0] ?? "#") & 8) {
    wet.add(inlet*cols);
    queue.push([inlet,0]);
  }
  const delta=[[-1,0],[0,1],[1,0],[0,-1]];
  let leaks=0;
  const reached=new Set();
  while(queue.length) {
    const [r,c]=queue.shift();
    const mask=channelMask(grid[r][c]);
    for(let d=0;d<4;d++) {
      if(!(mask & directions[d]))continue;
      const nr=r+delta[d][0], nc=c+delta[d][1];
      if(d===3 && c===0 && r===inlet)continue;
      const oi=outlets.findIndex(o=>o.row===r);
      if(d===1 && c===cols-1 && oi>=0){reached.add(oi);continue;}
      if(nr>=0 && nr<rows && nc>=0 && nc<cols && (channelMask(grid[nr][nc]) & directions[(d+2)%4])) {
        const key=nr*cols+nc;
        if(!wet.has(key)){wet.add(key);queue.push([nr,nc]);}
      } else leaks++;
    }
  }
  return {wet:Array.from(wet).sort((a,b)=>a-b), reached:Array.from(reached).sort((a,b)=>a-b), leaks,
    complete:outlets.length>0 && reached.size===outlets.length};
}
