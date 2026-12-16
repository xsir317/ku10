import { ref, reactive, computed } from 'vue'

export function usePlayer() {
  const lessons = ref([])
  const currentIndex = ref(-1)
  const currentRecord = ref([])
  const isPlaying = ref(false)
  const isLoading = ref(false)
  const pointer = ref(0)
  const playbackSpeed = ref(333) // 默认 3 倍速 (基于 1000ms)
  const chatLogs = ref([])

  // 预计算的状态快照
  const boardSnapshots = ref([])
  const chatSnapshots = ref([])

  // 当前显示的状态
  const boardState = reactive({
    stones: [],
    lastMove: null
  })

  // 计算属性
  const totalSteps = computed(() => currentRecord.value.length)
  const currentLesson = computed(() => {
    if (currentIndex.value >= 0 && lessons.value[currentIndex.value]) {
      return lessons.value[currentIndex.value]
    }
    return null
  })

  // 解析坐标 hex -> {x, y}
  const parseCoord = (hex) => {
    if (!hex || hex.length !== 2) return null
    const x = parseInt(hex.charAt(0), 16)
    const y = parseInt(hex.charAt(1), 16)
    if (isNaN(x) || isNaN(y)) return null
    return { x, y }
  }

  // 加载课程列表
  const fetchLessons = async () => {
    try {
      const res = await fetch('/trans.json')
      const data = await res.json()
      lessons.value = Array.isArray(data) ? [...data].reverse() : data

      // 初始化检查 Hash 定位
      handleInitialHash()
    } catch (e) {
      console.error('Failed to fetch lessons', e)
    }
  }

  const handleInitialHash = () => {
    const hash = window.location.hash
    if (hash.startsWith('#')) {
      const index = parseInt(hash.substring(1))
      if (!isNaN(index) && lessons.value[index]) {
        loadLesson(lessons.value[index].data, index)
        return
      }
    }
    // 如果没有有效 Hash，默认加载第 5 个课程 (如果存在)
    const defaultIndex = 5
    if (lessons.value.length > defaultIndex) {
      loadLesson(lessons.value[defaultIndex].data, defaultIndex)
    } else if (lessons.value.length > 0) {
      loadLesson(lessons.value[0].data, 0)
    }
  }

  // 加载具体课程数据并预计算
  const loadLesson = async (source, index = null) => {
    if (index !== null) {
      window.location.hash = `#${index}`
      currentIndex.value = index
    }

    pause()
    isLoading.value = true
    try {
      const res = await fetch(`/json/${source}`)
      const data = await res.json()
      currentRecord.value = data

      // 预计算快照
      precomputeSnapshots(data)

      seekTo(0)
      play()
    } catch (e) {
      console.error('Failed to load lesson', e)
    } finally {
      isLoading.value = false
    }
  }

  const precomputeSnapshots = (record) => {
    const bSnapshots = []
    const cSnapshots = []
    let currentStones = []
    let currentLogs = []
    let currentStep = 1
    let currentColor = 'black'

    record.forEach((row) => {
      let placedColor = null
      let placedNumber = null

      if (row.action === 'RESET' || row.action === 'CLEAR') {
        currentStones = []
        currentStep = 1
        currentColor = 'black'
      } else if (row.action === 'MOVE') {
        const coord = parseCoord(row.content)
        if (coord) {
          placedColor = currentColor
          currentStones.push({ ...coord, color: currentColor })
          placedNumber = currentStones.length
          currentColor = currentColor === 'black' ? 'white' : 'black'
          currentStep++
        }
      } else if (row.action === 'LOAD') {
        currentStones = []
        currentStep = 1
        currentColor = 'black'

        const moves = row.content.match(/.{1,2}/g) || []
        moves.forEach(m => {
          const coord = parseCoord(m)
          if (coord) {
            currentStones.push({ ...coord, color: currentColor })
            currentColor = currentColor === 'black' ? 'white' : 'black'
            currentStep++
          }
        })
      } else if (row.action === 'BACK') {
        if (currentStones.length > 0) {
          currentStones.pop()
          currentColor = currentColor === 'black' ? 'white' : 'black'
          currentStep = Math.max(1, currentStep - 1)
        }
      } else if (row.action === 'FIRST') {
        currentStones = currentStones.slice(0, 1)
        currentColor = 'white'
        currentStep = 2
      } else if (row.action === 'GOTO') {
        const targetCount = parseInt(row.content)
        if (!isNaN(targetCount)) {
          currentStones = currentStones.slice(0, targetCount)
          currentStep = targetCount + 1
          currentColor = currentStep % 2 === 1 ? 'black' : 'white'
        }
      }

      // 聊天日志快照
      if (row.action === 'TALK' || row.action === 'MOVE' || row.action === 'EMOTE') {
        let content = row.content
        let coordLabel = ''
        if (row.action === 'MOVE') {
          const coord = parseCoord(row.content)
          if (coord) {
            const showX = String.fromCharCode(coord.x + 96).toUpperCase()
            coordLabel = `${showX}${coord.y}`
            content = `落子 ${coordLabel}`
          }
        }
        currentLogs.push({
          user: row.user,
          content,
          coordLabel,
          moveColor: placedColor,
          moveNumber: placedNumber,
          type: row.action,
          time: row.time_int,
          timeStr: row.time || ''
        })
      }

      bSnapshots.push([...currentStones])
      cSnapshots.push([...currentLogs])
    })

    boardSnapshots.value = bSnapshots
    chatSnapshots.value = cSnapshots
  }

  const seekTo = (index) => {
    if (totalSteps.value === 0) {
      pointer.value = 0
      boardState.stones = []
      chatLogs.value = []
      return
    }
    if (index < 0) index = 0
    if (index >= totalSteps.value) index = totalSteps.value - 1

    pointer.value = index
    boardState.stones = boardSnapshots.value[index] || []
    chatLogs.value = chatSnapshots.value[index] || []
  }

  let timer = null
  const play = () => {
    if (isPlaying.value || totalSteps.value === 0) return
    if (pointer.value >= totalSteps.value - 1) {
      seekTo(0)
    }
    isPlaying.value = true
    step()
  }

  const pause = () => {
    isPlaying.value = false
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }

  const togglePlay = () => {
    isPlaying.value ? pause() : play()
  }

  const step = () => {
    if (!isPlaying.value) return
    if (pointer.value >= totalSteps.value - 1) {
      isPlaying.value = false
      return
    }

    const current = currentRecord.value[pointer.value]
    const next = currentRecord.value[pointer.value + 1]

    pointer.value++
    seekTo(pointer.value)

    const deltaTime = Math.min(Math.max((next?.time_int ?? 0) - (current?.time_int ?? 0), 0), 5)
    const timeout = 10 + deltaTime * playbackSpeed.value

    timer = setTimeout(step, timeout)
  }

  // 初始化加载
  fetchLessons()

  return {
    lessons,
    currentIndex,
    currentLesson,
    currentRecord,
    isPlaying,
    isLoading,
    pointer,
    totalSteps,
    playbackSpeed,
    chatLogs,
    boardState,
    loadLesson,
    seekTo,
    play,
    pause,
    togglePlay
  }
}
