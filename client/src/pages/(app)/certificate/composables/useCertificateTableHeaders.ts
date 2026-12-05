import { computed } from "vue";

import type {
    CellFormatter,
    TableHeader,
} from "@/components/widgets/entity-table/types.ts";
import { CERT_TYPES } from "@/models/certificate.ts";
import { CERTIFICATE_COLUMN } from "@/pages/(app)/certificate/certificateListConfig.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";
import { translate } from "@/utils/generalUtils.ts";
import { formatIsoToReadableDateTime } from "@/utils/timeUtils.ts";

const CERT_TYPE_I18N_KEYS: Record<(typeof CERT_TYPES)[number], string> = {
    UNKNOWN: "certificates.types.UNKNOWN",
    DIGITAL_SIGNATURE: "certificates.types.DIGITAL_SIGNATURE",
    DATA_ENCIPHERMENT: "certificates.types.DATA_ENCIPHERMENT",
    DATA_ENCIPHERMENT_PRIVATE_KEY:
        "certificates.types.DATA_ENCIPHERMENT_PRIVATE_KEY",
    KEY_CERT_SIGN: "certificates.types.KEY_CERT_SIGN",
};

export function useCertificatesTableHeaders() {
    const headers = computed<TableHeader[]>(() => [
        {
            title: translate(
                "certificates.certificateTableHeaders.tableHeaderAlias",
            ),
            key: CERTIFICATE_COLUMN.alias,
            width: "20%",
            sortable: true,
        },
        {
            title: translate(
                "certificates.certificateTableHeaders.tableHeaderValidFrom",
            ),
            key: CERTIFICATE_COLUMN.validityFrom,
            width: "20%",
            sortable: false,
        },
        {
            title: translate(
                "certificates.certificateTableHeaders.tableHeaderValidTo",
            ),
            key: CERTIFICATE_COLUMN.validityTo,
            width: "20%",
            sortable: false,
        },
        {
            title: translate(
                "certificates.certificateTableHeaders.tableHeaderTypes",
            ),
            width: "25%",
            key: CERTIFICATE_COLUMN.certType,
            sortable: false,
        },
    ]);

    const cellFormatters: Record<string, CellFormatter> = {
        [CERTIFICATE_COLUMN.validityFrom]: (value) =>
            value ? formatIsoToReadableDateTime(String(value)) : "",
        [CERTIFICATE_COLUMN.validityTo]: (value) =>
            value ? formatIsoToReadableDateTime(String(value)) : "",
        [CERTIFICATE_COLUMN.certType]: (value) => {
            if (!Array.isArray(value) || value.length === 0) return "";
            return value
                .map((type) =>
                    enumValueLabel(CERT_TYPES, String(type), (certType) =>
                        translate(CERT_TYPE_I18N_KEYS[certType]),
                    ),
                )
                .join(" | ");
        },
    };

    return { headers, cellFormatters };
}
