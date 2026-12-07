<template>
    <v-card v-if="argumentsTable">
        <v-toolbar color="transparent">
            <v-toolbar-title
                :id="titleId"
                tag="h2"
                class="text-title-large"
                :text="
                    translate(
                        'sebSettings.applicationView.permittedProcess.editDialogTitle',
                    )
                "
            ></v-toolbar-title>
            <template #append>
                <v-btn
                    icon="mdi-close"
                    @click="emit('closeEditPermittedProcess', false)"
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
                            <v-col>
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.permittedProcess.active_tooltip",
                                        )
                                    }}
                                </v-tooltip>

                                <v-checkbox-btn
                                    v-model="props.permittedProcess!.active"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.active',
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
                                    v-model="props.permittedProcess!.os"
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.os',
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
                                            "sebSettings.applicationView.permittedProcess.executable_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-text-field
                                    v-model="props.permittedProcess!.executable"
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.executable',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                    hide-details
                                    variant="outlined"
                                >
                                </v-text-field>
                            </v-col>
                        </v-row>
                        <!------------Title------------->
                        <v-row>
                            <v-col>
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.permittedProcess.title_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-text-field
                                    v-model="props.permittedProcess!.title"
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.title',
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
                                            "sebSettings.applicationView.permittedProcess.description_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-text-field
                                    v-model="
                                        props.permittedProcess!.description
                                    "
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.description',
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
                                <v-text-field
                                    v-model="
                                        props.permittedProcess!.originalName
                                    "
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.originalName',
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
                        <!------------Signature------------->
                        <v-row>
                            <v-col>
                                <v-text-field
                                    v-model="props.permittedProcess!.signature"
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.signature',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                    hide-details
                                    variant="outlined"
                                >
                                </v-text-field>
                            </v-col>
                        </v-row>
                        <!------------Path------------->
                        <v-row>
                            <v-col>
                                <v-text-field
                                    v-model="props.permittedProcess!.path"
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.path',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                    hide-details
                                    variant="outlined"
                                >
                                </v-text-field>
                            </v-col>
                        </v-row>
                        <!------------teamIdentifier------------->
                        <v-row>
                            <v-col>
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.permittedProcess.teamIdentifier_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-text-field
                                    v-model="
                                        props.permittedProcess!.teamIdentifier
                                    "
                                    density="compact"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.teamIdentifier',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                    hide-details
                                    variant="outlined"
                                >
                                </v-text-field>
                            </v-col>
                        </v-row>
                        <!------------Arguments------------->
                        <v-row>
                            <v-col class="text-body-large">
                                <v-row>
                                    <v-col>{{
                                        translate(
                                            "sebSettings.applicationView.permittedProcess.arguments",
                                        )
                                    }}</v-col>
                                    <v-col align="right" class="pt-0 pb-0"
                                        ><v-btn
                                            color="primary"
                                            density="compact"
                                            :disabled="
                                                props.readOnly ||
                                                !props.permittedProcess
                                                    ?.arguments
                                            "
                                            icon="mdi-plus-circle-outline"
                                            variant="text"
                                            @click="addArgument()"
                                        >
                                        </v-btn
                                    ></v-col>
                                </v-row>
                                <v-divider
                                    class="border-opacity-25"
                                    :thickness="2"
                                ></v-divider>
                            </v-col>
                        </v-row>
                        <v-row>
                            <v-col class="pt-0 pb-0">
                                <v-data-table
                                    class="rounded-lg elevation-2"
                                    :headers="argumentsHeaders"
                                    hide-default-footer
                                    :items="argumentsTable"
                                >
                                    <template
                                        #headers="{
                                            columns,
                                            isSorted,
                                            getSortIcon,
                                            toggleSort,
                                        }"
                                    >
                                        <TableHeaders
                                            :columns="columns"
                                            :get-sort-icon="getSortIcon"
                                            :header-refs-prop="
                                                argumentsHeadersRef
                                            "
                                            :is-sorted="isSorted"
                                            :toggle-sort="toggleSort"
                                        >
                                        </TableHeaders>
                                    </template>

                                    <!-------active hook------->
                                    <template #item.active="{ item }">
                                        <v-checkbox-btn
                                            v-model="item.active"
                                            :disabled="props.readOnly"
                                        ></v-checkbox-btn>
                                    </template>

                                    <!-------argument hook------->
                                    <template #item.argument="{ item }">
                                        <v-text-field
                                            v-model="item.argument"
                                            density="compact"
                                            :disabled="props.readOnly"
                                            hide-details
                                            variant="outlined"
                                        >
                                        </v-text-field>
                                    </template>

                                    <!-------delete button------->
                                    <template #item.delete="{ item }">
                                        <v-col class="text-center pa-0">
                                            <v-btn
                                                :disabled="props.readOnly"
                                                icon="mdi-delete-outline"
                                                variant="text"
                                                @click="
                                                    deleteArgument(
                                                        argumentsTable.indexOf(
                                                            item,
                                                        ),
                                                    )
                                                "
                                            >
                                            </v-btn
                                        ></v-col>
                                    </template>
                                </v-data-table>
                            </v-col>
                        </v-row>
                        <!------------ iconInTaskbar ------------->
                        <v-row class="align-center">
                            <v-col class="pb-0">
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.permittedProcess.iconInTaskbar_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-checkbox-btn
                                    v-model="
                                        props.permittedProcess!.iconInTaskbar
                                    "
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.iconInTaskbar',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                ></v-checkbox-btn>
                            </v-col>
                        </v-row>
                        <!------------ autostart ------------->
                        <v-row class="align-center">
                            <v-col class="pt-0 pb-0">
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.permittedProcess.autostart_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-checkbox-btn
                                    v-model="props.permittedProcess!.autostart"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.autostart',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                ></v-checkbox-btn>
                            </v-col>
                        </v-row>
                        <!------------ runInBackground ------------->
                        <v-row class="align-center">
                            <v-col class="pt-0 pb-0">
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.permittedProcess.runInBackground_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-checkbox-btn
                                    v-model="
                                        props.permittedProcess!.runInBackground
                                    "
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.runInBackground',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                ></v-checkbox-btn>
                            </v-col>
                        </v-row>
                        <!------------ allowManualStart ------------->
                        <v-row class="align-center">
                            <v-col class="pt-0 pb-0">
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.permittedProcess.allowManualStart_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-checkbox-btn
                                    v-model="
                                        props.permittedProcess!.allowManualStart
                                    "
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.allowManualStart',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                ></v-checkbox-btn>
                            </v-col>
                        </v-row>
                        <!------------ allowUserToChooseApp ------------->
                        <v-row class="align-center">
                            <v-col class="pt-0 pb-0">
                                <v-checkbox-btn
                                    v-model="
                                        props.permittedProcess!
                                            .allowUserToChooseApp
                                    "
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.allowUserToChooseApp',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                ></v-checkbox-btn>
                            </v-col>
                        </v-row>
                        <!------------ allowNetworkAccess ------------->
                        <v-row class="align-center">
                            <v-col class="pt-0 pb-0">
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.permittedProcess.allowNetworkAccess_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-checkbox-btn
                                    v-model="
                                        props.permittedProcess!
                                            .allowNetworkAccess
                                    "
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.allowNetworkAccess',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                ></v-checkbox-btn>
                            </v-col>
                        </v-row>
                        <!------------ strongKill ------------->
                        <v-row class="align-center">
                            <v-col class="pt-0 pb-0">
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.permittedProcess.strongKill_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-checkbox-btn
                                    v-model="props.permittedProcess!.strongKill"
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.strongKill',
                                        )
                                    "
                                    :disabled="props.readOnly"
                                ></v-checkbox-btn>
                            </v-col>
                        </v-row>

                        <!------------ allow accessibility ------------->
                        <v-row class="align-center">
                            <v-col class="pt-0 pb-0">
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "sebSettings.applicationView.permittedProcess.allowAccessibility_tooltip",
                                        )
                                    }}
                                </v-tooltip>
                                <v-checkbox-btn
                                    v-model="
                                        props.permittedProcess!
                                            .allowAccessibility
                                    "
                                    :label="
                                        translate(
                                            'sebSettings.applicationView.permittedProcess.allowAccessibility',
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
                                        emit('closeEditPermittedProcess', false)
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
                                        emit('closeEditPermittedProcess', true)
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
import { onBeforeMount, ref } from "vue";
import {
    VBtn,
    VCard,
    VCardText,
    VCheckboxBtn,
    VCol,
    VDataTable,
    VDivider,
    VForm,
    VRow,
    VSelect,
    VTextField,
    VToolbar,
    VToolbarTitle,
    VTooltip,
} from "vuetify/components";

import type { PermittedProcess } from "@/components/widgets/sebSettings/types.ts";
import type { PermittedProcessArgument } from "@/models/sebSettings.ts";
import { translate } from "@/utils/generalUtils.ts";
import TableHeaders from "@/utils/table/TableHeaders.vue";

const argumentsHeadersRef = ref<(HTMLElement | null)[]>([]);
const argumentsTable = ref<PermittedProcessArgument[]>([]);

const argumentsHeaders = ref([
    {
        title: translate(
            "sebSettings.applicationView.permittedProcess.arguments_active",
        ),
        key: "active",
        sortable: false,
        width: "20%",
    },
    {
        title: translate(
            "sebSettings.applicationView.permittedProcess.arguments_argument",
        ),
        key: "argument",
        sortable: false,
        width: "60%",
    },
    {
        title: translate("general.deleteButton"),
        key: "delete",
        sortable: false,
        width: "20%",
        center: true,
    },
]);

// emits
const emit = defineEmits<{
    (e: "closeEditPermittedProcess", shouldSave: boolean): void;
}>();

// props
const props = defineProps<{
    permittedProcess?: PermittedProcess;
    readOnly: boolean;
    titleId: string;
}>();

const osItems = [
    {
        title: translate("sebSettings.applicationView.permittedProcess.os_0"),
        value: "0",
    },
    {
        title: translate("sebSettings.applicationView.permittedProcess.os_1"),
        value: "1",
    },
];

// TODO, NOTE @anhefti tried this with computed value ref but it was not working.
// addArgument and deleteArgument failed to manipulate the array for whatever reason!?
onBeforeMount(() => {
    syncArgumentsTable();
});

// arguments that couldn't be read are neither shown nor changed
function syncArgumentsTable(
    change?: (args: PermittedProcessArgument[]) => void,
) {
    const args = props.permittedProcess?.arguments;
    if (!args) {
        return;
    }

    change?.(args);
    argumentsTable.value.splice(0);
    args.forEach((item) => {
        argumentsTable.value.push(item);
    });
}

function deleteArgument(index: number) {
    syncArgumentsTable((args) => args.splice(index, 1));
}

function addArgument() {
    syncArgumentsTable((args) => args.push({ active: false, argument: "" }));
}
</script>

<style scoped>
.pre-line {
    white-space: pre-line;
}
</style>
