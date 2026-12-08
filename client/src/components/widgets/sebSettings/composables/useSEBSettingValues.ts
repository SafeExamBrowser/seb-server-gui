import { computed, ref } from "vue";
import { z } from "zod";

import { useAddSEBSettingsTableRowMutation } from "@/components/widgets/sebSettings/api/useAddSEBSettingsTableRowMutation.ts";
import { useDeleteSEBSettingsTableRowMutation } from "@/components/widgets/sebSettings/api/useDeleteSEBSettingsTableRowMutation.ts";
import { useSaveSEBSettingValueMutation } from "@/components/widgets/sebSettings/api/useSaveSEBSettingValueMutation.ts";
import { useSEBSettingsViewQuery } from "@/components/widgets/sebSettings/api/useSEBSettingsViewQuery.ts";
import { readSettingValue } from "@/components/widgets/sebSettings/helpers/readSettingValue.ts";
import {
    SEBSettingsContext,
    SEBSettingsSingeValueModel,
    SEBSettingsTableModel,
} from "@/components/widgets/sebSettings/types.ts";
import {
    SEB_SETTINGS_VIEW_TYPE,
    type SEBSettingAttribute,
    sebSettingBooleanCodec,
    sebSettingListCodec,
    sebSettingNumberCodec,
    type SEBSettingsViewType,
    type SEBSettingValue,
} from "@/models/sebSettings.ts";
import { toAppError } from "@/services/errors/toAppError.ts";
import { notify } from "@/services/notifications/notify.ts";
import { translate } from "@/utils/generalUtils.ts";

// This is used for inter tab communication of Security tab and Registry tab.
// The Security tab ignoreSEBService set this value on change and the Registry
// tab uses it to enable/disable its inputs like it is defined in the spec.
export const ignoreSEBService = ref<boolean>(false);

export const useSEBSettingValues = (
    context: SEBSettingsContext,
    viewType: SEBSettingsViewType,
) => {
    const { data, error, isFetchedAfterMount } = useSEBSettingsViewQuery(
        context,
        viewType,
    );
    const { mutateAsync: saveValue } = useSaveSEBSettingValueMutation();
    const { mutateAsync: addRow } = useAddSEBSettingsTableRowMutation();
    const { mutateAsync: deleteRow } = useDeleteSEBSettingsTableRowMutation();

    // The inputs take their value when they mount, so they wait for the view read after the mount
    // instead of showing a cached one.
    const sebSettingsView = computed(() =>
        isFetchedAfterMount.value ? data.value : undefined,
    );

    const singleValues = computed(() => {
        if (!sebSettingsView.value) {
            return undefined;
        }

        const values = new Map(sebSettingsView.value.singleValues);

        // NOTE: Special case for proxies in Network view, they came as single row tables but are
        //       in fact just single values. So we merge it in case of NETWORK into the singe values map
        if (viewType === SEB_SETTINGS_VIEW_TYPE.NETWORK) {
            sebSettingsView.value.tableValues
                .get("proxies")?.[0]
                ?.rowValues.forEach((value, name) => {
                    values.set(name, value);
                });
        }

        return createSingleValueModel(values, sebSettingsView.value.attributes);
    });

    const tableValues = computed(() => {
        if (!sebSettingsView.value) {
            return undefined;
        }

        const model: SEBSettingsTableModel = {
            tableValues: sebSettingsView.value.tableValues,

            addTableRow,
            deleteTableRow,
            saveTableRow,
        };
        return model;
    });

    const loadingSebSettingsView = computed(() => !isFetchedAfterMount.value);

    // a failed read again keeps showing the view the inputs took their values from
    const errorSebSettingsView = computed(() =>
        sebSettingsView.value || !error.value ? [] : [toAppError(error.value)],
    );

    function createSingleValueModel(
        values: Map<string, SEBSettingValue>,
        attributes: Map<string, SEBSettingAttribute>,
    ) {
        const getValue = (name: string) => values.get(name)?.value;

        const save = (name: string, value?: string) => {
            const setting = values.get(name);
            if (!setting) {
                return;
            }
            saveSettingValue({ id: setting.id, value });
        };

        const model: SEBSettingsSingeValueModel = {
            singleValues: values,
            attributes,

            getStringValue: (name) => getValue(name) ?? "",
            // a checkbox can't show that it couldn't read its value; it shows unchecked
            getBooleanValue: (name) =>
                readSettingValue(
                    sebSettingBooleanCodec,
                    name,
                    getValue(name),
                ) ?? false,
            getNumberValue: (name) =>
                readSettingValue(sebSettingNumberCodec, name, getValue(name)),
            getListValue: (name) =>
                z.decode(sebSettingListCodec, getValue(name)),
            saveSingleValue: save,
            saveBooleanValue: (name, value) =>
                save(name, z.encode(sebSettingBooleanCodec, value)),
            saveNumberValue: (name, value) =>
                save(name, z.encode(sebSettingNumberCodec, value)),
            saveListValue: (name, value) =>
                save(name, z.encode(sebSettingListCodec, value)),
            getAttributes: (name, labelI18nKeys) =>
                (attributes.get(name)?.resources ?? []).map((item) => {
                    const labelI18nKey = labelI18nKeys?.[item];
                    return {
                        title:
                            labelI18nKey === undefined
                                ? item
                                : translate(labelI18nKey),
                        value: item,
                    };
                }),
        };
        return model;
    }

    async function saveSettingValue(value: SEBSettingValue) {
        try {
            await saveValue({ container: context, value });
        } catch (err) {
            notify.serverError(err);
        }
    }

    async function saveTableRow(values: SEBSettingValue[]) {
        await Promise.all(values.map(saveSettingValue));
    }

    async function addTableRow(name: string) {
        try {
            return await addRow({ container: context, name });
        } catch (err) {
            notify.serverError(err);
            return undefined;
        }
    }

    async function deleteTableRow(name: string, index: number) {
        try {
            await deleteRow({ container: context, name, listIndex: index });
        } catch (err) {
            notify.serverError(err);
        }
    }

    return {
        singleValues,
        tableValues,
        loadingSebSettingsView,
        errorSebSettingsView,
    };
};
