<script setup>
import { ref, computed, watch, nextTick } from 'vue'

const props = defineProps({
  logs: {
    type: Array,
    default: () => []
  },
  showMoves: {
    type: Boolean,
    default: true
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const listRef = ref(null)
const isAutoScroll = ref(true)

const visibleLogs = computed(() => {
  if (props.showMoves) return props.logs
  return props.logs.filter(log => log.type !== 'MOVE')
})

const isTeacher = (user) => {
  if (!user) return false
  const normalized = user.trim().toLowerCase()
  return (
    normalized === 'renjuteacher' ||
    normalized === 'grandmaster' ||
    normalized === 'gm' ||
    normalized.includes('teacher') ||
    normalized.includes('老师')
  )
}

const handleScroll = () => {
  if (!listRef.value) return
  const { scrollTop, scrollHeight, clientHeight } = listRef.value
  isAutoScroll.value = scrollHeight - scrollTop - clientHeight < 48
}

const scrollToBottom = (smooth = true) => {
  if (!listRef.value) return
  listRef.value.scrollTo({
    top: listRef.value.scrollHeight,
    behavior: smooth ? 'smooth' : 'auto'
  })
  isAutoScroll.value = true
}

watch(
  () => visibleLogs.value.length,
  async () => {
    if (!isAutoScroll.value) return
    await nextTick()
    if (listRef.value) {
      listRef.value.scrollTop = listRef.value.scrollHeight
    }
  }
)
</script>

<template>
  <div class="relative flex-1 min-h-0 flex flex-col">
    <div
      ref="listRef"
      @scroll="handleScroll"
      class="flex-1 overflow-y-auto custom-scrollbar px-3.5 py-3 space-y-2.5 bg-base-200/45"
    >
      <!-- Loading State -->
      <div
        v-if="loading"
        class="flex flex-col items-center justify-center h-full text-base-content/50 gap-3 py-10"
      >
        <span class="loading loading-spinner loading-md text-primary"></span>
        <p class="text-xs tracking-wide">正在加载课程记录...</p>
      </div>

      <!-- Empty State -->
      <div
        v-else-if="visibleLogs.length === 0"
        class="flex flex-col items-center justify-center h-full text-base-content/45 gap-2 py-10 text-center"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
        <p class="text-xs">课程开始后，课堂讲解与落子记录将在此同步显示</p>
      </div>

      <!-- Log Stream -->
      <template v-else>
        <div v-for="(log, index) in visibleLogs" :key="index">
          <!-- Compact Move Pill -->
          <div
            v-if="log.type === 'MOVE'"
            class="flex items-center justify-center my-1"
          >
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-base-100/90 border border-base-content/10 shadow-sm text-xs text-base-content/75">
              <span
                class="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/20"
                :class="log.moveColor === 'white' ? 'bg-stone-100' : 'bg-stone-900'"
              ></span>
              <span v-if="log.moveNumber" class="font-mono text-[11px] text-base-content/45">#{{ log.moveNumber }}</span>
              <span class="font-semibold font-mono text-base-content">{{ log.coordLabel || log.content }}</span>
              <span v-if="log.user" class="text-[11px] text-base-content/45 truncate max-w-[90px]">· {{ log.user }}</span>
            </div>
          </div>

          <!-- Teacher / GrandMaster Commentary -->
          <div
            v-else-if="isTeacher(log.user)"
            class="rounded-xl bg-primary/10 border border-primary/20 border-l-[3px] border-l-primary px-3.5 py-2.5 shadow-sm"
          >
            <div class="flex items-center justify-between gap-2 mb-1">
              <div class="flex items-center gap-1.5 min-w-0">
                <span class="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-primary text-primary-content shrink-0">
                  导师
                </span>
                <span class="text-xs font-semibold text-primary truncate">{{ log.user }}</span>
              </div>
              <span v-if="log.timeStr" class="text-[10px] font-mono text-base-content/40 shrink-0">{{ log.timeStr }}</span>
            </div>
            <div
              class="text-[13.5px] leading-relaxed text-base-content break-words"
              v-html="log.content"
            ></div>
          </div>

          <!-- Student / Emote Message -->
          <div
            v-else
            class="rounded-xl bg-base-100 border border-base-content/10 px-3 py-2 shadow-sm"
          >
            <div class="flex items-center justify-between gap-2 mb-0.5">
              <span class="text-xs font-medium text-secondary truncate">{{ log.user || '学员' }}</span>
              <span v-if="log.timeStr" class="text-[10px] font-mono text-base-content/35 shrink-0">{{ log.timeStr }}</span>
            </div>
            <div
              class="text-[13px] leading-relaxed text-base-content/85 break-words"
              :class="{ 'italic text-base-content/65': log.type === 'EMOTE' }"
              v-html="log.content"
            ></div>
          </div>
        </div>
      </template>
    </div>

    <!-- Scroll to latest floating button -->
    <Transition name="fade">
      <button
        v-if="!isAutoScroll && visibleLogs.length > 0"
        @click="scrollToBottom(true)"
        class="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-primary text-primary-content text-xs font-medium shadow-lg flex items-center gap-1.5 hover:brightness-110 transition-all z-10"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M16.707 10.293a1 1 0 010 1.414l-6 6a1 1 0 01-1.414 0l-6-6a1 1 0 111.414-1.414L9 14.586V3a1 1 0 012 0v11.586l4.293-4.293a1 1 0 011.414 0z" clip-rule="evenodd" />
        </svg>
        回到最新
      </button>
    </Transition>
  </div>
</template>
