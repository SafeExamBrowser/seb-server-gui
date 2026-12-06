import { expect, type Locator, type Page } from "@playwright/test";

import {
    USER_ACCOUNT_FIELD,
    userAccountFormConfig,
} from "@/pages/(app)/user-account/userAccountFormConfig.ts";

import {
    type FormFieldSpec,
    FormPageModel,
} from "../../generic-models/form-page.model.ts";

export const EDIT_USER_UUID = "e2e-edit-account-uuid";

const PREFIX = userAccountFormConfig.editTestPrefix;
const MAIN_FORM = `${PREFIX}-form`;
const ROLE_FORM = `${PREFIX}-role-form`;

// Edit mode hides the inline password fields (they live behind the password
// dialog), so the editable set is the main form plus the role select.
const fields: FormFieldSpec[] = [
    {
        name: USER_ACCOUNT_FIELD.institutionId,
        type: "select",
        formTestId: MAIN_FORM,
    },
    { name: USER_ACCOUNT_FIELD.username, type: "text", formTestId: MAIN_FORM },
    { name: USER_ACCOUNT_FIELD.name, type: "text", formTestId: MAIN_FORM },
    { name: USER_ACCOUNT_FIELD.surname, type: "text", formTestId: MAIN_FORM },
    { name: USER_ACCOUNT_FIELD.email, type: "text", formTestId: MAIN_FORM },
    {
        name: USER_ACCOUNT_FIELD.timezone,
        type: "select",
        formTestId: MAIN_FORM,
    },
    { name: USER_ACCOUNT_FIELD.role, type: "select", formTestId: ROLE_FORM },
];

export const userAccountByIdRequest = (uuid: string) =>
    new RegExp(`/useraccount/${uuid}(?:$|\\?)`, "i");

export const USER_ACCOUNT_SAVE_REQUEST = /\/useraccount(?:$|\?)/i;

export class UserAccountEditModel extends FormPageModel {
    readonly unknownRolesAlert: Locator;

    constructor(page: Page, userUuid: string = EDIT_USER_UUID) {
        super(page, {
            route: userAccountFormConfig.editRoute(userUuid),
            testPrefix: PREFIX,
            fields,
        });
        this.unknownRolesAlert = page.getByTestId(`${PREFIX}-unknown-roles`);
    }

    // not goto(): it waits for the save button, which a read-only account doesn't have
    async gotoReadOnly() {
        await this.page.goto(this.config.route);
    }

    // an account with a role this GUI doesn't know can't be saved, because that would remove it
    async expectReadOnlyWithUnknownRole(role: string) {
        await expect(this.unknownRolesAlert).toContainText(role);
        await expect(this.saveButton.button).toBeHidden();
    }
}
