import { ref, watch } from "vue";

import { useAuthStore } from "@/composables/store/useAuthStore";
import { useLogout } from "@/composables/useLogout";
import * as authenticationService from "@/services/authenticationService";
import { setTokenRefreshPromise } from "@/services/http/configureApiAxios.ts";

const REFRESH_SAFETY_MARGIN_MILLISECONDS = 60 * 1000; // 60 seconds in milliseconds
const TAB_SYNC_MILLISECONDS = 200;

// refresh tokens can only be used once, so only one tab may refresh at a time
const runInOneTabAtATime = async (callback: () => Promise<void>) => {
    // the Web Locks API is not available on plain http
    if (!("locks" in navigator)) {
        return callback();
    }

    await navigator.locks.request("auth-token-refresh", callback);
};

export const useTokenRefresh = () => {
    const authStore = useAuthStore();
    const timerRef = ref<Awaited<ReturnType<typeof setTimeout>>>();

    const refresh = async () => {
        const sebRefreshToken = authStore.sebRefreshToken;
        const spsRefreshToken = authStore.spRefreshToken;
        const refreshBefore = authStore.refreshBefore;
        const hasChangedMeanwhile = () =>
            authStore.refreshBefore !== refreshBefore;

        if (!sebRefreshToken || !spsRefreshToken) {
            // one of the refresh tokens is missing:
            // - this should not happen in practice
            // - but as a safety measure, we ensure that the user is properly logged out in that case
            useLogout().logout();
            return;
        }

        await runInOneTabAtATime(async () => {
            if (hasChangedMeanwhile()) {
                return;
            }

            try {
                const refreshResponse = await authenticationService.refresh({
                    sebRefreshToken,
                    spsRefreshToken,
                });

                if (!hasChangedMeanwhile()) {
                    authStore.updateAuthData(refreshResponse);
                    // keep the lock until the new tokens have reached the other tabs
                    await new Promise((resolve) =>
                        setTimeout(resolve, TAB_SYNC_MILLISECONDS),
                    );
                }
            } catch {
                // the new tokens of another tab may only arrive here after we got the lock
                if (!hasChangedMeanwhile()) {
                    useLogout().logout(true);
                }
            }
        });
    };

    const replaceRefreshTimer = (millisecondsUntilRefresh?: number) => {
        if (timerRef.value) {
            clearTimeout(timerRef.value);
            timerRef.value = undefined;
        }

        if (millisecondsUntilRefresh) {
            timerRef.value = setTimeout(refresh, millisecondsUntilRefresh);
        }
    };

    const handleRefreshBeforeChange = (
        newRefreshBefore?: string,
        oldRefreshBefore?: string,
    ) => {
        if (!newRefreshBefore) {
            // user is not logged in – no refresh timer needed
            replaceRefreshTimer(undefined);

            if (oldRefreshBefore) {
                // logged out, possibly in another tab
                useLogout().logout(true);
            }
            return;
        }

        const millisecondsUntilExpiration =
            new Date(newRefreshBefore).getTime() - new Date().getTime();

        if (millisecondsUntilExpiration <= 0) {
            // refresh token is already expired - refresh now, blocking all other authenticated requests
            setTokenRefreshPromise(
                refresh().finally(() => {
                    // unblock all other authenticated requests again
                    setTokenRefreshPromise(undefined);
                }),
            );
            return;
        }

        if (millisecondsUntilExpiration <= REFRESH_SAFETY_MARGIN_MILLISECONDS) {
            // refresh token is about to expire – refresh now!
            refresh();
            return;
        }

        // refresh token is still valid – start a refresh timer
        replaceRefreshTimer(
            millisecondsUntilExpiration - REFRESH_SAFETY_MARGIN_MILLISECONDS,
        );
    };

    watch(() => authStore.refreshBefore, handleRefreshBeforeChange, {
        immediate: true, // this let's us react to the initial value too
    });
};
