import { z } from "zod";

import { zGuiAbilities } from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { tolerantEnum } from "@/models/codecs.ts";

const { shape } = zGuiAbilities;

// A newer backend may grant abilities this GUI doesn't know; they never match a check.
export const guiAbilitiesSchema = zGuiAbilities
    .pick({ components: true, actions: true })
    .extend({
        components: z.array(tolerantEnum(shape.components.element)),
        actions: z.array(tolerantEnum(shape.actions.element)),
    });
export type GuiAbilities = z.infer<typeof guiAbilitiesSchema>;

export const GUIComponent = shape.components.element.enum;
export type GUIComponent = (typeof GUIComponent)[keyof typeof GUIComponent];

export const GUIAction = shape.actions.element.enum;
export type GUIAction = (typeof GUIAction)[keyof typeof GUIAction];
