import { computed } from "vue";

import { SummarySectionData } from "@/components/widgets/wizardSummary/types.ts";
import { useClientConfigurationNames } from "@/composables/useClientConfigurationNames.ts";
import { useSupervisors } from "@/composables/useSupervisors.ts";
import { getSummaryClientGroups } from "@/pages/(app)/exam-template/create/components/stepSummary/helpers/getSummaryClientGroups.ts";
import { getSummaryIndicators } from "@/pages/(app)/exam-template/create/components/stepSummary/helpers/getSummaryIndicators.ts";
import { getSummaryNaming } from "@/pages/(app)/exam-template/create/components/stepSummary/helpers/getSummaryNaming.ts";
import { getSummarySupervisors } from "@/pages/(app)/exam-template/create/components/stepSummary/helpers/getSummarySupervisors.ts";
import { useCreateExamTemplateStore } from "@/pages/(app)/exam-template/create/composables/store/useCreateExamTemplateStore.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";

export const useSummary = () => {
    const examTemplate = useCreateExamTemplateStore().examTemplate;

    const {
        data: supervisors,
        isLoading: loadingSupervisors,
        error: supervisorsQueryError,
    } = useSupervisors();

    const {
        data: clientConfigurationNames,
        isLoading: loadingClientConfigurationNames,
        error: clientConfigurationNamesQueryError,
    } = useClientConfigurationNames();

    const loading = computed(
        () => loadingSupervisors.value || loadingClientConfigurationNames.value,
    );

    const errors = computed(() =>
        [
            toAppErrorOrUndefined(supervisorsQueryError.value),
            toAppErrorOrUndefined(clientConfigurationNamesQueryError.value),
        ].filter((error) => error !== undefined),
    );

    const summarySections = computed<SummarySectionData[]>(() => {
        if (loading.value || errors.value.length > 0) {
            return [];
        }

        return [
            getSummaryNaming(
                examTemplate,
                clientConfigurationNames.value ?? [],
            ),
            getSummarySupervisors(examTemplate, supervisors.value ?? []),
            getSummaryIndicators(examTemplate),
            getSummaryClientGroups(examTemplate),
        ];
    });

    return { summarySections, loading, errors };
};
