// Constants only: the e2e tests read the stored tokens through the same keys.
export const AUTH_STORAGE_KEY_PREFIX = "auth___";

export type AuthStorageItemName =
    | "sebAccessToken"
    | "sebRefreshToken"
    | "spAccessToken"
    | "spRefreshToken"
    | "refreshBefore";
