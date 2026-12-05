import i18n from "@/i18n";
import { USER_ROLES, type UserRole } from "@/models/userAccount.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";

export const ROLE_LABEL_I18N_KEYS: Record<UserRole, string> = {
    SEB_SERVER_ADMIN: "general.userRoles.SEB_SERVER_ADMIN",
    INSTITUTIONAL_ADMIN: "general.userRoles.INSTITUTIONAL_ADMIN",
    EXAM_ADMIN: "general.userRoles.EXAM_ADMIN",
    EXAM_SUPPORTER: "general.userRoles.EXAM_SUPPORTER",
    TEACHER: "general.userRoles.TEACHER",
};

export const userRoleLabel = (role: string) =>
    enumValueLabel(USER_ROLES, role, (knownRole) =>
        i18n.global.t(ROLE_LABEL_I18N_KEYS[knownRole]),
    );
