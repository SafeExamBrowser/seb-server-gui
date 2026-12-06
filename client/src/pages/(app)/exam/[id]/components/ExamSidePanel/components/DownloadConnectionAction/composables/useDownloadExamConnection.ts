import { computed, ref } from "vue";

import i18n from "@/i18n";
import type { Exam } from "@/models/exam.ts";
import { useActiveConnectionConfigurationsQuery } from "@/pages/(app)/exam/api/useActiveConnectionConfigurationsQuery.ts";
import { useDownloadConnectionConfigurationMutation } from "@/pages/(app)/exam/api/useDownloadConnectionConfigurationMutation.ts";
import { notify } from "@/services/notifications/notify.ts";
import { downloadBlob } from "@/utils/downloadUtils.ts";
import * as timeUtils from "@/utils/timeUtils.ts";

export const useDownloadExamConnection = ({
    exam,
    enabled,
}: {
    exam: () => Exam | undefined;
    enabled: () => boolean;
}) => {
    const dialogOpen = ref(false);

    const { data: activeConfigurations } =
        useActiveConnectionConfigurationsQuery(computed(enabled));

    const connectionConfigurations = computed(
        () => activeConfigurations.value ?? [],
    );

    const available = computed(() => connectionConfigurations.value.length > 0);

    const { mutateAsync: downloadConfiguration, isPending: loading } =
        useDownloadConnectionConfigurationMutation();

    const download = async (connectionId: number) => {
        const currentExam = exam();

        if (currentExam === undefined) {
            return;
        }

        try {
            const blob = await downloadConfiguration({
                connectionConfigurationId: connectionId,
                examId: currentExam.id,
            });
            const name = (currentExam.quizName ?? "").replaceAll(" ", "_");
            downloadBlob(
                blob,
                `${name}_${timeUtils.getCurrentDateString()}.seb`,
            );
        } catch (error) {
            notify.serverError(error, {
                titleOverride: i18n.global.t(
                    "examDetail.sidePanel.errors.downloadExamConnectionFailed",
                ),
            });
        }
    };

    const start = () => {
        const configurations = connectionConfigurations.value;

        if (configurations.length === 1) {
            void download(configurations[0].id);
            return;
        }

        dialogOpen.value = true;
    };

    return {
        dialogOpen,
        connectionConfigurations,
        available,
        loading,
        start,
        download,
    };
};
