import { defineStore } from "pinia";
import { ref } from "vue";

import type { ClientGroupExisting } from "@/models/clientGroup.ts";

const getInitialState = () => ({
    selectedClientGroups: [],
});

export const useStepClientGroupsStore = defineStore(
    "createExam_stepClientGroups",
    () => {
        const selectedClientGroups = ref<ClientGroupExisting[]>(
            getInitialState().selectedClientGroups,
        );

        const $reset = () => {
            selectedClientGroups.value = getInitialState().selectedClientGroups;
        };

        return {
            selectedClientGroups,
            $reset,
        };
    },
);
