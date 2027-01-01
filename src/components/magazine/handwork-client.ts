
export function gridKeyboard(cells: HTMLElement[], columns: number) {
  const enabled = cells.filter(c => !(c as HTMLButtonElement).disabled && c.dataset.fixed === undefined);
  if (!enabled.length) return;
  const set = (active: HTMLElement) => cells.forEach(c => { c.tabIndex = c === active ? 0 : -1; });
  set(enabled[0]);
  cells.forEach((cell, i) => {
    cell.addEventListener("focus", () => { if (enabled.includes(cell)) set(cell); });
    cell.addEventListener("keydown", event => {
      const moves: Record<string,[number,number]> = {
        ArrowUp:[-1,0], ArrowDown:[1,0], ArrowLeft:[0,-1], ArrowRight:[0,1]
      };
      let next: HTMLElement | undefined;
      if (event.key === "Home") next = enabled[0];
      else if (event.key === "End") next = enabled[enabled.length-1];
      else if (moves[event.key]) {
        const [dr,dc]=moves[event.key];
        let r=Math.floor(i/columns)+dr, c=i%columns+dc;
        while(r>=0 && c>=0 && c<columns && r*columns+c<cells.length) {
          const candidate=cells[r*columns+c];
          if(enabled.includes(candidate)){next=candidate;break;}
          r+=dr; c+=dc;
        }
      } else return;
      event.preventDefault();
      if(next){set(next);next.focus();}
    });
  });
}

export function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}
