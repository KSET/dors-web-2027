<script setup lang="ts">
const PANELS = 16
const offsets = Array.from({ length: PANELS }, (_, i) => i - PANELS / 2 + 0.5)
</script>

<template>
  <header class="glass">
    <div class="glass-panels" aria-hidden="true">
      <span v-for="offset in offsets" :key="offset" :style="{ '--offset': offset }" />
    </div>
    <p class="glass-title">
      DORS 2027
    </p>
  </header>
</template>

<style scoped>
/* Each panel shows a slice of one shared glow, `--squeeze` times wider than the panel. */
.glass {
  --panel: 80px;
  --squeeze: 4.7;
  --glow-x: 750px;
  --glow-y: 215px;
  --glow-top: 270px;
  position: relative;
  display: grid;
  place-items: center;
  height: 133px;
  overflow: hidden;
  background: var(--black);
}
.glass-panels {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
}
.glass-panels span {
  flex: none;
  width: var(--panel);
  background: linear-gradient(90deg, rgb(0 8 14 / 40%), transparent 3px calc(100% - 3px), rgb(0 8 14 / 40%)), radial-gradient(
    calc(var(--glow-x) / var(--squeeze)) var(--glow-y)
      at calc(50% - var(--offset) * var(--panel) / var(--squeeze)) var(--glow-top),
    #026bc7 51%, #0264c0 56%, #0154a8 69%, #014892 77%, #004184 81%, #013366 90%,
    #01254b 98%, #011b34 106%, #011223 115%, #010c16 123%, var(--black) 131%
  );
}
.glass-panels::after {
  content: '';
  position: absolute;
  inset: 0;
  opacity: 0.1;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.5' numOctaves='1' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 4 0 0 0 -1.5'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E");
}
.glass-title {
  position: relative;
  margin: 0;
  font-size: 26px;
  line-height: 1.366;
}
@media (min-width: 768px) {
  .glass {
    --panel: 122.8px;
    --squeeze: 2.51;
    --glow-x: 568px;
    --glow-y: 330px;
    --glow-top: 374px;
    height: 205px;
  }
  .glass-title {
    font-size: 48px;
  }
}
</style>
