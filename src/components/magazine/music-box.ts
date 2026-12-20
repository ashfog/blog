// One plucked note per beat. Schedule against the audio clock, not the paint rate.
const frequencies = [0, 261.626, 293.665, 329.628, 391.995, 440];
const names = ["–", "C4", "D4", "E4", "G4", "A4"];
let stopPlaying: (() => void) | undefined;

function pluck(ctx: AudioContext, out: GainNode, frequency: number, at: number, beat: number) {
  // Give the two higher partials shorter tails for a light, struck-metal attack.
  for (const [ratio, strength, decay] of [[1, .7, .94], [2.004, .19, .52], [4.013, .07, .24]]) {
    const osc = ctx.createOscillator();
    const envelope = ctx.createGain();
    const end = at + Math.min(.9, beat) * decay;
    osc.frequency.value = frequency * ratio;
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(strength, at + .006);
    envelope.gain.exponentialRampToValueAtTime(.0001, end);
    osc.connect(envelope).connect(out);
    osc.start(at);
    osc.stop(end);
  }
}

document.addEventListener("visibilitychange", () => { if (document.hidden) stopPlaying?.(); });
window.addEventListener("pagehide", () => stopPlaying?.());

export function initMusicBox(box: HTMLElement) {
  const zh = box.dataset.locale === "zh";
  const beats = Array.from(box.querySelectorAll<HTMLElement>(".beat"));
  const original = beats.map(beat => Number(beat.dataset.note));
  const notes = [...original];
  const buttons = Array.from(box.querySelectorAll<HTMLButtonElement>("[data-pitch]"));
  const player = box.querySelector<HTMLButtonElement>("[data-play]")!;
  const action = player.querySelector("[data-action]")!;
  const message = box.querySelector(".message")!;
  const volume = box.querySelector<HTMLInputElement>('input[type="range"]')!;
  const seconds = 60 / Number(box.dataset.tempo);
  const level = () => Number(volume.value) / 400;
  let audio: AudioContext | undefined;
  let master: GainNode | undefined;
  let frame = 0;
  let current = -1;

  function highlight(index: number) {
    if (current === index) return;
    beats[current]?.removeAttribute("data-current");
    beats[index]?.setAttribute("data-current", "");
    current = index;
  }

  function stop() {
    if (!audio) return;
    const ctx = audio;
    audio = undefined;
    stopPlaying = undefined;
    // Ramp down before closing the context, including notes scheduled in the future.
    master?.gain.setTargetAtTime(0, ctx.currentTime, .004);
    master = undefined;
    window.setTimeout(() => { if (ctx.state !== "closed") void ctx.close(); }, 30);
    cancelAnimationFrame(frame);
    highlight(-1);
    box.removeAttribute("data-playing");
    action.textContent = zh ? "播放" : "Play";
  }

  async function play() {
    if (audio) return stop();
    if (!notes.some(Boolean)) {
      message.textContent = zh ? "纸带上全是休止，先打一个孔吧。" : "All rests. Punch a hole first.";
      return;
    }
    stopPlaying?.();
    message.textContent = "";
    let ctx: AudioContext | undefined;
    try {
      ctx = new AudioContext();
      audio = ctx;
      stopPlaying = stop;
      box.setAttribute("data-playing", "");
      action.textContent = zh ? "停止" : "Stop";
      await ctx.resume();
      // A different box, a restore or a second press can cancel a pending resume.
      if (ctx !== audio) return;
      ctx.addEventListener("statechange", () => {
        if (ctx === audio && ctx?.state !== "running") stop();
      });
      master = ctx.createGain();
      master.gain.value = level();
      master.connect(ctx.destination);
      const start = ctx.currentTime + .04;
      for (const [index, note] of notes.entries()) {
        if (note) pluck(ctx, master, frequencies[note], start + index * seconds, seconds);
      }
      function tick() {
        if (!audio || ctx !== audio) return;
        const index = Math.floor((audio.currentTime - start) / seconds);
        if (index >= notes.length) return stop();
        highlight(index);
        frame = requestAnimationFrame(tick);
      }
      tick();
    } catch {
      if (audio !== ctx) return;
      stop();
      message.textContent = zh ? "暂时无法发声，仍可按纸带上的音名读谱。" : "Audio unavailable. Read the note names on the roll.";
    }
  }

  function setNote(index: number, pitch: number) {
    notes[index] = pitch;
    const beat = beats[index];
    beat.querySelector(".readout")!.textContent = names[pitch];
    for (const button of beat.querySelectorAll<HTMLButtonElement>("[data-pitch]")) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.pitch) === pitch));
    }
  }

  // A single Tab stop for the whole roll. Left/right follow time across a line break.
  let entry = buttons[5 - (notes[0] || 1)];
  entry.tabIndex = 0;
  buttons.forEach((button, position) => {
    const index = Math.floor(position / 5);
    const pitch = Number(button.dataset.pitch);
    button.disabled = false;
    button.addEventListener("focus", () => {
      entry.tabIndex = -1;
      entry = button;
      entry.tabIndex = 0;
    });
    button.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const offsets: Record<string, number> = {
        ArrowLeft: -5, ArrowRight: 5, ArrowUp: pitch === 5 ? 0 : -1, ArrowDown: pitch === 1 ? 0 : 1
      };
      if (!(event.key in offsets)) return;
      event.preventDefault();
      buttons[position + offsets[event.key]]?.focus();
    });
    button.addEventListener("click", () => {
      stop();
      const next = notes[index] === pitch ? 0 : pitch;
      setNote(index, next);
      const name = next ? names[next] : (zh ? "休止" : "rest");
      message.textContent = zh ? `第 ${index + 1} 拍 · ${name}` : `Beat ${index + 1} · ${name}`;
    });
  });
  player.addEventListener("click", play);
  box.querySelector("[data-restore]")!.addEventListener("click", () => {
    stop();
    original.forEach((note, index) => setNote(index, note));
    message.textContent = zh ? "已还原原曲。" : "Original tune restored.";
  });
  volume.addEventListener("input", () => {
    if (audio && master) master.gain.setTargetAtTime(level(), audio.currentTime, .01);
  });
  box.querySelector<HTMLElement>(".controls")!.hidden = false;
  box.querySelector<HTMLElement>(".guide span")!.hidden = false;
}
