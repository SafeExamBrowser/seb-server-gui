<template>
    <v-chip variant="flat" :color="threshold.color" density="compact">
        {{ threshold.value }}% / {{ threshold.color }}</v-chip
    >
</template>

<script setup lang="ts">
import { VChip } from "vuetify/components";

import { Threshold } from "@/models/examTemplate.ts";

defineProps<{
    threshold: Threshold;
}>();
</script>
