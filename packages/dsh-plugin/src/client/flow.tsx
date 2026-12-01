/**
 * 进度与流程可视化。
 *
 * 卡片右上角只放一个紧凑的进度环 + 计数 + 结构徽标（不再堆十几行文字）；
 * 点击后在弹层里看「流程地图」：普通步、条件分支（if-else）、可数循环、
 * 重试/通过/耗尽出口都以结构化边展示。数据来自任务卡 steps 块，不猜。
 * 浮层打开时（含鼠标从一张卡移到另一张卡）把「当前」步骤滚到中部，没有当前步骤就停在顶部。
 */
import { useEffect, useRef, type ReactNode } from 'react'
import type { CardSnapshot, StepNodeSnapshot } from '../shared/protocol.js'
import { COLOR, alpha, centeredScrollTop, displayStatus, fontPx, flowSummary, nodeVisual, progressArcColor, statusMeta, tint, type UiStyle } from './model.js'
import { Icon } from './icons.js'

/** 卡片右上角进度徽章：悬停/聚焦打开流程浮层（点击也可，适配触屏）。 */
export function ProgressButton({ card, style, onOpen, onLeave }: { card: CardSnapshot; style: UiStyle; onOpen: (anchor: DOMRect) => void; onLeave: () => void }): ReactNode {
  const summary = flowSummary(card)
  const meta = statusMeta(card)
  // 状态色只做描边/底色/图标；弧线用品牌强调色，避免主题状态色与卡底撞色时看不见（M6 修复）。
  const color = card.steps === null ? COLOR.secondary : meta.color
  const arcColor = progressArcColor(card)
  const size = style === 'vivid' ? 22 : 20
  const radius = size / 2 - 2.5
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - summary.percent / 100)
  const open = (target: HTMLElement): void => onOpen(target.getBoundingClientRect())

  if (card.steps === null) {
    return (
      <span
        title="旧卡没有 steps 块，无法画流程进度"
        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: fontPx(10.5), color: COLOR.tertiary, border: `1px dashed ${COLOR.borderSoft}`, borderRadius: 999, padding: '2px 8px', whiteSpace: 'nowrap' }}
      >
        <Icon name="list" size={13} /> 未拆分
      </span>
    )
  }

  return (
    <button
      type="button"
      onMouseEnter={(event) => open(event.currentTarget)}
      onMouseLeave={onLeave}
      onFocus={(event) => open(event.currentTarget)}
      onBlur={onLeave}
      onClick={(event) => {
        event.stopPropagation()
        open(event.currentTarget)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.stopPropagation()
          event.preventDefault()
          open(event.currentTarget)
        }
      }}
      title={`进度 ${summary.done}/${summary.total}${summary.nodeTotal > summary.total ? ` · ${summary.nodeTotal} 节点` : ''} · 悬停查看流程${summary.graph ? '（含分支/循环）' : ''}`}
      aria-haspopup="dialog"
      aria-label={`流程进度 ${summary.done}/${summary.total}${summary.nodeTotal > summary.total ? `，共 ${summary.nodeTotal} 个节点` : ''}，悬停或聚焦查看流程地图`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        border: `1px solid ${style === 'plain' ? COLOR.borderSoft : alpha(color, 30)}`,
        background: style === 'vivid' ? tint(color, 10) : 'transparent',
        borderRadius: 999,
        padding: style === 'plain' ? '0 2px 0 0' : '1px 7px 1px 2px',
        cursor: 'pointer',
        color: COLOR.text,
        flex: '0 0 auto',
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" style={{ display: 'block' }}>
        {/* 底圈：半透明前景色（浅色主题灰黑、深色主题灰白），让强调色弧线有对比，又不用写死颜色。 */}
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={alpha(COLOR.text, 22)} strokeWidth={3.2} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={arcColor}
          strokeWidth={4.2}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, lineHeight: 1.05 }}>
        <span style={{ fontSize: fontPx(13.5), fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace', color: COLOR.text }}>
          {summary.done}/{summary.total}
        </span>
        {summary.graph ? <Icon name={summary.loops > 0 ? 'loop' : summary.decisions > 0 ? 'branch' : 'retry'} size={11} style={{ color }} /> : null}
      </span>
    </button>
  )
}

