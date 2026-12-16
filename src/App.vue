<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import GoBoard from './components/GoBoard.vue'
import LessonList from './components/LessonList.vue'
import ChatList from './components/ChatList.vue'
import PlayerControls from './components/PlayerControls.vue'
import AnalysisModal from './components/AnalysisModal.vue'
import { usePlayer } from './composables/usePlayer'

const {
  lessons,
  currentIndex,
  currentLesson,
  isPlaying,
  isLoading,
  pause,
  togglePlay,
  pointer,
  totalSteps,
  seekTo,
  playbackSpeed,
  chatLogs,
  boardState,
  loadLesson
} = usePlayer()

const showAnalysis = ref(false)
const showNumbers = ref(true)
const showMoveLogs = ref(true)
const mobileDrawerOpen = ref(false)
const desktopSidebarOpen = ref(true)
const isDark = ref(false)

const applyTheme = (dark) => {
  isDark.value = dark
  const theme = dark ? 'renju-dark' : 'renju-light'
  document.documentElement.setAttribute('data-theme', theme)
  localStorage.setItem('renju-theme', theme)

  const metaTheme = document.querySelector('meta[name="theme-color"]')
  if (metaTheme) {
    metaTheme.setAttribute('content', dark ? '#131615' : '#f3f0e8')
  }
}

const toggleTheme = () => {
  applyTheme(!isDark.value)
}

const openAnalysis = () => {
  pause()
  showAnalysis.value = true
}

const handleSelectLesson = (source, index) => {
  loadLesson(source, index)
  mobileDrawerOpen.value = false
}

const handleKeydown = (e) => {
  if (showAnalysis.value) return
  const tag = e.target?.tagName?.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return

  if (e.code === 'Space') {
    e.preventDefault()
    togglePlay()
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    seekTo(pointer.value - 1)
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    seekTo(pointer.value + 1)
  }
}

