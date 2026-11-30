import { expect, type Locator, type Page } from "@playwright/test";

import en from "@/i18n/locales/en.json" with { type: "json" };

import {
    type FormFieldSpec,
    FormPageModel,
} from "../../generic-models/form-page.model.ts";

export const INSTITUTION_FIELD = {
    name: "name",
    logoImage: "logoImage",
} as const;

// create (POST, form-urlencoded) and edit (PUT, json) go to the same url
export const INSTITUTION_SAVE_REQUEST = /\/admin-api\/v1\/institution(?:$|\?)/;

const fields = (formTestId: string): FormFieldSpec[] => [
    { name: INSTITUTION_FIELD.name, type: "text", formTestId },
    { name: INSTITUTION_FIELD.logoImage, type: "file", formTestId },
];

// the create and the edit page share the form, only the test prefix and route differ
class InstitutionFormModel extends FormPageModel {
    async setName(name: string) {
        await this.field(INSTITUTION_FIELD.name).fill(name);
    }

    async setLogo(base64: string) {
        await this.field(INSTITUTION_FIELD.logoImage).setFile({
            name: "logo.png",
            mimeType: "image/png",
            buffer: Buffer.from(base64, "base64"),
        });
    }

    logoPreview(): Locator {
        return this.field(INSTITUTION_FIELD.logoImage).root.getByTestId(
            "formFieldImage-preview",
        );
    }

    async expectNameError() {
        await this.field(INSTITUTION_FIELD.name).expectError();
    }

    async expectNoNameError() {
        await expect(
            this.field(INSTITUTION_FIELD.name).root.locator(
                ".v-messages__message",
            ),
        ).toHaveCount(0);
    }

    // the logo of the current user's institution in the page header
    headerLogo(): Locator {
        return this.page.getByRole("img", {
            name: en.navigation.screenReader.institutionLogo,
        });
    }
}

export class InstitutionCreateModel extends InstitutionFormModel {
    constructor(page: Page) {
        super(page, {
            route: "/institution/create",
            testPrefix: "createInstitution",
            fields: fields("createInstitution-form"),
        });
    }
}

export class InstitutionEditModel extends InstitutionFormModel {
    constructor(page: Page) {
        super(page, {
            route: "/institution/:id",
            testPrefix: "editInstitution",
            fields: fields("editInstitution-form"),
        });
    }

    async gotoInstitution(id: number) {
        await this.page.goto(this.config.route.replace(":id", String(id)));
        await this.saveButton.expectVisible();
    }
}