/** 流程浮层：悬停进度环时出现，跟随按钮位置；鼠标移入浮层不会消失。 */
export function FlowPopover({
  card,
  style,
  anchor,
  onEnter,
  onLeave,
  onClose,
}: {
  card: CardSnapshot
  style: UiStyle
  anchor: DOMRect | null
  onEnter: () => void
  onLeave: () => void
  onClose: () => void
}): ReactNode {
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  // 浮层打开、或鼠标移到另一张卡的进度环时，把「当前」步骤滚到浮层中部；没有当前步骤就回到顶部。
  // 只改浮层自己的 scrollTop（见 model.ts 的 centeredScrollTop）；用户手动滚过之后不重复定位。
  const scroller = useRef<HTMLDivElement>(null)
  const currentStepId = card.steps === null ? null : card.steps.current
  useEffect(() => {
    const box = scroller.current
    if (box === null) return
    const row = box.querySelector<HTMLElement>('[data-flow-current]')
    box.scrollTop = row === null
      ? 0
      : centeredScrollTop(
          { top: box.getBoundingClientRect().top, scrollTop: box.scrollTop, height: box.clientHeight },
          row.getBoundingClientRect(),
        )
  }, [card.id, currentStepId])

  const summary = flowSummary(card)
  const meta = statusMeta(card)
  const viewportWidth = typeof window === 'undefined' ? 1280 : window.innerWidth
  const viewportHeight = typeof window === 'undefined' ? 800 : window.innerHeight
  const width = Math.min(470, viewportWidth - 24)
  const estimatedHeight = Math.min(430, viewportHeight * 0.72)
  let left = anchor === null ? viewportWidth - width - 16 : anchor.right - width
  left = Math.max(12, Math.min(left, viewportWidth - width - 12))
  let top = anchor === null ? 64 : anchor.bottom + 8
  if (top + estimatedHeight > viewportHeight - 12) {
    top = Math.max(12, (anchor === null ? 100 : anchor.top) - estimatedHeight - 8)
  }

  return (
    <div
      role="dialog"
      aria-label={`任务 ${card.id} 的流程进度`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      style={{
        position: 'fixed',
        left,
        top,
        zIndex: 110,
        width,
        maxHeight: 'min(72vh, 460px)',
        display: 'flex',
        flexDirection: 'column',
        background: COLOR.bg,
        border: `1px solid ${style === 'vivid' ? alpha(meta.color, 45) : COLOR.border}`,
        borderRadius: 10,
        boxShadow: '0 18px 54px rgba(0,0,0,0.3)',
        overflow: 'hidden',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '9px 11px', borderBottom: `1px solid ${COLOR.borderSoft}`, background: style === 'vivid' ? tint(meta.color, 7) : COLOR.layer1 }}>
        <span style={{ width: 28, height: 28, borderRadius: 7, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: meta.color, background: tint(meta.color, 14), border: `1px solid ${alpha(meta.color, 25)}` }}>
          <Icon name={meta.icon} size={16} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: fontPx(12.5), fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.title ?? card.id}</div>
          <div style={{ fontSize: fontPx(10.5), color: COLOR.secondary, display: 'flex', gap: 7, flexWrap: 'wrap', marginTop: 1 }}>
            <span style={{ fontFamily: 'ui-monospace, monospace' }}>{card.id}</span>
            <span>进度 {summary.done}/{summary.total}</span>
            {summary.decisions > 0 ? <span style={{ color: COLOR.link }}>◆ {summary.decisions} 分支</span> : null}
            {summary.loops > 0 ? <span style={{ color: COLOR.business }}>↻ {summary.loops} 循环</span> : null}
            {summary.retries > 0 ? <span style={{ color: COLOR.warn }}>↺ {summary.retries} 重试</span> : null}
            {summary.failed > 0 ? <span style={{ color: COLOR.error }}>! {summary.failed} 耗尽</span> : null}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="关闭流程地图" style={{ border: 'none', background: 'transparent', color: COLOR.secondary, cursor: 'pointer', padding: 2 }}>
          <Icon name="close" size={16} />
        </button>
      </div>

      <div ref={scroller} style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '9px 11px' }}>
        {card.steps === null ? <div style={{ fontSize: fontPx(12), color: COLOR.secondary }}>旧卡没有 steps 块，流程不可画。</div> : <FlowMap card={card} style={style} />}
      </div>

      <div style={{ borderTop: `1px solid ${COLOR.borderSoft}`, padding: '7px 11px', fontSize: fontPx(10), color: COLOR.tertiary, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <span>✓ 完成</span>
        <span>→ 当前</span>
        <span style={{ color: COLOR.link }}>◆ 条件分支</span>
        <span style={{ color: COLOR.business }}>↻ 可数循环</span>
        <span style={{ color: COLOR.warn }}>↺ 重试</span>
        <span>↷ 跳过/放弃</span>
        <span style={{ marginLeft: 'auto' }}>goto / 并行不在核心契约内（§3.7）</span>
      </div>
    </div>
  )
}

