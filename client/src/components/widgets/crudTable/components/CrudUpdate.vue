<template>
    <FormDialog
        icon-activator="mdi-pencil"
        color-activator="medium-emphasis"
        size-activator="small"
        :disabled="props.disabled"
        :label-activator="props.label"
        :label-cancel="$t('general.cancelButton')"
        :label-submit="$t('general.saveButton')"
        :form-id="props.formId"
        :data-test-id="props.dataTestId"
        :get-form-fields="getFormFields"
        :get-item="props.getItem"
        :on-submit="props.updateItem"
    />
</template>

<script setup lang="ts" generic="TItem, TTransient">
import { CrudTableConfig } from "@/components/widgets/crudTable/types";
import FormDialog from "@/components/widgets/formDialog/FormDialog.vue";

const props = defineProps<{
    label: string;
    formId: string;
    dataTestId: string;
    disabled?: boolean;
    getFormFields: CrudTableConfig<TItem, TTransient>["getFormFields"];
    getItem: () => TTransient;
    updateItem: CrudTableConfig<
        TItem,
        TTransient
    >["updateConfig"]["updateItem"];
}>();
</script>
