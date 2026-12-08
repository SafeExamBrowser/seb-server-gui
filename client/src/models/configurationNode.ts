import { z } from "zod";

import { zConfigurationNode } from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { isoDateTimeCodec, requiredInt } from "@/models/codecs.ts";

// Read model of a configuration node (an exam configuration or a configuration template): the SEB
// settings boxes show who changed it last.
export const configurationNodeSchema = zConfigurationNode
    .pick({
        name: true,
        lastUpdateUserName: true,
    })
    .extend({
        id: requiredInt(
            zConfigurationNode.shape.id,
            "Configuration node response is missing its id",
        ),
        lastUpdateTime: isoDateTimeCodec.optional(),
    });
export type ConfigurationNode = z.infer<typeof configurationNodeSchema>;

// The import endpoint takes the raw file bytes as the request body; the file name and the optional
// passwords travel as headers.
export type SEBSettingsImportRequest = {
    configurationNodeId: number;
    file: File;
    password?: string;
    quitPassword?: string;
};
