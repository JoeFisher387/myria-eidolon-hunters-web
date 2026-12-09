/**
 * Ported from BattleService.luau's session model + SubmitAction, adapted for
 * a single local player (no network round-trip, no BattleId/Revision replay
 * protection needed - this process is the only client and the only
 * authority). Wild battles have a 1-member OpponentTeam; a Trainer/Gym team
 * cycles to its next member on faint instead of ending the battle. The
 * player's own side mirrors this with a Switch action, forced once their
 * active Eidolon faints with other living party members left.
 */

import type { EidolonInstance } from "../data/types";
import { getSpecies } from "../data/speciesRegistry";
import { getMove } from "../data/moveRegistry";
import { newStages, stageMultiplier, type StatStages } from "./damageCalculator";
import { canAct, executeMove, applyStatusDamageIfAny, firstAttackerIsA } from "./combatResolver";
import { applyExperience } from "./progression";
import { makeRng, type Rng } from "./rng";

export type OpponentKind = "Wild" | "Trainer";
export type OpponentAI = "Random" | "Strongest";

export interface TrainerRewards {
  badgeId?: string;
}

export type BattleOutcome = "Won" | "Lost" | "Fled" | "Captured" | null;

export interface BattleActionResult {
  log: string[];
  outcome: BattleOutcome;
  evolved?: { from: string; to: string };
}

export class BattleSession {
  readonly opponentKind: OpponentKind;
  readonly opponentAI: OpponentAI;
  readonly rewards?: TrainerRewards;

  party: EidolonInstance[];
  playerIndex: number;
  opponentTeam: EidolonInstance[];
  opponentIndex = 0;

  playerStages: StatStages = newStages();
  opponentStages: StatStages = newStages();

  status: "Active" | "Ended" = "Active";
  pendingPlayerSwitch = false;
  accumulatedExp = 0;
  accumulatedCrowns = 0;

  private rng: Rng;

  constructor(
    party: EidolonInstance[],
    playerIndex: number,
    opponentTeam: EidolonInstance[],
    opponentKind: OpponentKind,
    opponentAI: OpponentAI,
    rewards?: TrainerRewards,
  ) {
    this.party = party;
    this.playerIndex = playerIndex;
    this.opponentTeam = opponentTeam;
    this.opponentKind = opponentKind;
    this.opponentAI = opponentAI;
    this.rewards = rewards;
    this.rng = makeRng();
  }

  get player(): EidolonInstance {
    return this.party[this.playerIndex];
  }

  get opponent(): EidolonInstance {
    return this.opponentTeam[this.opponentIndex];
  }

  private speciesTypes(speciesId: string): string[] {
    return getSpecies(speciesId).typeIds;
  }

  private chooseOpponentMove() {
    const opponent = this.opponent;
    if (this.opponentAI === "Random") {
      const species = getSpecies(opponent.speciesId);
      const entry = species.levelUpMoves[this.rng.nextInt(0, species.levelUpMoves.length - 1)];
      return getMove(entry.moveId);
    }

    let bestMoves = [] as ReturnType<typeof getMove>[];
    let bestPower = -1;
    for (const moveId of opponent.moves) {
      const move = getMove(moveId);
      if (move.power > bestPower) {
        bestPower = move.power;
        bestMoves = [move];
      } else if (move.power === bestPower) {
        bestMoves.push(move);
      }
    }
    if (bestMoves.length === 0) return getMove(opponent.moves[0]);
    return bestMoves[this.rng.nextInt(0, bestMoves.length - 1)];
  }

  private grantVictoryRewards(log: string[]): { from: string; to: string } | undefined {
    const player = this.player;
    const before = player.speciesId;
    const evolved = applyExperience(player, this.accumulatedExp);
    log.push(`Gained ${this.accumulatedExp} EXP and ${this.accumulatedCrowns} Crowns.`);
    if (evolved) {
      log.push(`Your Eidolon evolved into ${getSpecies(player.speciesId).displayName}!`);
      return { from: before, to: player.speciesId };
    }
    return undefined;
  }

  private resolveEndOfExchange(log: string[]): { outcome: BattleOutcome; evolved?: { from: string; to: string } } {
    let battleFullyWon = false;
    let evolved: { from: string; to: string } | undefined;

    if (this.opponent.currentHP <= 0) {
      this.accumulatedExp += this.opponent.level * 15;
      this.accumulatedCrowns += this.opponent.level * 5;

      if (this.opponentIndex < this.opponentTeam.length - 1) {
        log.push(`The opposing ${getSpecies(this.opponent.speciesId).displayName} fainted!`);
        this.opponentIndex += 1;
        this.opponentStages = newStages();
        log.push(`The opponent sent out ${getSpecies(this.opponent.speciesId).displayName}!`);
      } else {
        log.push(`The opposing ${getSpecies(this.opponent.speciesId).displayName} fainted!`);
        evolved = this.grantVictoryRewards(log);
        this.status = "Ended";
        battleFullyWon = true;
      }
    }

    if (!battleFullyWon && this.player.currentHP <= 0) {
      log.push("Your Eidolon fainted!");
      const hasLiving = this.party.some((p) => p.currentHP > 0);
      if (hasLiving) {
        this.pendingPlayerSwitch = true;
        log.push("Choose your next Eidolon!");
      } else {
        this.status = "Ended";
        log.push("You have no more usable Eidolon. You lost the battle.");
      }
    }

    if (this.status === "Ended") {
      if (battleFullyWon) return { outcome: "Won", evolved };
      if (this.player.currentHP <= 0 && !this.party.some((p) => p.currentHP > 0)) return { outcome: "Lost" };
    }
    return { outcome: null };
  }

