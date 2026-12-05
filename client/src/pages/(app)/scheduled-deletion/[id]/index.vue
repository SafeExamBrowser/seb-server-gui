<template>
    <NotFoundPage
        v-if="report.notFound"
        :message="$t('scheduledDelete.notFound.message')"
        :back-link="notFoundBackLink"
    />
    <BasicPage
        v-else
        :title="$t('titles.scheduledDeletionReport')"
        :bread-crumb="[
            {
                label: $t('titles.scheduled-deletion'),
                link: { name: '/(app)/scheduled-deletion/' },
            },
            { label: $t('titles.scheduledDeletionReport') },
        ]"
        data-test-id="scheduledDeleteReportTest"
        floating
    >
        <template #PanelMain>
            <LoadingFallbackComponent
                :loading="report.loading"
                :errors="report.errors"
            >
                <v-row>
                    <DetailBox
                        :title="`Scheduled Deletion ${formatTimestampToFullDate(report.scheduledDelete?.scheduleTime ?? 0)}`"
                    >
                        <KeyValueList
                            :items="report.reportItems!"
                            class="pt-4"
                        />
                    </DetailBox>
                </v-row>

                <v-row
                    v-if="
                        report.deletionErrors &&
                        report.deletionErrors.length > 0
                    "
                >
                    <DetailBox :title="$t('scheduledDelete.report.failed')">
                        <template #action>
                            <v-chip size="small" variant="tonal" color="red">
                                {{ report.deletionErrors.length }}
                            </v-chip>
                        </template>

                        <div
                            v-for="(info, index) in report.deletionErrors"
                            :key="index"
                            class="pa-3"
                        >
                            <v-row v-if="info.examName" class="ma-0">
                                <b>
                                    {{
                                        ` ${info.examName} - ${formatTimestampToFullDate(info.examStartTime)}`
                                    }}</b
                                >
                            </v-row>
                            <v-row v-if="info.errorType" class="ma-0">
                                {{ deletionErrorTypeLabel(info.errorType) }}
                                <v-tooltip
                                    activator="parent"
                                    location="top left"
                                    :text="info.error"
                                />
                            </v-row>
                            <v-row class="mt-2 mb-2">
                                <v-col v-if="info.numberOfSessions">
                                    {{
                                        `SEB Server Sessions: ${info.numberOfSessions}`
                                    }}
                                </v-col>
                                <v-col v-if="info.spsGroups">
                                    <v-row class="mt-0 mb-0">{{
                                        $t(
                                            "scheduledDelete.report.spsGroupsTitle",
                                        )
                                    }}</v-row>
                                    <v-row
                                        v-for="(
                                            group, groupIndex
                                        ) in info.spsGroups"
                                        :key="groupIndex"
                                        class="mt-0 mb-0"
                                        >{{ getGroupInfo(group) }}</v-row
                                    >
                                </v-col>
                            </v-row>
                            <v-divider thickness="3" class="mt-2" />
                        </div>
                    </DetailBox>
                </v-row>

                <v-row
                    v-if="
                        report.examDeletions && report.examDeletions.length > 0
                    "
                >
                    <v-col>
                        <DetailBox :title="examsTitle">
                            <template #action>
                                <v-chip
                                    size="small"
                                    variant="tonal"
                                    color="blue"
                                >
                                    {{ report.examDeletions.length }}
                                </v-chip>
                            </template>

                            <div
                                v-for="(info, index) in report.examDeletions"
                                :key="index"
                                class="pa-3"
                            >
                                <v-row v-if="info.examName" class="ma-0">
                                    <b>
                                        {{
                                            ` ${info.examName} - ${formatTimestampToFullDate(info.examStartTime)}`
                                        }}</b
                                    >
                                </v-row>
                                <v-row class="mt-2 mb-2">
                                    <v-col v-if="info.numberOfSessions">
                                        {{
                                            `SEB Server Sessions: ${info.numberOfSessions}`
                                        }}
                                    </v-col>
                                    <v-col v-if="info.spsGroups">
                                        <v-row class="mt-0 mb-0">{{
                                            $t(
                                                "scheduledDelete.report.spsGroupsTitle",
                                            )
                                        }}</v-row>
                                        <v-row
                                            v-for="(
                                                group, groupIndex
                                            ) in info.spsGroups"
                                            :key="groupIndex"
                                            class="mt-0 mb-0"
                                            >{{ getGroupInfo(group) }}</v-row
                                        >
                                    </v-col>
                                </v-row>
                                <v-divider thickness="3" class="mt-2" />
                            </div>
                        </DetailBox>
                    </v-col>
                </v-row>
                <v-row
                    v-if="report.spsDeletions && report.spsDeletions.length > 0"
                >
                    <DetailBox :title="spsTitle">
                        <template #action>
                            <v-chip size="small" variant="tonal" color="blue">
                                {{ report.spsDeletions.length }}
                            </v-chip>
                        </template>

                        <div
                            v-for="(info, index) in report.spsDeletions"
                            :key="index"
                            class="pa-3"
                        >
                            <v-row v-if="info.spsExamName" class="ma-0">
                                <b>
                                    {{
                                        ` ${info.spsExamName} - ${formatTimestampToFullDate(info.examStartTime)}`
                                    }}</b
                                >
                            </v-row>
                            <v-row class="mt-2 mb-2">
                                <v-col v-if="info.numberOfSessions">
                                    {{
                                        `SEB Server Sessions: ${info.numberOfSessions}`
                                    }}
                                </v-col>
                                <v-col v-if="info.spsGroups">
                                    <v-row class="mt-0 mb-0">{{
                                        $t(
                                            "scheduledDelete.report.spsGroupsTitle",
                                        )
                                    }}</v-row>
                                    <v-row
                                        v-for="(
                                            group, groupIndex
                                        ) in info.spsGroups"
                                        :key="groupIndex"
                                        class="mt-0 mb-0"
                                        >{{ getGroupInfo(group) }}</v-row
                                    >
                                </v-col>
                            </v-row>
                            <v-divider thickness="3" class="mt-2" />
                        </div>
                    </DetailBox>
                </v-row>
            </LoadingFallbackComponent>
        </template>
    </BasicPage>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";
