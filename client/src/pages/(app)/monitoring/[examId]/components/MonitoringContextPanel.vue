<template>
    <div class="d-flex flex-column h-100">
        <div class="flex-grow-1 overflow-y-auto pa-5 d-flex flex-column ga-4">
            <div
                class="d-flex align-center ga-2 text-success text-body-small font-weight-bold text-uppercase"
            >
                <v-avatar
                    color="success"
                    size="8"
                    :style="{
                        opacity: blinkOn ? 1 : 0.2,
                        transition: 'opacity 0.7s ease-in-out',
                    }"
                />
                {{
                    $t("monitoringOverview.infos.live", {
                        seconds: refreshSeconds,
                    })
                }}
            </div>

            <div class="d-flex flex-column ga-1">
                <span
                    class="text-body-small font-weight-bold text-uppercase text-medium-emphasis"
                >
                    {{ $t("monitoringOverview.infos.status") }}
                </span>
                <span
                    class="d-inline-flex align-center ga-2 text-body-large font-weight-bold"
                    :style="{ color: statusColor }"
                >
                    <v-avatar :color="statusColor" size="9" />
                    {{ statusLabel }}
                </span>
            </div>

            <v-divider />

            <div class="d-flex ga-4">
                <div class="flex-grow-1 d-flex flex-column ga-1">
                    <span
                        class="text-body-small font-weight-bold text-uppercase text-medium-emphasis"
                    >
                        {{ $t("monitoringOverview.infos.start") }}
                    </span>
                    <span class="text-body-large font-weight-bold">
                        {{ startDate }}
                    </span>
                </div>
                <div class="flex-grow-1 d-flex flex-column ga-1">
                    <span
                        class="text-body-small font-weight-bold text-uppercase text-medium-emphasis"
                    >
                        {{ $t("monitoringOverview.infos.end") }}
                    </span>
                    <span class="text-body-large font-weight-bold">
                        {{ endDate }}
                    </span>
                </div>
            </div>

            <v-divider />

            <div class="d-flex flex-column ga-2">
                <span
                    class="text-body-small font-weight-bold text-uppercase text-medium-emphasis"
                >
                    {{ $t("monitoringOverview.infos.security") }}
                </span>
                <MonitoringOverviewASK :exam-id="exam.id" />
            </div>
        </div>

        <div class="flex-shrink-0">
            <v-divider />
            <div class="px-5 py-4 d-flex flex-column ga-2">
                <template v-if="isScreenProctoringAvailable">
                    <v-btn
                        block
                        color="primary"
                        variant="outlined"
                        height="44"
                        :to="spSearchRoute"
                        data-test-id="monitoring-spSearch-action"
                    >
                        {{ $t("monitoringOverview.actions.proctoringSearch") }}
                    </v-btn>
                    <v-btn
                        block
                        color="primary"
                        variant="outlined"
                        height="44"
                        :to="spApplicationsRoute"
                        data-test-id="monitoring-spApplications-action"
                    >
                        {{
                            $t(
                                "monitoringOverview.actions.proctoringApplications",
                            )
                        }}
                    </v-btn>
                </template>
                <template v-if="quitAllVisible">
                    <v-btn
                        block
                        color="error"
                        variant="flat"
                        height="44"
                        prepend-icon="mdi-power"
                        @click="openQuitAllDialog()"
                    >
                        {{ $t("monitoringOverview.quitAll.button") }}
                    </v-btn>
                    <v-dialog
                        v-model="quitAllDialog"
                        max-width="800"
                        :aria-labelledby="quitAllDialogTitleId"
                    >
                        <QuitAllDialog
                            :title-id="quitAllDialogTitleId"
                            @close-quit-all-dialog="handleCloseQuitAllDialog"
                        />
                    </v-dialog>
                </template>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, useId } from "vue";
import { VAvatar, VBtn, VDialog, VDivider } from "vuetify/components";

import { type Exam, EXAM_STATUS_VALUES } from "@/models/exam.ts";
import { ExamStatusEnum } from "@/models/seb-server/examFiltersEnum.ts";
import { useQuitAllSebClientsMutation } from "@/pages/(app)/monitoring/[examId]/api/useQuitAllSebClientsMutation.ts";
import { typedTo } from "@/router/typedTo.ts";
import { GUIAction, useAbilities } from "@/services/ability.ts";
import { notify } from "@/services/notifications/notify.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";
import * as generalUtils from "@/utils/generalUtils.ts";
import * as timeUtils from "@/utils/timeUtils.ts";

import QuitAllDialog from "./dialogs/QuitAllDialog.vue";
import MonitoringOverviewASK from "./MonitoringOverviewASK.vue";

const props = withDefaults(
    defineProps<{ exam: Exam; refreshSeconds?: number }>(),
    { refreshSeconds: 5 },
);

const ability = useAbilities();
const quitAllVisible = computed(() =>
    ability.canDo(GUIAction.QUIT_ALL_CLIENTS),
);

const spSearchRoute = typedTo({ name: "/(app)/sp-search/" });
const spApplicationsRoute = typedTo({ name: "/(app)/applications-search/" });

const isScreenProctoringAvailable = computed(
    () => props.exam.additionalAttributes?.enableScreenProctoring === "true",
);

const statusLabel = computed(() =>
    enumValueLabel(
        EXAM_STATUS_VALUES,
        props.exam.status,
        generalUtils.translate,
    ),
);

const statusColor = computed(() =>
    generalUtils.getExamStatusFilterColor(
        generalUtils.findEnumValue(ExamStatusEnum, props.exam.status),
    ),
);

const startDate = computed(() =>
    timeUtils.formatDateToReadableDateTime(props.exam.quizStartTime),
);

const endDate = computed(() =>
    props.exam.quizEndTime
        ? timeUtils.formatDateToReadableDateTime(props.exam.quizEndTime)
        : "-",
);

const blinkOn = ref(true);
const blinkInterval = setInterval(() => {
    blinkOn.value = !blinkOn.value;
}, 700);

onUnmounted(() => {
    clearInterval(blinkInterval);
});

const quitAllDialog = ref(false);
const quitAllDialogTitleId = useId();

function openQuitAllDialog() {
    quitAllDialog.value = true;
}

const { mutateAsync: quitAllSebClients } = useQuitAllSebClientsMutation();

async function handleCloseQuitAllDialog(apply: string) {
    if (apply !== "YES" && apply !== "NO") {
        return;
    }

    quitAllDialog.value = false;
    if (apply === "NO") {
        return;
    }

    try {
        await quitAllSebClients(props.exam.id);
    } catch (error) {
        notify.serverError(error, {
            contextLabel: generalUtils.translate(
                "monitoringOverview.quitAll.title",
            ),
        });
    }
}
</script>
