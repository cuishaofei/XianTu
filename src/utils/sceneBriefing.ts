/**
 * 本回合场景速览：只提供判定所需的当前事实，不给任何派生数值或判定结论。
 *
 * 判定已改为由模型依据场景自行裁断，前端不再掷幸运点、不再算基础值与难度。
 * 这里只做一件事：把散落在存档里的关键事实压成一小段，避免长上下文里被忽略。
 */

import { JUDGEMENT_TYPES } from '@/data/judgementTypes'

type UnknownRecord = Record<string, unknown>

const SHICHEN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

function asRecord(input: unknown): UnknownRecord | null {
  return input && typeof input === 'object' ? (input as UnknownRecord) : null
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function numberText(value: unknown): string {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? String(Math.round(n)) : ''
}

function pair(current: unknown, max: unknown): string {
  const now = numberText(current)
  const cap = numberText(max)
  if (!now && !cap) return ''
  return `${now || '?'}/${cap || '?'}`
}

function realmText(realm: unknown): string {
  const r = asRecord(realm)
  if (!r) return text(realm)
  const name = text(r.名称)
  const stage = text(r.阶段)
  if (!name) return ''
  const progress = numberText(r.当前进度)
  const need = numberText(r.下一级所需)
  const head = stage ? `${name}·${stage}` : name
  return progress ? `${head}（进度 ${progress}${need ? `/${need}` : ''}）` : head
}

function spiritRootText(root: unknown): string {
  const r = asRecord(root)
  if (!r) return text(root)
  const name = text(r.名称)
  const grade = text(r.品级)
  if (!name) return ''
  return grade ? `${name}（${grade}品）` : name
}

function talentText(talents: unknown): string {
  if (!Array.isArray(talents)) return text(talents)
  const items = talents
    .map((talent) => {
      const t = asRecord(talent)
      if (!t) return text(talent)
      const name = text(t.名称)
      if (!name) return ''
      const effect = asRecord(t.效果)
      if (!effect) return name
      const kind = text(effect.类型)
      const types = Array.isArray(effect.判定) ? effect.判定.map(text).filter(Boolean) : []
      if (!kind) return name
      return types.length ? `${name}（${types.join('/')}${kind}）` : `${name}（${kind}）`
    })
    .filter(Boolean)
  return items.join('、')
}

function effectNames(effects: unknown): string {
  if (!Array.isArray(effects)) return ''
  return effects
    .map((effect) => {
      const e = asRecord(effect)
      return e ? text(e.状态名称) : ''
    })
    .filter(Boolean)
    .join('、')
}

function equipmentText(equipment: unknown, bag: unknown): string {
  const eq = asRecord(equipment)
  const items = asRecord(asRecord(bag)?.物品)
  if (!eq || !items) return ''
  const names: string[] = []
  for (const slot of ['装备1', '装备2', '装备3', '装备4', '装备5', '装备6']) {
    const id = text(eq[slot])
    if (!id) continue
    const item = asRecord(items[id])
    const name = item ? text(item.名称) : ''
    if (!name) continue
    const quality = asRecord(item?.品质)
    const grade = text(quality?.quality)
    names.push(grade ? `${name}(${grade}品)` : name)
  }
  return names.join('、')
}

function techniqueText(state: UnknownRecord): string {
  const role = asRecord(state.角色)
  const bag = asRecord(role?.背包)
  const items = asRecord(bag?.物品)
  const training = asRecord(asRecord(role?.修炼)?.修炼功法)
  const id = text(training?.物品ID)
  if (!id || !items) return text(training?.名称)
  const item = asRecord(items[id])
  const name = text(item?.名称) || text(training?.名称)
  const quality = asRecord(item?.品质)
  const grade = text(quality?.quality)
  return grade ? `${name}(${grade}品)` : name
}

function daoText(state: UnknownRecord): string {
  const list = asRecord(asRecord(asRecord(state.角色)?.大道)?.大道列表)
  if (!list) return ''
  return Object.entries(list)
    .map(([name, value]) => {
      const dao = asRecord(value)
      if (!dao || dao.是否解锁 === false) return ''
      const stages = Array.isArray(dao.阶段列表) ? dao.阶段列表 : []
      const index = Number(dao.当前阶段)
      const stage = Number.isFinite(index) ? asRecord(stages[index]) : null
      const stageName = stage ? text(stage.名称) : ''
      return stageName ? `${name}·${stageName}` : name
    })
    .filter(Boolean)
    .join('、')
}

function skillText(state: UnknownRecord): string {
  const skills = asRecord(asRecord(state.角色)?.技能)
  const list = skills?.掌握技能
  if (!Array.isArray(list)) return ''
  return list
    .map((skill) => {
      const s = asRecord(skill)
      return s ? text(s.技能名称) : ''
    })
    .filter(Boolean)
    .slice(0, 6)
    .join('、')
}

function timeText(state: UnknownRecord): string {
  const t = asRecord(asRecord(state.元数据)?.时间)
  if (!t) return ''
  const hour = Number(t.小时)
  const minute = Number(t.分钟)
  if (!Number.isFinite(hour)) return ''
  const index = Math.floor(((hour + 1) % 24) / 2)
  const label = `${SHICHEN[index] ?? ''}时`
  return Number.isFinite(minute) && minute > 0 ? `${label}${minute}分` : label
}

/**
 * 生成「本回合场景」段落。缺字段时自动省略该行，不抛错。
 */
export function buildSceneBriefing(state: unknown): string {
  const root = asRecord(state)
  if (!root) return ''
  const role = asRecord(root.角色)
  if (!role) return ''
  const attributes = asRecord(role.属性)
  const identity = asRecord(role.身份)
  const lines: string[] = []

  const realm = realmText(attributes?.境界)
  if (realm) lines.push(`境界：${realm}`)

  const vitals = [
    ['气血', attributes?.气血],
    ['灵气', attributes?.灵气],
    ['神识', attributes?.神识],
  ]
    .map(([label, value]) => {
      const v = asRecord(value)
      const pairText = v ? pair(v.当前, v.上限) : ''
      return pairText ? `${label as string} ${pairText}` : ''
    })
    .filter(Boolean)
  if (vitals.length) lines.push(vitals.join('｜'))

  const effects = effectNames(role.效果)
  if (effects) lines.push(`状态：${effects}`)

  const location = asRecord(role.位置)
  if (location) {
    const desc = text(location.描述)
    const density = numberText(location.灵气浓度)
    const parts = [desc, density ? `灵气浓度 ${density}` : ''].filter(Boolean)
    if (parts.length) lines.push(`位置：${parts.join('｜')}`)
  }

  const root_ = spiritRootText(identity?.灵根)
  if (root_) lines.push(`灵根：${root_}`)

  const talents = talentText(identity?.天赋)
  if (talents) lines.push(`天赋：${talents}`)

  const means = [
    ['装备', equipmentText(role.装备, role.背包)],
    ['功法', techniqueText(root)],
    ['技能', skillText(root)],
    ['大道', daoText(root)],
  ]
    .filter(([, value]) => value)
    .map(([label, value]) => `${label} ${value}`)
    .join('｜')
  if (means) lines.push(`手段：${means}`)

  const clock = timeText(root)
  if (clock) lines.push(`时间：${clock}`)

  if (!lines.length) return ''
  return [
    '# 本回合场景（判定只依据以下事实，数值已省略，禁止自行补算）',
    ...lines.map((line) => `- ${line}`),
    `判定可用的类型：${JUDGEMENT_TYPES.join('/')}；与场景无关的类型不要硬套。`,
  ].join('\n')
}
