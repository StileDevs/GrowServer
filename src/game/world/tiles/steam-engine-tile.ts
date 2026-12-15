import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { TileExtraTypes, TileFlags } from "../constants";
import type { TileData } from "../types";

export interface SteamEngineData {
  charge: number;
  lastChargeAt: number;
}

function engineState(data: TileData): SteamEngineData {
  if (!data.steamEngine) data.steamEngine = { charge: 0, lastChargeAt: Date.now() };
  return data.steamEngine;
}

/**
 * Steam Engine charge decay using TileExtra::GetGrowth: type 0x26 decrements
 * the stored charge by whole elapsed seconds (clamped at zero) and keeps the
 * sub-second remainder in `lastChargeAt`.
 */
export function updateSteamEngineCharge(data: TileData, now = Date.now()): number {
  const state = engineState(data);
  const elapsedMs = Math.max(0, now - state.lastChargeAt);
  const seconds = Math.floor(elapsedMs / 1000);
  state.lastChargeAt = now - (elapsedMs % 1000);
  state.charge = Math.max(0, state.charge - seconds);
  return state.charge;
}

/** Steam Engine. Extra: u8 extra type, u32 charge (+0x2c). */
export class SteamEngineTile extends Tile {
  public extraType = TileExtraTypes.STEAM_ENGINE;

  public get state(): SteamEngineData {
    return engineState(this.data);
  }

  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TileFlags.TILEEXTRA;
    this.data.steamEngine = { charge: 0, lastChargeAt: Date.now() };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    await super.onDestroy(player);
    delete this.data.steamEngine;
  }

  public override serializedFlags(flags: number): number {
    return flags | TileFlags.TILEEXTRA;
  }

  public override serialize(buffer: ExtendBuffer): void {
    const state = this.state;
    updateSteamEngineCharge(this.data);
    buffer.writeU8(this.extraType);
    buffer.writeU32(state.charge >>> 0);
  }
}
