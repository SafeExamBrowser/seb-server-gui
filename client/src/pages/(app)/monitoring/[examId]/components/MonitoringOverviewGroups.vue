<template>
    <v-card border elevation="1" rounded="lg" class="h-100">
        <div class="d-flex align-center ga-2 px-5 py-4 bg-background">
            <h2 class="text-body-medium font-weight-bold">
                {{ $t("monitoringOverview.groups.groups") }}
            </h2>
            <v-spacer />
            <span
                v-if="groupCount > 0"
                class="text-body-small font-weight-medium text-medium-emphasis"
            >
                {{ groupCount }} {{ $t("monitoringOverview.groups.groups") }}
            </span>
        </div>
        <v-divider />

        <div class="pa-5">
            <v-row>
                <v-col
                    v-for="clientGroupItem in overViewClientGroups"
                    :key="clientGroupItem.id"
                    cols="12"
                    sm="6"
                    lg="3"
                >
                    <v-sheet
                        border
                        rounded="lg"
                        class="d-flex flex-column h-100 overflow-hidden"
                    >
                        <div
                            class="d-flex align-start justify-space-between ga-2 px-5 pt-5 pb-3 bg-background"
                        >
                            <h3 class="text-body-large font-weight-bold">
                                {{ getGroupName(clientGroupItem) }}
                            </h3>
                            <v-chip
                                color="surface"
                                variant="flat"
                                size="small"
                                class="border font-weight-semibold flex-shrink-0"
                            >
                                {{ clientGroupItem.activeClients
                                }}{{ $t("monitoringOverview.groups.clients") }}
                            </v-chip>
                        </div>

                        <div class="text-body-small px-5 pt-4 py-2">
                            {{ getGroupTypeLabel(clientGroupItem) }}:
                            <span class="font-weight-bold">{{
                                getGroupValue(clientGroupItem)
                            }}</span>
                        </div>

                        <div
                            class="d-flex flex-wrap ga-2 px-5 pt-2 pb-5 mt-auto"
                        >
                            <div>
                                <v-btn
                                    v-if="clientGroupItem.spsGroupUUID"
                                    color="primary"
                                    class="text-body-small"
                                    variant="flat"
                                    size="small"
                                    prepend-icon="mdi-monitor-eye"
                                    :disabled="!hasUserGalleryAccess()"
                                    @click="
                                        handleOpenGalleryView(
                                            clientGroupItem.spsGroupUUID,
                                        )
                                    "
                                >
                                    {{
                                        $t(
                                            "monitoringOverview.groups.buttons.proctor",
                                        )
                                    }}
                                </v-btn>
                                <v-tooltip
                                    v-if="!hasUserGalleryAccess()"
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "monitoringOverview.groups.noSPSAccess",
                                        )
                                    }}
                                </v-tooltip>
                            </div>
                            <v-btn
                                color="primary"
                                variant="outlined"
                                class="text-body-small"
                                size="small"
                                prepend-icon="mdi-format-list-bulleted"
                                @click="handleViewGroupList(clientGroupItem.id)"
                            >
                                {{
                                    $t(
                                        "monitoringOverview.groups.buttons.viewList",
                                    )
                                }}
                            </v-btn>
                        </div>
                    </v-sheet>
                </v-col>

                <v-col
                    v-if="!isSPGroupAvailable && isScreenProctoringAvailable"
                    cols="12"
                    sm="6"
                    lg="3"
                >
                    <v-sheet
                        border
                        rounded="lg"
                        class="d-flex flex-column h-100 overflow-hidden"
                    >
                        <div
                            class="d-flex align-start justify-space-between ga-2 px-5 pt-5 pb-4 bg-background"
                        >
                            <h3 class="text-body-large font-weight-bold">
                                {{ $t("monitoringOverview.groups.spsGroup") }}
                            </h3>
                            <v-chip
                                color="surface"
                                variant="flat"
                                size="small"
                                class="border font-weight-semibold flex-shrink-0"
                            >
                                {{
                                    screenProctoringFallbackGroup?.clientAmount ??
                                    0
                                }}{{ $t("monitoringOverview.groups.clients") }}
                            </v-chip>
                        </div>

                        <div class="text-body-small px-5 py-2">
                            {{ $t("monitoringOverview.groups.spsFallback") }}
                        </div>

                        <div
                            class="d-flex flex-wrap ga-2 px-5 pt-4 pb-5 mt-auto"
                        >
                            <div>
                                <v-btn
                                    v-if="
                                        screenProctoringFallbackGroup !==
                                        undefined
                                    "
                                    color="primary"
                                    class="text-body-small"
                                    variant="flat"
                                    size="small"
                                    prepend-icon="mdi-monitor-eye"
                                    :disabled="!hasUserGalleryAccess()"
                                    @click="
                                        handleOpenGalleryView(
                                            screenProctoringFallbackGroup.spsGroupUUID,
                                        )
                                    "
                                >
                                    {{
                                        $t(
                                            "monitoringOverview.groups.buttons.proctor",
                                        )
                                    }}
                                </v-btn>
                                <v-tooltip
                                    v-if="!hasUserGalleryAccess()"
                                    activator="parent"
                                    location="top left"
                                    max-width="400"
                                >
                                    {{
                                        translate(
                                            "monitoringOverview.groups.noSPSAccess",
                                        )
                                    }}
                                </v-tooltip>
                            </div>

                            <v-btn
                                color="primary"
                                variant="outlined"
                                size="small"
                                prepend-icon="mdi-format-list-bulleted"
                                class="text-body-small"
                                @click="handleViewGroupList(0)"
                            >
                                {{
                                    $t(
                                        "monitoringOverview.groups.buttons.viewList",
                                    )
                                }}
                            </v-btn>
                        </div>
                    </v-sheet>
                </v-col>
            </v-row>
        </div>
    </v-card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import {
    VBtn,
    VCard,
    VChip,
    VCol,
    VDivider,
    VRow,
    VSheet,
    VSpacer,
    VTooltip,
} from "vuetify/components";

