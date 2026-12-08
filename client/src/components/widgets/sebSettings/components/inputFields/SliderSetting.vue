<template>
    <v-col>
        <v-slider
            v-model="numVal"
            :max="max"
            :min="min"
            :step="step"
            :disabled="disabled"
            hide-details
            @update:focused="handleFocusedUpdate"
        ></v-slider>
    </v-col>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { VCol, VSlider } from "vuetify/components";

import { SEBSettingsSingeValueModel } from "@/components/widgets/sebSettings/types.ts";

const props = defineProps<{
    modelValue: SEBSettingsSingeValueModel;
    name: string;
    max: number;
    min: number;
    step: number;
    disabled?: boolean;
}>();

// a slider without a value stands at its minimum, which is saved only once it is moved
const numVal = ref(props.modelValue.getNumberValue(props.name) ?? props.min);
let shownValue = numVal.value;

const handleFocusedUpdate = (focused: boolean) => {
    if (focused || numVal.value === shownValue) {
        return;
    }
    shownValue = numVal.value;
    props.modelValue.saveNumberValue(props.name, numVal.value);
};
</script>
