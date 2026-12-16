<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import GoBoard from './GoBoard.vue'

const props = defineProps({
  show: Boolean,
  initialStones: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['close'])

const analysisStones = ref([])
const currentColor = ref('black')
const showNumbers = ref(true)

watch(
  () => props.show,
  (newVal) => {
    if (newVal) {
      analysisStones.value = props.initialStones.map(s => ({ ...s }))
      currentColor.value = analysisStones.value.length % 2 === 0 ? 'black' : 'white'
    }
  }
)

const handlePlaceStone = (coord) => {
  const exists = analysisStones.value.some(s => s.x === coord.x && s.y === coord.y)
  if (exists) return

  analysisStones.value.push({
    ...coord,
    color: currentColor.value
  })
  currentColor.value = currentColor.value === 'black' ? 'white' : 'black'
}

const handleUndo = () => {
  if (analysisStones.value.length > 0) {
    analysisStones.value.pop()
    currentColor.value = analysisStones.value.length % 2 === 0 ? 'black' : 'white'
  }
}

const reset = () => {
  analysisStones.value = props.initialStones.map(s => ({ ...s }))
  currentColor.value = analysisStones.value.length % 2 === 0 ? 'black' : 'white'
}

const clearAll = () => {
  analysisStones.value = []
  currentColor.value = 'black'
}

const handleKeydown = (e) => {
  if (!props.show) return
  if (e.key === 'Escape') {
    emit('close')
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    handleUndo()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="show"
        class="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6 bg-black/55 backdrop-blur-sm"
        @click.self="emit('close')"
      >
        <div
          class="w-full max-w-5xl h-[92dvh] max-h-[820px] bg-base-100 rounded-2xl shadow-2xl border border-base-content/10 overflow-hidden flex flex-col lg:flex-row"
        >
          <!-- Mobile / Tablet Header -->
          <div class="flex lg:hidden items-center justify-between px-4 py-2.5 border-b border-base-content/10 bg-base-100 shrink-0">
            <div class="flex items-center gap-3">
              <h3 class="font-bold text-sm">自由推演研究</h3>
              <div class="flex items-center gap-1.5 text-xs text-base-content/70 bg-base-200 px-2.5 py-0.5 rounded-full">
                <span>第 {{ analysisStones.length }} 手</span>
                <span class="text-base-content/30">·</span>
                <span
                  class="w-2.5 h-2.5 rounded-full ring-1 ring-black/25"
                  :class="currentColor === 'black' ? 'bg-stone-900' : 'bg-stone-100'"
                ></span>
                <span>{{ currentColor === 'black' ? '黑下' : '白下' }}</span>
              </div>
            </div>
            <button
              type="button"
              class="btn btn-ghost btn-xs btn-circle"
              @click="emit('close')"
              aria-label="关闭研究模式"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- Left / Main: Board Area -->
          <div class="flex-1 min-w-0 min-h-0 bg-base-200/70 p-3 sm:p-5 lg:p-6 flex items-center justify-center">
            <GoBoard
              :state="{ stones: analysisStones }"
              :interactive="true"
              :next-color="currentColor"
              :show-numbers="showNumbers"
              @place-stone="handlePlaceStone"
              @undo="handleUndo"
            />
          </div>

          <!-- Right (Desktop) / Bottom (Mobile): Controls Panel -->
          <div class="w-full lg:w-72 shrink-0 bg-base-100 border-t lg:border-t-0 lg:border-l border-base-content/10 p-3 sm:p-4 lg:p-6 flex flex-col justify-between gap-3 lg:gap-6">
            <!-- Desktop Info Header -->
            <div class="hidden lg:flex flex-col gap-5">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <h3 class="font-bold text-lg tracking-tight text-base-content">研究模式</h3>
                  <p class="text-xs text-base-content/60 mt-1 leading-relaxed">
                    点击棋盘交叉点自由落子，右键或按 Ctrl+Z 可快速悔棋。
                  </p>
                </div>
                <button
                  type="button"
                  class="btn btn-ghost btn-xs btn-circle text-base-content/60"
                  @click="emit('close')"
                  title="关闭 (Esc)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <!-- Status Cards -->
              <div class="grid grid-cols-2 gap-2.5">
                <div class="rounded-xl bg-base-200/80 border border-base-content/10 p-3.5">
                  <div class="text-[11px] text-base-content/55 mb-1">当前手数</div>
                  <div class="text-2xl font-bold font-mono tabular-nums text-base-content">
                    {{ analysisStones.length }}
                  </div>
                </div>
                <div class="rounded-xl bg-base-200/80 border border-base-content/10 p-3.5">
                  <div class="text-[11px] text-base-content/55 mb-1">下一手</div>
                  <div class="flex items-center gap-2 mt-1.5">
                    <span
                      class="w-4 h-4 rounded-full shadow-sm ring-1 ring-black/25 shrink-0"
                      :class="currentColor === 'black' ? 'bg-stone-900' : 'bg-stone-100'"
                    ></span>
                    <span class="text-sm font-semibold text-base-content">
                      {{ currentColor === 'black' ? '黑方' : '白方' }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Show Numbers Switch -->
              <label class="flex items-center justify-between px-3 py-2.5 rounded-xl bg-base-200/60 border border-base-content/10 cursor-pointer select-none">
                <span class="text-xs font-medium text-base-content/80">显示棋子手数</span>
                <input
                  type="checkbox"
                  v-model="showNumbers"
                  class="toggle toggle-primary toggle-xs"
                />
              </label>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-4 lg:grid-cols-1 gap-2">
              <button
                type="button"
                class="btn btn-sm btn-outline border-base-content/20 hover:bg-base-200 hover:text-base-content gap-1.5"
                @click="handleUndo"
                :disabled="analysisStones.length === 0"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                </svg>
                <span>悔棋</span>
              </button>

              <button
                type="button"
                class="btn btn-sm btn-outline border-base-content/20 hover:bg-base-200 hover:text-base-content gap-1.5"
                @click="reset"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>恢复</span>
              </button>

              <button
                type="button"
                class="btn btn-sm btn-outline btn-error gap-1.5"
                @click="clearAll"
                :disabled="analysisStones.length === 0"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span>清空</span>
              </button>

              <div class="hidden lg:block h-px bg-base-content/10 my-1"></div>

              <button
                type="button"
                class="btn btn-sm lg:btn-md btn-primary gap-1.5"
                @click="emit('close')"
              >
                <span>退出</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
