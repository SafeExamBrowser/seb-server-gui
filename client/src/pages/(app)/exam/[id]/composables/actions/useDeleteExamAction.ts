import { useRouter } from "vue-router";

import { useDeleteExamMutation } from "@/pages/(app)/exam/api/useDeleteExamMutation.ts";
import { notify } from "@/services/notifications/notify.ts";

export const useDeleteExamAction = (examId?: number) => {
    const router = useRouter();

    const { mutateAsync: deleteExam } = useDeleteExamMutation();

    const handleDeleteExam = async () => {
        if (examId === undefined) {
            return;
        }

        try {
            await deleteExam(examId);
        } catch (error) {
            notify.serverError(error);
            return;
        }

        await router.push({ name: "/(app)/exam/" });
    };

    return { handleDeleteExam };
};
