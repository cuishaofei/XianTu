import { buildHehuanSaintess, HEHUAN_NPC_NAME } from '@/data/easterEggNpcs';
import type { GameTime, NpcProfile, WorldInfo } from '@/types/game';
import type { SaveDataV3 } from '@/types/saveSchemaV3';
import { matchesNsfwGender, type CharacterProfileSettings } from '@/utils/nsfw';

export const HEHUAN_EASTER_EGG_CHANCE = 0.3;

type HehuanFaction = WorldInfo['势力信息'][number] & {
  name?: string;
  leadership?: WorldInfo['势力信息'][number]['领导层'];
};

export function createHehuanEasterEggNpc(
  factions: WorldInfo['势力信息'],
  relationships: Record<string, NpcProfile>,
  gameTime: GameTime | null | undefined,
  settings: CharacterProfileSettings,
): NpcProfile | undefined {
  if (!settings.appearance || relationships[HEHUAN_NPC_NAME]) return;
  if (Object.values(relationships).some((npc) => npc?.名字 === HEHUAN_NPC_NAME)) return;
  const sect = findHehuanSect(factions);
  if (!sect) return;
  const npc = buildHehuanSaintess(sect.名称 || sect.name || '合欢宗', gameTime);
  if (!settings.nsfwMode || (settings.local && !matchesNsfwGender(npc.性别, settings.nsfwGenderFilter))) {
    delete npc.私密信息;
  }
  return npc;
}

function findHehuanSect(factions: WorldInfo['势力信息']): HehuanFaction | undefined {
  return (factions as HehuanFaction[] | undefined)?.find(
    (f) => String(f?.名称 ?? '').includes('合欢') || String(f?.name ?? '').includes('合欢'),
  );
}

export function applyHehuanSectEasterEgg(worldInfo: WorldInfo, saveData: SaveDataV3, settings: CharacterProfileSettings): void {
  const sect = findHehuanSect(worldInfo.势力信息);
  if (!sect) return;

  const leadership = sect.领导层 || sect.leadership;
  sect.领导层 = sect.leadership = {
    ...leadership,
    宗主: leadership?.宗主 || '合欢老魔',
    宗主修为: leadership?.宗主修为 || '化神期',
    最强修为: leadership?.最强修为 || leadership?.宗主修为 || '化神期',
    圣女: leadership?.圣女 || HEHUAN_NPC_NAME,
  };

  const relationships = saveData.社交.关系;
  const npc = createHehuanEasterEggNpc(worldInfo.势力信息, relationships, saveData.元数据.时间, settings);
  if (npc) {
    relationships[npc.名字] = npc;
    console.info('[合欢宗彩蛋] 开局已加入灰夫人');
  }
}
