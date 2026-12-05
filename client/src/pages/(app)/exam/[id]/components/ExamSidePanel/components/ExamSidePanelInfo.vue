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
            {{ statusLabel }}
        </v-chip>
    </div>

    <div
        v-if="examTemplateName"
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

import { useExamTemplateNames } from "@/composables/useExamTemplateNames.ts";
import { type Exam, EXAM_STATUS_VALUES } from "@/models/exam.ts";
import { ExamStatusEnum } from "@/models/seb-server/examFiltersEnum.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";
import * as generalUtils from "@/utils/generalUtils.ts";

const props = defineProps<{
    exam?: Exam;
}>();

const { data: examTemplateNames } = useExamTemplateNames();

const examTemplateName = computed(
    () =>
        examTemplateNames.value?.find(
            (templateName) =>
                templateName.modelId === String(props.exam?.examTemplateId),
        )?.name,
);

const statusEnum = computed(() =>
    generalUtils.findEnumValue(ExamStatusEnum, props.exam?.status),
);

const statusLabel = computed(() =>
    props.exam
        ? enumValueLabel(
              EXAM_STATUS_VALUES,
              props.exam.status,
              generalUtils.translate,
          )
        : "",
);

const statusColor = computed(() =>
    generalUtils.getExamStatusFilterColor(statusEnum.value),
);
</script>
