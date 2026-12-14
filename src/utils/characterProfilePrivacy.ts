import type { GameTime, NpcProfile } from '@/types/game';
import type { SaveDataV3 } from '@/types/saveSchemaV3';
import { ageFrom } from '@/utils/gameDisplay';
import { ADULT_AGE, matchesNsfwGender, type CharacterProfileSettings, type NsfwSettings } from '@/utils/nsfw';

const SENSITIVE_BODY_FIELDS = ['胸部描述', '私处描述', '生殖器描述', '敏感点', '开发度', '部位开发', '部位'];

export function canAccessNpcPrivate(npc: NpcProfile, time: GameTime | null | undefined, settings: NsfwSettings): boolean {
  return settings.nsfwMode && ageFrom(npc.出生日期, time) >= ADULT_AGE && matchesNsfwGender(npc.性别, settings.nsfwGenderFilter);
}

/**
 * 发送给模型时清除不可用的档案字段。写回模型指令时保留这些字段的原值，
 * 防止关闭开关后被整个 NPC 或法身对象的更新覆盖。
 */
export function restrictPrivateCharacterData(
  data: SaveDataV3,
  settings: CharacterProfileSettings,
  previous?: SaveDataV3,
): void {
  if (!settings.local) return;

  if (!settings.playerSensitive && previous?.角色?.身体 && data.角色 && !data.角色.身体) {
    data.角色.身体 = previous.角色.身体;
  }
  const body = data.角色?.身体 as Record<string, unknown> | undefined;
  const previousBody = previous?.角色?.身体 as Record<string, unknown> | undefined;
  if (!settings.playerSensitive && body) {
    for (const key of SENSITIVE_BODY_FIELDS) {
      if (previousBody && Object.hasOwn(previousBody, key)) body[key] = previousBody[key];
      else delete body[key];
    }
  }

  for (const [name, npc] of Object.entries(data.社交?.关系 ?? {})) {
    if (!npc || typeof npc !== 'object') continue;
    const priorNpc = previous?.社交?.关系?.[name];
    const canWrite = canAccessNpcPrivate(npc, data.元数据?.时间, settings)
      && (!priorNpc || canAccessNpcPrivate(priorNpc, data.元数据?.时间, settings));
    if (canWrite) continue;
    if (priorNpc?.私密信息) npc.私密信息 = priorNpc.私密信息;
    else delete npc.私密信息;
  }
}
