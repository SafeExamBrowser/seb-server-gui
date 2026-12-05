<template>
    <BoxActionButton
        icon="mdi-pencil"
        :label="$t('examDetail.boxes.basicSettings.title')"
        :disabled="editDisabled"
        @click="handleButtonEditClick"
    />

    <v-dialog
        v-model="dialogOpen"
        :max-width="thresholds.sm"
        :aria-labelledby="titleId"
    >
        <v-card>
            <v-card-title :id="titleId" tag="h2">
                {{ $t("examDetail.boxes.basicSettings.title") }}
            </v-card-title>
            <v-card-text>
                <FormBuilder
                    ref="formRef"
                    v-model="formReady"
                    :fields="formFields"
                />
            </v-card-text>
            <v-card-actions>
                <v-spacer />
                <v-btn @click="handleButtonCancelClick">
                    {{ $t("general.cancelButton") }}
                </v-btn>
                <v-btn
                    color="primary"
                    :disabled="!formReady || saving"
                    :loading="saving"
                    @click="handleButtonSaveClick"
                >
                    {{ $t("general.saveButton") }}
                </v-btn>
            </v-card-actions>
        </v-card>
    </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { useDisplay } from "vuetify";
import {
    VBtn,
    VCard,
    VCardActions,
    VCardText,
    VCardTitle,
    VDialog,
    VSpacer,
} from "vuetify/components";

import BoxActionButton from "@/components/widgets/BoxActionButton.vue";
import FormBuilder from "@/components/widgets/formBuilder/FormBuilder.vue";
import { TimeRange } from "@/components/widgets/formBuilder/types";
import { unknownEnumValue } from "@/models/codecs.ts";
import { EXAM_TYPE_VALUES, type ExamName } from "@/models/exam.ts";
import {
    ExamTypeEnum,
    toApiExamType,
    toSelectableExamType,
} from "@/models/seb-server/examFiltersEnum.ts";
import { useExamBasicSettingsFields } from "@/pages/(app)/exam/[id]/components/BoxBasicSettings/composables/useExamBasicSettingsFields.ts";
import type { BasicSettings } from "@/pages/(app)/exam/[id]/components/BoxBasicSettings/types.ts";
import { applyBackendFieldErrors } from "@/services/errors/formErrorMapping.ts";
import { submitWithFormErrors } from "@/services/errors/submitWithFormErrors.ts";
import type { AppError } from "@/services/errors/types.ts";
import { getDateWithTime, getTimeRangeFromDates } from "@/utils/timeUtils";

const { thresholds: thresholdsRef } = useDisplay();
const thresholds = computed(() => thresholdsRef.value);

const {
    consecutiveExamNames = undefined,
    examWithURL,
    basicSettings,
    editDisabled,
    screenProctoringEditDisabled,
    save,
    saveError = undefined,
} = defineProps<{
    consecutiveExamNames?: ExamName[];
    examWithURL: boolean;
    basicSettings: BasicSettings;
    editDisabled: boolean;
    screenProctoringEditDisabled: boolean;
    save: (value: BasicSettings) => Promise<unknown>;
    saveError?: AppError;
}>();

const dialogOpen = ref(false);
const titleId = useId();
const formReady = ref(false);
const formRef = ref<InstanceType<typeof FormBuilder>>();
const saving = ref(false);

const quizNameTransient = ref<string>();
const descriptionTransient = ref<string>();
const startURLTransient = ref<string>();
const quizTimeRangeTransient = ref<TimeRange>();
const typeTransient = ref<ExamTypeEnum>();
const consecutiveExamTransient = ref<string>();
const quitPasswordTransient = ref<string>();
const encryptPasswordTransient = ref<string>();
const screenProctoringTransient = ref(false);

const { formFields } = useExamBasicSettingsFields(
    examWithURL,
    computed(() => consecutiveExamNames),
    {
        quizName: quizNameTransient,
        description: descriptionTransient,
        startURL: startURLTransient,
        quizTimeRange: quizTimeRangeTransient,
        type: typeTransient,
        consecutiveExam: consecutiveExamTransient,
        quitPassword: quitPasswordTransient,
        encryptPassword: encryptPasswordTransient,
        screenProctoring: screenProctoringTransient,
    },
    computed(() => screenProctoringEditDisabled),
    computed(() => unknownEnumValue(EXAM_TYPE_VALUES, basicSettings.type)),
);

// the backend names the fields after the exam and its configuration mapping
const BACKEND_FIELD_ALIASES = {
    quiz_description: "description",
    quiz_start_url: "startURL",
    quizStartTime: "quizTimeRange",
    quizEndTime: "quizTimeRange",
    followupId: "consecutiveExam",
    encryptSecret: "encryptPassword",
    confirm_encrypt_secret: "encryptPassword",
};

const applyBackendErrors = (error: unknown) =>
    applyBackendFieldErrors(error, {
        aliases: BACKEND_FIELD_ALIASES,
        forms: [
            {
                form: formRef.value,
                fields: formFields.value.map((field) => field.name),
            },
        ],
    });

const handleButtonEditClick = () => {
    quizNameTransient.value = basicSettings.quizName;
    descriptionTransient.value = basicSettings.quiz_description;
    startURLTransient.value = basicSettings.quiz_start_url;
    quizTimeRangeTransient.value =
        basicSettings.quizStartTime && basicSettings.quizEndTime
            ? getTimeRangeFromDates(
                  basicSettings.quizStartTime,
                  basicSettings.quizEndTime,
              )
            : undefined;
    typeTransient.value = toSelectableExamType(basicSettings.type);
    consecutiveExamTransient.value =
        basicSettings.followupId?.toString() ?? undefined;
    quitPasswordTransient.value = basicSettings.quitPassword;
    encryptPasswordTransient.value = basicSettings.encryptPassword;
    screenProctoringTransient.value = basicSettings.screenProctoringEnabled;

    dialogOpen.value = true;
};

const handleButtonCancelClick = () => {
    dialogOpen.value = false;
};

const handleButtonSaveClick = async () => {
    saving.value = true;
    const saved = await submitWithFormErrors({
        run: () =>
            save({
                quizName: quizNameTransient.value ?? basicSettings.quizName,
                quiz_description:
                    descriptionTransient.value ??
                    basicSettings.quiz_description,
                quiz_start_url:
                    startURLTransient.value ?? basicSettings.quiz_start_url,
                quizStartTime: getQuizFromDate(),
                quizEndTime: getQuizToDate(),
                type: toApiExamType(typeTransient.value),
                followupId: getFollowupIdNum(),
                quitPassword: quitPasswordTransient.value,
                encryptPassword: encryptPasswordTransient.value,
                screenProctoringEnabled: screenProctoringTransient.value,
            }),
        applyErrors: applyBackendErrors,
        error: computed(() => saveError),
        contextLabel: "exam",
    });
    saving.value = false;

    if (!saved) {
        return;
    }

    dialogOpen.value = false;
};

const getQuizFromDate = () => {
    if (!quizTimeRangeTransient.value) {
        return basicSettings.quizStartTime;
    }

    return getDateWithTime(
        quizTimeRangeTransient.value.fromDate,
        quizTimeRangeTransient.value.fromTime,
    );
};

const getQuizToDate = () => {
    if (!quizTimeRangeTransient.value) {
        return basicSettings.quizEndTime;
    }

    return getDateWithTime(
        quizTimeRangeTransient.value.toDate,
        quizTimeRangeTransient.value.toTime,
    );
};

const getFollowupIdNum = () => {
    if (consecutiveExamTransient.value) {
        return Number(consecutiveExamTransient.value);
    }

    return undefined;
};
</script>
