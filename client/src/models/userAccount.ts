import { z } from "zod";

import {
    zEntityName,
    zPageUserInfo,
    zPasswordChange,
    zUserInfo,
    zUserMod,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import {
    isKnownEnumValue,
    isoDateTimeCodec,
    tolerantEnum,
} from "@/models/codecs.ts";
import type { DecodedPage } from "@/models/types.ts";

// Other SEB Server clients store a missing email as "" — accept that on the
// wire, but keep the app model at "valid email or undefined" and never send
// "" back.
const emptyableEmailCodec = z.codec(
    z.union([zUserInfo.shape.email.unwrap(), z.literal("")]).optional(),
    zUserInfo.shape.email,
    {
        decode: (wire) => (wire === "" ? undefined : wire),
        encode: (app) => app,
    },
);

export const userAccountSchema = zUserInfo
    .pick({
        uuid: true,
        institutionId: true,
        name: true,
        surname: true,
        username: true,
        active: true,
        language: true,
        timezone: true,
        userRoles: true,
    })
    .extend({
        email: emptyableEmailCodec,
        creationDate: isoDateTimeCodec.optional(),
        userRoles: z.array(tolerantEnum(zUserInfo.shape.userRoles.element)),
    });
export type UserAccount = z.infer<typeof userAccountSchema>;

export const userAccountPageSchema = zPageUserInfo
    .pick({
        number_of_pages: true,
        page_number: true,
        page_size: true,
        sort: true,
    })
    .extend({ content: z.array(userAccountSchema).optional() });
export type UserAccountPage = DecodedPage<
    z.infer<typeof userAccountPageSchema>
>;

export const userAccountCreateSchema = zUserMod.pick({
    institutionId: true,
    name: true,
    surname: true,
    username: true,
    email: true,
    language: true,
    timezone: true,
    userRoles: true,
    newPassword: true,
    confirmNewPassword: true,
});
export type UserAccountCreateRequest = z.infer<typeof userAccountCreateSchema>;

export const userAccountRegisterSchema = userAccountCreateSchema.omit({
    userRoles: true,
});
export type UserAccountRegisterRequest = z.infer<
    typeof userAccountRegisterSchema
>;

export const userAccountPasswordChangeSchema = zPasswordChange.pick({
    uuid: true,
    password: true,
    newPassword: true,
    confirmNewPassword: true,
});
export type UserAccountPasswordChange = z.infer<
    typeof userAccountPasswordChangeSchema
>;

export const userAccountNameSchema = zEntityName.pick({
    modelId: true,
    name: true,
});
export type UserAccountName = z.infer<typeof userAccountNameSchema>;

export const USER_ROLES = zUserInfo.shape.userRoles.element.options;
export type UserRole = (typeof USER_ROLES)[number];

// the roles this GUI knows; a newer backend may grant others, which grant nothing here
export const knownUserRoles = (userRoles: UserAccount["userRoles"]) =>
    userRoles.filter((role): role is UserRole =>
        isKnownEnumValue(USER_ROLES, role),
    );

export const isTeacherOnlyAccount = (userRoles: unknown): boolean =>
    Array.isArray(userRoles) &&
    userRoles.length > 0 &&
    userRoles.every((role) => role === "TEACHER");
