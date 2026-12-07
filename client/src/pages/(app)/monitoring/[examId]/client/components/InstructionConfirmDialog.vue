<template>
    <v-card>
        <v-toolbar color="transparent">
            <v-toolbar-title
                :id="titleId"
                tag="h2"
                class="text-title-large"
                :text="getTitle()"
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
                    {{ getDescription() }}
                </v-col>
            </v-row>

            <!------------question confirm text (only for quit)------------->
            <v-row v-if="instructionType == InstructionEnum.SEB_QUIT">
                <v-col class="font-weight-bold">
                    {{ getQuestionConfirmText() }}
                </v-col>
            </v-row>

            <!------------lock msg text field (only for lock)------------->
            <v-row
                v-if="instructionType == InstructionEnum.SEB_FORCE_LOCK_SCREEN"
            >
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
                        {{
                            translate(
                                "monitoringDialog.instructionConfirm.cancel",
                            )
                        }}
                    </v-btn>

                    <v-btn
                        class="ml-2"
                        color="error"
                        rounded="sm"
                        variant="flat"
                        :loading="isPending"
                        @click="handleConfirm"
                    >
                        {{ getButtonText() }}
                    </v-btn>
                </v-col>
            </v-row>
        </v-card-text>
    </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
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

import { InstructionEnum } from "@/models/seb-server/instructionEnum.ts";
import { MonitoringBulkActionEnum } from "@/models/seb-server/monitoringEnums.ts";
import { useClientActions } from "@/pages/(app)/monitoring/[examId]/client/composables/useClientActions.ts";
import { notify } from "@/services/notifications/notify.ts";
import { translate } from "@/utils/generalUtils.ts";

// exam

// emits
const emit = defineEmits<{
    (e: "closeInstructionConfirmDialog"): void;
}>();

// props
const props = defineProps<{
    titleId: string;
    examId: string;
    instructionType: InstructionEnum | null;
    isUnlockScreens: boolean;
    connectionTokens: string;
}>();

// lock screen text
const lockScreenText = ref<string>("");

const { applyClientAction, isPending } = useClientActions();

const action = computed(() => {
    if (props.isUnlockScreens) {
        return MonitoringBulkActionEnum.UNLOCK;
    }

    switch (props.instructionType) {
        case InstructionEnum.SEB_FORCE_LOCK_SCREEN:
            return MonitoringBulkActionEnum.LOCK;
        case InstructionEnum.SEB_QUIT:
            return MonitoringBulkActionEnum.QUIT;
        case InstructionEnum.SEB_MARK_AS_CANCELLED:
            return MonitoringBulkActionEnum.CANCEL;
        default:
            return undefined;
    }
});

// a failed action keeps the dialog open, so it can be confirmed again
async function handleConfirm() {
    if (action.value === undefined) {
        return;
    }

    try {
        await applyClientAction({
            examId: Number(props.examId),
            action: action.value,
            connectionTokens: [props.connectionTokens],
            lockMessage: lockScreenText.value,
        });
    } catch (error) {
        notify.serverError(error, { contextLabel: getTitle() });
        return;
    }
    emit("closeInstructionConfirmDialog");
}

function getTitle(): string {
    if (props.isUnlockScreens) {
        return translate("monitoringDialog.instructionConfirm.unlockSeb");
    }

    if (props.instructionType === InstructionEnum.SEB_FORCE_LOCK_SCREEN) {
        return translate("monitoringDialog.instructionConfirm.lockSeb");
    }

    if (props.instructionType === InstructionEnum.SEB_QUIT) {
        return translate("monitoringDialog.instructionConfirm.quitSeb");
    }

    if (props.instructionType == InstructionEnum.SEB_MARK_AS_CANCELLED) {
        return translate("monitoringDialog.instructionConfirm.cancelSeb");
    }

    return "";
}

function getDescription(): string {
    if (props.isUnlockScreens) {
        return translate("monitoringDialog.instructionConfirm.unlockAction");
    }

    if (props.instructionType === InstructionEnum.SEB_FORCE_LOCK_SCREEN) {
        return translate("monitoringDialog.instructionConfirm.lockAction");
    }

    if (props.instructionType === InstructionEnum.SEB_QUIT) {
        return translate("monitoringDialog.instructionConfirm.quitAction");
    }

    if (props.instructionType == InstructionEnum.SEB_MARK_AS_CANCELLED) {
        return translate("monitoringDialog.instructionConfirm.cancelAction");
    }

    return "";
}

function getQuestionConfirmText(): string {
    if (props.instructionType === InstructionEnum.SEB_QUIT) {
        return translate("monitoringDialog.instructionConfirm.quitQuestion");
    }

    return "";
}

function getButtonText(): string {
    if (props.isUnlockScreens) {
        return translate("monitoringDialog.instructionConfirm.unlock");
    }

    if (props.instructionType === InstructionEnum.SEB_FORCE_LOCK_SCREEN) {
        return translate("monitoringDialog.instructionConfirm.lock");
    }

    if (props.instructionType === InstructionEnum.SEB_QUIT) {
        return translate("monitoringDialog.instructionConfirm.quit");
    }

    if (props.instructionType == InstructionEnum.SEB_MARK_AS_CANCELLED) {
        return translate("monitoringDialog.instructionConfirm.markCancel");
    }

    return "";
}
</script>

<style scoped></style>
