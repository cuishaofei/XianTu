import { shallowRef } from 'vue';
import type { CharacterProfile } from '@/types/game';
import { isTavernEnv } from '@/utils/tavern';

export type NsfwGenderFilter = 'all' | 'male' | 'female';
export interface NsfwSettings {
  nsfwMode: boolean;
  nsfwGenderFilter: NsfwGenderFilter;
}

export interface CharacterProfileSettings extends NsfwSettings {
  appearance: boolean;
  local: boolean;
  playerSensitive: boolean;
}

const SETTINGS_KEY = 'dad_game_settings';
const DEFAULT_SETTINGS: NsfwSettings = { nsfwMode: true, nsfwGenderFilter: 'female' };
export const ADULT_AGE = 18;

function readGameSettings(): Record<string, unknown> {
  try {
    const parsed = JSON.parse(globalThis.localStorage?.getItem(SETTINGS_KEY) || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch (error) {
    console.warn('[成人内容设置] 读取设置失败', error);
  }
  return {};
}

export function getNsfwSettingsFromStorage(): NsfwSettings {
  const { enableNsfwMode, nsfwGenderFilter } = readGameSettings();
  return {
    nsfwMode: typeof enableNsfwMode === 'boolean' ? enableNsfwMode : DEFAULT_SETTINGS.nsfwMode,
    nsfwGenderFilter: nsfwGenderFilter === 'all' || nsfwGenderFilter === 'male' || nsfwGenderFilter === 'female'
      ? nsfwGenderFilter
      : DEFAULT_SETTINGS.nsfwGenderFilter,
  };
}

export const nsfwSettings = shallowRef(getNsfwSettingsFromStorage());

export function refreshNsfwSettings(): void {
  nsfwSettings.value = getNsfwSettingsFromStorage();
}

globalThis.window?.addEventListener('storage', (event) => {
  if (event.key === SETTINGS_KEY || event.key === null) refreshNsfwSettings();
});

export function saveNsfwSettings(settings: NsfwSettings): boolean {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      ...readGameSettings(),
      enableNsfwMode: settings.nsfwMode,
      nsfwGenderFilter: settings.nsfwGenderFilter,
    }));
    nsfwSettings.value = settings;
    return true;
  } catch (error) {
    console.error('[成人内容设置] 保存设置失败', error);
    return false;
  }
}

export function supportsCharacterProfiles(mode?: CharacterProfile['模式']): boolean {
  return mode === '单机' || isTavernEnv();
}

export function getCharacterProfileSettings(
  mode?: CharacterProfile['模式'],
  playerAge = 0,
  savedSettings?: Partial<NsfwSettings>,
): CharacterProfileSettings {
  const tavern = isTavernEnv();
  const local = mode === '单机' && !tavern;
  const appearance = tavern || local;
  const stored = getNsfwSettingsFromStorage();
  const nsfwMode = appearance && (tavern ? savedSettings?.nsfwMode ?? stored.nsfwMode : stored.nsfwMode);
  return {
    appearance,
    local,
    nsfwMode,
    nsfwGenderFilter: (tavern ? savedSettings?.nsfwGenderFilter : undefined) ?? stored.nsfwGenderFilter,
    playerSensitive: nsfwMode && (tavern || playerAge >= ADULT_AGE),
  };
}

export function matchesNsfwGender(gender: unknown, filter: NsfwGenderFilter): boolean {
  return filter === 'all' || (filter === 'male' && gender === '男') || (filter === 'female' && gender === '女');
}

export function ensureSystemConfigHasNsfw(systemConfig: unknown): unknown {
  const cfg: Record<string, unknown> =
    systemConfig && typeof systemConfig === 'object' ? (systemConfig as Record<string, unknown>) : {};
  const { nsfwMode, nsfwGenderFilter } = getNsfwSettingsFromStorage();

  if (cfg.nsfwMode === undefined) cfg.nsfwMode = nsfwMode;
  if (cfg.nsfwGenderFilter === undefined) cfg.nsfwGenderFilter = nsfwGenderFilter;

  return cfg;
}

export function ensureSaveDataHasTavernNsfw(saveData: unknown): unknown {
  if (!saveData || typeof saveData !== 'object') return saveData;
  const sd = saveData as Record<string, any>;

  // 兼容历史误写字段（避免出现 sd.ϵͳ 这种不可预期的键）
  if (sd['ϵͳ'] && !sd['系统']) {
    sd['系统'] = sd['ϵͳ'];
    delete sd['ϵͳ'];
  }

  const system = sd['系统'] && typeof sd['系统'] === 'object' ? sd['系统'] : {};
  system['配置'] = ensureSystemConfigHasNsfw(system['配置']);
  sd['系统'] = system;

  // Tavern(NSFW) 兜底：为“角色.身体.部位开发/部位”提供最小骨架，避免界面/变量面板找不到路径
  if ((system['配置'] as any)?.nsfwMode) {
    const role = sd['角色'] && typeof sd['角色'] === 'object' ? sd['角色'] : {};
    const body = role['身体'] && typeof role['身体'] === 'object' ? role['身体'] : {};
    if (body['部位开发'] === undefined) body['部位开发'] = {};
    if (body['部位'] === undefined) body['部位'] = {};
    role['身体'] = body;
    sd['角色'] = role;
  }

  return sd;
}
