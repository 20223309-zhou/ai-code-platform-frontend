<template>
  <svg
    class="tool-icon-svg"
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="icon === 'writeFile'">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M12 12v5" />
      <path d="M9.5 14.5h5" />
    </template>
    <template v-else-if="icon === 'modifyFile'">
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
      <path d="M13.5 6.5l4 4" />
    </template>
    <template v-else-if="icon === 'deleteFile'">
      <path d="M4 7h16" />
      <path d="M9 7V4h6v3" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </template>
    <template v-else-if="icon === 'readFile'">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M8.5 13h7" />
      <path d="M8.5 17h5" />
    </template>
    <template v-else-if="icon === 'readDir'">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </template>
    <template v-else-if="icon === 'buildVueProject'">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7.5 10l3 2.5-3 2.5" />
      <path d="M13 15h4" />
    </template>
    <template v-else-if="icon === 'generateLogoSvg'">
      <path
        d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-.9-.6-1.4-.6-2.2 0-.8.7-1.5 1.6-1.5H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5z"
      />
      <circle cx="7.8" cy="11.5" r="1" />
      <circle cx="10.5" cy="7.5" r="1" />
      <circle cx="15" cy="7.8" r="1" />
    </template>
    <template v-else-if="icon === 'searchImage'">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.5" />
      <path d="M21 16l-5-5-6 6-2-2-5 5" />
    </template>
    <template v-else-if="icon === 'fetchWebPage'">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.5 2.5 3.8 5.6 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.6-3.8-9S9.5 5.5 12 3z" />
    </template>
    <template v-else-if="icon === 'activate_skill'">
      <path d="M13 2L5 13h5l-1 9 8-11h-5z" />
    </template>
    <template v-else-if="icon === 'read_skill_resource'">
      <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
      <path d="M4 19a2 2 0 0 1 2-2h13" />
    </template>
    <template v-else-if="icon === 'exit'">
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="M15 8l4 4-4 4" />
      <path d="M19 12H9" />
    </template>
    <template v-else>
      <path d="M14.5 6.5a4 4 0 0 1 5 5l-9.2 9.2a2 2 0 0 1-2.8 0l-2.2-2.2a2 2 0 0 1 0-2.8z" />
      <path d="M12.5 8.5l3 3" />
    </template>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  name?: string
}>()

const KNOWN_ICONS = new Set([
  'writeFile',
  'modifyFile',
  'deleteFile',
  'readFile',
  'readDir',
  'buildVueProject',
  'generateLogoSvg',
  'searchImage',
  'fetchWebPage',
  'activate_skill',
  'read_skill_resource',
  'exit',
])

const icon = computed(() => (props.name && KNOWN_ICONS.has(props.name) ? props.name : 'default'))
</script>

<style scoped>
.tool-icon-svg {
  display: block;
  flex-shrink: 0;
}
</style>
