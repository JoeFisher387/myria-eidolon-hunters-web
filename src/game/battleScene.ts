import type { Scene } from "../engine/game";
import type { InputManager, Direction } from "../engine/input";
import type { EidolonInstance } from "../data/types";
import { BattleSession, type BattleActionResult, type BattleOutcome } from "../battle/battleSession";
import { getSpecies } from "../data/speciesRegistry";
import { getMove } from "../data/moveRegistry";
import { getItem, tryGetItem } from "../data/itemRegistry";
import { colorForTypes } from "../engine/typeColors";
import { drawCreatureSprite } from "../engine/creatureSprite";
import { computeCaptureChance } from "../battle/captureCalculator";
import type { GameState } from "./gameState";
import { consumeItem, addToParty, nextInstanceId } from "./gameState";

export interface BattleResult {
  outcome: BattleOutcome;
  destination?: "Party" | "Storage";
  evolved?: { from: string; to: string };
  crownsWon?: number;
}

export class BattleScene implements Scene {
  private session: BattleSession;
  private state: GameState;
  private container: HTMLElement;
  private root: HTMLDivElement;
  private logEl: HTMLDivElement;
  private moveGridEl: HTMLDivElement;
  private actionsEl: HTMLDivElement;
  private pickerEl: HTMLDivElement;
  private onEnd: (result: BattleResult) => void;
  private ended = false;

  /** While true, both move/action buttons are hidden and the keyboard confirm/cancel/move
   * handlers are inert - the player watches each queued log line land in turn (one per attacker,
   * plus status/faint lines) instead of the whole exchange dumping onto screen at once. */
  private revealing = false;
  private static readonly LOG_REVEAL_DELAY_MS = 1100;

  // Arrow-key navigation over whichever buttons are currently on screen (mouse/tap keeps working
  // unchanged - this just calls the same button's own click handler).
  private focusables: HTMLButtonElement[] = [];
  private focusIndex = 0;
  private prevDir: Direction | null = null;
  private prevConfirm = false;
  private prevCancel = false;
  private inputPrimed = false;

  constructor(state: GameState, session: BattleSession, container: HTMLElement, onEnd: (result: BattleResult) => void) {
    this.state = state;
    this.session = session;
    this.container = container;
    this.onEnd = onEnd;

    this.root = document.createElement("div");
    this.root.className = "battle-panel";

    this.logEl = document.createElement("div");
    this.logEl.className = "battle-log";

    this.moveGridEl = document.createElement("div");
    this.moveGridEl.className = "battle-moves";

    this.actionsEl = document.createElement("div");
    this.actionsEl.className = "battle-actions";

    this.pickerEl = document.createElement("div");
    this.pickerEl.className = "battle-picker hidden";

    this.root.appendChild(this.logEl);
    this.root.appendChild(this.moveGridEl);
    this.root.appendChild(this.actionsEl);
    this.root.appendChild(this.pickerEl);

    this.renderLog(["A wild Eidolon appeared!"]);
    this.renderActions();
    this.renderMoveGrid();
    this.refreshFocusables();
  }

  onEnter(): void {
    this.container.appendChild(this.root);
  }

  onExit(): void {
    this.root.remove();
  }

  update(_dt: number, input: InputManager): void {
    if (this.revealing) return;
    if (!this.inputPrimed) {
      // The same keypress that opened this battle (e.g. Space to challenge a Gym) is often still
      // physically held on this first frame - seed from it instead of reading it as a fresh
      // confirm/cancel/move, or the battle would auto-submit a move before the player chooses one.
      this.prevDir = input.getDirection();
      this.prevConfirm = input.isConfirmPressed();
      this.prevCancel = input.isCancelPressed();
      this.inputPrimed = true;
      return;
    }

    const dir = input.getDirection();
    if (dir && dir !== this.prevDir) {
      this.moveFocus(dir === "Right" || dir === "Down" ? 1 : -1);
    }
    this.prevDir = dir;

    const confirming = input.isConfirmPressed();
    if (confirming && !this.prevConfirm) this.focusables[this.focusIndex]?.click();
    this.prevConfirm = confirming;

    const canceling = input.isCancelPressed();
    if (canceling && !this.prevCancel) this.pickerEl.querySelector<HTMLButtonElement>(".picker-row.cancel")?.click();
    this.prevCancel = canceling;
  }

  private moveFocus(delta: number): void {
    if (this.focusables.length === 0) return;
    this.focusIndex = (this.focusIndex + delta + this.focusables.length) % this.focusables.length;
    this.applyFocusHighlight();
  }

