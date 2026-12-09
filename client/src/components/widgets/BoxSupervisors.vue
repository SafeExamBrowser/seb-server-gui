<template>
    <DetailBox :title="$t('boxSupervisors.title')">
        <template #action>
            <BoxActionButton
                v-if="!editHidden"
                icon="mdi-pencil"
                :label="$t('boxSupervisors.dialogTitle')"
                :disabled="editDisabled"
                :tooltip="editTooltip"
                @click="handleButtonEditClick"
            />
        </template>

        <InvalidValueMarker
            v-if="isInvalidValue(selectedSupervisorIds)"
            :value="selectedSupervisorIds"
            class="pt-4"
        />
        <v-data-table
            v-else
            :headers="headers"
            :items="selectedSupervisors"
            item-value="modelId"
            :items-per-page="-1"
            hide-default-footer
            :no-data-text="$t('general.noData')"
        >
            <template #item.username="{ item }">
                {{ userAccountNameToUsername(item) }}
            </template>
            <template #item.name="{ item }">
                {{ userAccountNameToFullName(item) }}
            </template>
        </v-data-table>

        <v-dialog
            v-model="dialogOpen"
            :max-width="thresholds.sm"
            :aria-labelledby="titleId"
        >
            <v-card
                class="d-flex flex-column"
                :height="`min(${thresholds.sm}px, 90vh)`"
            >
                <v-card-title :id="titleId" tag="h2">
                    {{ $t("boxSupervisors.dialogTitle") }}
                </v-card-title>
                <v-card-text class="flex-grow-1 overflow-hidden">
                    <SupervisorPicker
                        v-model="workingIds"
                        :supervisors="availableSupervisors"
                    />
                </v-card-text>
                <v-card-actions>
                    <v-spacer />
                    <v-btn @click="handleButtonCancelClick">
                        {{ $t("general.cancelButton") }}
                    </v-btn>
                    <v-btn color="primary" @click="handleButtonSaveClick">
                        {{ $t("general.saveButton") }}
                    </v-btn>
                </v-card-actions>
            </v-card>
        </v-dialog>
    </DetailBox>
</template>

<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { useI18n } from "vue-i18n";
import { useDisplay } from "vuetify";
import {
    VBtn,
    VCard,
    VCardActions,
    VCardText,
    VCardTitle,
    VDataTable,
    VDialog,
    VSpacer,
} from "vuetify/components";

import BoxActionButton from "@/components/widgets/BoxActionButton.vue";
import DetailBox from "@/components/widgets/DetailBox.vue";
import InvalidValueMarker from "@/components/widgets/invalidValue/InvalidValueMarker.vue";
import SupervisorPicker from "@/components/widgets/supervisorPicker/SupervisorPicker.vue";
import { type InvalidValue, isInvalidValue } from "@/models/invalidValue.ts";
import { UserAccountName } from "@/models/userAccount";
import {
    userAccountNameToFullName,
    userAccountNameToUsername,
} from "@/utils/userAccount";

const {
    availableSupervisors,
    selectedSupervisorIds,
    editDisabled = false,
    editTooltip = undefined,
    editHidden = false,
} = defineProps<{
    availableSupervisors: UserAccountName[];
    selectedSupervisorIds: string[] | InvalidValue;
    editDisabled?: boolean;
    // why the edit is disabled
    editTooltip?: string;
    editHidden?: boolean;
}>();

const selectedIds = computed(() =>
    isInvalidValue(selectedSupervisorIds) ? [] : selectedSupervisorIds,
);

const emit = defineEmits<{
    (e: "change", ids: string[]): void;
}>();

const { t } = useI18n();

const { thresholds: thresholdsRef } = useDisplay();
const thresholds = computed(() => thresholdsRef.value);

const headers = computed(() => [
    {
        title: t("boxSupervisors.headers.username"),
        key: "username",
        sortable: false,
    },
    {
        title: t("boxSupervisors.headers.name"),
        key: "name",
        sortable: false,
    },
]);

const selectedSupervisors = computed(() =>
    selectedIds.value
        .map((id) =>
            availableSupervisors.find(
                (supervisor) => supervisor.modelId === id,
            ),
        )
        .filter((supervisor) => supervisor !== undefined),
);

const dialogOpen = ref(false);
const titleId = useId();
const workingIds = ref<string[]>([]);

const handleButtonEditClick = () => {
    workingIds.value = [...selectedIds.value];
    dialogOpen.value = true;
};

const handleButtonCancelClick = () => {
    dialogOpen.value = false;
};

const handleButtonSaveClick = () => {
    emit("change", [...workingIds.value]);
    dialogOpen.value = false;
};
</script>
