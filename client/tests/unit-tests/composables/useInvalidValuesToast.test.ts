import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, ref } from "vue";
import { z } from "zod";

import { useInvalidValuesToast } from "@/composables/useInvalidValuesToast.ts";
import type { EntityRead } from "@/models/invalidValue.ts";
import { readEntity } from "@/services/errors/wireCodec.ts";
import { notificationQueue, notify } from "@/services/notifications/notify.ts";
import type { InvalidValuesArea } from "@/utils/invalidValues.ts";

const fromWire = (data: object): unknown => JSON.parse(JSON.stringify(data));

const examSchema = z.object({
    id: z.int(),
    quizName: z.string(),
    type: z.enum(["MANAGED", "BYOD"]),
    status: z.enum(["UP_COMING", "RUNNING"]),
});
type Exam = z.output<typeof examSchema>;

const valid = {
    id: 9201,
    quizName: "e2e-exam",
    type: "BYOD",
    status: "RUNNING",
};

const labels: InvalidValuesArea["labels"] = {
    type: "examDetail.info.type",
    status: "examDetail.info.status",
};

const request = { method: "get", url: "/admin-api/v1/exam/9201" };
const read = (changes: object) =>
    readEntity(examSchema, fromWire({ ...valid, ...changes }), request);

// one page visit: the composable lives as long as the page that uses it
const visit = (initial?: EntityRead<Exam>) => {
    const current = ref(initial);
    const scope = effectScope();
    scope.run(() =>
        useInvalidValuesToast({
            read: current,
            labels,
            entity: "exam",
            entityLabel: "Exam",
            nameOf: (exam) => String(exam.entity.quizName),
        }),
    );
    return { current, stop: () => scope.stop() };
};

let writeText: ReturnType<typeof vi.fn>;

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    notify.clearAll();
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("useInvalidValuesToast", () => {
    it("announces the invalid values by their labels for 20 seconds", () => {
        visit(read({ status: undefined, type: "NEW_TYPE" }));

        expect(notificationQueue.value).toMatchObject([
            {
                kind: "warning",
                title: "Invalid values",
                text: "Exam 'e2e-exam' contains invalid values: Exam Type, Exam Status. Changes that include them can't be saved until they are corrected.",
                dedupeKey: "invalid-values:exam:9201",
                timeout: 20_000,
                actionLabel: "Copy details",
            },
        ]);
    });

    it("says nothing about an entity without invalid values", () => {
        visit(read({}));

        expect(notificationQueue.value).toEqual([]);
    });

    it("announces them once per visit, however often the entity is read again", async () => {
        const { current } = visit(read({ status: undefined }));

        current.value = read({ status: undefined });
        await nextTick();
        current.value = read({ status: undefined, type: "NEW_TYPE" });
        await nextTick();

        expect(notificationQueue.value).toHaveLength(1);
    });

    it("announces them once the entity is read", async () => {
        const { current } = visit();

        current.value = read({ status: undefined });
        await nextTick();

        expect(notificationQueue.value).toHaveLength(1);
    });

    it("copies the request, the entity and each invalid value as details", async () => {
        visit(read({ status: undefined }));

        notificationQueue.value[0].onAction?.();
        await vi.waitFor(() => expect(writeText).toHaveBeenCalledOnce());

        const report = String(writeText.mock.calls[0][0]);
        expect(report).toContain("Request: GET /admin-api/v1/exam/9201");
        expect(report).toContain("Entity:  9201");
        expect(report).toContain(
            'status: Invalid option: expected one of "UP_COMING"|"RUNNING"',
        );
    });
});
