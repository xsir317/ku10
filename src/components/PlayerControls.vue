<script setup>
import { computed } from 'vue'

const props = defineProps({
  isPlaying: Boolean,
  pointer: Number,
  totalSteps: Number,
  speed: Number,
  showNumbers: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['toggle', 'seek', 'update:speed', 'update:showNumbers', 'analyze'])

const progress = computed({
  get: () => {
    if (props.totalSteps <= 1) return 0
    return (props.pointer / (props.totalSteps - 1)) * 100
  },
  set: (val) => {
    if (props.totalSteps <= 1) return
    const index = Math.round((Number(val) / 100) * (props.totalSteps - 1))
    emit('seek', index)
  }
})

const speedOptions = [
  { label: '0.75x', value: 1333 },
  { label: '1x', value: 999 },
  { label: '1.5x', value: 667 },
  { label: '2x', value: 500 },
  { label: '3x', value: 333 },
  { label: '10x', value: 100 },
  { label: '100x', value: 10 }
]
</script>

<template>
  <div class="controls-root flex flex-col gap-2 sm:gap-2.5 w-full">
    <!-- Progress Bar Row -->
    <div class="flex items-center gap-2 sm:gap-3">
      <span class="text-[11px] sm:text-xs font-mono tabular-nums text-base-content/65 min-w-[3.25rem] sm:min-w-[4.25rem]">
        {{ totalSteps > 0 ? pointer + 1 : 0 }}<span class="text-base-content/35">/{{ totalSteps }}</span>
      </span>

      <input
        type="range"
        min="0"
        max="100"
        step="0.1"
        v-model="progress"
        :style="{ '--range-progress': `${progress}%` }"
        class="renju-range flex-1 min-w-0"
        :disabled="totalSteps <= 1"
        aria-label="播放进度"
      />

      <span class="text-[11px] sm:text-xs font-mono tabular-nums text-base-content/55 w-8 sm:w-9 text-right shrink-0">
        {{ Math.round(progress) }}%
      </span>
    </div>

    <!-- Controls Row -->
    <div class="flex items-center justify-between gap-1.5 sm:gap-2">
      <!-- Transport Buttons -->
      <div class="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
        <button
          type="button"
          class="btn btn-ghost btn-xs sm:btn-sm btn-square text-base-content/70 hover:text-base-content"
          @click.stop="emit('seek', 0)"
          :disabled="pointer <= 0"
          title="回到开局"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>

        <button
          type="button"
          class="btn btn-ghost btn-xs sm:btn-sm btn-square text-base-content/75 hover:text-base-content"
          @click.stop="emit('seek', pointer - 1)"
          :disabled="pointer <= 0"
          title="上一步 (←)"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <button
          type="button"
          class="play-btn btn btn-primary btn-circle btn-sm sm:btn-md shadow-sm mx-0.5"
          @click="emit('toggle')"
          :disabled="totalSteps === 0"
          :title="isPlaying ? '暂停 (Space)' : '播放 (Space)'"
        >
          <svg
            v-if="!isPlaying"
            xmlns="http://www.w3.org/2000/svg"
            class="h-4 w-4 sm:h-5 sm:w-5 translate-x-[1px]"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M8 5.14v14l11-7-11-7z" />
          </svg>
          <svg
            v-else
            xmlns="http://www.w3.org/2000/svg"
            class="h-4 w-4 sm:h-5 sm:w-5"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
          </svg>
        </button>

        <button
          type="button"
          class="btn btn-ghost btn-xs sm:btn-sm btn-square text-base-content/75 hover:text-base-content"
          @click.stop="emit('seek', pointer + 1)"
          :disabled="pointer >= totalSteps - 1"
          title="下一步 (→)"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <!-- Right Utility Actions -->
      <div class="flex items-center gap-1 sm:gap-2 shrink-0">
        <!-- Toggle Move Numbers -->
        <button
          type="button"
          class="btn btn-xs sm:btn-sm btn-ghost px-1.5 sm:px-2 font-mono text-[11px] sm:text-xs border"
          :class="showNumbers ? 'border-primary/30 bg-primary/10 text-primary' : 'border-base-content/15 text-base-content/55'"
          @click="emit('update:showNumbers', !showNumbers)"
          title="切换显示手数"
        >
          123
        </button>

        <!-- Speed Selector -->
        <select
          class="select select-bordered select-xs sm:select-sm bg-base-200/70 border-base-content/15 font-mono text-[11px] sm:text-xs min-h-0 h-6 sm:h-8 pl-2 pr-6 sm:pr-7"
          :value="speed"
          @change="e => emit('update:speed', parseInt(e.target.value))"
          aria-label="播放速度"
          title="播放速度"
        >
          <option v-for="opt in speedOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>

        <!-- Study / Analysis Mode -->
        <button
          type="button"
          class="btn btn-xs sm:btn-sm bg-accent text-accent-content hover:brightness-110 border-0 gap-1 sm:gap-1.5 px-2 sm:px-3.5 shadow-sm"
          @click.stop="emit('analyze')"
          :disabled="totalSteps === 0"
          title="进入自由推演研究模式"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <span class="sm:hidden">研究</span>
          <span class="hidden sm:inline">研究局面</span>
        </button>
      </div>
    </div>
  </div>
</template>
