// Shared key vocabulary for the SEB settings import dialog, referenced by BOTH the import form's
// `name:` and the e2e dialog model, so the test locators and the rendered per-field test-ids
// (`<dialogForm>-field-<name>`) cannot drift.
export const SEB_SETTINGS_IMPORT_FIELD = {
    file: "file",
    password: "password",
    quitPassword: "quitPassword",
} as const;