/** 结构化流程地图：节点 + 出边（顺序/分支/循环/重试出口）。 */
export function FlowMap({ card, style }: { card: CardSnapshot; style: UiStyle }): ReactNode {
  const steps = card.steps
  if (steps === null) return null
  const nodes = steps.nodes.map(normalizeNode)
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const bodyIds = new Set(nodes.flatMap((node) => node.loop?.body ?? []))
  const branchIds = new Set(nodes.flatMap((node) => node.branches.map((branch) => branch.go).filter((id): id is string => id !== null)))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {nodes.map((node) => (
        <div key={node.id}>
          <NodeRow
            node={node}
            current={steps.current === node.id}
            style={style}
            extraIndent={Math.min(2, (bodyIds.has(node.id) ? 1 : 0) + (branchIds.has(node.id) ? 1 : 0))}
          />
          <Edges node={node} byId={byId} />
        </div>
      ))}
    </div>
  )
}

/**
 * 旧 host（未重启）的快照没有 v4 字段；这里补默认值让面板不崩。
 * 重启后字段齐全，行为不变；这不是"猜状态"，只是渲染层的安全默认。
 */
function normalizeNode(node: StepNodeSnapshot): StepNodeSnapshot {
  return {
    ...node,
    kind: node.kind ?? 'step',
    skill: node.skill ?? null,
    branches: node.branches ?? [],
    loop: node.loop ?? null,
    retry: node.retry ?? null,
    exhausted: node.exhausted ?? null,
    pass: node.pass ?? null,
    failed: node.failed ?? false,
  }
}

function nodeColor(node: StepNodeSnapshot): string {
  if (node.status === 'done') return COLOR.success
  if (node.status === 'doing') return COLOR.business
  if (node.status === 'blocked' || node.status === 'failed' || node.failed) return COLOR.error
  if (node.status === 'skipped' || node.status === 'waived') return COLOR.tertiary
  return COLOR.secondary
}

function NodeRow({ node, current, style, extraIndent = 0 }: { node: StepNodeSnapshot; current: boolean; style: UiStyle; extraIndent?: number }): ReactNode {
  const visual = nodeVisual(node)
  const color = nodeColor(node)
  const kindLabel = node.kind === 'decision' ? '条件分支' : node.kind === 'loop' ? '循环' : null
  return (
    <div
      data-flow-current={current ? '' : undefined}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 7,
        padding: '3px 6px',
        marginLeft: (node.depth - 1) * 14 + extraIndent * 14,
        borderRadius: 5,
        border: `1px solid ${current ? alpha(color, 40) : 'transparent'}`,
        background: current ? (style === 'vivid' ? tint(color, 12) : COLOR.layer1) : 'transparent',
      }}
    >
      <span aria-hidden="true" style={{ width: 13, flex: '0 0 auto', textAlign: 'center', color, fontFamily: 'ui-monospace, monospace', fontSize: fontPx(12), lineHeight: fontPx(18) }}>
        {visual.glyph}
      </span>
      <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: fontPx(11), color: node.status === 'skipped' || node.status === 'waived' ? COLOR.tertiary : COLOR.text, flex: '0 0 auto', lineHeight: fontPx(18) }}>
        {node.id}
      </span>
      {node.skill === null ? null : (
        <span
          title={`按 ${node.skill} 规范执行`}
          style={{ fontSize: fontPx(9), lineHeight: fontPx(15), padding: '0 4px', borderRadius: 999, color: COLOR.link, border: `1px solid ${alpha(COLOR.link, 30)}`, flex: '0 0 auto', whiteSpace: 'nowrap' }}
        >
          skill:{node.skill}
        </span>
      )}
      {kindLabel === null ? null : (
        <span style={{ fontSize: fontPx(9), lineHeight: fontPx(15), padding: '0 4px', borderRadius: 999, color: node.kind === 'decision' ? COLOR.link : COLOR.business, border: `1px solid ${alpha(node.kind === 'decision' ? COLOR.link : COLOR.business, 30)}`, flex: '0 0 auto' }}>
          {kindLabel}
        </span>
      )}
      <span style={{ flex: 1, minWidth: 0, fontSize: fontPx(11.5), lineHeight: fontPx(18), color: node.status === 'skipped' || node.status === 'waived' ? COLOR.tertiary : current ? COLOR.text : COLOR.secondary, textDecoration: node.status === 'skipped' || node.status === 'waived' ? 'line-through' : 'none' }}>
        {node.text ?? '（无描述）'}
      </span>
      {current ? <span style={{ fontSize: fontPx(9.5), color: color, flex: '0 0 auto', lineHeight: fontPx(18) }}>当前</span> : null}
      {node.failed ? <span style={{ fontSize: fontPx(9.5), color: COLOR.error, flex: '0 0 auto', lineHeight: fontPx(18) }}>重试耗尽</span> : null}
      {node.block !== null ? <span style={{ fontSize: fontPx(9.5), color: COLOR.error, flex: '0 0 auto', lineHeight: fontPx(18) }}>阻塞</span> : null}
    </div>
  )
}

