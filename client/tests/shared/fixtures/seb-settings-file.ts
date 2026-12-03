import {
    createCipheriv,
    createHmac,
    pbkdf2Sync,
    randomBytes,
} from "node:crypto";
import { readFileSync } from "node:fs";

import type { FormFieldFile } from "../page-models/widgets/form-field.model.ts";

// A SEB settings file (plain XML) that sets a single value: "Allow user to quit SEB" off. A new
// configuration has it on, so an import is visible in the SEB settings afterwards.
export const SEB_SETTINGS_FILE: FormFieldFile = {
    name: "e2e-seb-settings.seb",
    mimeType: "application/octet-stream",
    buffer: readFileSync(new URL("./e2e-seb-settings.seb", import.meta.url)),
};

const KEY_DERIVATION_ITERATIONS = 10000;

// SEB's password protected format: the header "pswd", then the settings encrypted in the RNCryptor
// v3 format (AES-256-CBC, HMAC-SHA256, both keys derived from the password with PBKDF2-SHA1).
export function passwordProtected(
    file: FormFieldFile,
    password: string,
): FormFieldFile {
    const encryptionSalt = randomBytes(8);
    const hmacSalt = randomBytes(8);
    const iv = randomBytes(16);
    const key = (salt: Buffer) =>
        pbkdf2Sync(password, salt, KEY_DERIVATION_ITERATIONS, 32, "sha1");

    const cipher = createCipheriv("aes-256-cbc", key(encryptionSalt), iv);
    const encrypted = Buffer.concat([
        // RNCryptor version 3, options: password based
        Buffer.from([3, 1]),
        encryptionSalt,
        hmacSalt,
        iv,
        cipher.update(file.buffer),
        cipher.final(),
    ]);
    const hmac = createHmac("sha256", key(hmacSalt)).update(encrypted).digest();

    return {
        ...file,
        name: file.name.replace(/\.seb$/, "-password.seb"),
        buffer: Buffer.concat([Buffer.from("pswd"), encrypted, hmac]),
    };
}
