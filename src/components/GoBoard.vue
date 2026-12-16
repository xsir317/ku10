<script setup>
import { ref, onMounted, watch, onUnmounted } from 'vue'

const props = defineProps({
  state: {
    type: Object,
    default: () => ({ stones: [], lastMove: null })
  },
  interactive: {
    type: Boolean,
    default: false
  },
  nextColor: {
    type: String,
    default: 'black'
  },
  showNumbers: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['place-stone', 'undo'])

const canvasRef = ref(null)
const containerRef = ref(null)
const hoverCoord = ref(null)

let ctx = null
let resizeObserver = null
let themeObserver = null
let currentCssSize = 0

const BOARD_SIZE = 15
const CELL_SIZE = 38
const PADDING = 42
const LOGICAL_SIZE = CELL_SIZE * (BOARD_SIZE - 1) + PADDING * 2 // 616

const getThemeColors = () => {
  const styles = getComputedStyle(document.documentElement)
  return {
    woodLight: styles.getPropertyValue('--board-wood-light').trim() || '#e5c486',
    woodMid: styles.getPropertyValue('--board-wood-mid').trim() || '#d9b16a',
    woodDark: styles.getPropertyValue('--board-wood-dark').trim() || '#c99d52',
    line: styles.getPropertyValue('--board-line').trim() || '#433422',
    coord: styles.getPropertyValue('--board-coord').trim() || '#63513a',
  }
}

const drawWoodTexture = (colors) => {
  // Base warm kaya-wood diagonal gradient
  const bgGrad = ctx.createLinearGradient(0, 0, LOGICAL_SIZE, LOGICAL_SIZE)
  bgGrad.addColorStop(0, colors.woodLight)
  bgGrad.addColorStop(0.52, colors.woodMid)
  bgGrad.addColorStop(1, colors.woodDark)
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE)

  // Subtle deterministic wood grain streaks
  ctx.save()
  for (let i = 0; i < 36; i++) {
    const y = (i / 36) * LOGICAL_SIZE
    const wave = Math.sin(i * 0.7) * 6
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(
      LOGICAL_SIZE * 0.33, y + wave,
      LOGICAL_SIZE * 0.66, y - wave * 0.8,
      LOGICAL_SIZE, y + wave * 0.4
    )
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(110, 68, 22, 0.045)' : 'rgba(255, 244, 214, 0.04)'
    ctx.lineWidth = 1.5 + (i % 4)
    ctx.stroke()
  }
  ctx.restore()

  // Subtle crafted board bevel edges
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 250, 235, 0.35)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(1, LOGICAL_SIZE - 1)
  ctx.lineTo(1, 1)
  ctx.lineTo(LOGICAL_SIZE - 1, 1)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(67, 45, 18, 0.25)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(LOGICAL_SIZE - 1, 1)
  ctx.lineTo(LOGICAL_SIZE - 1, LOGICAL_SIZE - 1)
  ctx.lineTo(1, LOGICAL_SIZE - 1)
  ctx.stroke()
  ctx.restore()
}

