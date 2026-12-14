<template>
  <div class="formatted-text">
    <template v-for="(part, index) in parsedText" :key="index">
      <span v-if="part.type !== 'judgement-card'" :class="`text-${part.type}`">{{ part.content }}</span>
      <div
        v-else-if="isJudgementData(part.content)"
        class="judgement-card"
        :class="[{
          'is-success': isSuccessResult(part.content.result),
          'is-failure': isFailureResult(part.content.result),
          'is-great-success': part.content.result?.includes('大成功'),
          'is-great-failure': part.content.result?.includes('大失败'),
          'is-perfect': part.content.result?.includes('完美')
        }]"
      >
        <div class="jc-seal" aria-hidden="true">
          <CheckCircle2 v-if="isSuccessResult(part.content.result)" :size="22" />
          <XCircle v-else-if="isFailureResult(part.content.result)" :size="22" />
          <Info v-else :size="22" />
        </div>
        <div class="jc-content">
          <div class="jc-head">
            <span class="judgement-title" :class="getTitleClass(part.content.result)">{{ part.content.title }}</span>
            <div class="jc-head-right">
              <span class="judgement-badge">{{ part.content.result }}</span>
              <button type="button" class="jc-help" title="查看判定规则" aria-label="查看判定规则" @click.stop="showJudgementHelp">
                <HelpCircle :size="15" />
              </button>
            </div>
          </div>
          <div class="jc-body">
            <div v-if="part.content.difficulty" class="jc-stat jc-difficulty">
              <Target :size="15" class="jc-icon" />
              <span class="jc-label">难度</span>
              <span class="jc-value">{{ part.content.difficulty }}</span>
            </div>
            <div v-if="part.content.details && part.content.details.length > 0" class="jc-details">
              <div v-for="(detail, idx) in part.content.details" :key="idx" class="jc-detail">
                <span class="jc-detail-value">{{ detail }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>

  <!-- 判定规则帮助弹窗 -->
  <Teleport to="body">
    <div v-if="showHelpModal" class="cc-modal-overlay" @click.self="closeHelpModal">
      <div class="cc-modal wide help-modal" role="dialog" aria-modal="true" :aria-label="$t('判定规则说明')">
        <div class="cc-modal-head">
          <h2 class="cc-modal-title">{{ $t('判定规则说明') }}</h2>
          <button type="button" class="cc-modal-close" :aria-label="$t('关闭')" @click="closeHelpModal">
            <X :size="18" />
          </button>
        </div>
        <div class="cc-modal-body">
          <section class="help-section">
            <h3 class="cc-section-title">{{ $t('判定方式') }}</h3>
            <div class="formula-box">
              <strong>〔{{ $t('类型') }}:{{ $t('难度') }}·{{ $t('结果') }},{{ $t('依据') }}:{{ $t('短语') }}〕</strong>
            </div>
            <ol class="help-list">
              <li>{{ $t('先按场景定难度档，再定结果，最后写依据') }}</li>
              <li>{{ $t('判定不掷骰、不算数值：境界差、状态、环境、手段、对手决定成败') }}</li>
              <li>{{ $t('示例：〔战斗:困难·成功,依据:同阶对手,灵气将尽,剑法克其刀势〕') }}</li>
            </ol>
          </section>

          <section class="help-section">
            <h3 class="cc-section-title">{{ $t('判定结果') }}</h3>
            <p class="formula-note">
              <strong>{{ $t('判定规则') }}</strong>：{{ $t('难度档衡量这件事有多难，结果衡量做成了没有；两者都由场景决定，不看数值') }}
            </p>
            <div class="result-list">
              <div class="result-item perfect">
                <span class="result-label">{{ $t('完美') }}</span>
                <span class="result-desc">{{ $t('远超预期，另得机缘或一击制胜') }}</span>
              </div>
              <div class="result-item great-success">
                <span class="result-label">{{ $t('大成功') }}</span>
                <span class="result-desc">{{ $t('明显超出预期，另有收获') }}</span>
              </div>
              <div class="result-item success">
                <span class="result-label">{{ $t('成功') }}</span>
                <span class="result-desc">{{ $t('达成目标') }}</span>
              </div>
              <div class="result-item failure">
                <span class="result-label">{{ $t('失败') }}</span>
                <span class="result-desc">{{ $t('受挫并付出代价') }}</span>
              </div>
              <div class="result-item critical-failure">
                <span class="result-label">{{ $t('大失败') }}</span>
                <span class="result-desc">{{ $t('重伤、材料尽毁或走火入魔') }}</span>
              </div>
            </div>
          </section>

          <section class="help-section">
            <h3 class="cc-section-title">{{ $t('六档难度') }}</h3>
            <dl class="judgement-types">
              <div class="type-item"><dt>{{ $t('极易') }}</dt><dd>{{ $t('本境界内抬手可成') }}</dd></div>
              <div class="type-item"><dt>{{ $t('简单') }}</dt><dd>{{ $t('本境界正常行事：修炼、赶路、对等交手') }}</dd></div>
              <div class="type-item"><dt>{{ $t('普通') }}</dt><dd>{{ $t('明确偏难，但仍在能力之内') }}</dd></div>
              <div class="type-item"><dt>{{ $t('困难') }}</dt><dd>{{ $t('越一个小阶段，或条件不足、被克制') }}</dd></div>
              <div class="type-item"><dt>{{ $t('艰难') }}</dt><dd>{{ $t('越两个小阶段，或关键条件明显欠缺') }}</dd></div>
              <div class="type-item"><dt>{{ $t('极难') }}</dt><dd>{{ $t('越一个大境界，或硬闯死地') }}</dd></div>
            </dl>
          </section>

          <section class="help-section">
            <h3 class="cc-section-title">{{ $t('影响判定的因素') }}</h3>
            <ul class="help-list">
              <li>{{ $t('境界差：高一个小阶段为困难，高一个大境界为极难，高两个大境界只能逃、躲、求饶') }}</li>
              <li>{{ $t('状态：重伤、灵气或神识将尽会升一档') }}</li>
              <li>{{ $t('环境与手段：地利、偷袭、克制功法可降一档；装备、功法、技能决定能不能做到') }}</li>
              <li>{{ $t('天赋：命中适用判定的天赋可升/降一档，最多两源叠加') }}</li>
              <li>{{ $t('打不过就跑：逃跑比正面交手低两档') }}</li>
            </ul>
          </section>

          <section class="help-section">
            <h3 class="cc-section-title">{{ $t('生死') }}</h3>
            <ul class="help-list">
              <li>{{ $t('气血是唯一的生死判据：气血大于0不会死') }}</li>
              <li>{{ $t('只有气血降到0才写陨落；重伤、濒死、被俘、逃脱都留一线生机') }}</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { CheckCircle2, XCircle, Info, HelpCircle, Target, X } from 'lucide-vue-next'
import { extractStreamingNarrative } from '@/utils/textSanitizer'
import { JUDGEMENT_TYPES } from '@/data/judgementTypes'

const showHelpModal = ref(false)

const showJudgementHelp = () => {
  showHelpModal.value = true
}

const closeHelpModal = () => {
  showHelpModal.value = false
}

interface JudgementData {
  title: string
  result: string
  difficulty?: string
  details?: string[]
}

interface TextPart {
  type: 'environment' | 'psychology' | 'dialogue' | 'judgement-card' | 'normal' | 'quote' | 'bold' | 'italic'
  content: string | JudgementData
}

const isJudgementData = (content: string | JudgementData): content is JudgementData => {
  return typeof content === 'object' && content !== null && 'title' in content
}

const splitKeyValue = (text: string): { key: string; value: string } | null => {
  const match = text.match(/^([^:：]+)[:：](.+)$/)
  if (!match) return null
  return { key: match[1].trim(), value: match[2].trim() }
}

const MESSAGE_TITLES = new Set(['系统提示', '系统判定', '系统', '状态变化', '状态结算'])

const parseJudgementMarkedContent = (markedContent: string): JudgementData | null => {
  const content = markedContent.trim()
  if (!content) return null

  // 1) 消息类：以“系统提示：...”等开头（不要按逗号拆分，避免把正文逗号当字段分隔）
  const wholeKv = splitKeyValue(content)
  if (wholeKv && MESSAGE_TITLES.has(wholeKv.key)) {
    return {
      title: wholeKv.key,
      result: '提示',
      details: [`内容:${wholeKv.value}`]
    }
  }

  // 2) 判定类：字段用逗号分隔（兼容中文/英文逗号）
  const parts = content
    .split(/[，,]/)
    .map(p => p.trim())
    .filter(Boolean)

  if (parts.length === 0) return null

  const titleResult = splitKeyValue(parts[0])
  if (!titleResult) {
    // 兜底：无法解析为判定结构时，仍用“系统提示”卡片展示，避免渲染错乱
    return {
      title: '系统提示',
      result: '提示',
      details: [`内容:${content}`]
    }
  }

  // 形如「战斗:困难·成功」：难度档与结果合写在冒号之后
  const [difficultyPart, ...resultParts] = titleResult.value.split(/[·・]/)
  const judgement: JudgementData = {
    title: titleResult.key,
    result: (resultParts.length ? resultParts.join('·') : difficultyPart).trim(),
    difficulty: resultParts.length ? difficultyPart.trim() : undefined,
    details: []
  }

  for (let i = 1; i < parts.length; i++) {
    const kv = splitKeyValue(parts[i])
    if (!kv) {
      judgement.details?.push(parts[i])
      continue
    }
    judgement.details?.push(`${kv.key}:${kv.value}`)
  }

  return judgement
}

/** 模型偶尔把判定写成半角方括号，这里只把「已知类型 + 难度·结果」的片段换回〔〕 */
const normalizeJudgementBrackets = (text: string): string =>
  text.replace(/\[([^\[\]\n]{2,160})\]/g, (whole, inner: string) => {
    const head = inner.split(/[:：]/)[0]?.trim()
    return (JUDGEMENT_TYPES as readonly string[]).includes(head) && /[·・]/.test(inner) ? `〔${inner}〕` : whole
  })

const repairCommonAIFormat = (text: string): string => {
  const lines = normalizeJudgementBrackets(text).split('\n')
  const out: string[] = []

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i]
    const line = rawLine.trim()

    // 去掉重复的“系统提示/系统判定”单行标题
    if (line === '系统提示' || line === '系统判定') continue

    // 把裸露的系统行包进 〔〕，避免污染正文解析
    const systemHint = line.match(/^系统提示[:：]\s*(.+)$/)
    if (systemHint) {
      out.push(`〔系统提示：${systemHint[1].trim()}〕`)
      continue
    }

    const systemJudgement = line.match(/^系统判定[:：]\s*(.+)$/)
    if (systemJudgement) {
      out.push(`〔系统判定：${systemJudgement[1].trim()}〕`)
      continue
    }

    // 修复误用的“【当前状态】”面板：转为 〔状态变化：...〕
    if (line === '【当前状态】') {
      const statusLines: string[] = []
      let j = i + 1
      for (; j < lines.length; j++) {
        const candidateRaw = lines[j]
        const candidate = candidateRaw.trim()
        if (!candidate) break
        const firstChar = candidate[0]
        if (firstChar === '【' || firstChar === '〔' || firstChar === '〖' || firstChar === '`' || firstChar === '"' || firstChar === '“' || firstChar === '「') break
        statusLines.push(candidate)
        if (statusLines.length >= 8) {
          j++
          break
        }
      }

      if (statusLines.length > 0) {
        out.push(`〔状态变化：${statusLines.join('；')}〕`)
        i = j - 1
      }
      continue
    }

    out.push(rawLine)
  }

  return out.join('\n')
}

