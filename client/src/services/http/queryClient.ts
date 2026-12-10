import { QueryClient } from "@tanstack/vue-query";

import { UnreadableResponseError } from "@/services/errors/wireErrors.ts";

// TODO @andrei: consider using the TanStackQuery default options here
// - they are generally chosen for a good reason
// - deviating from them creates more problems than it solves
// - if anything, the options should only be overridden for specific queries, not globally
export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // a response the GUI can't read won't become readable on a retry
            retry: (failureCount, error) =>
                !(error instanceof UnreadableResponseError) && failureCount < 1,
        },
    },
});
