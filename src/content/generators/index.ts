// Alla parametriska generatorer. Ett genererat id har formen "gen-namn~frö" och kan
// alltid återskapas, så att försök och repetition fungerar även för genererade övningar.
import type { Exercise, Topic } from '../types';
import type { Generator } from './util';
import { genArithPredict, genCompare, genDamageCalc, genIfChain, genIfSeparate, genLogicEval, genLogicPredict, genVarTrace } from './basics';
import {
  genArrayIndex,
  genBreakPredict,
  genCharMenu,
  genForCount,
  genForPredict,
  genFuncPredict,
  genShopWrite,
  genWhileBattle,
  genWhileCount,
  genWhileIterations,
} from './loops';
import { FOCUS_GENERATORS } from './focus';
import { QUICK_GENERATORS } from './quick';

export type { Generator } from './util';

export const GENERATORS: Generator[] = [
  genVarTrace,
  genArithPredict,
  genDamageCalc,
  genCompare,
  genIfChain,
  genIfSeparate,
  genLogicEval,
  genLogicPredict,
  genCharMenu,
  genWhileCount,
  genWhileBattle,
  genWhileIterations,
  genForPredict,
  genForCount,
  genBreakPredict,
  genShopWrite,
  genFuncPredict,
  genArrayIndex,
  ...FOCUS_GENERATORS,
  ...QUICK_GENERATORS,
];

const byId = new Map(GENERATORS.map((g) => [g.id, g]));

export function findGenerator(id: string): Generator | undefined {
  return byId.get(id);
}

export function generatorsForTopic(topic: Topic): Generator[] {
  return GENERATORS.filter((g) => g.topic === topic);
}

export function isGeneratedId(id: string): boolean {
  return id.includes('~');
}

/** Återskapar en genererad övning från sitt id. */
export function makeGenerated(id: string): Exercise | undefined {
  const [gid, seed] = id.split('~');
  const g = byId.get(gid);
  if (!g || seed === undefined) return undefined;
  return g.make(Number(seed));
}
