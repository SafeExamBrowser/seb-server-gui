import { ref, watch } from "vue";
import { useRouter } from "vue-router";

import { useAuthStore } from "@/composables/store/useAuthStore.ts";
import * as authenticationService from "@/services/authenticationService.ts";
import { toAppError } from "@/services/errors/toAppError.ts";

export const useLogin = () => {
    const errorI18nKey = ref<string>();
    const loading = ref(false);
    const router = useRouter();
    const authStore = useAuthStore();

    const login = async (username: string, password: string) => {
        errorI18nKey.value = undefined;
        loading.value = true;

        try {
            const authResponse = await authenticationService.authorize({
                userName: username,
                password: password,
            });

            authStore.updateAuthData(authResponse);
        } catch (err) {
            const appError = toAppError(err);
            const status =
                appError.kind === "rate-limit"
                    ? 429
                    : "status" in appError
                      ? appError.status
                      : undefined;
            errorI18nKey.value = status === 401 ? "login-error" : "api-error";
        } finally {
            loading.value = false;
        }
    };

    const handleRefreshBeforeChange = (refreshBefore?: string) => {
        if (refreshBefore) {
            router.push({ name: "/(app)/" });
        }
    };

    // also covers users that are already logged in or log in in another tab
    watch(() => authStore.refreshBefore, handleRefreshBeforeChange, {
        immediate: true,
    });

    return { errorI18nKey, loading, login };
};
