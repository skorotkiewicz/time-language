import { useEffect, useRef } from 'preact/hooks'
import { toScript } from './script.js'

const width = 660
const height = 340

export function Orbit() {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    let disposed = false
    const scale = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = width * scale
    canvas.height = height * scale
    const context = canvas.getContext('2d')
    if (!context) return

    const draw = () => {
      if (disposed) return
      context.setTransform(scale, 0, 0, scale, 0, 0)
      context.clearRect(0, 0, width, height)
      const x = 349
      const y = 172
      const tau = Math.PI * 2

      const glow = context.createRadialGradient(x, y, 4, x, y, 165)
      glow.addColorStop(0, 'rgba(217, 115, 93, .12)')
      glow.addColorStop(.55, 'rgba(138, 82, 133, .11)')
      glow.addColorStop(1, 'rgba(138, 82, 133, 0)')
      context.fillStyle = glow
      context.fillRect(0, 0, width, height)

      function stroke(color, drawPath, lineWidth = 1) {
        context.beginPath()
        drawPath()
        context.strokeStyle = color
        context.lineWidth = lineWidth
        context.stroke()
      }

      function circle(radius, color) {
        stroke(color, () => context.arc(x, y, radius, 0, tau))
      }

      function point(px, py, radius, color) {
        context.beginPath()
        context.arc(px, py, radius, 0, tau)
        context.fillStyle = color
        context.fill()
      }

      function segment(x1, y1, x2, y2, color) {
        stroke(color, () => {
          context.moveTo(x1, y1)
          context.lineTo(x2, y2)
        })
      }

      function at(radius, angle) {
        return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)]
      }

      for (let gx = 33; gx < width; gx += 23) {
        for (let gy = 10; gy < height; gy += 23) {
          const fade = Math.max(0, 1 - Math.hypot((gx - x) / 295, (gy - y) / 195))
          point(gx, gy, .8, 'rgba(217, 193, 224, ' + (fade * .29) + ')')
        }
      }

      segment(x - 189, y, x + 204, y, '#54404f')
      segment(x, 12, x, 326, '#54404f')
      circle(145, '#574354')
      circle(130, '#62505e')
      circle(104, '#715663')
      circle(72, '#5b4657')
      circle(48, '#5b4657')
      context.setLineDash([2, 5])
      circle(114, '#74586a')
      circle(91, '#6d5263')
      context.setLineDash([])
      stroke('#805b65', () => context.ellipse(x, y, 143, 57, -Math.PI / 5.3, 0, tau))
      stroke('#5c4657', () => context.ellipse(x, y, 143, 57, Math.PI / 5.3, 0, tau))
      stroke('#d88269', () => context.arc(x, y, 130, -2.72, -1.73), 1.4)
      stroke('#a47b87', () => context.arc(x, y, 145, .09, .66), 1.2)
      stroke('#d88269', () => context.arc(x, y, 72, -.82, .22), 1.2)

      for (let tick = 0; tick < 72; tick++) {
        const angle = tick * tau / 72
        const major = tick % 6 === 0
        segment(...at(133, angle), ...at(major ? 143 : 138, angle), major ? '#ba8b87' : '#6e5469')
      }

      for (const [radius, angle, size] of [[145, -2.42, 3], [130, -.54, 2.8], [104, 2.36, 2.5], [72, -.82, 3], [145, .66, 3], [130, 1.57, 2]]) {
        const [px, py] = at(radius, angle)
        point(px, py, size + 3, 'rgba(231, 138, 109, .12)')
        point(px, py, size, '#e6957a')
      }

      const glyphs = [
        ['r', 175, 118, 26], ['a', 205, 56, 23], ['t', 235, 271, 24],
        ['n', 475, 52, 23], ['e', 524, 104, 26], ['m', 528, 230, 29],
        ['v', 469, 286, 21], ['o', 165, 222, 21], ['s', 564, 166, 20],
      ]
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      for (const [letter, px, py, size] of glyphs) {
        context.fillStyle = '#b293a9'
        context.font = size + 'px "Time Script"'
        context.fillText(toScript(letter), px, py)
      }

      context.font = '83px "Time Script"'
      context.shadowColor = '#ef9578'
      context.shadowBlur = 20
      context.fillStyle = '#f1a083'
      context.fillText(toScript('avi'), x + 9, y + 3)
      context.shadowBlur = 0
    }

    document.fonts.load('36px "Time Script"', toScript('avi')).then(draw, draw)
    return () => { disposed = true }
  }, [])

  return <canvas class="orbit" ref={ref} width={width} height={height} aria-hidden="true" />
}
