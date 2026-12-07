<template>
    <v-card>
        <v-toolbar color="transparent">
            <v-toolbar-title
                :id="titleId"
                tag="h2"
                class="text-title-large"
                :text="
                    translate(
                        'sebSettings.applicationView.prohibitedProcess.editDialogTitle',
                    )
                "
            ></v-toolbar-title>
            <template #append>
                <v-btn
                    icon="mdi-close"
                    @click="emit('closeEditProhibitedProcess', false)"
                ></v-btn>
            </template>
        </v-toolbar>

        <v-card-text>
            <v-row>
                <!------------Create group form------------->
                <v-col>
                    <v-form>
                        <!------------ active ------------->
                        <v-row class="align-center">
                            <v-col class="pt-0 pb-0 pl-0">
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.prohibitedProcess.active_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-checkbox-btn
                                    v-model="props.prohibitedProcess!.active"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.prohibitedProcess.active',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                ></v-checkbox-btn>
                            </v-col>
                        </v-row>
                        <!------------OS Type------------->
                        <v-row class="align-center">
                            <v-col>
                                <v-select
                                    v-model="props.prohibitedProcess!.os"
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.prohibitedProcess.os',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                    hide-details
                                    :items="osItems"
                                    variant="outlined"
                                >
                                </v-select>
                            </v-col>
                        </v-row>
                        <!------------Executable------------->
                        <v-row>
                            <v-col>
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.prohibitedProcess.executable_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-text-field
                                    v-model="
                                        props.prohibitedProcess!.executable
                                    "
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.prohibitedProcess.executable',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                    hide-details
                                    variant="outlined"
                                >
                                </v-text-field>
                            </v-col>
                        </v-row>
                        <!------------Original Name------------->
                        <v-row>
                            <v-col>
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.prohibitedProcess.originalName_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-text-field
                                    v-model="
                                        props.prohibitedProcess!.originalName
                                    "
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.prohibitedProcess.originalName',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                    hide-details
                                    variant="outlined"
                                >
                                </v-text-field>
                            </v-col>
                        </v-row>
                        <!------------Description------------->
                        <v-row>
                            <v-col>
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.prohibitedProcess.description_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-text-field
                                    v-model="
                                        props.prohibitedProcess!.description
                                    "
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.prohibitedProcess.description',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                    hide-details
                                    variant="outlined"
                                >
                                </v-text-field>
                            </v-col>
                        </v-row>
                        <!------------Identifier------------->
                        <v-row>
                            <v-col>
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.prohibitedProcess.identifier_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-text-field
                                    v-model="
                                        props.prohibitedProcess!.identifier
                                    "
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.prohibitedProcess.identifier',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                    hide-details
                                    variant="outlined"
                                >
                                </v-text-field>
                            </v-col>
                        </v-row>
                        <!------------ force quit ------------->
                        <v-row class="align-center">
                            <v-col class="pt-0 pb-0 pl-0">
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.prohibitedProcess.strongKill_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-checkbox-btn
                                    v-model="
                                        props.prohibitedProcess!.strongKill
                                    "
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.prohibitedProcess.strongKill',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                ></v-checkbox-btn>
                            </v-col>
                        </v-row>
                        <!------------ ignore AAC------------->
                        <v-row class="align-center">
                            <v-col class="pt-0 pb-0 pl-0">
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.prohibitedProcess.ignoreAAC_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-checkbox-btn
                                    v-model="
                                        props.prohibitedProcess!.ignoreInAAC
                                    "
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.prohibitedProcess.ignoreAAC',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                ></v-checkbox-btn>
                            </v-col>
                        </v-row>

                        <!------------Buttons------------->
                        <v-row class="align-center">
                            <v-col align="right">
                                <v-btn
                                    color="black"
                                    rounded="sm"
                                    variant="outlined"
                                    @click="
                                        emit(
                                            'closeEditProhibitedProcess',
                                            false,
                                        )
                                    "
                                >
                                    {{ translate("general.cancelButton") }}
                                </v-btn>

                                <v-btn
                                    class="ml-2"
                                    color="primary"
                                    :disabled="isSaveButtonDisabled()"
                                    rounded="sm"
                                    variant="flat"
                                    @click="
                                        emit('closeEditProhibitedProcess', true)
                                    "
                                >
                                    {{ translate("general.saveButton") }}
                                </v-btn>
                            </v-col>
                        </v-row>
                    </v-form>
                </v-col>
            </v-row>
        </v-card-text>
    </v-card>
</template>

<script setup lang="ts">
import {
    VBtn,
    VCard,
    VCardText,
    VCheckboxBtn,
    VCol,
    VForm,
    VRow,
    VSelect,
    VTextField,
    VToolbar,
    VToolbarTitle,
    VTooltip,
} from "vuetify/components";

import type { ProhibitedProcess } from "@/components/widgets/sebSettings/types.ts";
import { translate } from "@/utils/generalUtils.ts";

// emits
const emit = defineEmits<{
    (e: "closeEditProhibitedProcess", shouldSave: boolean): void;
}>();

// props
const props = defineProps<{
    prohibitedProcess?: ProhibitedProcess;
    readOnly: boolean;
    titleId: string;
}>();

const osItems = [
    {
        title: translate("sebSettings.applicationView.prohibitedProcess.os_0"),
        value: "0",
    },
    {
        title: translate("sebSettings.applicationView.prohibitedProcess.os_1"),
        value: "1",
    },
];

function isSaveButtonDisabled() {
    return props.readOnly;
}
</script>

<style scoped>
.css-fix {
    white-space: pre-wrap; /* or pre-line */
}
</style>
