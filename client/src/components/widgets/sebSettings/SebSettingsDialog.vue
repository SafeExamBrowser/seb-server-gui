<template>
    <v-dialog
        v-model="open"
        height="80vh"
        max-width="1200"
        :aria-labelledby="titleId"
    >
        <v-card class="pa-5" max-width="1200">
            <v-row>
                <v-col>
                    <v-row>
                        <v-toolbar color="transparent">
                            <v-toolbar-title
                                :id="titleId"
                                tag="h2"
                                class="text-title-large"
                                :text="translate(props.dialogTitle)"
                            ></v-toolbar-title>
                            <template #append>
                                <v-btn
                                    icon="mdi-close"
                                    @click="handleCancelClick"
                                ></v-btn>
                            </template>
                        </v-toolbar>
                    </v-row>
                    <v-row
                        v-if="props.activeSEBClientConnection > 0"
                        class="ml-5 mr-5"
                    >
                        <v-card class="pa-5" color="indigo" variant="elevated">
                            {{
                                translate(
                                    "examDetail.main.activeSEBClientsNote",
                                )
                            }}
                        </v-card>
                    </v-row>

                    <SEBSettingsPanel :context="props.context" />
                </v-col>
            </v-row>

            <v-row class="align-end">
                <v-col align="right">
                    <v-btn
                        color="black"
                        rounded="sm"
                        variant="outlined"
                        @click="handleCancelClick"
                    >
                        {{ translate("general.cancelButton") }}
                    </v-btn>

                    <v-btn
                        class="ml-2"
                        color="primary"
                        :disabled="context.readonly"
                        rounded="sm"
                        variant="flat"
                        @click="handleSaveClick"
                    >
                        {{ translate("general.saveButton") }}
                    </v-btn>
                </v-col>
            </v-row>
        </v-card>
    </v-dialog>
</template>

<script setup lang="ts">
import { useId, watch } from "vue";
import {
    VBtn,
    VCard,
    VCol,
    VDialog,
    VRow,
    VToolbar,
    VToolbarTitle,
} from "vuetify/components";

import { notify } from "@/services/notifications/notify.ts";
import { translate } from "@/utils/generalUtils.ts";

import { usePublishSEBSettingsMutation } from "./api/usePublishSEBSettingsMutation.ts";
import { useUndoSEBSettingsChangesMutation } from "./api/useUndoSEBSettingsChangesMutation.ts";
import SEBSettingsPanel from "./components/SEBSettingsPanel.vue";
import { SEBSettingsContext } from "./types.ts";

const props = defineProps<{
    context: SEBSettingsContext;
    dialogTitle: string;
    activeSEBClientConnection: number;
    notifyPublished?: () => void;
}>();

const open = defineModel<boolean>({ required: true });
const titleId = useId();

const { mutateAsync: publish } = usePublishSEBSettingsMutation();
const { mutateAsync: undoChanges } = useUndoSEBSettingsChangesMutation();

let closedByButton = false;

const undo = async () => {
    try {
        await undoChanges(props.context);
    } catch (error) {
        notify.serverError(error);
    }
};

const closeDialog = async (apply: boolean) => {
    closedByButton = true;
    open.value = false;

    if (!apply) {
        await undo();
        return;
    }

    try {
        await publish(props.context);
    } catch (error) {
        notify.serverError(error);
        return;
    }
    if (props.notifyPublished) {
        props.notifyPublished();
    }
};

const handleCancelClick = () => {
    closeDialog(false);
};

const handleSaveClick = () => {
    closeDialog(true);
};

// closing via esc or backdrop click only updates the model, so treat it as cancel
watch(open, (isOpen) => {
    if (isOpen) {
        closedByButton = false;
        return;
    }

    if (closedByButton) {
        return;
    }

    undo();
});
</script>
