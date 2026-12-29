import { CrosshairMode, TickMarkType } from 'lightweight-charts'
import { formatDate, formatDateTime, formatDay, formatMonth, formatTime } from './format.js'

export const cssColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

function formatTick(time, type) {
  if (type === TickMarkType.Time || type === TickMarkType.TimeWithSeconds) return formatTime(time)
  return type === TickMarkType.DayOfMonth ? formatDay(time) : formatMonth(time)
}

export const chartOptions = (daily) => ({
  autoSize: true,
  layout: {
    background: { color: 'transparent' }, textColor: cssColor('--muted'), fontFamily: "'Commissioner Variable', system-ui, sans-serif",
    panes: { separatorColor: cssColor('--line') },
  },
  grid: { vertLines: { visible: false }, horzLines: { color: cssColor('--line') } },
  rightPriceScale: { borderVisible: false },
  timeScale: { borderColor: cssColor('--line'), timeVisible: !daily, tickMarkFormatter: formatTick },
  crosshair: { mode: CrosshairMode.Magnet },
  localization: { timeFormatter: daily ? formatDate : formatDateTime },
})
