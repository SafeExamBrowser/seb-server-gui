import { computed } from "vue";

import { useConfigurationNodeQuery } from "@/composables/useConfigurationNodeQuery.ts";
import { useCreateTemporaryConfigTemplateMutation } from "@/pages/(app)/exam-template/api/useCreateTemporaryConfigTemplateMutation.ts";
import { useStepNamingStore } from "@/pages/(app)/exam-template/create/components/stepNaming/composables/store/useStepNamingStore.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";

export const useSEBSettings = () => {
    const stepNamingStore = useStepNamingStore();

    // the step mounts again when the user comes back to it, and then looks up the configuration
    // template it created on the first visit
    const existingTemplateId = stepNamingStore.configurationTemplate;

    const existingTemplateQuery = useConfigurationNodeQuery(
        computed(() =>
            existingTemplateId === undefined
                ? undefined
                : Number(existingTemplateId),
        ),
    );

    const createTemporaryConfigTemplateMutation =
        useCreateTemporaryConfigTemplateMutation();

    if (existingTemplateId === undefined) {
        createTemporaryConfigTemplateMutation.mutate();
    }

    const configurationTemplateId = computed(
        () =>
            (
                existingTemplateQuery.data.value ??
                createTemporaryConfigTemplateMutation.data.value
            )?.id,
    );

    const errors = computed(() =>
        [
            toAppErrorOrUndefined(existingTemplateQuery.error.value),
            toAppErrorOrUndefined(
                createTemporaryConfigTemplateMutation.error.value,
            ),
        ].filter((initError) => initError !== undefined),
    );

    // stays true until the configuration template id is known, so the settings panel never mounts
    // (and fetches) without it
    const loading = computed(
        () =>
            configurationTemplateId.value === undefined &&
            errors.value.length === 0,
    );

    return {
        configurationTemplateId,
        loading,
        errors,
    };
};
