<template>
    <LoadingFallbackComponent
        :loading="loadingSebSettingsView"
        :errors="errorSebSettingsView"
    >
        <v-col v-if="singleValues" class="text-body-large">
            <SettingsTitle
                label="sebSettings.proctoring.screenProctoring.title"
                :tooltip="false"
            />
            <v-row>
                <CheckboxSetting
                    v-model="singleValues"
                    name="enableScreenProctoring"
                    label="sebSettings.proctoring.screenProctoring.enableScreenProctoring"
                    :tooltip="true"
                    :disabled="context.readonly"
                />
            </v-row>
            <v-row
                v-if="singleValues.attributes.has('showProctoringDisclaimer')"
            >
                <CheckboxSetting
                    v-model="singleValues"
                    name="showProctoringDisclaimer"
                    label="sebSettings.proctoring.screenProctoring.showProctoringDisclaimer"
                    :tooltip="true"
                    :disabled="context.readonly"
                />
            </v-row>
            <v-row>
                <NumberSetting
                    v-model="singleValues"
                    name="screenProctoringScreenshotMinInterval"
                    label="sebSettings.proctoring.screenProctoring.screenProctoringScreenshotMinInterval"
                    :show-label="true"
                    :tooltip="true"
                    :disabled="context.readonly"
                    :min="500"
                />
            </v-row>
            <v-row>
                <NumberSetting
                    v-model="singleValues"
                    name="screenProctoringScreenshotMaxInterval"
                    label="sebSettings.proctoring.screenProctoring.screenProctoringScreenshotMaxInterval"
                    :show-label="true"
                    :tooltip="true"
                    :disabled="context.readonly"
                    :min="500"
                />
            </v-row>
            <v-row>
                <SelectionSetting
                    v-model="singleValues"
                    name="screenProctoringImageFormat"
                    label="sebSettings.proctoring.screenProctoring.screenProctoringImageFormat"
                    :tooltip="false"
                    :option-label-i18n-keys="
                        SCREEN_PROCTORING_IMAGE_FORMAT_I18N_KEYS
                    "
                    :disabled="context.readonly"
                />
            </v-row>
            <v-row>
                <SelectionSetting
                    v-model="singleValues"
                    name="screenProctoringImageQuantization"
                    label="sebSettings.proctoring.screenProctoring.screenProctoringImageQuantization"
                    :tooltip="true"
                    :option-label-i18n-keys="
                        SCREEN_PROCTORING_IMAGE_QUANTIZATION_I18N_KEYS
                    "
                    :disabled="context.readonly"
                />
            </v-row>
            <v-row>
                <SelectionSetting
                    v-model="singleValues"
                    name="screenProctoringImageDownscale"
                    label="sebSettings.proctoring.screenProctoring.screenProctoringImageDownscale"
                    :tooltip="true"
                    :disabled="context.readonly"
                />
            </v-row>
            <v-row>
                <NumberSetting
                    v-model="singleValues"
                    name="screenProctoringCacheSize"
                    label="sebSettings.proctoring.screenProctoring.screenProctoringCacheSize"
                    :show-label="true"
                    :tooltip="true"
                    :disabled="context.readonly"
                />
            </v-row>
            <v-row>
                <CheckboxSetting
                    v-model="singleValues"
                    name="screenProctoringIndicateHealthAndCaching"
                    label="sebSettings.proctoring.screenProctoring.screenProctoringIndicateHealthAndCaching"
                    :tooltip="true"
                    :disabled="context.readonly"
                />
            </v-row>
            <v-row>
                <CheckboxSetting
                    v-model="singleValues"
                    name="screenProctoringMetadataURLEnabled"
                    label="sebSettings.proctoring.screenProctoring.screenProctoringMetadataURLEnabled"
                    :tooltip="true"
                    :disabled="context.readonly"
                />
            </v-row>
            <v-row>
                <CheckboxSetting
                    v-model="singleValues"
                    name="screenProctoringMetadataWindowTitleEnabled"
                    label="sebSettings.proctoring.screenProctoring.screenProctoringMetadataWindowTitleEnabled"
                    :tooltip="true"
                    :disabled="context.readonly"
                />
            </v-row>
            <v-row>
                <CheckboxSetting
                    v-model="singleValues"
                    name="screenProctoringMetadataActiveAppEnabled"
                    label="sebSettings.proctoring.screenProctoring.screenProctoringMetadataActiveAppEnabled"
                    :tooltip="true"
                    :disabled="context.readonly"
                />
            </v-row>
        </v-col>
    </LoadingFallbackComponent>
</template>

<script setup lang="ts">
import { VCol, VRow } from "vuetify/components";

import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import {
    SCREEN_PROCTORING_IMAGE_FORMAT_I18N_KEYS,
    SCREEN_PROCTORING_IMAGE_QUANTIZATION_I18N_KEYS,
} from "@/components/widgets/sebSettings/selectionOptionI18nKeys.ts";
import { SEB_SETTINGS_VIEW_TYPE } from "@/models/sebSettings.ts";

import CheckboxSetting from "./components/inputFields/CheckboxSetting.vue";
import NumberSetting from "./components/inputFields/NumberSetting.vue";
import SelectionSetting from "./components/inputFields/SelectionSetting.vue";
import SettingsTitle from "./components/SettingsTitle.vue";
import { useSEBSettingValues } from "./composables/useSEBSettingValues.ts";
import { SEBSettingsContext } from "./types.ts";

const props = defineProps<{
    context: SEBSettingsContext;
}>();

const { singleValues, loadingSebSettingsView, errorSebSettingsView } =
    useSEBSettingValues(props.context, SEB_SETTINGS_VIEW_TYPE.PROCTORING);
</script>