import { VChip, VCol, VDivider, VRow, VTooltip } from "vuetify/components";

import BasicPage from "@/components/layout/pages/BasicPage.vue";
import NotFoundPage from "@/components/layout/pages/NotFoundPage.vue";
import DetailBox from "@/components/widgets/DetailBox.vue";
import KeyValueList from "@/components/widgets/keyValueList/KeyValueList.vue";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import { isKnownEnumValue } from "@/models/codecs.ts";
import {
    SCHEDULED_DELETE_STATES,
    ScheduledDeleteStatusEnum,
    SPSGroupInfo,
} from "@/models/scheduledDeletion.ts";
import { useScheduledDeletionReport } from "@/pages/(app)/scheduled-deletion/composables/useScheduledDeletionReport";
import { deletionErrorTypeLabel } from "@/pages/(app)/scheduled-deletion/scheduledDeletionLabels.ts";
import { typedTo } from "@/router/typedTo";
import { formatTimestampToFullDate } from "@/utils/timeUtils";

definePage({
    meta: {
        titleKey: "titles.scheduledDeletionReport",
        pageTestId: "scheduledDeleteReport-page",
        requiredComponent: "SCHEDULED_DELETION_REPORT",
    },
});

const { t } = useI18n();
const route = useRoute();
const id = route.params.id;

const { report } = useScheduledDeletionReport(id);

// pending lists what will be deleted, a known later state what was; a state this GUI doesn't
// know claims neither
const deletionPhase = computed(() => {
    const state = report.scheduledDelete?.state;
    if (state === ScheduledDeleteStatusEnum.PENDING) {
        return "pending";
    }
    if (
        state !== undefined &&
        isKnownEnumValue(SCHEDULED_DELETE_STATES, state)
    ) {
        return "done";
    }
    return "unknown";
});

const EXAMS_TITLE_I18N_KEYS = {
    pending: "scheduledDelete.report.examsInfoTitle",
    done: "scheduledDelete.report.examsDeleted",
    unknown: "scheduledDelete.report.exams",
};

const SPS_TITLE_I18N_KEYS = {
    pending: "scheduledDelete.report.spsInfoTitle",
    done: "scheduledDelete.report.deletedSPSInfo",
    unknown: "scheduledDelete.report.spsInfo",
};

const examsTitle = computed(() =>
    t(EXAMS_TITLE_I18N_KEYS[deletionPhase.value]),
);
const spsTitle = computed(() => t(SPS_TITLE_I18N_KEYS[deletionPhase.value]));

const notFoundBackLink = {
    label: t("scheduledDelete.notFound.backToList"),
    to: typedTo({ name: "/(app)/scheduled-deletion/" }),
};

function getGroupInfo(group: SPSGroupInfo): string {
    return `${t("scheduledDelete.report.spsGroupsName")}: ${group.groupName} - ${t("scheduledDelete.report.spsGroupSessions")}: ${group.numberOfSessions}`;
}
</script>
