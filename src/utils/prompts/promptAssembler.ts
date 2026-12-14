import { getPrompt } from '@/services/defaultPrompts';
import { SAVE_DATA_STRUCTURE, filterProfilePrompt, getSaveDataStructureForEnv } from './definitions/dataDefinitions';
import { ADULT_AGE, getCharacterProfileSettings, type CharacterProfileSettings } from '@/utils/nsfw';
import { buildImagePromptRules } from '@/services/imagePlaceholders';
import { resolveImageApi } from '@/services/storyImageRunner';

// 导出常用的规则常量
export { SAVE_DATA_STRUCTURE as DATA_STRUCTURE_DEFINITIONS };

export function getProfileDataDefinitions(settings: CharacterProfileSettings): Promise<string> {
  return getPrompt('dataDefinitions', getSaveDataStructureForEnv(settings.appearance, settings.nsfwMode, settings.playerSensitive));
}

export function buildCharacterProfileRules(settings: CharacterProfileSettings): string {
  if (!settings.appearance) return '';
  const privacyRule = settings.nsfwMode
    ? `- 新建${settings.local ? `已满${ADULT_AGE}岁的` : ''}NPC 时，仅在性别符合 ${settings.nsfwGenderFilter}（all=全部、male=男性、female=女性）时填写其私密资料。`
    : '- 禁止生成或修改 NPC 私密资料。';
  return [
    '# 人物档案',
    '- 新NPC建档时填写 社交.关系.{NPC名}.仪容，记录可见的容貌、体态、衣着和气质。',
    '- 主角开局将仪容写入 角色.身体.仪容，三围写入 角色.身体.三围。',
    privacyRule,
    settings.local ? '- 旧 NPC 缺失资料时无需补填。' : '',
    !settings.local && settings.nsfwMode ? '- 已有 NPC 缺少私密信息且符合设置时，写入完整私密信息对象。' : '',
    settings.playerSensitive ? '' : '- 禁止生成或修改主角法身的敏感字段。',
  ].filter(Boolean).join('\n');
}

/**
 * 组装最终的系统Prompt（异步版本，支持自定义提示词）
 * 所有提示词都通过 getPrompt() 获取，支持用户自定义
 * @param activePrompts - 一个包含了当前需要激活的prompt模块名称的数组
 * @param customActionPrompt - 自定义行动选项提示词（可选）
 * @param gameState - 游戏状态（可选，用于读取本地提示词配置）
 * @returns {Promise<string>} - 拼接好的完整prompt字符串
 */
export async function assembleSystemPrompt(
  activePrompts: string[],
  customActionPrompt?: string,
  profileSettings = getCharacterProfileSettings(),
  wardrobeNames: string[] = [],
): Promise<string> {
  // 所有提示词都使用 getPrompt() 获取，支持用户自定义
  const [
    coreRulesPrompt,
    businessRulesPrompt,
    extendedBusinessRulesPrompt,
    playerPersonalityPrompt,
    styleNarrativePrompt,
    dataDefinitionsPrompt,
    textFormatsPrompt,
    worldStandardsPrompt
  ] = await Promise.all([
    getPrompt('coreOutputRules'),
    getPrompt('businessRules'),
    getPrompt('extendedBusinessRules'), // 默认关闭，停用时为空字符串
    getPrompt('playerPersonality'),
    getPrompt('styleNarrative'),
    getProfileDataDefinitions(profileSettings),
    getPrompt('textFormatRules'),
    getPrompt('worldStandards')
  ]);

  const sanitize = (prompt: string) => filterProfilePrompt(prompt, profileSettings.appearance, profileSettings.nsfwMode);
  const sanitizedBusinessRulesPrompt = sanitize(businessRulesPrompt);

  const promptSections = [
    // 1. 核心规则（JSON格式、响应格式、数据结构严格性）
    coreRulesPrompt,
    // 2. 业务规则
    sanitizedBusinessRulesPrompt,
    // 2.5 扩展规则（可选）
    sanitize(extendedBusinessRulesPrompt),
    // 文风（可预设 / 自定义）
    styleNarrativePrompt,
    // 2.1 主角性格（可预设 / 自定义）
    playerPersonalityPrompt,
    // 3. 数据结构定义
    sanitize(dataDefinitionsPrompt),
    // 4. 文本格式与命名
    textFormatsPrompt,
    // 5. 世界设定参考
    worldStandardsPrompt,
  ];

  // 根据激活列表来添加可选模块
  if (activePrompts.includes('actionOptions')) {
    const actionOptionsPrompt = (await getPrompt('actionOptions')).trim();
    const customPromptSection = customActionPrompt
      ? `**用户自定义要求**：${customActionPrompt}

请严格按照以上自定义要求生成行动选项。`
      : '（无特殊要求，按默认规则生成）';
    if (actionOptionsPrompt) {
      promptSections.push(actionOptionsPrompt.replace('{{CUSTOM_ACTION_PROMPT}}', customPromptSection));
    }
  }

  if (resolveImageApi()) {
    promptSections.push(buildImagePromptRules(wardrobeNames));
  }

  if (activePrompts.includes('eventSystem')) {
    const eventRules = (await getPrompt('eventSystemRules')).trim();
    if (eventRules) {
      promptSections.push(eventRules);
    }
  }

  promptSections.push(buildCharacterProfileRules(profileSettings));

  const normalizedSections = promptSections
    .map(section => section.trim())
    .filter(Boolean);

  return normalizedSections.join('\n\n---\n\n');
}
