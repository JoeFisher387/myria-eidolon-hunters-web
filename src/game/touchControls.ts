/** An on-screen D-pad + action button for touch devices, driving the same InputManager.held
 * state a physical keyboard would - so OverworldScene/BuildingInteriorScene/BattleScene need no
 * separate touch-input code path. */

import type { InputManager } from "../engine/input";

const DPAD_BUTTONS: Array<{ cls: string; key: string; glyph: string }> = [
  { cls: "up", key: "ArrowUp", glyph: "▲" },
  { cls: "down", key: "ArrowDown", glyph: "▼" },
  { cls: "left", key: "ArrowLeft", glyph: "◀" },
  { cls: "right", key: "ArrowRight", glyph: "▶" },
];

export class TouchControls {
  private root: HTMLDivElement;

  constructor(container: HTMLElement, input: InputManager) {
    this.root = document.createElement("div");
    this.root.className = "touch-controls";

    const dpad = document.createElement("div");
    dpad.className = "dpad";
    for (const { cls, key, glyph } of DPAD_BUTTONS) {
      const btn = document.createElement("button");
      btn.className = `dpad-btn ${cls}`;
      btn.textContent = glyph;
      bindHoldButton(btn, () => input.press(key), () => input.release(key));
      dpad.appendChild(btn);
    }
    this.root.appendChild(dpad);

    const actionBtn = document.createElement("button");
    actionBtn.className = "action-btn-touch";
    actionBtn.textContent = "A";
    bindHoldButton(actionBtn, () => input.press(" "), () => input.release(" "));
    this.root.appendChild(actionBtn);

    container.appendChild(this.root);
  }

  setHidden(hidden: boolean): void {
    this.root.classList.toggle("hidden", hidden);
  }
}

function bindHoldButton(el: HTMLButtonElement, onDown: () => void, onUp: () => void): void {
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    onDown();
  });
  el.addEventListener("pointerup", () => onUp());
  el.addEventListener("pointercancel", () => onUp());
  el.addEventListener("contextmenu", (e) => e.preventDefault());
}
