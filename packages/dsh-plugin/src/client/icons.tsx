/**
 * 内联 SVG 图标集（零依赖，全部 currentColor）。
 *
 * 只复刻常用线性图标的几何形状（Lucide 风格 24×24、stroke 1.8、round cap/join），
 * 不引入 DSH Client 包或图标库：插槽里允许自带 React/SVG，禁止 import 客户端原语包。
 */
import type { ReactNode } from 'react'
import type { IconName } from './model.js'

const PATHS: Record<IconName, ReactNode> = {
  card: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2.5" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  refresh: (
    <>
      <path d="M20 11a8.1 8.1 0 0 0-15.5-2M4 5v4h4" />
      <path d="M4 13a8.1 8.1 0 0 0 15.5 2M20 19v-4h-4" />
    </>
  ),
  play: <path d="M8 5.5v13l10-6.5z" />,
  bolt: <path d="M13 2 4.5 13.5H11l-1 8.5 9-12h-6.5z" />,
  folder: (
    <>
      <path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
      <path d="M3.5 10h17" />
    </>
  ),
  chevronRight: <path d="m9 5 7 7-7 7" />,
  chevronLeft: <path d="m15 5-7 7 7 7" />,
  chevronDown: <path d="m5 9 7 7 7-7" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12 4.5 4.5L19 7" />,
  dot: <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <path d="M9 5v14M15 5v14" />
    </>
  ),
  block: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m5.6 5.6 12.8 12.8" />
    </>
  ),
  done: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 2.8 2.8L16.5 9" />
    </>
  ),
  cancel: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.5 21 20H3z" />
      <path d="M12 9v5M12 17.2v.1" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  branch: (
    <>
      <circle cx="6" cy="6" r="2.2" />
      <circle cx="18" cy="18" r="2.2" />
      <circle cx="18" cy="6" r="2.2" />
      <path d="M8.2 6H12a4 4 0 0 1 4 4v6M6 8.2V16a4 4 0 0 0 4 4h5.8" />
    </>
  ),
  loop: (
    <>
      <path d="M17 3.5 20.5 7 17 10.5" />
      <path d="M20 7H8a4 4 0 0 0-4 4v1" />
      <path d="M7 20.5 3.5 17 7 13.5" />
      <path d="M4 17h12a4 4 0 0 0 4-4v-1" />
    </>
  ),
  retry: (
    <>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <path d="M3.5 4.5v5h5" />
    </>
  ),
  file: (
    <>
      <path d="M13.5 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9.5z" />
      <path d="M13.5 3v6.5H20M8 13h8M8 17h6" />
    </>
  ),
  sparkles: (
    <>
      <path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" />
      <path d="m18.5 14 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
      <path d="m5 15 .6 1.6L7.2 17l-1.6.6L5 19.2l-.6-1.6L2.8 17l1.6-.4z" />
    </>
  ),
  wrench: <path d="M14.5 6.5a4.5 4.5 0 0 0-5.8 5.8L3.5 17.5 6.5 20.5l5.2-5.2a4.5 4.5 0 0 0 5.8-5.8l-2.6 2.6-2.4-2.4z" />,
  shuffle: (
    <>
      <path d="M4 7h3.2c4.8 0 4.8 10 9.6 10H20" />
      <path d="m17 14 3 3-3 3" />
      <path d="M4 17h3.2c1.5 0 2.6-1 3.6-2.3M14.2 9.3C15 8.1 16 7 17 7h3" />
      <path d="m17 4 3 3-3 3" />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
      <path d="M4 5.5v16M8 7h8M8 11h8" />
    </>
  ),
  flask: (
    <>
      <path d="M9 3h6M10 3v5L5 19a2 2 0 0 0 1.8 2h10.4A2 2 0 0 0 19 19l-5-11V3" />
      <path d="M7.5 14h9" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 4.5 4.5" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18c1.8 0 2.4-1 2.4-1.8 0-1.2-1-1.6-1-2.8 0-1.2 1-2.1 2.2-2.1H18a3 3 0 0 0 3-3.2A9 9 0 0 0 12 3z" />
      <circle cx="7.8" cy="11" r=".9" fill="currentColor" stroke="none" />
      <circle cx="10.2" cy="7.2" r=".9" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="7.6" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  server: (
    <>
      <rect x="3.5" y="4" width="17" height="7" rx="2" />
      <rect x="3.5" y="13" width="17" height="7" rx="2" />
      <path d="M7 7.5h.01M7 16.5h.01" />
    </>
  ),
  tool: (
    <>
      <path d="M14.5 6.5a4.5 4.5 0 0 0-5.8 5.8L3.5 17.5 6.5 20.5l5.2-5.2a4.5 4.5 0 0 0 5.8-5.8l-2.6 2.6-2.4-2.4z" />
    </>
  ),
  gauge: (
    <>
      <path d="M4 18a9 9 0 1 1 16 0" />
      <path d="m12 13 4-4M12 18h.01" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 20 6v5c0 4.6-3.2 8-8 10-4.8-2-8-5.4-8-10V6z" />
      <path d="m8.5 12 2.4 2.4 4.8-5" />
    </>
  ),
  rocket: (
    <>
      <path d="M12 3c3.5 1.5 6 5 6 9l-3 3H9l-3-3c0-4 2.5-7.5 6-9z" />
      <path d="M9 15c-2 1-3 3-3 6 3 0 5-1 6-3M15 15c2 1 3 3 3 6-3 0-5-1-6-3" />
      <circle cx="12" cy="9" r="1.6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  settings: (
    <>
      <path d="M4 6h8M16 6h4M4 12h4M12 12h8M4 18h8M16 18h4" />
      <circle cx="14" cy="6" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="14" cy="18" r="2" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  external: (
    <>
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
    </>
  ),
  list: (
    <>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.7" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5z" />
      <path d="m3 13 9 5 9-5M3 17l9 5 9-5" />
    </>
  ),
  tag: (
    <>
      <path d="M3.5 11.5V5a1.5 1.5 0 0 1 1.5-1.5h6.5L20.5 12 12 20.5z" />
      <circle cx="7.7" cy="7.7" r="1.1" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 1 1 4 2c-.9.7-1.5 1.2-1.5 2.5M12 17h.01" />
    </>
  ),
}

export interface IconProps {
  name: IconName
  size?: number
  strokeWidth?: number
  style?: Record<string, string | number>
}

/** 线性图标（ decorative：默认 aria-hidden）。 */
export function Icon({ name, size = 16, strokeWidth = 1.8, style }: IconProps): ReactNode {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ flex: '0 0 auto', display: 'block', ...style }}
    >
      {PATHS[name]}
    </svg>
  )
}
