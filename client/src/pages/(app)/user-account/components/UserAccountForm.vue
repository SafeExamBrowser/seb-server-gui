<template>
    <BasicPage
        :title="title"
        :bread-crumb="breadCrumb"
        :data-testid="`${dataTestPrefix}-page`"
    >
        <template v-if="showSettingsNavigation" #SubNav>
            <SettingsNavigation />
        </template>

        <template #PanelMain>
            <HintText
                :text-identifier="`userAccount.hints.${mode}`"
                class="px-6 py-2"
                :data-testid="`${dataTestPrefix}-info-text`"
            />

            <v-alert
                v-if="unknownRoles.length > 0"
                type="warning"
                variant="tonal"
                density="compact"
                class="mx-6 mt-2"
                :data-testid="`${dataTestPrefix}-unknown-roles`"
                :text="
                    $t('userAccount.unknownRoles', {
                        roles: unknownRoles.join(', '),
                    })
                "
            />

            <v-row class="px-6 mt-2" no-gutters>
                <v-col cols="6" class="pe-3">
                    <LoadingFallbackComponent
                        :loading="loading"
                        :errors="errors"
                    >
                        <FormBuilder
                            ref="leftFormRef"
                            :fields="displayedLeftFormFields"
                            :data-testid="`${dataTestPrefix}-form`"
                        />

                        <v-text-field
                            v-if="mode !== 'create' && !changePasswordHidden"
                            :label="
                                $t(
                                    'userAccount.fields.passwordPlaceholder.label',
                                )
                            "
                            append-inner-icon="mdi-pencil"
                            class="cursor-pointer mt-2"
                            density="compact"
                            model-value="••••••••••••"
                            readonly
                            variant="outlined"
                            :data-testid="`${dataTestPrefix}-password-opener`"
                            @click="changePasswordDialogOpen = true"
                        />
                    </LoadingFallbackComponent>
                </v-col>

                <v-col class="d-flex flex-column align-center ps-3" cols="6">
                    <UserAccountPreviewCard
                        :name="name"
                        :surname="surname"
                        :selected-user-role-description="roleDescription"
                        :data-testid="`${dataTestPrefix}-preview-card`"
                    />
                    <div class="w-100 pt-4">
                        <LoadingFallbackComponent
                            :loading="loading"
                            :errors="[]"
                        >
                            <FormBuilder
                                ref="rightFormRef"
                                :fields="displayedRightFormFields"
                                :data-testid="`${dataTestPrefix}-role-form`"
                            />
                        </LoadingFallbackComponent>
                    </div>
                </v-col>
            </v-row>

            <div
                v-if="mode !== 'create' && initialUser?.creationDate"
                class="px-6 text-body-medium text-grey-darken-1"
                :data-testid="`${dataTestPrefix}-createdAt`"
            >
                {{ $t("userAccount.hints.createdAt")
                }}{{ formatDate(initialUser.creationDate) }}
            </div>

            <div
                v-if="!fieldsDisabled"
                class="d-flex justify-end ga-2 px-6 pb-4"
            >
                <CancelButton
                    :data-testid="`${dataTestPrefix}-cancel-button`"
                    text="general.cancelButton"
                    @click="emit('cancel')"
                />
                <ConfirmButton
                    :data-testid="`${dataTestPrefix}-save-button`"
                    text="general.saveButton"
                    :disabled="mode !== 'create' && !isDirty"
                    @click="submit"
                />
            </div>

            <ChangePasswordDialog
                v-if="
                    mode !== 'create' &&
                    initialUser?.username &&
                    !changePasswordHidden
                "
                ref="changePasswordDialogRef"
                v-model="changePasswordDialogOpen"
                :username="initialUser.username"
                :loading="changePasswordLoading"
                @submit="emitChangePassword"
            />
        </template>
    </BasicPage>
</template>

<script setup lang="ts">
import moment from "moment-timezone";
import { computed, onMounted, ref, watch } from "vue";
import { VAlert, VCol, VRow, VTextField } from "vuetify/components";

