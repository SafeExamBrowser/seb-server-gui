import { z } from "zod";

import {
    zEntityProcessingErrorEntry,
    zEntityProcessingReport,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import type { WireRequest } from "@/models/types.ts";
import { entityProcessingReportToAppError } from "@/services/errors/toAppError.ts";
import { decodeWire } from "@/services/errors/wireCodec.ts";

// only the error messages are read, so a newer backend's entity types can't fail a delete
const entityProcessingReportSchema = z.object({
    errors: z.array(zEntityProcessingErrorEntry.pick({ error_message: true })),
});

// Delete / activate / deactivate answer 200 with an EntityProcessingReport whose errors[] lists
// what failed. Returns when nothing failed and throws the failure as an AppError otherwise, so
// the services resolve void and the report never leaves them.
export const throwOnEntityProcessingErrors = (
    report: z.input<typeof zEntityProcessingReport>,
    request?: WireRequest,
) => {
    const reportError = entityProcessingReportToAppError(
        decodeWire(entityProcessingReportSchema, report, request),
    );
    if (reportError) {
        throw reportError;
    }
};
