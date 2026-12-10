import { Ref } from "vue";

import { CrudTableAccess } from "@/components/widgets/crudTable/types.ts";
import {
    ClientGroup,
    ClientGroupExisting,
    clientGroupExistingSchema,
    clientGroupSchema,
    ClientOS,
    ReadableClientGroup,
} from "@/models/clientGroup.ts";
import type { ScreenProctoringCollectionStrategy } from "@/models/examTemplate.ts";
import {
    ClientGroupFallback,
    FALLBACK_GROUP_TYPE_LABEL_I18N_KEYS,
} from "@/utils/clientGroup.ts";

export type { RuleAliases } from "vuetify/lib/composables/rules/rules.js";

export type ClientGroupTransient = {
    id?: number; // absent for new groups; present (real id) only when editing
    name?: string;
    screenProctoringEnabled: boolean;
    type?: ClientGroup["type"];
    ipRangeStart?: string;
    ipRangeEnd?: string;
    clientOS?: ClientOS;
    nameRangeStartLetter?: string;
    nameRangeEndLetter?: string;
};

export type ClientGroupForTable = ReadableClientGroup | ClientGroupFallback;

export const isFallbackGroup = (
    item: ClientGroupForTable,
): item is ClientGroupFallback =>
    item.type === "SCREEN_PROCTORING_FALLBACK" ||
    item.type === "SCREEN_PROCTORING_SINGLE";

export const isScreenProctoringAllowedForGroups = (
    enabled: boolean,
    strategy?: ScreenProctoringCollectionStrategy,
) => enabled && strategy !== "EXAM";

export const TYPE_LABEL_I18N_KEYS: Record<
    (ClientGroupExisting | ClientGroupFallback)["type"],
    string
> = {
    IP_V4_RANGE: "clientGroups.fields.type.types.IP_V4_RANGE",
    CLIENT_OS: "clientGroups.fields.type.types.CLIENT_OS",
    NAME_ALPHABETICAL_RANGE:
        "clientGroups.fields.type.types.NAME_ALPHABETICAL_RANGE",
    ...FALLBACK_GROUP_TYPE_LABEL_I18N_KEYS,
};

// zod.parse does two things in both converters below:
// 1. validate the schema (throws if the transient is not a valid client group;
//    should never happen given form validation, but catches form-validation gaps)
// 2. strip superfluous properties (e.g. remove `clientOS` if `type` is not CLIENT_OS)
export const clientGroupTransientToClientGroup = (
    clientGroupTransient: ClientGroupTransient,
): ClientGroup => clientGroupSchema.parse(clientGroupTransient);

export const clientGroupTransientToClientGroupExisting = (
    clientGroupTransient: ClientGroupTransient,
): ClientGroupExisting => clientGroupExistingSchema.parse(clientGroupTransient);

export type ClientGroupsTableDeps = {
    // a group the GUI can only show is listed without actions
    clientGroups: Ref<ReadableClientGroup[]>;
    screenProctoring: {
        enabled: Ref<boolean>;
        collectionStrategy: Ref<ScreenProctoringCollectionStrategy>;
        fallbackGroupName?: Ref<string | undefined>;
    };
    access?: CrudTableAccess;
    createItem: (item: ClientGroup) => Promise<void>;
    updateItem: (item: ClientGroupExisting) => Promise<void>;
    deleteItem: (item: ClientGroupExisting) => Promise<void>;
    confirmDelete?: boolean;
};
