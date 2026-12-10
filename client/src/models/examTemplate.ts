import { z } from "zod";

import {
    zConfigurationNode,
    zEntityName,
    zExamTemplate,
    zIndicatorTemplate,
    zPageExamTemplate,
    zScreenProctoringSettings,
    zThreshold,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import {
    examTemplateClientGroupSchema,
    readableExamTemplateClientGroupSchema,
} from "@/models/clientGroup.ts";
import {
    colorCodec,
    isKnownEnumValue,
    requiredInt,
    tolerantEnum,
} from "@/models/codecs.ts";
import { INDICATOR_TYPE } from "@/models/indicator.ts";

const thresholdColorCodec = z.codec(zThreshold.shape.color, z.string(), {
    decode: (color, ctx) => {
        if (color === undefined) {
            ctx.issues.push({
                code: "custom",
                message: "Indicator threshold is missing its color",
                input: color,
            });
            return z.NEVER;
        }
        return z.decode(colorCodec, color);
    },
    encode: (color) => z.encode(colorCodec, color),
});

export const thresholdSchema = zThreshold.pick({ value: true }).extend({
    color: thresholdColorCodec,
});

export type Threshold = z.infer<typeof thresholdSchema>;

const supportedIndicatorTypeCodec = z.codec(
    zIndicatorTemplate.shape.type,
    z.enum([INDICATOR_TYPE.BATTERY_STATUS, INDICATOR_TYPE.WLAN_STATUS]),
    {
        decode: (type, ctx) => {
            if (
                type === INDICATOR_TYPE.BATTERY_STATUS ||
                type === INDICATOR_TYPE.WLAN_STATUS
            ) {
                return type;
            }
            ctx.issues.push({
                code: "custom",
                message: `Unsupported indicator template type: ${type}`,
                input: type,
            });
            return z.NEVER;
        },
        encode: (type) => type,
    },
);

export const indicatorSchema = zIndicatorTemplate.pick({ name: true }).extend({
    type: supportedIndicatorTypeCodec,
    thresholds: z.array(thresholdSchema),
});

export type Indicator = z.infer<typeof indicatorSchema>;

export const indicatorExistingSchema = indicatorSchema.extend({
    id: requiredInt(
        zIndicatorTemplate.shape.id,
        "Indicator template response is missing its id",
    ),
});

export type IndicatorExisting = z.infer<typeof indicatorExistingSchema>;

const examTemplateClientGroupsSchema = z.array(examTemplateClientGroupSchema);

// a read keeps the groups the GUI can only show; a write sends only the groups it handles
const readableExamTemplateClientGroupsSchema = z.array(
    readableExamTemplateClientGroupSchema,
);

const examAttributesAppSchema = z.object({
    enableScreenProctoring: z.string().optional(),
    spsCollectingStrategy: z.string().optional(),
    spsCollectingGroupName: z.string().optional(),
    spsCollectingGroupSize: z.string().optional(),
    spsSEBGroupsSelection: z.string().optional(),
    quitPassword: z.string().optional(),
});

const examAttributesCodec = z.codec(
    zExamTemplate.shape.EXAM_ATTRIBUTES,
    examAttributesAppSchema,
    {
        decode: (attributes) => attributes,
        encode: (attributes) =>
            Object.fromEntries(
                Object.entries(attributes).filter(
                    (entry): entry is [string, string] =>
                        entry[1] !== undefined,
                ),
            ),
    },
);

export type ExamAttribute = z.infer<typeof examAttributesCodec>;

const supporterCodec = z.codec(
    zExamTemplate.shape.supporter,
    z.array(z.string()),
    {
        decode: (supporter) => supporter ?? [],
        encode: (supporter) => supporter,
    },
);

const examTypeWire = zExamTemplate.shape.examType.unwrap();
const examTypeSchema = tolerantEnum(examTypeWire).optional();
export const EXAM_TEMPLATE_EXAM_TYPES = examTypeWire.options;

// the exam type a new exam takes from its template; the exam create doesn't offer a template whose
// type this GUI doesn't know (StepExamTemplate)
export const knownExamType = (examType: ExamTemplate["examType"]) =>
    examType !== undefined &&
    isKnownEnumValue(EXAM_TEMPLATE_EXAM_TYPES, examType)
        ? examType
        : undefined;

// an edit sends only the groups the GUI handles
export const examTemplateEditSchema = zExamTemplate
    .pick({
        name: true,
        description: true,
        configurationTemplateId: true,
        institutionalDefault: true,
        lmsIntegration: true,
        clientConfigurationId: true,
    })
    .extend({
        id: requiredInt(
            zExamTemplate.shape.id,
            "Exam template response is missing its id",
        ),
        institutionId: requiredInt(
            zExamTemplate.shape.institutionId,
            "Exam template response is missing its institution id",
        ),
        examType: examTypeSchema,
        supporter: supporterCodec,
        indicatorTemplates: z.array(indicatorExistingSchema),
        CLIENT_GROUP_TEMPLATES: examTemplateClientGroupsSchema,
        EXAM_ATTRIBUTES: examAttributesCodec,
    });

export type ExamTemplateEdit = z.infer<typeof examTemplateEditSchema>;

export const examTemplateSchema = examTemplateEditSchema.extend({
    CLIENT_GROUP_TEMPLATES: readableExamTemplateClientGroupsSchema,
});

export type ExamTemplate = z.infer<typeof examTemplateSchema>;

export type BasicSettings = Pick<
    ExamTemplate,
    | "name"
    | "description"
    | "examType"
    | "clientConfigurationId"
    | "configurationTemplateId"
    | "lmsIntegration"
    | "institutionalDefault"
> & {
    screenProctoringEnabled: boolean;
};

// TODO @andrei: this can be done with a zod codec on the exam template schema
// 0 is the API's "no connection configuration" sentinel; sending undefined omits the
// field from the PUT and leaves the stored value unchanged, so clearing must send 0.
export const toApiClientConfigurationId = (value?: string) =>
    value ? Number(value) : 0;

// TODO @andrei: this can be done with a zod codec on the exam template schema
export const toSelectableClientConfigurationId = (value?: number) =>
    value === undefined || value === 0 ? undefined : String(value);

export const examTemplateCreateSchema = zExamTemplate
    .pick({
        name: true,
        description: true,
        configurationTemplateId: true,
        institutionalDefault: true,
        lmsIntegration: true,
    })
    .extend({
        clientConfigurationId: z.int().positive(),
        examType: examTypeSchema,
        supporter: z.array(z.string()),
        indicatorTemplates: z.array(indicatorExistingSchema),
        CLIENT_GROUP_TEMPLATES: examTemplateClientGroupsSchema,
        EXAM_ATTRIBUTES: examAttributesCodec,
    });

export type ExamTemplateCreate = z.infer<typeof examTemplateCreateSchema>;

export const examTemplateListItemSchema = zExamTemplate
    .pick({
        name: true,
        description: true,
        configurationTemplateId: true,
        institutionalDefault: true,
        lmsIntegration: true,
        clientConfigurationId: true,
    })
    .extend({
        id: requiredInt(
            zExamTemplate.shape.id,
            "Exam template response is missing its id",
        ),
        examType: examTypeSchema,
    });

export type ExamTemplateListItem = z.infer<typeof examTemplateListItemSchema>;

export const examTemplatePageSchema = zPageExamTemplate
    .pick({
        number_of_pages: true,
        page_number: true,
        page_size: true,
        sort: true,
    })
    .extend({
        content: z.array(examTemplateListItemSchema).optional(),
    });

export type ExamTemplatePage = z.infer<typeof examTemplatePageSchema>;

export const examTemplateSelectionSchema = examTemplateListItemSchema.extend({
    supporter: supporterCodec,
    CLIENT_GROUP_TEMPLATES: readableExamTemplateClientGroupsSchema,
    EXAM_ATTRIBUTES: examAttributesCodec,
});

export type ExamTemplateSelection = z.infer<typeof examTemplateSelectionSchema>;

export const examTemplateSelectionPageSchema = zPageExamTemplate
    .pick({
        number_of_pages: true,
        page_number: true,
        page_size: true,
        sort: true,
    })
    .extend({
        content: z.array(examTemplateSelectionSchema).optional(),
    });

export type ExamTemplateSelectionPage = z.infer<
    typeof examTemplateSelectionPageSchema
>;

export const examTemplateNameSchema = zEntityName.pick({
    modelId: true,
    name: true,
});

export type ExamTemplateName = z.infer<typeof examTemplateNameSchema>;

export const examTemplateScreenProctoringSchema =
    zScreenProctoringSettings.pick({ spsSEBGroupsSelection: true });

// how screen proctoring groups the clients: all in one collecting group, or by their client groups
export const SCREEN_PROCTORING_COLLECTION_STRATEGY_VALUES =
    zScreenProctoringSettings.shape.spsCollectingStrategy.unwrap().options;
export type ScreenProctoringCollectionStrategy =
    (typeof SCREEN_PROCTORING_COLLECTION_STRATEGY_VALUES)[number];

export type ExamTemplateScreenProctoring = z.infer<
    typeof examTemplateScreenProctoringSchema
>;

export const configurationTemplateKeySchema = zConfigurationNode
    .pick({ name: true })
    .extend({
        id: requiredInt(
            zConfigurationNode.shape.id,
            "Configuration template response is missing its id",
        ),
    });

export type ConfigurationTemplateKey = z.infer<
    typeof configurationTemplateKeySchema
>;