onMounted(() => {
  const saved = localStorage.getItem('renju-theme')
  if (saved === 'renju-dark') {
    applyTheme(true)
  } else {
    applyTheme(false)
  }

  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="app-shell h-screen h-[100dvh] w-full overflow-hidden flex flex-col bg-base-200 text-base-content">
    <!-- Top Navbar -->
    <header class="app-header h-12 sm:h-14 shrink-0 bg-base-100/95 backdrop-blur-md border-b border-base-content/10 px-2.5 sm:px-4 flex items-center justify-between gap-2 z-30">
      <!-- Left: Menu + Brand -->
      <div class="flex items-center gap-2 min-w-0">
        <!-- Mobile/Tablet Drawer Toggle -->
        <button
          type="button"
          class="btn btn-ghost btn-sm btn-square xl:hidden text-base-content/80"
          @click="mobileDrawerOpen = true"
          aria-label="打开课程列表"
          title="课程列表"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <!-- Desktop Sidebar Collapse Toggle -->
        <button
          type="button"
          class="hidden xl:inline-flex btn btn-ghost btn-sm btn-square text-base-content/75"
          @click="desktopSidebarOpen = !desktopSidebarOpen"
          :title="desktopSidebarOpen ? '收起课程列表' : '展开课程列表'"
          aria-label="切换课程列表"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M4 6h16M4 12h10M4 18h16" />
          </svg>
        </button>

        <!-- Brand Logo -->
        <div class="flex items-center gap-2 shrink-0 select-none">
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-primary/15 border border-primary/20 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" class="w-4 h-4 sm:w-5 sm:h-5" fill="none">
              <circle cx="9.5" cy="10" r="5" fill="currentColor" class="text-base-content" />
              <circle cx="15" cy="14.5" r="4.5" fill="#fbfaf7" stroke="currentColor" stroke-width="1.5" class="text-primary" />
            </svg>
          </div>
          <div class="flex flex-col leading-none">
            <span class="font-bold text-sm sm:text-base tracking-tight text-base-content">RenjuClass</span>
            <span class="hidden sm:inline text-[10px] text-base-content/50 tracking-wider mt-0.5">现代连珠教室</span>
          </div>
        </div>
      </div>

      <!-- Center: Current Lesson Title -->
      <div class="flex-1 flex justify-center min-w-0 px-1">
        <div
          v-if="currentLesson"
          class="inline-flex items-center gap-1.5 sm:gap-2 max-w-full px-2.5 sm:px-3 py-1 rounded-full bg-base-200/85 border border-base-content/10 text-xs sm:text-sm"
          :title="currentLesson.show_name"
        >
          <span
            class="w-2 h-2 rounded-full shrink-0"
            :class="isPlaying ? 'bg-primary animate-pulse' : 'bg-base-content/30'"
          ></span>
          <span class="truncate font-medium text-base-content/90">{{ currentLesson.show_name }}</span>
          <span
            v-if="currentLesson.origin"
            class="hidden md:inline px-1.5 py-0.5 text-[10px] font-medium rounded bg-accent/15 text-accent shrink-0 leading-none"
          >
            原创
          </span>
        </div>
      </div>

      <!-- Right: Actions -->
      <div class="flex items-center gap-1 sm:gap-2 shrink-0">
        <!-- Stone Count Indicator (Desktop) -->
        <div class="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-base-200/70 text-xs text-base-content/65 font-mono">
          <span class="w-2 h-2 rounded-full bg-base-content/80"></span>
          <span>{{ boardState.stones.length }} 手</span>
        </div>

        <!-- Theme Switcher -->
        <button
          type="button"
          class="btn btn-ghost btn-sm btn-square text-base-content/75 hover:text-base-content"
          @click="toggleTheme"
          :title="isDark ? '切换到浅色宣纸主题' : '切换到深色夜弈主题'"
          aria-label="切换明暗主题"
        >
          <svg v-if="isDark" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        </button>
      </div>
    </header>

    <!-- Workspace Body -->
    <div class="flex-1 min-h-0 flex overflow-hidden relative">
      <!-- Desktop Persistent Sidebar -->
      <aside
        v-show="desktopSidebarOpen"
        class="hidden xl:flex flex-col w-72 2xl:w-80 shrink-0 border-r border-base-content/10 bg-base-100 min-h-0"
      >
        <div class="px-4 py-3 border-b border-base-content/10 flex items-center justify-between shrink-0">
          <h2 class="font-bold text-sm tracking-wide text-base-content">课程目录</h2>
          <span class="text-[11px] text-base-content/45 font-mono">{{ lessons.length }}</span>
        </div>
        <div class="flex-1 min-h-0">
          <LessonList
            :lessons="lessons"
            :active-index="currentIndex"
            @select="handleSelectLesson"
          />
        </div>
        <div class="px-4 py-2.5 border-t border-base-content/10 text-[11px] text-base-content/40 text-center shrink-0">
          Ku10 · RenjuClass © 2026
        </div>
      </aside>

      <!-- Mobile / Tablet Slide-over Drawer -->
      <Transition name="drawer-fade">
        <div
          v-if="mobileDrawerOpen"
          class="fixed inset-0 z-40 xl:hidden flex"
        >
          <div
            class="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            @click="mobileDrawerOpen = false"
          ></div>
          <div class="relative z-10 w-[82vw] max-w-xs h-full bg-base-100 shadow-2xl flex flex-col border-r border-base-content/10">
            <div class="px-4 py-3 border-b border-base-content/10 flex items-center justify-between shrink-0">
              <span class="font-bold text-sm">课程目录</span>
              <button
                type="button"
                class="btn btn-ghost btn-xs btn-circle"
                @click="mobileDrawerOpen = false"
                aria-label="关闭课程目录"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div class="flex-1 min-h-0">
              <LessonList
                :lessons="lessons"
                :active-index="currentIndex"
                @select="handleSelectLesson"
              />
            </div>
          </div>
        </div>
      </Transition>

      <!-- Main Stage + Chat Split -->
      <main class="flex-1 min-w-0 min-h-0 flex flex-col sm:flex-row overflow-hidden">
        <!-- Board & Player Controls Column -->
        <section class="board-stage flex flex-col min-w-0 shrink-0 sm:shrink sm:flex-1 sm:min-h-0 p-2 sm:p-3 lg:p-5 gap-2 sm:gap-3 justify-center">
          <!-- Responsive Board Wrapper -->
          <div class="w-full h-[min(calc(100vw_-_1rem),46dvh)] sm:h-auto sm:flex-1 sm:min-h-0 flex items-center justify-center relative">
            <GoBoard :state="boardState" :show-numbers="showNumbers" />

            <!-- Subtle Loading Overlay when switching lessons -->
            <Transition name="fade">
              <div
                v-if="isLoading"
                class="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <div class="px-4 py-2 rounded-full bg-base-100/90 backdrop-blur shadow-lg border border-base-content/10 flex items-center gap-2 text-xs font-medium">
                  <span class="loading loading-spinner loading-xs text-primary"></span>
                  <span>加载棋谱中...</span>
                </div>
              </div>
            </Transition>
          </div>

          <!-- Docked Player Controls Bar -->
          <div class="controls-card w-full max-w-2xl mx-auto shrink-0 bg-base-100 rounded-xl sm:rounded-2xl shadow-soft border border-base-content/10 px-3 py-2 sm:px-4 sm:py-3">
            <PlayerControls
              :is-playing="isPlaying"
              :pointer="pointer"
              :total-steps="totalSteps"
              :speed="playbackSpeed"
              :show-numbers="showNumbers"
              @toggle="togglePlay"
              @seek="seekTo"
              @update:speed="s => playbackSpeed = s"
              @update:show-numbers="v => showNumbers = v"
              @analyze="openAnalysis"
            />
          </div>
        </section>

        <!-- Classroom Chat / Commentary Column -->
        <aside class="flex-1 min-h-0 sm:flex-none sm:w-64 md:w-80 lg:w-96 xl:w-[22rem] 2xl:w-96 flex flex-col border-t sm:border-t-0 sm:border-l border-base-content/10 bg-base-100">
          <div class="px-3.5 py-2.5 border-b border-base-content/10 flex items-center justify-between gap-2 shrink-0 bg-base-100">
            <div class="flex items-center gap-2">
              <h2 class="font-bold text-xs sm:text-sm text-base-content">课堂实录</h2>
              <span class="px-1.5 py-0.5 rounded-full bg-base-200 text-[10px] font-mono text-base-content/55">
                {{ chatLogs.length }}
              </span>
            </div>

            <label class="flex items-center gap-1.5 cursor-pointer select-none text-[11px] text-base-content/60 hover:text-base-content transition-colors">
              <span>显示落子</span>
              <input
                type="checkbox"
                v-model="showMoveLogs"
                class="toggle toggle-primary toggle-xs"
              />
            </label>
          </div>

          <ChatList
            :logs="chatLogs"
            :show-moves="showMoveLogs"
            :loading="isLoading"
          />
        </aside>
      </main>
    </div>

    <!-- Analysis / Study Modal -->
    <AnalysisModal
      :show="showAnalysis"
      :initial-stones="boardState.stones"
      @close="showAnalysis = false"
    />
  </div>
</template>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.drawer-fade-enter-active,
.drawer-fade-leave-active {
  transition: opacity 0.22s ease;
}
.drawer-fade-enter-from,
.drawer-fade-leave-to {
  opacity: 0;
}
</style>
