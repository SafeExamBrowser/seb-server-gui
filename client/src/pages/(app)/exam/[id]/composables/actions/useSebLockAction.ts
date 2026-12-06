import { computed } from "vue";

import { useApplySebLockMutation } from "@/pages/(app)/exam/api/useApplySebLockMutation.ts";
import { useReleaseSebLockMutation } from "@/pages/(app)/exam/api/useReleaseSebLockMutation.ts";
import { useSebLockQuery } from "@/pages/(app)/exam/api/useSebLockQuery.ts";
import { notify } from "@/services/notifications/notify.ts";

export const useSebLockAction = (examId?: number) => {
    const { data: sebLockActive } = useSebLockQuery(computed(() => examId));
    const { mutateAsync: applySebLock } = useApplySebLockMutation();
    const { mutateAsync: releaseSebLock } = useReleaseSebLockMutation();

    const handleSebLockToggle = async () => {
        if (examId === undefined || sebLockActive.value === undefined) {
            return;
        }

        const toggleSebLock = sebLockActive.value
            ? releaseSebLock
            : applySebLock;
        try {
            await toggleSebLock(examId);
        } catch (error) {
            notify.serverError(error);
        }
    };

    return { sebLockActive, handleSebLockToggle };
};
