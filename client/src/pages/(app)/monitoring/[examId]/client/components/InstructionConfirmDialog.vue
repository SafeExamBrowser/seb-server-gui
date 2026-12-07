<template>
    <v-card>
        <v-toolbar color="transparent">
            <v-toolbar-title
                :id="titleId"
                tag="h2"
                class="text-title-large"
                :text="$t(INSTRUCTION_TITLE_I18N_KEYS[action])"
            ></v-toolbar-title>
            <template #append>
                <v-btn
                    icon="mdi-close"
                    @click="emit('closeInstructionConfirmDialog')"
                ></v-btn>
            </template>
        </v-toolbar>

        <v-card-text>
            <!------------description------------->
            <v-row>
                <v-col>
                    {{ $t(INSTRUCTION_DESCRIPTION_I18N_KEYS[action]) }}
                </v-col>
            </v-row>

            <!------------question confirm text (only for quit)------------->
            <v-row v-if="action === MonitoringBulkActionEnum.QUIT">
                <v-col class="font-weight-bold">
                    {{ $t("monitoringDialog.instructionConfirm.quitQuestion") }}
                </v-col>
            </v-row>

            <!------------lock msg text field (only for lock)------------->
            <v-row v-if="action === MonitoringBulkActionEnum.LOCK">
                <v-col>
                    <v-textarea
                        v-model="lockScreenText"
                        label="Lock Message"
                    ></v-textarea>
                </v-col>
            </v-row>

            <!------------buttons------------->
            <v-row>
                <v-col align="right">
                    <v-btn
                        color="black"
                        rounded="sm"
                        variant="outlined"
                        @click="emit('closeInstructionConfirmDialog')"
                    >
                        {{ $t("monitoringDialog.instructionConfirm.cancel") }}
                    </v-btn>

                    <v-btn
                        class="ml-2"
                        color="error"
                        rounded="sm"
                        variant="flat"
                        :loading="isPending"
                        @click="handleConfirm"
                    >
                        {{ $t(INSTRUCTION_CONFIRM_I18N_KEYS[action]) }}
                    </v-btn>
                </v-col>
            </v-row>
        </v-card-text>
    </v-card>
</template>

<script setup lang="ts">
import { ref } from "vue";
import {
    VBtn,
    VCard,
    VCardText,
    VCol,
    VRow,
    VTextarea,
    VToolbar,
    VToolbarTitle,
} from "vuetify/components";

import i18n from "@/i18n";
import { MonitoringBulkActionEnum } from "@/models/seb-server/monitoringEnums.ts";
import { useClientActions } from "@/pages/(app)/monitoring/[examId]/client/composables/useClientActions.ts";
import { notify } from "@/services/notifications/notify.ts";

// emits
const emit = defineEmits<{
    (e: "closeInstructionConfirmDialog"): void;
}>();

// props
const props = defineProps<{
    titleId: string;
    examId: number;
    action: MonitoringBulkActionEnum;
    connectionTokens: string[];
}>();

const INSTRUCTION_TITLE_I18N_KEYS: Record<MonitoringBulkActionEnum, string> = {
    [MonitoringBulkActionEnum.LOCK]:
        "monitoringDialog.instructionConfirm.lockSeb",
    [MonitoringBulkActionEnum.UNLOCK]:
        "monitoringDialog.instructionConfirm.unlockSeb",
    [MonitoringBulkActionEnum.QUIT]:
        "monitoringDialog.instructionConfirm.quitSeb",
    [MonitoringBulkActionEnum.CANCEL]:
        "monitoringDialog.instructionConfirm.cancelSeb",
};

const INSTRUCTION_DESCRIPTION_I18N_KEYS: Record<
    MonitoringBulkActionEnum,
    string
> = {
    [MonitoringBulkActionEnum.LOCK]:
        "monitoringDialog.instructionConfirm.lockAction",
    [MonitoringBulkActionEnum.UNLOCK]:
        "monitoringDialog.instructionConfirm.unlockAction",
    [MonitoringBulkActionEnum.QUIT]:
        "monitoringDialog.instructionConfirm.quitAction",
    [MonitoringBulkActionEnum.CANCEL]:
        "monitoringDialog.instructionConfirm.cancelAction",
};

const INSTRUCTION_CONFIRM_I18N_KEYS: Record<MonitoringBulkActionEnum, string> =
    {
        [MonitoringBulkActionEnum.LOCK]:
            "monitoringDialog.instructionConfirm.lock",
        [MonitoringBulkActionEnum.UNLOCK]:
            "monitoringDialog.instructionConfirm.unlock",
        [MonitoringBulkActionEnum.QUIT]:
            "monitoringDialog.instructionConfirm.quit",
        [MonitoringBulkActionEnum.CANCEL]:
            "monitoringDialog.instructionConfirm.markCancel",
    };

// lock screen text
const lockScreenText = ref<string>("");

const { applyClientAction, isPending } = useClientActions();

// a failed action keeps the dialog open, so it can be confirmed again
async function handleConfirm() {
    try {
        await applyClientAction({
            examId: props.examId,
            action: props.action,
            connectionTokens: props.connectionTokens,
            lockMessage: lockScreenText.value,
        });
    } catch (error) {
        notify.serverError(error, {
            contextLabel: i18n.global.t(
                INSTRUCTION_TITLE_I18N_KEYS[props.action],
            ),
        });
        return;
    }
    emit("closeInstructionConfirmDialog");
}
</script>