  /** Rebuilds the focusable list from whatever's currently on screen (the switch picker when it's
   * open, otherwise the move grid + action row) and re-applies the highlight. Call after any
   * render that adds/removes/hides buttons. */
  private refreshFocusables(): void {
    // Clear every button's highlight first - the move/action buttons and the picker's rows are
    // separate groups that render independently, so a stale ring can otherwise survive on a
    // button in the group that's no longer the active one (e.g. "Switch" behind the open picker).
    for (const el of [this.moveGridEl, this.actionsEl, this.pickerEl]) {
      el.querySelectorAll("button").forEach((btn) => btn.classList.remove("kb-focused"));
    }

    const pickerVisible = !this.pickerEl.classList.contains("hidden");
    const source = pickerVisible
      ? [this.pickerEl]
      : [this.moveGridEl, this.actionsEl];
    this.focusables = source.flatMap((el) => Array.from(el.querySelectorAll<HTMLButtonElement>("button"))).filter((btn) => !btn.disabled);
    this.focusIndex = Math.min(this.focusIndex, Math.max(0, this.focusables.length - 1));
    this.applyFocusHighlight();
  }

  private applyFocusHighlight(): void {
    this.focusables.forEach((btn, i) => btn.classList.toggle("kb-focused", i === this.focusIndex));
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.fillStyle = "#14161f";
    ctx.fillRect(0, 0, width, height);

    this.renderCombatant(ctx, this.session.opponent, width * 0.72, height * 0.28, true);
    this.renderCombatant(ctx, this.session.player, width * 0.28, height * 0.62, false);
  }

  private renderCombatant(ctx: CanvasRenderingContext2D, instance: EidolonInstance, cx: number, cy: number, isFoe: boolean): void {
    const species = getSpecies(instance.speciesId);
    const radius = isFoe ? 44 : 52;
    drawCreatureSprite(ctx, cx, cy, radius, species.id, species.typeIds);

    const barWidth = 150;
    const barX = cx - barWidth / 2;
    const barY = cy + radius + 14;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(`${species.displayName} Lv.${instance.level}`, cx, barY - 6);

    ctx.fillStyle = "#333";
    ctx.fillRect(barX, barY, barWidth, 10);
    const hpFraction = Math.max(0, instance.currentHP / instance.stats.HP);
    ctx.fillStyle = hpFraction > 0.5 ? "#4caf50" : hpFraction > 0.2 ? "#e0a030" : "#d9432e";
    ctx.fillRect(barX, barY, barWidth * hpFraction, 10);
    ctx.strokeStyle = "#000";
    ctx.strokeRect(barX, barY, barWidth, 10);

    ctx.fillStyle = "#ccc";
    ctx.font = "11px sans-serif";
    ctx.fillText(`${instance.currentHP}/${instance.stats.HP} HP`, cx, barY + 22);
  }

