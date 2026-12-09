<template>
    <!-- a disabled button gets no pointer events, so the tooltip hangs on a wrapper -->
    <v-tooltip :text="tooltip" :disabled="!tooltip" location="top">
        <template #activator="{ props: activatorProps }">
            <span class="d-inline-flex" v-bind="activatorProps">
                <v-icon-btn
                    v-bind="$attrs"
                    :icon="icon"
                    variant="text"
                    :color="color"
                    :size="20"
                    :icon-size="20"
                    :disabled="disabled"
                    :title="tooltip ? undefined : label"
                    :aria-label="label"
                    @click="handleClick"
                />
            </span>
        </template>
    </v-tooltip>
</template>

<script setup lang="ts">
import { VIconBtn, VTooltip } from "vuetify/components";
import { IconValue } from "vuetify/lib/composables/icons.mjs";

// attributes such as data-testid belong to the button, not to the tooltip
defineOptions({ inheritAttrs: false });

withDefaults(
    defineProps<{
        icon: IconValue;
        label: string;
        color?: string;
        disabled?: boolean;
        // why the button is disabled
        tooltip?: string;
    }>(),
    {
        color: "primary",
        disabled: false,
        tooltip: undefined,
    },
);

const emit = defineEmits<{
    (e: "click", event: MouseEvent): void;
}>();

const handleClick = (event: MouseEvent) => {
    emit("click", event);
};
</script>