import BasicPage from "@/components/layout/pages/BasicPage.vue";
import UserAccountPreviewCard from "@/components/layout/pages/widgets/UserAccountPreviewCard.vue";
import type { BreadCrumbItem } from "@/components/widgets/breadCrumb/types";
import CancelButton from "@/components/widgets/CancelButton.vue";
import ConfirmButton from "@/components/widgets/ConfirmButton.vue";
import FormBuilder from "@/components/widgets/formBuilder/FormBuilder.vue";
import HintText from "@/components/widgets/HintText.vue";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import SettingsNavigation from "@/components/widgets/navigation/SettingsNavigation.vue";
import { useDirtyTracking } from "@/composables/useDirtyTracking.ts";
import i18n from "@/i18n";
import { isKnownEnumValue } from "@/models/codecs.ts";
import {
    knownUserRoles,
    USER_ROLES,
    type UserAccount,
    type UserAccountCreateRequest,
    type UserRole,
} from "@/models/userAccount.ts";
import {
    type UserAccountFormMode,
    useUserAccountFormFields,
} from "@/pages/(app)/user-account/composables/useUserAccountFormFields.ts";
import {
    type ApplyBackendErrorsResult,
    applyBackendFieldErrors,
} from "@/services/errors/formErrorMapping.ts";
import type { BackendFieldAliasMap } from "@/services/errors/types.ts";

import ChangePasswordDialog from "./ChangePasswordDialog.vue";

const USER_ACCOUNT_FIELD_ALIASES = {
    timeZone: "timezone",
    userRoles: "role",
    newPassword: "password",
    confirmNewPassword: "confirmPassword",
} satisfies BackendFieldAliasMap;

export type ChangePasswordPayload = {
    adminPassword: string;
    newPassword: string;
    confirmNewPassword: string;
};

const props = defineProps<{
    title: string;
    mode: UserAccountFormMode;
    initialUser?: UserAccount;
    dataTestPrefix: string;
    changePasswordLoading?: boolean;
    editDisabled?: boolean;
    changePasswordHidden?: boolean;
}>();

const emit = defineEmits<{
    createSubmit: [payload: UserAccountCreateRequest];
    editSubmit: [payload: UserAccount];
    cancel: [];
    changePassword: [payload: ChangePasswordPayload];
}>();

const leftFormRef = ref<InstanceType<typeof FormBuilder>>();
const rightFormRef = ref<InstanceType<typeof FormBuilder>>();
const changePasswordDialogRef =
    ref<InstanceType<typeof ChangePasswordDialog>>();
const changePasswordDialogOpen = ref(false);

const {
    leftFormFields,
    rightFormFields,
    loading,
    errors,
    institutionId,
    username,
    name,
    surname,
    email,
    timezone,
    password,
    confirmPassword,
    role,
} = useUserAccountFormFields(props.mode);

const showSettingsNavigation = computed(() => props.mode !== "profile");

// roles this GUI doesn't know (a newer backend's): a save would drop them, so the form is read-only
const unknownRoles = computed(
    () =>
        props.initialUser?.userRoles.filter(
            (userRole) => !isKnownEnumValue(USER_ROLES, userRole),
        ) ?? [],
);

const fieldsDisabled = computed(
    () => props.editDisabled || unknownRoles.value.length > 0,
);

const displayedLeftFormFields = computed(() =>
    fieldsDisabled.value
        ? leftFormFields.value.map((field) => ({ ...field, disabled: true }))
        : leftFormFields.value,
);

const displayedRightFormFields = computed(() =>
    fieldsDisabled.value
        ? rightFormFields.value.map((field) => ({ ...field, disabled: true }))
        : rightFormFields.value,
);

const ROLE_INFO_I18N_KEYS: Record<UserRole, string> = {
    SEB_SERVER_ADMIN: "userAccount.general.role.info.SEB_SERVER_ADMIN",
    INSTITUTIONAL_ADMIN: "userAccount.general.role.info.INSTITUTIONAL_ADMIN",
    EXAM_ADMIN: "userAccount.general.role.info.EXAM_ADMIN",
    EXAM_SUPPORTER: "userAccount.general.role.info.EXAM_SUPPORTER",
    TEACHER: "userAccount.general.role.info.TEACHER",
};

const roleDescription = computed(() => {
    if (!role.value) {
        return i18n.global.t("userAccount.general.role.pleaseselect");
    }
    return i18n.global.t(ROLE_INFO_I18N_KEYS[role.value]);
});

const breadCrumb = computed<BreadCrumbItem[]>(() => {
    if (props.mode === "profile") {
        return [{ label: i18n.global.t("titles.profileSettings") }];
    }
    return [
        {
            label: i18n.global.t("titles.userAccounts"),
            link: { name: "/(app)/user-account/" },
        },
        {
            label:
                props.mode === "create"
                    ? props.title
                    : (props.initialUser?.username ?? props.title),
        },
    ];
});