  submitMove(moveId: string): BattleActionResult {
    const log: string[] = [];
    if (this.status !== "Active" || this.pendingPlayerSwitch) return { log, outcome: null };
    if (!this.player.moves.includes(moveId)) return { log, outcome: null };

    const playerMove = getMove(moveId);
    const opponentMove = this.chooseOpponentMove();

    const playerTypes = this.speciesTypes(this.player.speciesId);
    const opponentTypes = this.speciesTypes(this.opponent.speciesId);

    const playerSpeed = this.player.stats.Speed * stageMultiplier(this.playerStages.Speed);
    const opponentSpeed = this.opponent.stats.Speed * stageMultiplier(this.opponentStages.Speed);
    const playerFirst = firstAttackerIsA(playerMove, playerSpeed, opponentMove, opponentSpeed);

    const playerTurn = () => {
      if (canAct(this.rng, this.player, log, "Your Eidolon")) {
        executeMove(this.rng, playerMove, this.player, this.playerStages, playerTypes, this.opponent, this.opponentStages, opponentTypes, log, "Your Eidolon", "The foe");
      }
    };
    const opponentTurn = () => {
      if (this.opponent.currentHP <= 0) return;
      if (canAct(this.rng, this.opponent, log, "The foe")) {
        executeMove(this.rng, opponentMove, this.opponent, this.opponentStages, opponentTypes, this.player, this.playerStages, playerTypes, log, "The foe", "Your Eidolon");
      }
    };

    if (playerFirst) {
      playerTurn();
      opponentTurn();
    } else {
      opponentTurn();
      if (this.player.currentHP > 0) playerTurn();
    }

    applyStatusDamageIfAny(this.player, log, "Your Eidolon");
    applyStatusDamageIfAny(this.opponent, log, "The foe");

    const result = this.resolveEndOfExchange(log);
    return { log, outcome: result.outcome, evolved: result.evolved };
  }

  /** A voluntary switch still costs the turn (the opponent gets a free hit); a forced one (after a faint) doesn't. */
  submitSwitch(targetIndex: number): BattleActionResult {
    const log: string[] = [];
    if (this.status !== "Active") return { log, outcome: null };
    const target = this.party[targetIndex];
    if (!target || targetIndex === this.playerIndex || target.currentHP <= 0) return { log, outcome: null };

    const wasForced = this.pendingPlayerSwitch;
    this.playerIndex = targetIndex;
    this.playerStages = newStages();
    this.pendingPlayerSwitch = false;
    log.push(`You switched in ${getSpecies(target.speciesId).displayName}!`);

    if (!wasForced) {
      const opponentMove = this.chooseOpponentMove();
      const opponentTypes = this.speciesTypes(this.opponent.speciesId);
      const playerTypes = this.speciesTypes(this.player.speciesId);
      if (canAct(this.rng, this.opponent, log, "The foe")) {
        executeMove(this.rng, opponentMove, this.opponent, this.opponentStages, opponentTypes, this.player, this.playerStages, playerTypes, log, "The foe", "Your Eidolon");
      }
      applyStatusDamageIfAny(this.player, log, "Your Eidolon");
    }

    const result = this.resolveEndOfExchange(log);
    return { log, outcome: result.outcome, evolved: result.evolved };
  }

  flee(): BattleActionResult {
    if (this.opponentKind === "Trainer") return { log: ["You can't run from a Trainer battle!"], outcome: null };
    this.status = "Ended";
    return { log: ["You fled the battle."], outcome: "Fled" };
  }

  /** Returns success + a result log line; capture is only legal against Wild opponents. */
  attemptCapture(itemId: string, computeChance: (opponent: EidolonInstance, itemId: string) => number): { success: boolean; log: string[] } {
    if (this.opponentKind === "Trainer") return { success: false, log: ["You can't capture a Trainer's Eidolon!"] };
    const chance = computeChance(this.opponent, itemId);
    const success = this.rng.next() < chance;
    if (success) {
      this.status = "Ended";
      return { success: true, log: [`You caught the wild ${getSpecies(this.opponent.speciesId).displayName}!`] };
    }
    return { success: false, log: ["It broke free!"] };
  }
}
