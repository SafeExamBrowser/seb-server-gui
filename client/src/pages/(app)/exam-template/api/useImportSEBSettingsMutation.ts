import { useMutation } from "@tanstack/vue-query";

import type { SEBSettingsImportRequest } from "@/models/configurationNode.ts";
import { importSEBSettings } from "@/services/seb-server/configurationNodeService.ts";

export const useImportSEBSettingsMutation = () =>
    useMutation({
        mutationFn: (request: SEBSettingsImportRequest) =>
            importSEBSettings(request),
    });
