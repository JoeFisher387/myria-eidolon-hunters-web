/** Ported from GymService.luau's StartGymBattle - the badge-reward side; the battle session itself comes from BattleSession. */

import { getGymLeader } from "../data/gymLeaders";
import { createInstance } from "../battle/progression";
import { BattleSession } from "../battle/battleSession";
import type { GameState } from "./gameState";
import { firstLivingPartyIndex } from "./gameState";

export function startGymBattle(state: GameState, cityId: string): { session?: BattleSession; reason?: string } {
  const leader = getGymLeader(cityId);
  if (!leader) return { reason: "LeaderNotYetDefined" };
  if (state.badges.has(leader.rewardBadgeId)) return { reason: "BadgeAlreadyEarned" };

  const playerIndex = firstLivingPartyIndex(state);
  if (playerIndex === -1) return { reason: "NoUsableEidolon" };

  const opponentTeam = leader.teamMembers.map((m) => createInstance(m.speciesId, m.level));
  const session = new BattleSession(state.party, playerIndex, opponentTeam, "Trainer", "Strongest", { badgeId: leader.rewardBadgeId });
  return { session };
}
