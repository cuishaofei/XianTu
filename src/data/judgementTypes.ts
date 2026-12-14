/**
 * 判定类型白名单。
 * 提示词、场景速览与正文解析共用同一份，避免两侧写法漂移。
 */
export const JUDGEMENT_TYPES = [
  '战斗',
  '修炼',
  '突破',
  '炼制',
  '探索',
  '社交',
  '逃跑',
  '感知',
] as const;

export type JudgementType = (typeof JUDGEMENT_TYPES)[number];
