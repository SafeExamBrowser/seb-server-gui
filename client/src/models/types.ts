export type ServerTablePaging = {
    page: number;
    itemsPerPage: number;
    // TODO @andrei: this should use the SortOrder type, which is stricter (the key can't be any string, but just some specific strings)
    sortBy: { key: string; order: string }[];
};

export type SettingsFilterOption = {
    label: string;
    value: string;
};

export type SettingsFilterDefinition = {
    key: string;
    title: string;
    options: SettingsFilterOption[];
    visible?: boolean;
};

export type GridSize = {
    title: string;
    value: number;
};

export type NavigationItem = {
    title: string;
    route: string;
    icon: string;
};

// a field of a response the GUI couldn't read, e.g. "content[3].quizName"
export type WireIssue = { path: string; message: string };

// an entity, or a row of a list, whose data doesn't match the model (services/errors/wireCodec.ts)
export type UnexpectedEntry = {
    entityId?: string;
    name?: string;
    // the position of the row in the list response
    index?: number;
    // the GUI can't identify or read the row at all, so the list doesn't show it
    skipped?: boolean;
    issues: WireIssue[];
};
