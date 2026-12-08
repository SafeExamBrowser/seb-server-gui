import { readFile } from "node:fs/promises";

import { importCertificate } from "../fixtures/backend-api.ts";
import { test } from "../fixtures/table-list-fixtures";

// Certificates live in an encrypted keystore, so no seed can hold them: the test imports a
// self-signed certificate through the REST API, once under each alias.
const CERTIFICATE_PEM = new URL(
    "../fixtures/e2e-cleanup-certificate.pem",
    import.meta.url,
);
const SEARCH_TOKEN = "e2e-cleanup-certificate";
const ALIAS_TO_DELETE = "e2e-cleanup-certificate-delete";
const ALIAS_TO_KEEP = "e2e-cleanup-certificate-keep";

test.describe("03 Certificates - ROW ACTIONS", () => {
    test("A deleting a certificate removes it for good", async ({
        certificates,
    }) => {
        const pem = await readFile(CERTIFICATE_PEM);
        for (const alias of [ALIAS_TO_DELETE, ALIAS_TO_KEEP]) {
            await importCertificate(certificates.page.request, alias, pem);
        }

        await certificates.gotoAndSearch(SEARCH_TOKEN);
        await certificates.deleteRow(ALIAS_TO_DELETE);
        await certificates.table.expectRowAbsent(ALIAS_TO_DELETE);

        await test.step("after a reload the certificate is still gone", async () => {
            await certificates.gotoAndSearch(SEARCH_TOKEN);
            await certificates.table.expectRowVisible(ALIAS_TO_KEEP);
            await certificates.table.expectRowAbsent(ALIAS_TO_DELETE);
        });
    });
});
