<template>
    <div class="d-flex flex-column ga-1 align-start">
        <span
            class="text-body-small text-medium-emphasis text-uppercase font-weight-bold"
        >
            {{ $t("examDetail.info.status") }}
        </span>
        <v-chip
            v-if="exam"
            :color="statusColor"
            size="small"
            variant="tonal"
            data-testid="exam-side-panel-status"
        >
            <InvalidValueMarker
                v-if="isInvalidValue(exam.status)"
                :value="exam.status"
            />
            <template v-else>{{ statusLabel }}</template>
        </v-chip>
    </div>

    <div
        v-if="exam && isInvalidValue(exam.examTemplateId)"
        class="d-flex flex-column ga-1 mt-2 align-start"
    >
        <span
            class="text-body-small text-medium-emphasis text-uppercase font-weight-bold"
        >
            {{ $t("examDetail.sidePanel.createdWithTemplate") }}
        </span>
        <InvalidValueMarker
            :value="exam.examTemplateId"
            data-testid="exam-side-panel-template"
        />
    </div>
    <div
        v-else-if="examTemplateName"
        class="d-flex flex-column ga-1 mt-2 align-start"
    >
        <span
            class="text-body-small text-medium-emphasis text-uppercase font-weight-bold"
        >
            {{ $t("examDetail.sidePanel.createdWithTemplate") }}
        </span>
        <span
            class="text-primary font-weight-medium text-decoration-none"
            data-testid="exam-side-panel-template"
        >
            {{ examTemplateName }}
        </span>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { VChip } from "vuetify/components";

import InvalidValueMarker from "@/components/widgets/invalidValue/InvalidValueMarker.vue";
import { useExamTemplateNames } from "@/composables/useExamTemplateNames.ts";
import { type Exam, EXAM_STATUS_VALUES } from "@/models/exam.ts";
import {
    isInvalidValue,
    type Readable,
    validValue,
} from "@/models/invalidValue.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";
import * as generalUtils from "@/utils/generalUtils.ts";

const props = defineProps<{
    exam?: Readable<Exam>;
}>();

const { data: examTemplateNames } = useExamTemplateNames();

const examTemplateName = computed(
    () =>
        examTemplateNames.value?.find(
            (templateName) =>
                templateName.modelId === String(props.exam?.examTemplateId),
        )?.name,
);

const statusLabel = computed(() => {
    const status = validValue(props.exam?.status);
    if (status === undefined) {
        return "";
    }
    return enumValueLabel(EXAM_STATUS_VALUES, status, generalUtils.translate);
});

const statusColor = computed(() =>
    generalUtils.getExamStatusFilterColor(props.exam?.status),
);
</script>