const getHighestRole = (
    roles: ReadonlyArray<UserRole>,
): UserRole | undefined => {
    if (roles.includes("SEB_SERVER_ADMIN")) {
        return "SEB_SERVER_ADMIN";
    }
    if (roles.includes("INSTITUTIONAL_ADMIN")) {
        return "INSTITUTIONAL_ADMIN";
    }
    if (roles.includes("EXAM_ADMIN")) {
        return "EXAM_ADMIN";
    }
    if (roles.includes("TEACHER")) {
        return "TEACHER";
    }
    return roles.length > 0 ? "EXAM_SUPPORTER" : undefined;
};

const { isDirty, snapshot } = useDirtyTracking(() => ({
    institutionId: institutionId.value ?? "",
    username: username.value ?? "",
    name: name.value ?? "",
    surname: surname.value ?? "",
    email: email.value ?? "",
    timezone: timezone.value ?? "",
    role: role.value ?? "",
}));

const hydrate = (user: UserAccount) => {
    institutionId.value = user.institutionId.toString();
    username.value = user.username;
    name.value = user.name;
    surname.value = user.surname;
    email.value = user.email;
    timezone.value = user.timezone;
    role.value = getHighestRole(knownUserRoles(user.userRoles));
    snapshot();
};

onMounted(() => {
    if (props.initialUser) {
        hydrate(props.initialUser);
    }
});

watch(
    () => props.initialUser,
    (user) => {
        if (user) {
            hydrate(user);
        }
    },
);

const formatDate = (date?: Date): string => {
    if (!date) return "";
    return moment(date).format("MMM D, YYYY");
};

const buildUserRoles = (selectedRole: UserRole): UserRole[] => {
    if (selectedRole === "INSTITUTIONAL_ADMIN") {
        return ["INSTITUTIONAL_ADMIN", "EXAM_ADMIN", "EXAM_SUPPORTER"];
    }
    if (selectedRole === "EXAM_ADMIN") {
        return ["EXAM_ADMIN", "EXAM_SUPPORTER"];
    }
    return [selectedRole];
};

const requireValidatedField = <T,>(value: T | undefined): T => {
    if (value === undefined || value === "") {
        throw new Error("validated user account form field is missing");
    }
    return value;
};

const submit = async () => {
    const [leftResult, rightResult] = await Promise.all([
        leftFormRef.value?.validate(),
        rightFormRef.value?.validate(),
    ]);
    if (!leftResult?.valid || !rightResult?.valid) return;

    const selectedUserRoles = buildUserRoles(requireValidatedField(role.value));

    const baseUserAccount = {
        institutionId: Number(requireValidatedField(institutionId.value)),
        username: requireValidatedField(username.value),
        name: requireValidatedField(name.value),
        surname: requireValidatedField(surname.value),
        email: email.value || undefined,
        timezone: requireValidatedField(timezone.value),
    };

    if (props.mode === "create") {
        emit("createSubmit", {
            ...baseUserAccount,
            language: "en",
            userRoles: selectedUserRoles,
            newPassword: requireValidatedField(password.value),
            confirmNewPassword: requireValidatedField(confirmPassword.value),
        });
        return;
    }

    if (!props.initialUser) {
        return;
    }

    emit("editSubmit", {
        ...props.initialUser,
        ...baseUserAccount,
        userRoles:
            props.mode === "profile"
                ? props.initialUser.userRoles
                : selectedUserRoles,
    });
};

const emitChangePassword = (payload: ChangePasswordPayload) => {
    emit("changePassword", payload);
};

function applyBackendErrors(error: unknown): ApplyBackendErrorsResult {
    return applyBackendFieldErrors(error, {
        aliases: USER_ACCOUNT_FIELD_ALIASES,
        forms: [
            {
                form: leftFormRef.value,
                fields: leftFormFields.value.map((field) => field.name),
            },
            {
                form: rightFormRef.value,
                fields: rightFormFields.value.map((field) => field.name),
            },
        ],
    });
}

function applyChangePasswordBackendErrors(
    error: unknown,
): ApplyBackendErrorsResult | undefined {
    return changePasswordDialogRef.value?.applyBackendErrors(error);
}

defineExpose({
    snapshot,
    applyBackendErrors,
    applyChangePasswordBackendErrors,
});
</script>
