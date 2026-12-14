/**
 * 人物属性页的数据整理：只读，所有值都来自 gameStateStore。
 */
import { computed } from 'vue';
import { useGameStateStore } from '@/stores/gameStateStore';
import { formatRealmWithStage } from '@/utils/realmUtils';
import { LOCAL_TALENTS } from '@/data/creationData';
import {
  ageFrom, descOf, formatSpiritRoot, nameOf, playerVitals, reputationInfo, toNumber,
} from '@/utils/gameDisplay';

export function useCharacterSheet() {
  const gs = useGameStateStore();

  const ready = computed(() => gs.isGameLoaded && !!gs.character);
  const character = computed(() => gs.character as Record<string, any> | null);

  const name = computed(() => String(character.value?.名字 || '无名'));
  const age = computed(() => ageFrom(character.value?.出生日期, gs.gameTime, toNumber((gs.attributes as any)?.寿命?.当前)));

  const identityLine = computed(() => {
    const c = character.value;
    if (!c) return '';
    return [c.性别, c.种族 || '人族', `${age.value}岁`].filter(Boolean).join(' · ');
  });

  const origin = computed(() => {
    const o = character.value?.出生;
    return { name: nameOf(o) || '来历不明', desc: descOf(o) };
  });

  const realm = computed(() => {
    const r = (gs.attributes as any)?.境界;
    const need = toNumber(r?.下一级所需);
    const cur = toNumber(r?.当前进度);
    const hasProgress = need > 0;
    const percent = hasProgress ? Math.max(0, Math.min(100, Math.round((cur / need) * 100))) : 0;
    return {
      text: formatRealmWithStage(r),
      hasProgress,
      cur,
      need,
      percent,
      desc: String(r?.突破描述 || ''),
      flag: !hasProgress ? '' : percent >= 100 ? '可突破' : percent >= 90 ? '可冲刺' : '',
    };
  });

  const vitals = computed(() => playerVitals(gs.attributes, age.value));
  const reputation = computed(() => reputationInfo((gs.attributes as any)?.声望));
  const location = computed(() => String((gs.location as any)?.描述 || '行踪未定'));

  const spiritRoot = computed(() => formatSpiritRoot(character.value?.灵根));

  /** 已解锁的大道与当前阶段，用于面板摘要 */
  const daos = computed(() => {
    const list = character.value?.大道?.大道列表;
    if (!list || typeof list !== 'object') return [];
    return Object.entries(list as Record<string, any>)
      .filter(([, dao]) => dao && dao.是否解锁 !== false)
      .map(([name, dao]) => {
        const stages = Array.isArray(dao.阶段列表) ? dao.阶段列表 : [];
        const stage = stages[Number(dao.当前阶段)];
        return { name, stage: String(stage?.名称 || '') };
      });
  });

  const talentTier = computed(() => {
    const t = character.value?.天资;
    return { name: nameOf(t), desc: descOf(t) };
  });

  const talents = computed(() => {
    const list = character.value?.天赋;
    if (!Array.isArray(list)) return [];
    return list
      .map((t) => {
        const n = nameOf(t);
        const local = LOCAL_TALENTS.find((x) => x.name === n);
        return { name: n, desc: descOf(t) || String(local?.description || '') };
      })
      .filter((t) => t.name);
  });

  const effects = computed(() =>
    (gs.effects || []).filter((e: any) => e && typeof e === 'object' && e.状态名称),
  );

  const body = computed(() => (gs.body && typeof gs.body === 'object' ? (gs.body as Record<string, any>) : null));

  return {
    ready, name, age, identityLine, origin, realm, vitals, reputation, location,
    spiritRoot, daos, talentTier, talents, effects, body,
  };
}