const drawStone = (x, y, color, radius, alpha = 1) => {
  ctx.save()
  ctx.globalAlpha = alpha

  // Soft realistic drop shadow
  ctx.beginPath()
  ctx.arc(x + 1.8, y + 2.4, radius, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(32, 20, 8, 0.32)'
  ctx.fill()

  // Stone body gradient
  const grad = ctx.createRadialGradient(
    x - radius * 0.32,
    y - radius * 0.32,
    radius * 0.1,
    x,
    y,
    radius * 1.05
  )

  if (color === 'black') {
    grad.addColorStop(0, '#555961')
    grad.addColorStop(0.35, '#25282c')
    grad.addColorStop(1, '#0c0d0f')
  } else {
    grad.addColorStop(0, '#ffffff')
    grad.addColorStop(0.62, '#f4f0e6')
    grad.addColorStop(1, '#d3cbbd')
  }

  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.fill()

  // Crisp edge rim for definition
  ctx.lineWidth = 0.8
  ctx.strokeStyle = color === 'black'
    ? 'rgba(255, 255, 255, 0.1)'
    : 'rgba(67, 52, 34, 0.24)'
  ctx.stroke()

  ctx.restore()
}

const drawBoard = () => {
  if (!ctx || !canvasRef.value) return

  const colors = getThemeColors()

  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvasRef.value.width, canvasRef.value.height)
  ctx.restore()

  drawWoodTexture(colors)

  const gridStart = PADDING
  const gridEnd = PADDING + (BOARD_SIZE - 1) * CELL_SIZE

  // Outer border (slightly heavier)
  ctx.strokeStyle = colors.line
  ctx.lineWidth = 1.5
  ctx.strokeRect(gridStart, gridStart, gridEnd - gridStart, gridEnd - gridStart)

  // Inner grid lines
  ctx.lineWidth = 0.9
  ctx.beginPath()
  for (let i = 1; i < BOARD_SIZE - 1; i++) {
    const pos = gridStart + i * CELL_SIZE
    ctx.moveTo(gridStart, pos)
    ctx.lineTo(gridEnd, pos)
    ctx.moveTo(pos, gridStart)
    ctx.lineTo(pos, gridEnd)
  }
  ctx.stroke()

  // Coordinates: Left (15-1) and Bottom (A-O)
  ctx.fillStyle = colors.coord
  ctx.font = '600 12px "Inter", "PingFang SC", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  for (let i = 0; i < BOARD_SIZE; i++) {
    const pos = gridStart + i * CELL_SIZE
    // Left vertical numbers 15 -> 1
    ctx.fillText(String(BOARD_SIZE - i), 16, pos)
    // Bottom horizontal letters A -> O
    ctx.fillText(String.fromCharCode(65 + i), pos, LOGICAL_SIZE - 16)
  }

  // Star points (Tengen + 4 corners)
  const starPoints = [
    [3, 3], [3, 11],
    [7, 7],
    [11, 3], [11, 11]
  ]
  ctx.fillStyle = colors.line
  starPoints.forEach(([r, c]) => {
    ctx.beginPath()
    ctx.arc(gridStart + c * CELL_SIZE, gridStart + r * CELL_SIZE, 3.6, 0, Math.PI * 2)
    ctx.fill()
  })

  const stoneRadius = CELL_SIZE * 0.46
  const stones = props.state?.stones || []

  // Draw hover ghost stone in interactive mode
  if (props.interactive && hoverCoord.value) {
    const { x: hx, y: hy } = hoverCoord.value
    const occupied = stones.some(s => s.x === hx && s.y === hy)
    if (!occupied) {
      const px = gridStart + (hx - 1) * CELL_SIZE
      const py = gridStart + (BOARD_SIZE - hy) * CELL_SIZE
      drawStone(px, py, props.nextColor, stoneRadius, 0.45)

      ctx.save()
      ctx.beginPath()
      ctx.arc(px, py, stoneRadius + 1.5, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(192, 72, 62, 0.55)'
      ctx.lineWidth = 1.4
      ctx.stroke()
      ctx.restore()
    }
  }

  // Draw stones
  stones.forEach((stone, index) => {
    const x = gridStart + (stone.x - 1) * CELL_SIZE
    const y = gridStart + (BOARD_SIZE - stone.y) * CELL_SIZE
    const isLast = index === stones.length - 1

    drawStone(x, y, stone.color, stoneRadius, 1)

    if (props.showNumbers) {
      const num = index + 1
      const fontSize = num >= 100 ? 10.5 : num >= 10 ? 12 : 13
      ctx.font = `700 ${fontSize}px "Inter", system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      if (isLast) {
        ctx.fillStyle = stone.color === 'black' ? '#ff7b72' : '#c0483e'
      } else {
        ctx.fillStyle = stone.color === 'black' ? '#f3f1ea' : '#1f2421'
      }
      ctx.fillText(String(num), x, y + 0.5)
    }

    // Refined last-move accent ring
    if (isLast) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(x, y, stoneRadius - 2.2, 0, Math.PI * 2)
      ctx.strokeStyle = stone.color === 'black' ? 'rgba(255, 123, 114, 0.88)' : 'rgba(192, 72, 62, 0.85)'
      ctx.lineWidth = 1.7
      ctx.stroke()
      ctx.restore()
    }
  })
}

const resizeCanvas = () => {
  if (!containerRef.value || !canvasRef.value) return
  const rect = containerRef.value.getBoundingClientRect()
  const cssSize = Math.floor(Math.min(rect.width, rect.height))
  if (cssSize <= 20) return

  const dpr = Math.min(window.devicePixelRatio || 1, 3)
  currentCssSize = cssSize

  canvasRef.value.style.width = `${cssSize}px`
  canvasRef.value.style.height = `${cssSize}px`
  canvasRef.value.width = Math.round(cssSize * dpr)
  canvasRef.value.height = Math.round(cssSize * dpr)

  const scale = (cssSize / LOGICAL_SIZE) * dpr
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  drawBoard()
}

const getBoardCoordFromEvent = (event) => {
  if (!canvasRef.value) return null
  const rect = canvasRef.value.getBoundingClientRect()
  if (!rect.width) return null

  const scale = rect.width / LOGICAL_SIZE
  const x = (event.clientX - rect.left) / scale
  const y = (event.clientY - rect.top) / scale

  const boardX = Math.round((x - PADDING) / CELL_SIZE) + 1
  const boardY = BOARD_SIZE - Math.round((y - PADDING) / CELL_SIZE)

  if (boardX >= 1 && boardX <= BOARD_SIZE && boardY >= 1 && boardY <= BOARD_SIZE) {
    return { x: boardX, y: boardY }
  }
  return null
}

const handleCanvasClick = (event) => {
  if (!props.interactive) return
  const coord = getBoardCoordFromEvent(event)
  if (coord) {
    emit('place-stone', coord)
  }
}

const handleMouseMove = (event) => {
  if (!props.interactive) return
  const coord = getBoardCoordFromEvent(event)
  const prev = hoverCoord.value
  if (coord?.x !== prev?.x || coord?.y !== prev?.y) {
    hoverCoord.value = coord
    drawBoard()
  }
}

const handleMouseLeave = () => {
  if (!props.interactive || !hoverCoord.value) return
  hoverCoord.value = null
  drawBoard()
}

const handleContextMenu = (event) => {
  if (!props.interactive) return
  event.preventDefault()
  emit('undo')
}

onMounted(() => {
  ctx = canvasRef.value.getContext('2d')

  resizeObserver = new ResizeObserver(() => {
    resizeCanvas()
  })
  if (containerRef.value) {
    resizeObserver.observe(containerRef.value)
  }

  themeObserver = new MutationObserver(() => {
    drawBoard()
  })
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  })

  window.addEventListener('resize', resizeCanvas)
  resizeCanvas()
})

onUnmounted(() => {
  if (resizeObserver) resizeObserver.disconnect()
  if (themeObserver) themeObserver.disconnect()
  window.removeEventListener('resize', resizeCanvas)
})

watch(() => props.state, drawBoard, { deep: true })
watch(() => props.showNumbers, drawBoard)
watch(() => props.nextColor, drawBoard)

defineExpose({ resizeCanvas })
</script>

<template>
  <div ref="containerRef" class="w-full h-full min-w-0 min-h-0 flex items-center justify-center select-none">
    <canvas
      ref="canvasRef"
      class="rounded-xl shadow-board ring-1 ring-base-content/15 transition-shadow duration-300"
      :class="{ 'cursor-pointer': interactive }"
      @click="handleCanvasClick"
      @mousemove="handleMouseMove"
      @mouseleave="handleMouseLeave"
      @contextmenu="handleContextMenu"
    ></canvas>
  </div>
</template>

<style scoped>
canvas {
  display: block;
  touch-action: manipulation;
}
</style>
