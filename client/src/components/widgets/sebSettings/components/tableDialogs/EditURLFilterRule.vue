<template>
    <v-card>
        <v-toolbar color="transparent">
            <v-toolbar-title
                :id="titleId"
                tag="h2"
                class="text-title-large"
                :text="
                    translate(
                        'sebSettings.networkView.URLFilterRules.editDialogTitle',
                    )
                "
            ></v-toolbar-title>
            <template #append>
                <v-btn
                    icon="mdi-close"
                    @click="emit('closeEditURLFilterRule', false)"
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
                            <v-col class="pt-0 pb-0 pl-0"
                                ><v-checkbox-btn
                                    v-model="props.urlFilterRule!.active"
                                    :label="
                                        translate(
                                            'sebSettings.networkView.URLFilterRules.active',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                ></v-checkbox-btn>
                            </v-col>
                        </v-row>
                        <!------------regex------------->
                        <v-row class="align-center">
                            <v-col class="pt-0 pb-0 pl-0"
                                ><v-checkbox-btn
                                    v-model="props.urlFilterRule!.regex"
                                    :label="
                                        translate(
                                            'sebSettings.networkView.URLFilterRules.regex',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                ></v-checkbox-btn>
                            </v-col>
                        </v-row>
                        <!------------Expression------------->
                        <v-row>
                            <v-col>
                                <v-text-field
                                    v-model="props.urlFilterRule!.expression"
                                    :label="
                                        translate(
                                            'sebSettings.networkView.URLFilterRules.expression',
                                        )
                                    "
                                    density="compact"
                                    :disabled="props.readOnly"
                                    hide-details
                                    variant="outlined"
                                >
                                </v-text-field>
                            </v-col>
                        </v-row>
                        <!------------Action------------->
                        <v-row class="align-center">
                            <v-col>
                                <v-select
                                    v-model="props.urlFilterRule!.action"
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.networkView.URLFilterRules.action',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                    hide-details
                                    :items="actionItems"
                                    variant="outlined"
                                >
                                </v-select>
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
                                        emit('closeEditURLFilterRule', false)
                                    "
                                >
                                    {{ translate("general.cancelButton") }}
                                </v-btn>

                                <v-btn
                                    class="ml-2"
                                    color="primary"
                                    :disabled="props.readOnly"
                                    rounded="sm"
                                    variant="flat"
                                    @click="
                                        emit('closeEditURLFilterRule', true)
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
} from "vuetify/components";

import type { URLFilterRule } from "@/components/widgets/sebSettings/types.ts";
import { translate } from "@/utils/generalUtils.ts";

// emits
const emit = defineEmits<{
    (e: "closeEditURLFilterRule", value: boolean): void;
}>();

// props
const props = defineProps<{
    urlFilterRule?: URLFilterRule;
    readOnly: boolean;
    titleId: string;
}>();

const actionItems = [
    {
        title: translate("sebSettings.networkView.URLFilterRules.action_0"),
        value: "0",
    },
    {
        title: translate("sebSettings.networkView.URLFilterRules.action_1"),
        value: "1",
    },
];
</script>

<style scoped>
.css-fix {
    white-space: pre-wrap; /* or pre-line */
}
</style>
