<template>
    <BoxActionButton
        icon="mdi-pencil"
        :label="$t('examDetail.boxes.basicSettings.title')"
        :disabled="editDisabled"
        :tooltip="editTooltip"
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
import {
    type ExamName,
    type ExamType,
    toApiExamType,
    toSelectableExamType,
} from "@/models/exam.ts";
import {
    type InvalidValue,
    isInvalidValue,
    validValue,
} from "@/models/invalidValue.ts";
import { useExamBasicSettingsFields } from "@/pages/(app)/exam/[id]/components/BoxBasicSettings/composables/useExamBasicSettingsFields.ts";
import type {
    BasicSettings,
    BasicSettingsChanges,
} from "@/pages/(app)/exam/[id]/components/BoxBasicSettings/types.ts";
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
    editTooltip = undefined,
    screenProctoringEditDisabled,
    save,
    saveError = undefined,
} = defineProps<{
    consecutiveExamNames?: ExamName[];
    examWithURL: boolean;
    basicSettings: BasicSettings;
    editDisabled: boolean;
    editTooltip?: string;
    screenProctoringEditDisabled: boolean;
    save: (value: BasicSettingsChanges) => Promise<unknown>;
    saveError?: AppError;
}>();

// Until the dialog shows invalid values itself, a text field starts from an invalid value's raw
// text, and any other field starts empty. The save keeps an invalid value the user leaves as it
// is (useBasicSettings.ts), so nothing is sent then.
const editableText = (value?: string | InvalidValue) => {
    if (!isInvalidValue(value)) {
        return value;
    }
    return typeof value.raw === "string" ? value.raw : undefined;
};

const dialogOpen = ref(false);
const titleId = useId();
const formReady = ref(false);
const formRef = ref<InstanceType<typeof FormBuilder>>();
const saving = ref(false);

const quizNameTransient = ref<string>();
const descriptionTransient = ref<string>();
const startURLTransient = ref<string>();
const quizTimeRangeTransient = ref<TimeRange>();
const typeTransient = ref<ExamType>();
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
    computed(() =>
        isInvalidValue(basicSettings.type) ? basicSettings.type : undefined,
    ),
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
    const quizStartTime = validValue(basicSettings.quizStartTime);
    const quizEndTime = validValue(basicSettings.quizEndTime);

    quizNameTransient.value = editableText(basicSettings.quizName);
    descriptionTransient.value = editableText(basicSettings.quiz_description);
    startURLTransient.value = editableText(basicSettings.quiz_start_url);
    quizTimeRangeTransient.value =
        quizStartTime && quizEndTime
            ? getTimeRangeFromDates(quizStartTime, quizEndTime)
            : undefined;
    typeTransient.value = toSelectableExamType(validValue(basicSettings.type));
    consecutiveExamTransient.value =
        validValue(basicSettings.followupId)?.toString() ?? undefined;
    quitPasswordTransient.value = editableText(basicSettings.quitPassword);
    encryptPasswordTransient.value = basicSettings.encryptPassword;
    screenProctoringTransient.value =
        basicSettings.screenProctoringEnabled === true;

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
                quizName:
                    quizNameTransient.value ??
                    editableText(basicSettings.quizName),
                quiz_description:
                    descriptionTransient.value ??
                    editableText(basicSettings.quiz_description),
                quiz_start_url:
                    startURLTransient.value ??
                    editableText(basicSettings.quiz_start_url),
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
        return validValue(basicSettings.quizStartTime);
    }

    return getDateWithTime(
        quizTimeRangeTransient.value.fromDate,
        quizTimeRangeTransient.value.fromTime,
    );
};

const getQuizToDate = () => {
    if (!quizTimeRangeTransient.value) {
        return validValue(basicSettings.quizEndTime);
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
