import { z } from "zod";

import {
    zApiMessage,
    zEntityName,
    zExam,
    zGetActiveSebClientsResponse,
    zPageExam,
    zQuizData,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import {
    isKnownEnumValue,
    isoDateTimeCodec,
    requiredInt,
    tolerantEnum,
} from "@/models/codecs.ts";
import type { DecodedPage } from "@/models/types.ts";

const examTypeSchema = tolerantEnum(zExam.shape.type);
const examStatusSchema = tolerantEnum(zExam.shape.status.unwrap());

// The backend reads and writes exams with the same Exam class, so the wire marks the status optional
// (a create derives it from the times), but every response carries one.
const requiredStatus = z.codec(
    examStatusSchema.optional(),
    examStatusSchema.out,
    {
        decode: (status, ctx) => {
            if (status === undefined) {
                ctx.issues.push({
                    code: "custom",
                    message: "Exam response is missing its status",
                    input: status,
                });
                return z.NEVER;
            }
            return status;
        },
        encode: (status, ctx) => {
            if (isKnownEnumValue(EXAM_STATUS_VALUES, status)) {
                return status;
            }
            ctx.issues.push({
                code: "custom",
                message: `Can't write the exam status "${status}", which this version of the GUI doesn't know`,
                input: status,
            });
            return z.NEVER;
        },
    },
);

// The whole exam: the edit sends it back as it was read, with the changes applied.
export const examSchema = zExam.extend({
    id: requiredInt(zExam.shape.id, "Exam response is missing its id"),
    type: examTypeSchema,
    status: requiredStatus,
    quizStartTime: isoDateTimeCodec.optional(),
    quizEndTime: isoDateTimeCodec.optional(),
});
export type Exam = z.infer<typeof examSchema>;

export const EXAM_STATUS = zExam.shape.status.unwrap().enum;
export const EXAM_STATUS_VALUES = zExam.shape.status.unwrap().options;
export const EXAM_TYPE = zExam.shape.type.enum;
export const EXAM_TYPE_VALUES = zExam.shape.type.options;

export const examListItemSchema = examSchema.pick({
    id: true,
    quizName: true,
    type: true,
    status: true,
    quizStartTime: true,
    quizEndTime: true,
    excludeFromDeletion: true,
});
export type ExamListItem = z.infer<typeof examListItemSchema>;

export const examPageSchema = zPageExam
    .pick({
        number_of_pages: true,
        page_number: true,
        page_size: true,
        sort: true,
    })
    .extend({
        content: z.array(examListItemSchema).optional(),
    });
export type ExamPage = DecodedPage<z.infer<typeof examPageSchema>>;

// A finished exam of the analyze list, which offers the screen proctoring search of an exam that had
// screen proctoring enabled. The wire keeps that flag among the exam's additional attributes.
const finishedExamWireSchema = zExam
    .pick({
        id: true,
        quizName: true,
        quizStartTime: true,
        quizEndTime: true,
        excludeFromDeletion: true,
        additionalAttributes: true,
    })
    .extend({
        type: examTypeSchema.in,
        status: examStatusSchema.in.optional(),
    });

export const finishedExamListItemSchema = z.codec(
    finishedExamWireSchema,
    examListItemSchema.extend({ screenProctoringEnabled: z.boolean() }),
    {
        decode: ({ additionalAttributes, ...exam }) => ({
            ...exam,
            screenProctoringEnabled:
                additionalAttributes?.enableScreenProctoring?.toLowerCase() ===
                "true",
        }),
        // the row lacks the exam's other additional attributes, so writing it back would drop them
        encode: (exam, ctx) => {
            ctx.issues.push({
                code: "custom",
                message: "A finished exam of the analyze list is read-only",
                input: exam,
            });
            return z.NEVER;
        },
    },
);
export type FinishedExamListItem = z.infer<typeof finishedExamListItemSchema>;

export const finishedExamPageSchema = examPageSchema.extend({
    content: z.array(finishedExamListItemSchema).optional(),
});
export type FinishedExamPage = DecodedPage<
    z.infer<typeof finishedExamPageSchema>
>;

// the number of SEB clients connected to an exam
export const activeSebClientCountSchema = zGetActiveSebClientsResponse;

// an exam that can follow up on another one (the consecutive exam)
export const examNameSchema = zEntityName.pick({
    modelId: true,
    name: true,
});
export type ExamName = z.infer<typeof examNameSchema>;

// The create is a form post that reads more than the Exam its API docs name as the body: the quiz
// and assessment tool to import, and the exam template's client groups to keep. Its picks therefore
// extend zExam, and keep the fields the Exam body requires (institutionId, externalId, type), filled
// with the values the backend would otherwise derive.

// the exam template's client groups to create for the exam, sent comma-separated
const clientGroupIdsCodec = z.codec(z.string(), z.array(z.int()), {
    decode: (ids) => (ids ? ids.split(",").map(Number) : []),
    encode: (ids) => ids.join(","),
});

// the form create reads epoch milliseconds (the JSON edit sends ISO date-times)
const formTimeCodec = z.codec(z.string(), z.date(), {
    decode: (millis) => new Date(Number(millis)),
    encode: (date) => String(date.getTime()),
});

const examCreateCommonSchema = zExam
    .pick({
        institutionId: true,
        externalId: true,
        type: true,
        examTemplateId: true,
        quitPassword: true,
        supporter: true,
    })
    .extend({
        clientGroupIds: clientGroupIdsCodec,
    });

// an exam imported from a quiz of an assessment tool
export const examCreateSchema = examCreateCommonSchema.extend({
    quiz_id: zQuizData.shape.quiz_id,
    lms_setup_id: zQuizData.shape.lms_setup_id,
});
export type ExamCreate = z.infer<typeof examCreateSchema>;

export const examWithURLCreateSchema = examCreateCommonSchema.extend({
    quizName: zExam.shape.quizName.unwrap(),
    quiz_description: zExam.shape.quiz_description,
    quizStartTime: formTimeCodec,
    quizEndTime: formTimeCodec.optional(),
    quiz_start_url: zExam.shape.quiz_start_url.unwrap(),
});
export type ExamWithURLCreate = z.infer<typeof examWithURLCreateSchema>;

// The create answers with the new exam, or with messages (206) when it created the exam but part of
// its setup from the exam template failed. The API docs only name the 200, and the SDK doesn't
// validate responses, so this union decodes both.
export const examCreateResponseSchema = z.union([
    examSchema.pick({ id: true }),
    z.array(zApiMessage),
]);
export type ExamCreateResponse = z.infer<typeof examCreateResponseSchema>;
