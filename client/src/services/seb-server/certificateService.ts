import {
    deleteCertificate as deleteCertificateSdk,
    getCertificates as getCertificatesSdk,
    importCertificate as importCertificateSdk,
} from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import type { GetCertificatesData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type Certificate,
    certificateDeleteResponseSchema,
    type CertificateImportRequest,
    type CertificatePage,
    certificatePageSchema,
    certificateSchema,
} from "@/models/certificate.ts";
import { decodePage, decodeWire } from "@/services/errors/wireCodec.ts";

export const getCertificates = (
    query?: GetCertificatesData["query"],
): Promise<CertificatePage> =>
    getCertificatesSdk({ client, query }).then(({ data, config }) =>
        decodePage(certificatePageSchema, data, config),
    );

export const importCertificate = (
    request: CertificateImportRequest,
): Promise<Certificate> =>
    importCertificateSdk({
        client,
        body: request.file,
        headers: {
            importFile: request.file.name,
            importFilePassword: request.password,
        },
    }).then(({ data, config }) => decodeWire(certificateSchema, data, config));

// The backend deletes per alias and skips failures (e.g. a certificate still referenced by
// a connection configuration), answering 200 with only the keys it actually removed — so a
// missing key means the delete did not happen and must surface as an error.
export const deleteCertificate = (alias: string): Promise<void> =>
    deleteCertificateSdk({ client, body: { alias } }).then(
        ({ data, config }) => {
            const deletedKeys = decodeWire(
                certificateDeleteResponseSchema,
                data,
                config,
            );
            if (!deletedKeys.some((key) => key.modelId === alias)) {
                throw new Error(`Certificate "${alias}" was not deleted`);
            }
        },
    );
