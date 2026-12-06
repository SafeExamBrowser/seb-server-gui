import { z } from "zod";

import {
    zCheckSebRestrictionResponse,
    zSebRestriction,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";

// The keys a SEB client presents to the assessment tool of an exam (the SEB keys box). The save sends
// the restriction back as it was read, with the changed browser exam keys: the backend replaces the
// stored additional properties with the ones it gets.
export const sebRestrictionSchema = zSebRestriction.pick({
    configKeys: true,
    browserExamKeys: true,
    additionalProperties: true,
});
export type SebRestriction = z.infer<typeof sebRestrictionSchema>;

// the additional property that holds the browser exam key SEB Server generates for a Moodle with the
// SEB Server plugin
const ALTERNATIVE_BROWSER_EXAM_KEY = "ALTERNATIVE_SEB_BEK";

export const getAlternativeBrowserExamKey = (sebRestriction: SebRestriction) =>
    sebRestriction.additionalProperties?.[ALTERNATIVE_BROWSER_EXAM_KEY];

// whether the SEB lock (the SEB restriction on the assessment tool) is applied
export const sebLockAppliedSchema = zCheckSebRestrictionResponse;