import { useCurrentUserQuery } from "@/composables/useCurrentUser.ts";
import { CLIENT_OS_VALUES } from "@/models/clientGroup.ts";
import type { Exam } from "@/models/exam.ts";
import {
    type MonitoringOverview,
    OVERVIEW_CLIENT_GROUP_TYPE,
    OVERVIEW_CLIENT_GROUP_TYPE_VALUES,
    type OverviewClientGroup,
    type OverviewClientGroupType,
} from "@/models/monitoringOverview.ts";
import { goToMonitoringOfGroup } from "@/pages/(app)/monitoring/[examId]/composables/useMonitoringNavigation.ts";
import { CLIENT_OS_LABEL_I18N_KEYS } from "@/utils/clientGroup.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";
import * as generalUtils from "@/utils/generalUtils.ts";
import { translate } from "@/utils/generalUtils.ts";

const props = defineProps<{
    exam: Exam;
    overview: MonitoringOverview;
}>();

const router = useRouter();
const { data: currentUser } = useCurrentUserQuery();

const TYPE_LABEL_I18N_KEYS: Record<OverviewClientGroupType, string> = {
    NONE: "NONE",
    IP_V4_RANGE: "IP_V4_RANGE",
    CLIENT_OS: "CLIENT_OS",
    NAME_ALPHABETICAL_RANGE: "NAME_ALPHABETICAL_RANGE",
    SP_FALLBACK_GROUP: "SP_FALLBACK_GROUP",
};

const isFallbackGroup = (group: OverviewClientGroup) =>
    group.type === OVERVIEW_CLIENT_GROUP_TYPE.SP_FALLBACK_GROUP;

const overViewClientGroups = computed(() => {
    const clientGroups = props.overview.clientGroups ?? [];
    const normalGroups = clientGroups.filter(
        (group) => !isFallbackGroup(group),
    );

    if (isSPGroupAvailable.value) {
        return [...normalGroups, ...clientGroups.filter(isFallbackGroup)];
    }

    return normalGroups;
});

const groupCount = computed(() => overViewClientGroups.value.length);

const isSPGroupAvailable = computed(() =>
    (props.overview.clientGroups ?? []).some(
        (group) =>
            !isFallbackGroup(group) &&
            group.spsGroupUUID !== undefined &&
            group.spsGroupUUID !== "",
    ),
);

const isScreenProctoringAvailable = computed(
    () => props.exam.additionalAttributes?.enableScreenProctoring === "true",
);

const screenProctoringFallbackGroup = computed(() =>
    props.overview.clientGroups?.find(isFallbackGroup),
);

const hasUserGalleryAccess = (): boolean => {
    if (!currentUser.value) {
        return false;
    }
    if (currentUser.value.uuid.startsWith("TEACHER_ACCOUNT")) {
        return true;
    }
    if (currentUser.value.userRoles.indexOf("INSTITUTIONAL_ADMIN") >= 0) {
        return true;
    }
    return (props.exam.supporter ?? []).indexOf(currentUser.value.uuid) >= 0;
};

function getGroupName(group: OverviewClientGroup): string {
    if (isFallbackGroup(group) && isSPGroupAvailable.value) {
        return translate("monitoringOverview.groups.fallbackGroup");
    }

    return `${group.name}`;
}

function getGroupTypeLabel(group: OverviewClientGroup): string {
    if (group.type === undefined) {
        return "";
    }

    return enumValueLabel(
        OVERVIEW_CLIENT_GROUP_TYPE_VALUES,
        group.type,
        (type) => translate(TYPE_LABEL_I18N_KEYS[type]),
    );
}

function getGroupValue(group: OverviewClientGroup): string {
    switch (group.type) {
        case OVERVIEW_CLIENT_GROUP_TYPE.NAME_ALPHABETICAL_RANGE:
        case OVERVIEW_CLIENT_GROUP_TYPE.IP_V4_RANGE:
            return group.typeValue ?? "";
        case OVERVIEW_CLIENT_GROUP_TYPE.NONE:
        case OVERVIEW_CLIENT_GROUP_TYPE.SP_FALLBACK_GROUP:
            return translate("monitoringOverview.groups.spsFallback");
        case OVERVIEW_CLIENT_GROUP_TYPE.CLIENT_OS:
            return getClientOSLabel(group.typeValue);
        default:
            return group.typeValue ?? "";
    }
}

function getClientOSLabel(clientOS?: string): string {
    if (clientOS === undefined) {
        return "";
    }

    return enumValueLabel(CLIENT_OS_VALUES, clientOS, (os) =>
        translate(CLIENT_OS_LABEL_I18N_KEYS[os]),
    );
}

function handleOpenGalleryView(groupUuid?: string) {
    if (groupUuid === undefined) {
        return;
    }

    void router.push({
        name: "/(app)/gallery_[uuid]_[examId]/",
        params: { uuid: groupUuid, examId: String(props.exam.id) },
    });
}

function handleViewGroupList(groupId: number) {
    goToMonitoringOfGroup(
        generalUtils.createStringCommaList([groupId]),
        props.exam,
    );
}
</script>