const props = defineProps<{
  text: string
}>()

// 解析普通文本中的Markdown格式（**粗体** 和 *斜体*），标记本身不进入显示内容
const MARKDOWN_PATTERN = /\*\*([^*]+)\*\*|\*([^*]+)\*/g

const parseMarkdownInText = (text: string, parts: TextPart[]) => {
  let cursor = 0
  for (const match of text.matchAll(MARKDOWN_PATTERN)) {
    if (match.index > cursor) {
      parts.push({ type: 'normal', content: text.slice(cursor, match.index) })
    }
    parts.push(match[1] !== undefined
      ? { type: 'bold', content: match[1] }
      : { type: 'italic', content: match[2] })
    cursor = match.index + match[0].length
  }
  if (cursor < text.length) {
    parts.push({ type: 'normal', content: text.slice(cursor) })
  }
}

/** 正文标记：环境【】、心理 `` 与 `、对话 "" 与「」、引用“”、判定〔〕（兼容旧格式〖〗） */
const MARKER_SPECS: { type: TextPart['type'] | 'judgement'; open: string; close: string }[] = [
  { type: 'environment', open: '【', close: '】' },
  { type: 'psychology', open: '``', close: '``' },
  { type: 'psychology', open: '`', close: '`' },
  { type: 'dialogue', open: '"', close: '"' },
  { type: 'quote', open: '“', close: '”' },
  { type: 'dialogue', open: '「', close: '」' },
  { type: 'judgement', open: '〔', close: '〕' },
  { type: 'judgement', open: '〖', close: '〗' },
]

