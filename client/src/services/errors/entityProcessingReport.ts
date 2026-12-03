import type { EntityProcessingReport } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { zEntityProcessingReport } from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { entityProcessingReportToAppError } from "@/services/errors/toAppError.ts";
import { decodeWire } from "@/services/errors/wireCodec.ts";

// Delete / activate / deactivate answer 200 with an EntityProcessingReport whose errors[] lists
// what failed. Returns when nothing failed and throws the failure as an AppError otherwise, so
// the services resolve void and the report never leaves them.
export const throwOnEntityProcessingErrors = (
    report: EntityProcessingReport,
) => {
    const reportError = entityProcessingReportToAppError(
        decodeWire(zEntityProcessingReport, report),
    );
    if (reportError) {
        throw reportError;
    }
};
