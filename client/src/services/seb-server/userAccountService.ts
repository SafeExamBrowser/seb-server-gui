import {
    activateUserAccount as activateUserAccountSdk,
    changeUserAccountPassword as changeUserAccountPasswordSdk,
    createUserAccount as createUserAccountSdk,
    deactivateUserAccount as deactivateUserAccountSdk,
    deleteUserAccount as deleteUserAccountSdk,
    editUserAccount as editUserAccountSdk,
    getCurrentUserAccount as getCurrentUserAccountSdk,
    getUserAccountById as getUserAccountByIdSdk,
    getUserAccounts as getUserAccountsSdk,
    getUserAccountSupervisors as getUserAccountSupervisorsSdk,
    logUserAccountLogout as logUserAccountLogoutSdk,
    registerUserAccount as registerUserAccountSdk,
} from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import type {
    GetUserAccountsData,
    GetUserAccountSupervisorsData,
    UserMod,
} from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type UserAccount,
    type UserAccountCreateRequest,
    userAccountCreateSchema,
    type UserAccountName,
    userAccountNameSchema,
    type UserAccountPage,
    userAccountPageSchema,
    type UserAccountPasswordChange,
    userAccountPasswordChangeSchema,
    type UserAccountRegisterRequest,
    userAccountRegisterSchema,
    userAccountSchema,
} from "@/models/userAccount.ts";
import { throwOnEntityProcessingErrors } from "@/services/errors/entityProcessingReport.ts";
import {
    decodePage,
    decodeRows,
    decodeWire,
    encodeWire,
} from "@/services/errors/wireCodec.ts";

// TODO(backend): userRoles should not be mandatory on the register schema. The /register
// endpoint already assigns EXAM_SUPPORTER server-side; it is sent here only because the shared
// UserMod marks userRoles required. Once the backend exposes a register schema without a
// mandatory role, drop this and let userAccountRegisterSchema omit userRoles entirely.
const SELF_REGISTER_ROLES: UserMod["userRoles"] = ["EXAM_SUPPORTER"];

export const registerUserAccount = (
    body: UserAccountRegisterRequest,
): Promise<UserAccount> =>
    registerUserAccountSdk({
        client,
        body: {
            ...encodeWire(userAccountRegisterSchema, body),
            userRoles: SELF_REGISTER_ROLES,
        },
    }).then(({ data, config }) => decodeWire(userAccountSchema, data, config));

export const getUserAccounts = (
    query?: GetUserAccountsData["query"],
): Promise<UserAccountPage> =>
    getUserAccountsSdk({ client, query }).then(({ data, config }) =>
        decodePage(userAccountPageSchema, data, config),
    );

export const getUserAccountById = (modelId: string): Promise<UserAccount> =>
    getUserAccountByIdSdk({
        client,
        path: { modelId },
    }).then(({ data, config }) => decodeWire(userAccountSchema, data, config));

export const getCurrentUserAccount = (): Promise<UserAccount> =>
    getCurrentUserAccountSdk({ client }).then(({ data, config }) =>
        decodeWire(userAccountSchema, data, config),
    );

export const getUserAccountSupervisors = (
    query?: GetUserAccountSupervisorsData["query"],
): Promise<UserAccountName[]> =>
    getUserAccountSupervisorsSdk({
        client,
        query,
    }).then(
        ({ data, config }) =>
            decodeRows(userAccountNameSchema, data, config).rows,
    );

export const logUserAccountLogout = async (): Promise<void> => {
    await logUserAccountLogoutSdk({ client });
};

export const createUserAccount = (
    body: UserAccountCreateRequest,
): Promise<UserAccount> =>
    createUserAccountSdk({
        client,
        body: encodeWire(userAccountCreateSchema, body),
    }).then(({ data, config }) => decodeWire(userAccountSchema, data, config));

export const editUserAccount = (body: UserAccount): Promise<UserAccount> =>
    editUserAccountSdk({
        client,
        body: encodeWire(userAccountSchema, body),
    }).then(({ data, config }) => decodeWire(userAccountSchema, data, config));

export const changeUserAccountPassword = (
    body: UserAccountPasswordChange,
): Promise<UserAccount> =>
    changeUserAccountPasswordSdk({
        client,
        body: encodeWire(userAccountPasswordChangeSchema, body),
    }).then(({ data, config }) => decodeWire(userAccountSchema, data, config));

export const deleteUserAccount = (modelId: string): Promise<void> =>
    deleteUserAccountSdk({ client, path: { modelId } }).then(
        ({ data, config }) => throwOnEntityProcessingErrors(data, config),
    );

export const activateUserAccount = (modelId: string): Promise<void> =>
    activateUserAccountSdk({ client, path: { modelId } }).then(
        ({ data, config }) => throwOnEntityProcessingErrors(data, config),
    );

export const deactivateUserAccount = (modelId: string): Promise<void> =>
    deactivateUserAccountSdk({ client, path: { modelId } }).then(
        ({ data, config }) => throwOnEntityProcessingErrors(data, config),
    );
