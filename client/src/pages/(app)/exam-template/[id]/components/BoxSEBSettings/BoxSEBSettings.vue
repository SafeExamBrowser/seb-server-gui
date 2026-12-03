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
import { useDownloadSEBSettings } from "@/pages/(app)/exam-template/[id]/components/BoxSEBSettings/api/useDownloadSEBSettings";
import { useConfigurationTemplate } from "@/pages/(app)/exam-template/[id]/composables/api/useConfigurationTemplate.ts";
import { useSEBSettingsImportForm } from "@/pages/(app)/exam-template/create/components/stepSEBSettings/composables/useSEBSettingsImportForm";
import { getConfigurationTemplate } from "@/services/seb-server/configurationNodeService";
import { formatIsoToReadableDateTime } from "@/utils/timeUtils.ts";

const { t } = useI18n();

const { examTemplateName, configTemplateId } = defineProps<{
    examTemplateName: string;
    configTemplateId: number;
}>();

const { data: configTemplate, loading } =
    useConfigurationTemplate(configTemplateId);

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
        containerId: configTemplate.value.id,
        readonly: false,
        ignoreSEBService: ref<boolean>(false),
    };
});

const info = computed<KeyValueItem[]>(() => {
    if (configTemplate.value) {
        const value =
            configTemplate.value.lastUpdateUserName +
            " - " +
            formatIsoToReadableDateTime(configTemplate.value.lastUpdateTime);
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
    configTemplate.value = await getConfigurationTemplate(
        String(configTemplateId),
    );
}

// ---- Download SEB Settings

const { downloadSEBLogs } = useDownloadSEBSettings();

const handleButtonDownloadClick = () => {
    downloadSEBLogs(configTemplateId, examTemplateName);
};

// ---- Import SEB Settings

const importDialog = ref<boolean>(false);
async function onConfigImported() {
    importDialog.value = false;
}

const { getEmptyItem, getFormFields, handleImportSEBSettings } =
    useSEBSettingsImportForm(String(configTemplateId), {
        onSuccess: onConfigImported,
    });
</script>
