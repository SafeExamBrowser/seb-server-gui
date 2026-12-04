import { z } from "zod";

import {
    zExam,
    zPageExam,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { isoDateTimeCodec, requiredInt } from "@/models/codecs.ts";

// The backend reads and writes exams with the same Exam class, so the wire marks the status optional
// (a create derives it from the times), but every response carries one.
const requiredStatus = z.codec(
    zExam.shape.status,
    zExam.shape.status.unwrap(),
    {
        decode: (status) => {
            if (status === undefined) {
                throw new Error("Exam response is missing its status");
            }
            return status;
        },
        encode: (status) => status,
    },
);

export const examSchema = zExam
    .pick({ quizName: true, type: true, excludeFromDeletion: true })
    .extend({
        id: requiredInt(zExam.shape.id, "Exam response is missing its id"),
        status: requiredStatus,
        quizStartTime: isoDateTimeCodec.optional(),
        quizEndTime: isoDateTimeCodec.optional(),
    });
export type Exam = z.infer<typeof examSchema>;

export const EXAM_STATUS = zExam.shape.status.unwrap().enum;

export const examPageSchema = zPageExam
    .pick({
        number_of_pages: true,
        page_number: true,
        page_size: true,
        sort: true,
    })
    .extend({
        content: z.array(examSchema).optional(),
    });
export type ExamPage = z.infer<typeof examPageSchema>;
