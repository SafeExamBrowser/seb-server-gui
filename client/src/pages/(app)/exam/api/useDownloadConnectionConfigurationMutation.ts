import { useMutation } from "@tanstack/vue-query";

import { downloadConnectionConfiguration } from "@/services/seb-server/connectionConfigurationService.ts";

// A mutation, not a query: the download is a user action the backend logs, and the file isn't kept.
export const useDownloadConnectionConfigurationMutation = () =>
    useMutation({
        mutationFn: ({
            connectionConfigurationId,
            examId,
        }: {
            connectionConfigurationId: number;
            examId: number;
        }) =>
            downloadConnectionConfiguration(connectionConfigurationId, examId),
    });
