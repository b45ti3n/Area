<script setup lang="ts">
import { ref } from 'vue'

const color = ref('blue')
const colors = ['blue', 'pink', 'red', 'green', 'orange']
</script>

<template>
  <div>
    <label>
      Pick a colour:
      <select v-model="color">
        <option v-for="c in colors" :key="c" :value="c">
          {{ c.charAt(0).toUpperCase() + c.slice(1) }}
        </option>
      </select>
    </label>
    <p :style="{ color }">You picked {{ color }}!</p>
  </div>
</template>
