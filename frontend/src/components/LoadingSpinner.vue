<template>
  <div class="loading-spinner" :class="{ [`size-${size}`]: true, [`variant-${variant}`]: true }">
    <div class="spinner-circle" v-if="variant === 'circle'"></div>
    <div class="spinner-dots" v-else-if="variant === 'dots'">
      <div class="dot"></div>
      <div class="dot"></div>
      <div class="dot"></div>
    </div>
    <div class="spinner-pulse" v-else-if="variant === 'pulse'"></div>

    <div v-if="text" class="spinner-text">{{ text }}</div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  size?: 'small' | 'medium' | 'large'
  variant?: 'circle' | 'dots' | 'pulse'
  text?: string
}

withDefaults(defineProps<Props>(), {
  size: 'medium',
  variant: 'circle',
  text: ''
})
</script>

<style scoped>
.loading-spinner {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
}

.size-small {
  --spinner-size: 18px;
  --spinner-stroke: 2px;
}

.size-medium {
  --spinner-size: 28px;
  --spinner-stroke: 3px;
}

.size-large {
  --spinner-size: 44px;
  --spinner-stroke: 3px;
}



.spinner-circle {
  width: var(--spinner-size);
  height: var(--spinner-size);
  border: var(--spinner-stroke, 3px) solid var(--color-primary-light);
  border-radius: 50%;
  border-top-color: var(--color-primary);
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}


.spinner-dots {
  display: flex;
  align-items: center;
  gap: calc(var(--spinner-size) / 8);
}

.dot {
  width: calc(var(--spinner-size) / 4);
  height: calc(var(--spinner-size) / 4);
  background-color: var(--color-primary);
  border-radius: 50%;
  animation: bounce 1.4s ease-in-out infinite both;
}


.btn-spinner .dot {
  background-color: currentColor;
}

.dot:nth-child(1) { animation-delay: -0.32s; }
.dot:nth-child(2) { animation-delay: -0.16s; }

@keyframes bounce {
  0%, 80%, 100% {
    transform: scale(0);
  }
  40% {
    transform: scale(1);
  }
}


.spinner-pulse {
  width: var(--spinner-size);
  height: var(--spinner-size);
  background-color: var(--color-primary);
  border-radius: 50%;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0% {
    transform: scale(0);
    opacity: 1;
  }
  100% {
    transform: scale(1);
    opacity: 0;
  }
}


.spinner-text {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
  color: var(--ink-3);
  text-align: center;
}
</style>
