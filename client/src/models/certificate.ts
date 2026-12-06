import { z } from "zod";

import {
    zCertificateInfo,
    zEntityKey,
    zPageCertificateInfo,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { isoDateTimeCodec, tolerantEnum } from "@/models/codecs.ts";
import type { DecodedPage } from "@/models/types.ts";

// Read model: alias is the entity's identifier and required on the wire; the validity
// bounds are date-time strings on the wire, real Dates in the app.
export const certificateSchema = zCertificateInfo
    .pick({
        alias: true,
        certType: true,
    })
    .extend({
        validityFrom: isoDateTimeCodec.optional(),
        validityTo: isoDateTimeCodec.optional(),
        inUse: z.boolean().optional(),
        certType: z
            .array(
                tolerantEnum(zCertificateInfo.shape.certType.unwrap().element),
            )
            .optional(),
    });
export type Certificate = z.infer<typeof certificateSchema>;

export const CERT_TYPES =
    zCertificateInfo.shape.certType.unwrap().element.options;

export const certificatePageSchema = zPageCertificateInfo
    .pick({
        number_of_pages: true,
        page_number: true,
        page_size: true,
        sort: true,
    })
    .extend({
        content: z.array(certificateSchema).optional(),
    });
export type CertificatePage = DecodedPage<
    z.infer<typeof certificatePageSchema>
>;

// the keys of the certificates the delete removed; only their aliases are read
export const certificateDeleteResponseSchema = z.array(
    zEntityKey.pick({ modelId: true }),
);

// The import endpoint takes the raw file bytes as the request body; the file name (which
// selects PEM vs PKCS12 on the server) and the optional keystore password travel as headers.
export type CertificateImportRequest = {
    file: File;
    password?: string;
};
