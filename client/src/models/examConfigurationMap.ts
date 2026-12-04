import { z } from "zod";

import { zExamConfigurationMap } from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { requiredInt } from "@/models/codecs.ts";

// Maps an exam to its exam configuration. An edit replaces the encryption secret: one the body
// leaves out is cleared.
export const examConfigurationMapSchema = zExamConfigurationMap
    .pick({
        institutionId: true,
        examId: true,
        configurationNodeId: true,
        clientGroupId: true,
        encryptSecret: true,
        confirm_encrypt_secret: true,
    })
    .extend({
        id: requiredInt(
            zExamConfigurationMap.shape.id,
            "Exam configuration mapping response is missing its id",
        ),
    });
export type ExamConfigurationMap = z.infer<typeof examConfigurationMapSchema>;