  private renderLog(lines: string[]): void {
    this.logEl.innerHTML = "";
    for (const line of lines) {
      const p = document.createElement("div");
      p.textContent = line;
      this.logEl.appendChild(p);
    }
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  /** Clears the log and reveals it one line at a time with a forced pause between each, so the
   * player watches their move land, then the foe's, then any status/faint lines, rather than
   * seeing the whole exchange appear at once. Hides the move/action buttons for the duration -
   * onComplete is responsible for bringing them back. */
  private beginLogReveal(lines: string[], onComplete: () => void): void {
    this.logEl.innerHTML = "";
    this.moveGridEl.innerHTML = "";
    this.actionsEl.innerHTML = "";
    this.focusables = [];

    if (lines.length === 0) {
      onComplete();
      return;
    }

    this.revealing = true;
    let i = 0;
    const showNext = () => {
      const p = document.createElement("div");
      p.textContent = lines[i];
      this.logEl.appendChild(p);
      this.logEl.scrollTop = this.logEl.scrollHeight;
      i += 1;
      if (i < lines.length) {
        setTimeout(showNext, BattleScene.LOG_REVEAL_DELAY_MS);
      } else {
        setTimeout(() => {
          this.revealing = false;
          onComplete();
        }, BattleScene.LOG_REVEAL_DELAY_MS);
      }
    };
    showNext();
  }

  private button(text: string, className: string, onClick: () => void): HTMLButtonElement {
    const btn = document.createElement("button");
    btn.textContent = text;
    btn.className = className;
    btn.onclick = onClick;
    return btn;
  }

  private renderMoveGrid(): void {
    this.moveGridEl.innerHTML = "";
    if (this.session.pendingPlayerSwitch) return;
    for (const moveId of this.session.player.moves) {
      const move = getMove(moveId);
      const btn = this.button(`${move.displayName}`, "move-button", () => this.handleAction(() => this.session.submitMove(moveId)));
      btn.style.borderColor = colorFor(move.typeId);
      this.moveGridEl.appendChild(btn);
    }
  }

  private renderActions(): void {
    this.actionsEl.innerHTML = "";
    if (this.session.pendingPlayerSwitch) {
      this.openSwitchPicker(true);
      return;
    }

    if (this.session.opponentKind === "Wild") {
      const captureItemId = firstCaptureItem(this.state);
      const captureBtn = this.button(captureItemId ? `Capture (${getItem(captureItemId).displayName})` : "Capture (none left)", "action-button capture", () => {
        if (!captureItemId) return;
        this.handleCapture(captureItemId);
      });
      captureBtn.disabled = !captureItemId;
      this.actionsEl.appendChild(captureBtn);
    }

    const switchBtn = this.button("Switch", "action-button switch", () => this.openSwitchPicker(false));
    this.actionsEl.appendChild(switchBtn);

    // No running from a Trainer/Gym battle - matches the Capture restriction just above.
    if (this.session.opponentKind !== "Trainer") {
      const fleeBtn = this.button("Flee", "action-button flee", () => this.handleAction(() => this.session.flee()));
      this.actionsEl.appendChild(fleeBtn);
    }
  }

  private openSwitchPicker(forced: boolean): void {
    this.pickerEl.innerHTML = "";
    this.pickerEl.classList.remove("hidden");

    const title = document.createElement("div");
    title.className = "picker-title";
    title.textContent = "Choose your Eidolon";
    this.pickerEl.appendChild(title);

    this.session.party.forEach((p, index) => {
      if (index === this.session.playerIndex) return;
      if (p.currentHP <= 0) return;
      const species = getSpecies(p.speciesId);
      const row = this.button(`${species.displayName} Lv.${p.level} (${p.currentHP}/${p.stats.HP})`, "picker-row", () => {
        this.pickerEl.classList.add("hidden");
        this.handleAction(() => this.session.submitSwitch(index));
      });
      this.pickerEl.appendChild(row);
    });

    if (!forced) {
      const cancel = this.button("Cancel", "picker-row cancel", () => {
        this.pickerEl.classList.add("hidden");
        this.refreshFocusables();
      });
      this.pickerEl.appendChild(cancel);
    } else if (this.session.opponentKind !== "Trainer") {
      // A forced switch mid-Trainer-battle has no escape hatch - you must send someone out.
      const fleeInstead = this.button("Flee instead", "picker-row cancel", () => {
        this.pickerEl.classList.add("hidden");
        this.handleAction(() => this.session.flee());
      });
      this.pickerEl.appendChild(fleeInstead);
    }
    this.refreshFocusables();
  }

  private handleCapture(itemId: string): void {
    consumeItem(this.state, itemId, 1);
    const wild = this.session.opponent;
    const result = this.session.attemptCapture(itemId, computeCaptureChance);
    this.beginLogReveal(result.log, () => {
      if (result.success) {
        const owned: EidolonInstance = {
          instanceId: nextInstanceId(),
          speciesId: wild.speciesId,
          level: wild.level,
          experience: wild.experience,
          stats: wild.stats,
          currentHP: wild.currentHP,
          moves: wild.moves,
          statusEffect: wild.statusEffect,
          captureTimestamp: Date.now(),
        };
        const destination = addToParty(this.state, owned);
        this.state.caughtSpecies.add(wild.speciesId);
        this.finish({ outcome: "Captured", destination });
      } else {
        this.renderActions();
        this.renderMoveGrid();
        this.refreshFocusables();
      }
    });
  }

  private handleAction(run: () => BattleActionResult): void {
    const result = run();
    this.beginLogReveal(result.log, () => {
      this.renderActions();
      this.renderMoveGrid();
      this.refreshFocusables();
      if (this.session.status === "Ended" && result.outcome) {
        this.finish({
          outcome: result.outcome,
          evolved: result.evolved,
          crownsWon: result.outcome === "Won" ? this.session.accumulatedCrowns : undefined,
        });
      }
    });
  }

  private finish(result: BattleResult): void {
    if (this.ended) return;
    this.ended = true;
    setTimeout(() => this.onEnd(result), 900);
  }
}

function colorFor(typeId: string): string {
  return colorForTypes([typeId]);
}

function firstCaptureItem(state: GameState): string | undefined {
  const CAPTURE_ITEMS = ["ITEM_PRIME_CAPSULE", "ITEM_GREATER_CAPSULE", "ITEM_STANDARD_CAPSULE"];
  for (const itemId of CAPTURE_ITEMS) {
    if ((state.inventory.get(itemId) ?? 0) > 0 && tryGetItem(itemId)) return itemId;
  }
  return undefined;
}
