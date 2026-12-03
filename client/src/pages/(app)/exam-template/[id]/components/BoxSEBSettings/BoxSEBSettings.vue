<template>
    <LoadingFallbackComponent :loading="loading">
        <DetailBox :title="$t('examTemplateDetail.boxes.sebSettings.title')">
            <template v-if="configTemplateId !== undefined" #action>
                <FormDialog
                    icon-activator="mdi-plus-circle-outline"
                    color-activator="primary"
                    :label-activator="
                        $t('examTemplateDetail.boxes.sebSettings.import')
                    "
                    :title="$t('examTemplateDetail.boxes.sebSettings.import')"
                    :label-cancel="$t('general.cancelButton')"
                    :label-submit="
                        $t('sebSettings.importDialog.confirmButtonTitle')
                    "
                    form-id="form-certificate-upload"
                    :get-form-fields="getFormFields"
                    :get-item="getEmptyItem"
                    :on-submit="handleImportSEBSettings"
                    data-test-id="exam-template-seb-settings-import"
                />
                <BoxActionButton
                    icon="mdi-download"
                    :label="$t('examTemplateDetail.boxes.sebSettings.export')"
                    @click="handleButtonDownloadClick"
                />

                <BoxActionButton
                    icon="mdi-pencil"
                    :label="$t('examTemplateDetail.boxes.sebSettings.edit')"
                    @click="editSEBSettings"
                />

                <SebSettingsDialog
                    v-if="seb_settings_context"
                    v-model="sebSettingsDialog"
                    :context="seb_settings_context"
                    :active-s-e-b-client-connection="0"
                    :notify-published="sebSettingsSaved"
                    dialog-title="examDetail.main.sebSettings"
                ></SebSettingsDialog>
            </template>
            <p v-if="configTemplateId === undefined">
                NO CONFIG TEMPLATE APPLIED
            </p>
            <KeyValueList v-if="configTemplate" :items="info" class="pt-4" />
        </DetailBox>
    </LoadingFallbackComponent>
</template>

<script setup lang="ts">
import { computed, ComputedRef, ref } from "vue";
import { useI18n } from "vue-i18n";

import BoxActionButton from "@/components/widgets/BoxActionButton.vue";
import DetailBox from "@/components/widgets/DetailBox.vue";
import FormDialog from "@/components/widgets/formDialog/FormDialog.vue";
import KeyValueList from "@/components/widgets/keyValueList/KeyValueList.vue";
import { KeyValueItem } from "@/components/widgets/keyValueList/types.ts";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import SebSettingsDialog from "@/components/widgets/sebSettings/SebSettingsDialog.vue";
import { SEBSettingsContext } from "@/components/widgets/sebSettings/types.ts";
import { useConfigurationNodeQuery } from "@/composables/useConfigurationNodeQuery.ts";
import { useExportSEBSettingsMutation } from "@/pages/(app)/exam-template/api/useExportSEBSettingsMutation.ts";
import { useSEBSettingsImportForm } from "@/pages/(app)/exam-template/create/components/stepSEBSettings/composables/useSEBSettingsImportForm";
import { notify } from "@/services/notifications/notify.ts";
import { downloadBlob } from "@/utils/downloadUtils.ts";
import { formatIsoToReadableDateTime } from "@/utils/timeUtils.ts";

const { t } = useI18n();

const { examTemplateName, configTemplateId } = defineProps<{
    examTemplateName: string;
    configTemplateId: number;
}>();

const {
    data: configTemplate,
    isLoading: loading,
    refetch: refetchConfigTemplate,
} = useConfigurationNodeQuery(computed(() => configTemplateId));

// ---- Init SEB Settings

const sebSettingsDialog = ref<boolean>(false);
const seb_settings_context: ComputedRef<SEBSettingsContext> = computed(() => {
    if (!configTemplate.value) {
        return {
            isExam: false,
            containerId: "",
            readonly: false,
            ignoreSEBService: ref<boolean>(false),
        };
    }

    return {
        isExam: false,
        containerId: String(configTemplate.value.id),
        readonly: false,
        ignoreSEBService: ref<boolean>(false),
    };
});

const info = computed<KeyValueItem[]>(() => {
    if (configTemplate.value) {
        const value =
            configTemplate.value.lastUpdateUserName +
            " - " +
            formatIsoToReadableDateTime(
                configTemplate.value.lastUpdateTime?.toISOString(),
            );
        return [
            {
                key: "lastModified",
                type: "basic",
                label: t("examTemplateDetail.boxes.sebSettings.modifiedby"),
                value: { type: "string", value: value },
            },
        ];
    } else {
        return [];
    }
});

// ---- Edit SEB Settings

function editSEBSettings() {
    sebSettingsDialog.value = true;
}

async function sebSettingsSaved() {
    await refetchConfigTemplate();
}

// ---- Download SEB Settings

const { mutateAsync: exportSEBSettings } = useExportSEBSettingsMutation();

const handleButtonDownloadClick = async () => {
    try {
        const settings = await exportSEBSettings(configTemplateId);
        downloadBlob(settings, `SEBSettings_${examTemplateName}.seb`);
    } catch (error) {
        notify.serverError(error);
    }
};

// ---- Import SEB Settings

const importDialog = ref<boolean>(false);
async function onConfigImported() {
    importDialog.value = false;
}

const { getEmptyItem, getFormFields, handleImportSEBSettings } =
    useSEBSettingsImportForm(configTemplateId, {
        onSuccess: onConfigImported,
    });
</script>
