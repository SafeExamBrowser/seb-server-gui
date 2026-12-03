export const CLIENT_GROUP_FIELD = {
    name: "name",
    type: "type",
    ipRangeStart: "ip4RangeStart",
    ipRangeEnd: "ip4RangeEnd",
    clientOS: "clientOS",
    nameRangeStartLetter: "nameRangeStartLetter",
    nameRangeEndLetter: "nameRangeEndLetter",
    screenProctoringEnabled: "screenProctoringEnabled",
} as const;

export const clientGroupsTableConfig = {
    testIdBase: "client-groups",
} as const;
