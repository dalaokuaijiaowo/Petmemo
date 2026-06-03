<script setup>
import { ref, watch, onMounted } from 'vue'
import { PETS } from '@/constants/pets.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '选择你的萌宠' }
})

const emit = defineEmits(['update:modelValue', 'select', 'close'])

const visible = ref(props.modelValue)

watch(() => props.modelValue, v => { visible.value = v })
watch(visible, v => emit('update:modelValue', v))

const close = () => {
  visible.value = false
  emit('close')
}

const handleSelect = (pet) => {
  emit('select', pet)
  visible.value = false
}

onMounted(() => {
  // no-op; placeholder for any focus/scroll handling
})
</script>

<template>
  <div v-if="visible" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
    <div class="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto">
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-2xl font-bold text-gray-900 dark:text-white">{{ title }}</h2>
        <button @click="close" class="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">✕</button>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <button
          v-for="pet in PETS"
          :key="pet.id"
          @click="handleSelect(pet)"
          class="flex flex-col items-center p-4 rounded-lg border border-gray-200 dark:border-gray-600 hover:border-primary-300 dark:hover:border-primary-600 transition-colors"
        >
          <img :src="pet.image" alt="Pet" class="w-16 h-16 object-contain mb-2 rounded-full" />
          <div class="text-center">
            <p class="font-medium text-gray-900 dark:text-white">{{ pet.name }}</p>
            <p class="text-sm text-gray-500 dark:text-gray-400">{{ pet.description }}</p>
          </div>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
</style>


