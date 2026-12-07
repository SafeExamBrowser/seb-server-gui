import { getIndicators as getIndicatorsSdk } from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type ExamIndicator,
    examIndicatorPageSchema,
} from "@/models/indicator.ts";
import { decodePage } from "@/services/errors/wireCodec.ts";

// asks for the backend's default maximum page size, so that the page holds every indicator of the exam
export const examIndicatorsListQuery = (examId: number) => ({
    examId,
    page_size: 500,
});

export const getExamIndicators = (examId: number): Promise<ExamIndicator[]> =>
    getIndicatorsSdk({ client, query: examIndicatorsListQuery(examId) }).then(
        ({ data, config }) =>
            decodePage(examIndicatorPageSchema, data, config).content ?? [],
    );
