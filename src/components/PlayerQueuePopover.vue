<template>
  <div class="control-popover-wrap queue-popover-wrap">
    <button
      class="icon-button with-dot"
      type="button"
      aria-label="播放列表"
      :aria-expanded="open"
      :aria-controls="queueId"
      :aria-haspopup="isMobile ? 'dialog' : undefined"
      :class="{ active: open }"
      @click="emit('toggle')"
    >
      <ListMusic :size="19" />
    </button>

    <MobileDrawer
      v-if="isMobile"
      :open="open"
      title="播放列表"
      label="播放列表"
      :panel-id="queueId"
      :panel-class="['player-popover', 'queue-popover', 'queue-popover--drawer', { 'queue-popover--immersive': immersive, 'queue-popover--cover-detail': !immersive && Boolean(detailCoverStyle) }]"
      :panel-style="drawerStyle"
      @close="emit('close')"
    >
      <template #header="{ titleId }">
        <div class="queue-popover__title">
          <strong :id="titleId">播放列表</strong>
          <small>{{ tracks.length }} 首歌曲</small>
        </div>
        <div class="queue-popover__actions">
          <button type="button" @click="emit('clear')">清空</button>
        </div>
      </template>
      <div class="queue-popover__list">
        <p v-if="!tracks.length" class="mobile-queue-empty">播放队列还是空的<br /><span>挑一首喜欢的音乐，开始聆听吧。</span></p>
        <SongListRow
          v-for="track in tracks"
          :key="track.queueKey"
          :track="track"
          compact
          :queue-layout="true"
          :show-play-icon="false"
          :show-vip-playback-warning="false"
          @play="emit('play-track', $event)"
        />
      </div>
    </MobileDrawer>

    <Transition v-else :name="transitionName">
      <div v-if="open" :id="queueId" class="player-popover queue-popover" aria-label="播放列表">
        <header class="queue-popover__head">
          <div class="queue-popover__title">
            <strong>播放列表</strong>
            <small>{{ tracks.length }} 首歌曲</small>
          </div>
          <div class="queue-popover__actions">
            <button type="button" @click="emit('clear')">清空</button>
          </div>
        </header>
        <div class="queue-popover__list">
          <p v-if="!tracks.length" class="mobile-queue-empty">播放队列还是空的<br /><span>挑一首喜欢的音乐，开始聆听吧。</span></p>
          <SongListRow
            v-for="track in tracks"
            :key="track.queueKey"
            :track="track"
            compact
            :queue-layout="false"
            :show-play-icon="true"
            :show-vip-playback-warning="false"
            @play="emit('play-track', $event)"
          />
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, useId } from 'vue'
import { ListMusic } from 'lucide-vue-next'
import { useResponsiveLayout } from '../composables/useResponsiveLayout'
import MobileDrawer from './MobileDrawer.vue'
import SongListRow from './SongListRow.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  tracks: { type: Array, default: () => [] },
  transitionName: { type: String, default: 'queue-slide' },
  immersive: { type: Boolean, default: false },
  detailCoverStyle: { type: Object, default: null },
  coverStyle: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['toggle', 'close', 'play-track', 'clear'])
const { isMobile2D: isMobile } = useResponsiveLayout()
const queueId = useId()
const drawerStyle = computed(() => props.immersive ? props.coverStyle : props.detailCoverStyle || {})
</script>