interface Marker {
  type: TextPart['type'] | 'judgement'
  start: number
  end: number
  inner: string
  open: string
  close: string
}

/** 找出 from 之后最早出现的一对完整标记 */
const findNextMarker = (text: string, from: number): Marker | null => {
  let best: Marker | null = null
  for (const spec of MARKER_SPECS) {
    const start = text.indexOf(spec.open, from)
    if (start === -1) continue
    const innerStart = start + spec.open.length
    const closeAt = text.indexOf(spec.close, innerStart)
    if (closeAt === -1 || closeAt === innerStart) continue
    if (best && start >= best.start) continue
    best = { ...spec, start, end: closeAt + spec.close.length, inner: text.slice(innerStart, closeAt) }
  }
  return best
}

// 兜底：旧存档或解析失败时正文可能是 {"text":"…"} 整段 JSON，显示前取出 text 字段并还原转义
const JSON_WRAPPED = /^\s*(?:```(?:json)?\s*)?\{\s*"(?:text|正文)"\s*:/i

const parsedText = computed(() => {
  const parts: TextPart[] = []
  const rawText = props.text || ''
  const text = JSON_WRAPPED.test(rawText) ? extractStreamingNarrative(rawText) : rawText

  if (!text.trim()) {
    return [{ type: 'normal', content: text }]
  }

  let currentIndex = 0
  // 统一换行：还原转义换行符，并把 Windows / Mac 换行收敛为 \n
  const normalizedText = text
    .replace(/\\\\/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n?/g, '\n')

  const processedText = repairCommonAIFormat(normalizedText)

  while (currentIndex < processedText.length) {
    const marker = findNextMarker(processedText, currentIndex)
    if (!marker) {
      parseMarkdownInText(processedText.slice(currentIndex), parts)
      break
    }

    // 标记前的普通文本需要解析Markdown
    if (marker.start > currentIndex) {
      parseMarkdownInText(processedText.slice(currentIndex, marker.start), parts)
    }

    if (marker.type === 'judgement') {
      const judgement = parseJudgementMarkedContent(marker.inner)
      parts.push(judgement
        ? { type: 'judgement-card', content: judgement }
        : { type: 'normal', content: `${marker.open}${marker.inner}${marker.close}` })
    } else {
      // 叙事标记保留包裹符号，交给样式区分
      parts.push({ type: marker.type, content: processedText.slice(marker.start, marker.end) })
    }

    currentIndex = marker.end
  }

  return parts.length > 0 ? parts : [{ type: 'normal', content: text }]
})

// 判断成功/失败的辅助函数
const isSuccessResult = (result: string) => {
  return ['成功', '大成功', '完美', '通过'].includes(result)
}

const isFailureResult = (result: string) => {
  return ['失败', '大失败', '失败惨重', '未通过'].includes(result)
}

// 根据结果获取标题样式类
const getTitleClass = (result: string) => {
  if (result?.includes('完美')) return 'title-perfect'
  if (result?.includes('大成功')) return 'title-great-success'
  if (result?.includes('成功') || result?.includes('通过')) return 'title-success'
  if (result?.includes('大失败') || result?.includes('失败惨重')) return 'title-great-failure'
  if (result?.includes('失败') || result?.includes('未通过')) return 'title-failure'
  return ''
}
</script>

<style scoped>
.formatted-text {
  margin: 0;
  padding-bottom: 0.5rem;
  white-space: pre-wrap;
  word-wrap: break-word;
  text-align: justify;
  text-indent: 2em;
  line-height: inherit;
}

/* ---------- 叙事文字色（令牌见 game-theme.css） ---------- */
.text-normal {
  color: inherit;
}

/* 环境描写【】 */
.text-environment {
  color: var(--gm-text-env);
}

/* 心理描写 */
.text-psychology {
  color: var(--gm-text-psy);
  font-style: italic;
}

/* 对话 */
.text-dialogue {
  color: var(--gm-text-dialogue);
  font-weight: 500;
}

/* 引用 / 独白 */
.text-quote {
  color: var(--gm-text-quote);
  font-style: italic;
  font-weight: 500;
}

.text-bold {
  font-weight: 700;
  color: var(--cc-text);
}

.text-italic {
  font-style: italic;
  color: var(--cc-text-2);
}

/* ============================================================
   判定签
   ============================================================ */
.judgement-card {
  --tone: var(--cc-accent);

  position: relative;
  display: flex;
  gap: 0.9rem;
  margin: 0.25rem 0;
  padding: 0.85rem 1rem;
  border: 1px solid var(--cc-border);
  border-left: 3px solid var(--tone);
  border-radius: 4px 6px 6px 4px;
  background:
    linear-gradient(90deg, color-mix(in srgb, var(--tone) 9%, transparent), transparent 55%),
    var(--gm-block);
  text-indent: 0;
  text-align: left;
  line-height: 1.5;
  white-space: normal;
}

.judgement-card.is-success { --tone: var(--cc-success); }
.judgement-card.is-great-success,
.judgement-card.is-perfect { --tone: var(--cc-gold); }
.judgement-card.is-failure { --tone: var(--cc-danger); }
.judgement-card.is-great-failure { --tone: var(--gm-cultivation, #a891f2); }

.jc-seal {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--tone) 22%, transparent), var(--cc-inset) 75%);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--tone) 55%, transparent);
  color: var(--tone);
}

.jc-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.jc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.judgement-title {
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0.15em;
  color: var(--cc-text);
}

.jc-head-right {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.judgement-badge {
  padding: 0.15rem 0.6rem;
  border-radius: 3px;
  background: var(--tone);
  color: var(--cc-solid-bg);
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.15em;
}

.jc-help {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 1px solid var(--cc-border);
  border-radius: 50%;
  background: var(--cc-surface);
  color: var(--cc-text-3);
  cursor: pointer;
  transition: color 0.2s ease, border-color 0.2s ease;
}

.jc-help:hover {
  color: var(--tone);
  border-color: var(--tone);
}

.jc-body {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.jc-stat {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.6rem;
  border: 1px solid var(--cc-border);
  border-radius: 4px;
  background: var(--cc-inset);
  font-size: 0.8rem;
}

.jc-icon {
  color: var(--cc-gold);
}

.jc-label {
  letter-spacing: 0.1em;
  color: var(--cc-text-3);
}

.jc-value {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--cc-text);
}

.jc-details {
  width: 100%;
  margin-top: 0.15rem;
  padding-top: 0.45rem;
  border-top: 1px dashed var(--cc-divider);
}

.jc-detail {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  padding: 0.15rem 0;
  font-size: 0.8rem;
  color: var(--cc-text-2);
}

.jc-detail::before {
  content: '';
  flex-shrink: 0;
  width: 4px;
  height: 4px;
  margin-right: 0.1rem;
  background: rgba(var(--cc-gold-rgb), 0.6);
  transform: translateY(-2px) rotate(45deg);
}

.jc-detail-value {
  min-width: 2rem;
  font-weight: 600;
  color: var(--cc-text);
}

/* ============================================================
   判定规则弹窗（结构用 cc-modal，这里只排版正文）
   ============================================================ */
.help-section + .help-section {
  margin-top: 1.25rem;
}

.help-section .cc-section-title {
  margin-bottom: 0.6rem;
}

.formula-box {
  margin-bottom: 0.6rem;
  padding: 0.7rem 0.9rem;
  border-left: 3px solid var(--cc-gold);
  border-radius: 0 4px 4px 0;
  background: rgba(var(--cc-gold-rgb), 0.08);
  font-size: 0.88rem;
  color: var(--cc-text);
}

.formula-box strong {
  color: var(--cc-gold);
}

.formula-note {
  margin: 0 0 0.6rem;
  font-size: 0.85rem;
  color: var(--cc-text-2);
}

.help-list {
  margin: 0;
  padding-left: 1.3rem;
  font-size: 0.85rem;
  line-height: 1.85;
  color: var(--cc-text-2);
}

.help-list strong {
  color: var(--cc-text);
}

.result-list {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.result-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.5rem 0.8rem;
  border: 1px solid var(--cc-border);
  border-radius: 4px;
  background: var(--cc-surface);
}

.result-label {
  min-width: 4em;
  font-weight: 700;
  letter-spacing: 0.15em;
}

.result-desc {
  flex: 1;
  font-size: 0.85rem;
  color: var(--cc-text-2);
}

.result-item.perfect .result-label,
.result-item.great-success .result-label { color: var(--cc-gold); }
.result-item.success .result-label { color: var(--cc-success); }
.result-item.failure .result-label { color: var(--cc-danger); }
.result-item.critical-failure .result-label { color: var(--gm-cultivation, #a891f2); }

.judgement-types {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 0.4rem;
  margin: 0;
}

.type-item {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--cc-border);
  border-radius: 4px;
  background: var(--cc-surface);
}

.type-item dt {
  font-size: 0.85rem;
  letter-spacing: 0.12em;
  color: var(--cc-text);
}

.type-item dd {
  margin: 0.15rem 0 0;
  font-size: 0.78rem;
  color: var(--cc-text-3);
}

@media (max-width: 480px) {
  .judgement-card {
    gap: 0.6rem;
    padding: 0.7rem 0.75rem;
  }

  .jc-seal {
    width: 32px;
    height: 32px;
  }
}
</style>
