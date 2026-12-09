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

// what a service knows about the request whose response it decodes (the axios config)
export type WireRequest = { method?: string; url?: string };

// a field of a response the GUI couldn't read, e.g. "content[3].quizName"
export type WireIssue = { path: string; message: string };

// a row of a list response the GUI couldn't read and skipped
export type SkippedRow = {
    index: number;
    entityId?: string;
    issues: WireIssue[];
};

// a page of a list response, with the rows the GUI skipped (services/errors/wireCodec.ts)
export type DecodedPage<T> = T & { skipped: SkippedRow[] };
