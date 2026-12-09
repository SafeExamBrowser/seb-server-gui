import { beforeEach, describe, expect, it } from "vitest";

import { notificationQueue, notify } from "@/services/notifications/notify.ts";

beforeEach(() => {
    notify.clearAll();
});

describe("notify", () => {
    it("keeps a notification for its own timeout", () => {
        notify.warning("Invalid values", "text", { timeout: 20_000 });

        expect(notificationQueue.value).toMatchObject([{ timeout: 20_000 }]);
    });

    it("leaves the timeout to the queue when a notification sets none", () => {
        notify.warning("Invalid values", "text");

        // VSnackbarQueue merges an item's props over its own, an undefined one included
        expect(notificationQueue.value[0]).not.toHaveProperty("timeout");
    });
});
