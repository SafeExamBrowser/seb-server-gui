<template>
    <v-card data-testid="monitoring-clients-group-dialog">
        <v-toolbar color="transparent">
            <v-toolbar-title
                :id="titleId"
                tag="h2"
                class="text-title-large"
                text="Group"
            ></v-toolbar-title>
            <template #append>
                <v-btn
                    icon="mdi-close"
                    @click="emit('closeClientGroupDialog')"
                ></v-btn>
            </template>
        </v-toolbar>

        <v-card-text>
            <v-row>
                <v-col>
                    <v-form>
                        <!------------Group Name------------->
                        <v-row class="align-center">
                            <v-col>
                                {{ translate("monitoringDialog.info.name") }}
                            </v-col>
                            <v-col>
                                <v-text-field
                                    v-model="groupNameField"
                                    data-testid="monitoring-clients-group-dialog-name"
                                    density="compact"
                                    hide-details
                                    readonly
                                    single-line
                                    variant="outlined"
                                >
                                </v-text-field>
                            </v-col>
                        </v-row>

                        <!------------Group Type------------->
                        <v-row class="align-center">
                            <v-col>
                                {{ translate("monitoringDialog.info.type") }}
                            </v-col>
                            <v-col>
                                <v-select
                                    v-model="clientGroupTypeSelect"
                                    data-testid="monitoring-clients-group-dialog-type"
                                    density="compact"
                                    hide-details
                                    :items="clientGroupItems"
                                    readonly
                                    variant="outlined"
                                >
                                </v-select>
                            </v-col>
                        </v-row>

                        <!------------Type Description------------->
                        <v-row class="align-center">
                            <v-col>
                                {{
                                    translate("monitoringDialog.info.typeDesc")
                                }}
                            </v-col>
                            <v-col>
                                {{ clientGroupDescription }}
                            </v-col>
                        </v-row>

                        <!------------IP_V4_RANGE fields------------->
                        <template
                            v-if="
                                clientGroupTypeSelect ==
                                ClientGroupEnum.IP_V4_RANGE
                            "
                        >
                            <v-row>
                                <v-col>
                                    {{
                                        translate(
                                            "monitoringDialog.info.startIp",
                                        )
                                    }}
                                </v-col>
                                <v-col>
                                    <v-text-field
                                        v-model="startIpField"
                                        data-testid="monitoring-clients-group-dialog-ipRangeStart"
                                        density="compact"
                                        hide-details
                                        readonly
                                        single-line
                                        variant="outlined"
                                    >
                                    </v-text-field>
                                </v-col>
                            </v-row>
                            <v-row>
                                <v-col>
                                    {{
                                        translate("monitoringDialog.info.endIp")
                                    }}
                                </v-col>
                                <v-col>
                                    <v-text-field
                                        v-model="endIpField"
                                        data-testid="monitoring-clients-group-dialog-ipRangeEnd"
                                        density="compact"
                                        hide-details
                                        readonly
                                        single-line
                                        variant="outlined"
                                    >
                                    </v-text-field>
                                </v-col>
                            </v-row>
                        </template>

                        <!------------CLIENT_OS fields------------->
                        <template
                            v-if="
                                clientGroupTypeSelect ==
                                ClientGroupEnum.CLIENT_OS
                            "
                        >
                            <v-row>
                                <v-col>
                                    {{
                                        translate(
                                            "monitoringDialog.info.clientOs",
                                        )
                                    }}
                                </v-col>
                                <v-col>
                                    <v-select
                                        v-model="clientOsField"
                                        data-testid="monitoring-clients-group-dialog-clientOS"
                                        density="compact"
                                        hide-details
                                        :items="clientOSItems"
                                        readonly
                                        variant="outlined"
                                    >
                                    </v-select>
                                </v-col>
                            </v-row>
                        </template>

                        <!------------NAME_ALPHABETICAL_RANGE fields------------->
                        <template
                            v-if="
                                clientGroupTypeSelect ==
                                ClientGroupEnum.NAME_ALPHABETICAL_RANGE
                            "
                        >
                            <v-row>
                                <v-col>
                                    {{
                                        translate(
                                            "monitoringDialog.info.startLetter",
                                        )
                                    }}
                                </v-col>
                                <v-col>
                                    <v-text-field
                                        v-model="startLetterField"
                                        data-testid="monitoring-clients-group-dialog-nameRangeStartLetter"
                                        density="compact"
                                        hide-details
                                        readonly
                                        single-line
                                        variant="outlined"
                                    >
                                    </v-text-field>
                                </v-col>
                            </v-row>
                            <v-row>
                                <v-col>
                                    {{
                                        translate(
                                            "monitoringDialog.info.endLetter",
                                        )
                                    }}
                                </v-col>
                                <v-col>
                                    <v-text-field
                                        v-model="endLetterField"
                                        data-testid="monitoring-clients-group-dialog-nameRangeEndLetter"
                                        density="compact"
                                        hide-details
                                        readonly
                                        single-line
                                        variant="outlined"
                                    >
                                    </v-text-field>
                                </v-col>
                            </v-row>
                        </template>
                    </v-form>
                </v-col>
            </v-row>
        </v-card-text>
    </v-card>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import {
    VBtn,
    VCard,
    VCardText,
    VCol,
    VForm,
    VRow,
    VSelect,
    VTextField,
    VToolbar,
    VToolbarTitle,
} from "vuetify/components";

import type { ClientGroupExisting } from "@/models/clientGroup.ts";
import {
    ClientGroupEnum,
    ClientOSEnum,
} from "@/models/seb-server/clientGroupEnum.ts";
import * as generalUtils from "@/utils/generalUtils.ts";
import { translate } from "@/utils/generalUtils.ts";

// props
const props = defineProps<{
    clientGroup?: ClientGroupExisting;
    titleId: string;
}>();

const group = props.clientGroup;

// i18n
const i18n = useI18n();

// form fields
const groupNameField = ref(group?.name);
const clientGroupTypeSelect = ref<ClientGroupEnum | null>(
    generalUtils.findEnumValue(ClientGroupEnum, group?.type),
);

const startIpField = ref(
    group?.type === "IP_V4_RANGE" ? group.ipRangeStart : undefined,
);
const endIpField = ref(
    group?.type === "IP_V4_RANGE" ? group.ipRangeEnd : undefined,
);

const startLetterField = ref(
    group?.type === "NAME_ALPHABETICAL_RANGE"
        ? group.nameRangeStartLetter
        : undefined,
);
const endLetterField = ref(
    group?.type === "NAME_ALPHABETICAL_RANGE"
        ? group.nameRangeEndLetter
        : undefined,
);

const clientOsField = ref<ClientOSEnum | null>(
    generalUtils.findEnumValue(
        ClientOSEnum,
        group?.type === "CLIENT_OS" ? group.clientOS : undefined,
    ),
);

const clientGroupDescription = ref<string>(
    generalUtils.getClientGroupDescription(clientGroupTypeSelect.value, i18n),
);

// emits
const emit = defineEmits<{
    (e: "closeClientGroupDialog"): void;
}>();

// client group select items
const clientGroupItems = Object.values(ClientGroupEnum)
    .filter((value) => value !== ClientGroupEnum.NONE)
    .map((value) => ({
        title: translate(value, i18n),
        value,
    }));

// client os select items
const clientOSItems = Object.values(ClientOSEnum)
    .filter((value) => value !== ClientOSEnum.NONE)
    .map((value) => ({
        title: translate(value, i18n),
        value,
    }));
</script>

<style scoped>
.on-row-hover:hover {
    background: #e4e4e4 !important;
    cursor: pointer;
}
</style>
