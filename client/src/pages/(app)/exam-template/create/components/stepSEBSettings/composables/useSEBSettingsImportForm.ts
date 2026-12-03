import { computed, Ref } from "vue";

import { FormField } from "@/components/widgets/formBuilder/types.ts";
import i18n from "@/i18n";
import { useImportSEBSettingsMutation } from "@/pages/(app)/exam-template/api/useImportSEBSettingsMutation.ts";
import { SEB_SETTINGS_IMPORT_FIELD } from "@/pages/(app)/exam-template/create/components/stepSEBSettings/sebSettingsImportFormConfig.ts";
import {
    SEBSettingsImportItemTransient,
    toCSEBSettingsImportItem,
} from "@/pages/(app)/exam-template/create/components/stepSEBSettings/types";
import { markErrorHandled } from "@/services/errors/handledErrors.ts";

export const useSEBSettingsImportForm = (
    configurationTemplateId: number,
    {
        onSuccess,
    }: {
        onSuccess: () => void;
    },
) => {
    const { mutateAsync: importSEBSettings } = useImportSEBSettingsMutation();

    const getEmptyItem = (): SEBSettingsImportItemTransient => ({
        file: undefined,
        password: "",
        quitPassword: "",
    });

    const getFormFields = (
        item: Ref<SEBSettingsImportItemTransient>,
    ): FormField[] => {
        const file = computed<File | undefined>({
            get: () => item.value.file,
            set: (value) => {
                item.value = { ...item.value, file: value };
            },
        });

        const password = computed<string | undefined>({
            get: () => item.value.password,
            set: (value) => {
                item.value = { ...item.value, password: value ?? "" };
            },
        });

        const quitPassword = computed<string | undefined>({
            get: () => item.value.quitPassword,
            set: (value) => {
                item.value = { ...item.value, quitPassword: value ?? "" };
            },
        });

        return [
            {
                type: "file" as const,
                name: SEB_SETTINGS_IMPORT_FIELD.file,
                model: file,
                label: i18n.global.t(
                    "sebSettings.importDialog.fields.file.label",
                ),
                hint: i18n.global.t(
                    "sebSettings.importDialog.fields.file.hint",
                ),
                acceptExtensions: [".seb"],
                icon: "mdi-file-upload-outline",
                required: true,
            },
            {
                type: "password" as const,
                name: SEB_SETTINGS_IMPORT_FIELD.password,
                model: password,
                label: i18n.global.t(
                    "sebSettings.importDialog.fields.password.label",
                ),
            },
            {
                type: "password" as const,
                name: SEB_SETTINGS_IMPORT_FIELD.quitPassword,
                model: quitPassword,
                label: i18n.global.t(
                    "sebSettings.importDialog.fields.quitPassword.label",
                ),
            },
        ];
    };

    const handleImportSEBSettings = async (
        itemTransient: SEBSettingsImportItemTransient,
    ): Promise<void> => {
        const item = toCSEBSettingsImportItem(itemTransient);

        try {
            await importSEBSettings({
                configurationNodeId: configurationTemplateId,
                file: item.file,
                password: item.password,
                quitPassword: item.quitPassword,
            });
        } catch (error) {
            // the dialog shows the generic message instead of the backend's
            markErrorHandled(error);
            throw new Error(
                i18n.global.t("sebSettings.importDialog.errors.generic"),
                { cause: error },
            );
        }

        onSuccess();
    };

    return {
        getEmptyItem,
        getFormFields,
        handleImportSEBSettings,
    };
};