/** 一个节点的全部出边；decision/loop/retry 用缩进树表达。 */
function Edges({ node, byId }: { node: StepNodeSnapshot; byId: Map<string, StepNodeSnapshot> }): ReactNode {
  const blocks: ReactNode[] = []
  const stateOf = (target: string | null): { label: string; color: string } => {
    if (target === null || target === '') return { label: '未写', color: COLOR.tertiary }
    if (target === 'end') return { label: '结束', color: COLOR.secondary }
    const found = byId.get(target)
    if (found === undefined) return { label: '缺失', color: COLOR.error }
    if (found.checked || found.status === 'done') return { label: '已完成', color: COLOR.success }
    if (found.status === 'doing') return { label: '当前', color: COLOR.business }
    if (found.status === 'skipped' || found.status === 'waived') return { label: '未选', color: COLOR.tertiary }
    if (found.status === 'blocked') return { label: '阻塞', color: COLOR.error }
    if (found.status === 'failed') return { label: '耗尽', color: COLOR.error }
    return { label: '待走', color: COLOR.secondary }
  }
  const target = (id: string | null): ReactNode => {
    const state = stateOf(id)
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <span style={{ fontFamily: 'ui-monospace, monospace', color: COLOR.secondary }}>{id ?? '—'}</span>
        <span style={{ color: state.color, fontSize: fontPx(9.5) }}>{state.label}</span>
      </span>
    )
  }

  if (node.kind === 'decision') {
    blocks.push(
      <Lane key={`${node.id}-decision`} color={COLOR.link}>
        <div style={{ color: node.decisionRef === null ? COLOR.warn : COLOR.link }}>
          {node.decisionRef === null ? '条件分支尚未钉决策；两条路径都保留' : `已钉决策 ${node.decisionRef}（原因见「关键决策」）`}
        </div>
        <div style={{ borderLeft: `1px solid ${alpha(COLOR.link, 26)}`, marginLeft: 3, paddingLeft: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {node.branches.length === 0 ? <div style={{ color: COLOR.tertiary }}>（没有可解析的分支）</div> : node.branches.map((branch, index) => {
            const state = stateOf(branch.go)
            return (
              <div key={`${node.id}-b-${branch.go}-${index}`} style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <span style={{ color: COLOR.border, fontFamily: 'monospace' }}>{index === node.branches.length - 1 ? '└' : '├'}</span>
                <Icon name="branch" size={12} style={{ color: state.color }} />
                <span style={{ color: state.color }}>如果 {branch.condition ?? '（无标签）'}</span>
                <span style={{ color: COLOR.tertiary }}>→</span>
                {target(branch.go)}
                {state.label === '未选' ? <span style={{ color: COLOR.tertiary }}>（{node.decisionRef ?? '留痕'}）</span> : null}
              </div>
            )
          })}
        </div>
      </Lane>,
    )
  }

  if (node.kind === 'loop') {
    const loop = node.loop
    if (loop !== null) {
      blocks.push(
        <Lane key={`${node.id}-loop`} color={COLOR.business}>
          <div style={{ color: COLOR.business }}>
            ↻ 遍历 {loop.over ?? '（未写 over）'}{loop.overCount === null ? '' : `（${loop.overCount} 项）`} · 迭代 {loop.iter === null ? '—' : `${loop.iter.done ?? 0}/${loop.iter.total ?? '?'}`}
          </div>
          <div style={{ borderLeft: `1px solid ${alpha(COLOR.business, 28)}`, marginLeft: 3, paddingLeft: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ color: COLOR.tertiary }}>体</div>
            {loop.body.length === 0 ? <div style={{ color: COLOR.tertiary }}>（未写 body）</div> : loop.body.map((id, index) => (
              <div key={`${node.id}-body-${id}`} style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <span style={{ color: COLOR.border, fontFamily: 'monospace' }}>{index === loop.body.length - 1 ? '└' : '├'}</span>
                <span style={{ fontFamily: 'ui-monospace, monospace', color: COLOR.secondary }}>{id}</span>
                <span style={{ color: stateOf(id).color, fontSize: fontPx(9.5) }}>{stateOf(id).label}</span>
              </div>
            ))}
            <div style={{ color: COLOR.tertiary }}>出口 → {target(loop.exit)}</div>
          </div>
        </Lane>,
      )
    }
  }

  if (node.retry !== null) {
    const state = node.failed ? COLOR.error : COLOR.warn
    blocks.push(
      <Lane key={`${node.id}-retry`} color={state}>
        <div style={{ color: state }}>
          ↺ 重试 {node.retry.done ?? 0}/{node.retry.total ?? '?'}{node.failed ? ' · 已耗尽且未完成' : ''}
        </div>
        {node.pass === null && node.exhausted === null ? null : (
          <div style={{ borderLeft: `1px solid ${alpha(state, 26)}`, marginLeft: 3, paddingLeft: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {node.pass === null ? null : <div>通过 → {target(node.pass)}</div>}
            {node.exhausted === null ? null : <div>耗尽 → {target(node.exhausted)}</div>}
          </div>
        )}
      </Lane>,
    )
  } else if (node.pass !== null || node.exhausted !== null) {
    blocks.push(
      <Lane key={`${node.id}-exit`} color={COLOR.warn}>
        {node.pass === null ? null : <div>通过 → {target(node.pass)}</div>}
        {node.exhausted === null ? null : <div>耗尽 → {target(node.exhausted)}</div>}
      </Lane>,
    )
  }

  if (node.kind === 'step' && node.next !== null) {
    blocks.push(
      <div key={`${node.id}-next`} style={{ paddingLeft: 16, display: 'flex', alignItems: 'baseline', gap: 4, fontSize: fontPx(10.5), color: COLOR.secondary }}>
        <span style={{ color: COLOR.border, fontFamily: 'monospace' }}>└</span>
        <Icon name="chevronRight" size={12} style={{ color: COLOR.tertiary }} />
        <span style={{ color: COLOR.tertiary }}>下一步</span>
        {target(node.next)}
      </div>,
    )
  }

  if (node.block !== null) {
    blocks.push(
      <div key={`${node.id}-block`} style={{ paddingLeft: 16, fontSize: fontPx(10.5), lineHeight: fontPx(18), color: COLOR.error }}>
        ⛔ 阻塞：{node.block}
      </div>,
    )
  }

  if (blocks.length === 0) return null
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 3, margin: '1px 0 4px' }}>{blocks}</div>
}

/** 左侧竖线泳道：分支/循环/重试各自一层，嵌套时再加一层竖线。 */
function Lane({ color, children }: { color: string; children: ReactNode }): ReactNode {
  return (
    <div
      style={{
        marginLeft: 14,
        borderLeft: `2px solid ${alpha(color, 38)}`,
        paddingLeft: 8,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        fontSize: fontPx(10.5),
        lineHeight: fontPx(18),
      }}
    >
      {children}
    </div>
  )
}

/** 状态色的小圆点（卡片头/统计）。 */
export function StatusDot({ card, size = 7 }: { card: CardSnapshot; size?: number }): ReactNode {
  const meta = statusMeta(card)
  return <span aria-hidden="true" style={{ width: size, height: size, borderRadius: 999, background: meta.color, display: 'inline-block', flex: '0 0 auto' }} />
}

/** 导出给自检：颜色推导不依赖 DOM。 */
export const __flowTest = { displayStatus }
