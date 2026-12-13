import type { BuffType } from './types';

export interface QuestBuff {
  name: string;
  type: BuffType;
  amount: number | null;
  turn: number;
  count: number;
}

export interface QuestTurn {
  targetDamage: number;
  dsr: number | null;
  dtdr: number | null;
  buffs?: QuestBuff[];
}

export interface QuestData {
  id: string;
  name: string;
  startingBuffs?: QuestBuff[];
  turns: QuestTurn[];
}

declare const questData: QuestData[];
export default questData;
