import { computed } from "vue";

import {
    CLIENT_INSTRUCTION_TYPE,
    type ClientActionTarget,
} from "@/models/monitoringConnection.ts";
import { useDisableConnectionsMutation } from "@/pages/(app)/monitoring/[examId]/client/api/useDisableConnectionsMutation.ts";
import { useRegisterInstructionMutation } from "@/pages/(app)/monitoring/[examId]/client/api/useRegisterInstructionMutation.ts";
import { useUnlockScreensMutation } from "@/pages/(app)/monitoring/[examId]/client/api/useUnlockScreensMutation.ts";
import { MonitoringBulkActionEnum } from "@/pages/(app)/monitoring/[examId]/client/types.ts";

// The actions on SEB clients, for the bulk actions of the clients table and the actions of the client
// detail page.
export function useClientActions() {
    const {
        mutateAsync: registerInstruction,
        isPending: isRegisteringInstruction,
    } = useRegisterInstructionMutation();
    const { mutateAsync: unlockScreens, isPending: isUnlockingScreens } =
        useUnlockScreensMutation();
    const {
        mutateAsync: disableConnections,
        isPending: isDisablingConnections,
    } = useDisableConnectionsMutation();

    const isPending = computed(
        () =>
            isRegisteringInstruction.value ||
            isUnlockingScreens.value ||
            isDisablingConnections.value,
    );

    function applyClientAction({
        examId,
        action,
        connectionTokens,
        lockMessage = "",
    }: ClientActionTarget & {
        action: MonitoringBulkActionEnum;
        lockMessage?: string;
    }) {
        switch (action) {
            case MonitoringBulkActionEnum.LOCK:
                return registerInstruction({
                    examId,
                    type: CLIENT_INSTRUCTION_TYPE.SEB_FORCE_LOCK_SCREEN,
                    connectionTokens,
                    attributes: { message: lockMessage },
                });
            case MonitoringBulkActionEnum.QUIT:
                return registerInstruction({
                    examId,
                    type: CLIENT_INSTRUCTION_TYPE.SEB_QUIT,
                    connectionTokens,
                });
            case MonitoringBulkActionEnum.UNLOCK:
                return unlockScreens({ examId, connectionTokens });
            case MonitoringBulkActionEnum.CANCEL:
                return disableConnections({ examId, connectionTokens });
        }
    }

    return { applyClientAction, isPending };
}
