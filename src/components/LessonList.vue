<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  lessons: {
    type: Array,
    default: () => []
  },
  activeIndex: {
    type: Number,
    default: -1
  }
})

const emit = defineEmits(['select'])

const searchQuery = ref('')
const onlyOrigin = ref(false)

const hasOriginLessons = computed(() => props.lessons.some(l => l.origin))

const filteredLessons = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return props.lessons
    .map((lesson, originalIndex) => ({ ...lesson, originalIndex }))
    .filter(item => {
      if (onlyOrigin.value && !item.origin) return false
      if (!q) return true
      return (item.show_name || '').toLowerCase().includes(q)
    })
})
</script>

<template>
  <div class="flex flex-col h-full min-h-0 bg-base-100">
    <!-- Search & Filter -->
    <div class="p-3 border-b border-base-content/10 space-y-2 shrink-0">
      <div class="relative">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40 pointer-events-none"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜索课程、开局或讲师..."
          class="w-full pl-9 pr-8 py-1.5 text-sm rounded-lg bg-base-200/80 border border-base-content/10 focus:border-primary/60 focus:bg-base-100 focus:outline-none transition-colors placeholder:text-base-content/40"
        />
        <button
          v-if="searchQuery"
          @click="searchQuery = ''"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content/80 p-0.5"
          title="清除搜索"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
        </button>
      </div>

      <div class="flex items-center justify-between text-xs text-base-content/55 px-0.5">
        <span>共 {{ filteredLessons.length }} 节课程</span>
        <div v-if="hasOriginLessons" class="flex items-center gap-1">
          <button
            @click="onlyOrigin = false"
            class="px-2 py-0.5 rounded-md transition-colors"
            :class="!onlyOrigin ? 'bg-primary/15 text-primary font-medium' : 'hover:bg-base-200'"
          >
            全部
          </button>
          <button
            @click="onlyOrigin = true"
            class="px-2 py-0.5 rounded-md transition-colors"
            :class="onlyOrigin ? 'bg-accent/15 text-accent font-medium' : 'hover:bg-base-200'"
          >
            原创
          </button>
        </div>
      </div>
    </div>

    <!-- List -->
    <div class="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-0.5">
      <button
        v-for="lesson in filteredLessons"
        :key="lesson.originalIndex"
        type="button"
        @click="emit('select', lesson.data, lesson.originalIndex)"
        class="w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between gap-2 transition-all duration-150 group relative"
        :class="
          activeIndex === lesson.originalIndex
            ? 'bg-primary/15 text-primary font-semibold shadow-sm ring-1 ring-primary/25'
            : 'text-base-content/80 hover:bg-base-200/80 hover:text-base-content'
        "
      >
        <!-- Active left indicator bar -->
        <span
          v-if="activeIndex === lesson.originalIndex"
          class="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary"
        ></span>

        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          <span
            class="text-[11px] font-mono tabular-nums shrink-0 w-6 text-right"
            :class="activeIndex === lesson.originalIndex ? 'text-primary/80' : 'text-base-content/35 group-hover:text-base-content/55'"
          >
            {{ String(lesson.originalIndex + 1).padStart(2, '0') }}
          </span>
          <span class="truncate text-sm leading-snug">{{ lesson.show_name }}</span>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <span
            v-if="lesson.origin"
            class="px-1.5 py-0.5 text-[10px] font-medium rounded bg-accent/15 text-accent"
          >
            原创
          </span>
          <span
            v-if="activeIndex === lesson.originalIndex"
            class="flex items-end gap-[2px] h-3 px-1"
            title="当前播放"
          >
            <span class="w-[2.5px] h-2 bg-primary rounded-full animate-pulse"></span>
            <span class="w-[2.5px] h-3 bg-primary rounded-full animate-pulse [animation-delay:150ms]"></span>
            <span class="w-[2.5px] h-1.5 bg-primary rounded-full animate-pulse [animation-delay:300ms]"></span>
          </span>
        </div>
      </button>

      <div
        v-if="filteredLessons.length === 0"
        class="py-12 px-4 text-center text-sm text-base-content/45"
      >
        未找到匹配的课程
      </div>
    </div>
  </div>
</template>
