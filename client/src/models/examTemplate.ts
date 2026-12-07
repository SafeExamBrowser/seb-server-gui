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
import { examTemplateClientGroupSchema } from "@/models/clientGroup.ts";
import {
    colorCodec,
    isKnownEnumValue,
    requiredInt,
    tolerantEnum,
    withUnknownValues,
} from "@/models/codecs.ts";
import { ExamTypeEnum } from "@/models/seb-server/examFiltersEnum.ts";
import { IndicatorEnum } from "@/models/seb-server/monitoringEnums.ts";
import type { DecodedPage } from "@/models/types.ts";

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
    z.enum([IndicatorEnum.BATTERY_STATUS, IndicatorEnum.WLAN_STATUS]),
    {
        decode: (type, ctx) => {
            if (type === "BATTERY_STATUS") {
                return IndicatorEnum.BATTERY_STATUS;
            }
            if (type === "WLAN_STATUS") {
                return IndicatorEnum.WLAN_STATUS;
            }
            ctx.issues.push({
                code: "custom",
                message: `Unsupported indicator template type: ${type}`,
                input: type,
            });
            return z.NEVER;
        },
        encode: (type) =>
            type === IndicatorEnum.BATTERY_STATUS
                ? "BATTERY_STATUS"
                : "WLAN_STATUS",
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

type WireExamType = NonNullable<z.infer<typeof zExamTemplate.shape.examType>>;

const EXAM_TYPE_FROM_WIRE: Record<WireExamType, ExamTypeEnum> = {
    UNDEFINED: ExamTypeEnum.UNDEFINED,
    MANAGED: ExamTypeEnum.MANAGED,
    BYOD: ExamTypeEnum.BYOD,
    VDI: ExamTypeEnum.VDI,
};

const EXAM_TYPE_TO_WIRE: Record<ExamTypeEnum, WireExamType> = {
    [ExamTypeEnum.UNDEFINED]: "UNDEFINED",
    [ExamTypeEnum.MANAGED]: "MANAGED",
    [ExamTypeEnum.BYOD]: "BYOD",
    [ExamTypeEnum.VDI]: "VDI",
};

const WIRE_EXAM_TYPES = zExamTemplate.shape.examType.unwrap().options;
export const EXAM_TEMPLATE_EXAM_TYPES = Object.values(ExamTypeEnum);

// the exam type a new exam takes from its template; the exam create doesn't offer a template whose
// type this GUI doesn't know (StepExamTemplate)
export const knownExamType = (examType: ExamTemplate["examType"]) =>
    examType !== undefined &&
    isKnownEnumValue(EXAM_TEMPLATE_EXAM_TYPES, examType)
        ? examType
        : undefined;

const examTypeCodec = z.codec(
    tolerantEnum(zExamTemplate.shape.examType.unwrap()).optional(),
    withUnknownValues(z.enum(ExamTypeEnum)).optional(),
    {
        decode: (examType) => {
            if (examType === undefined) {
                return undefined;
            }
            return isKnownEnumValue(WIRE_EXAM_TYPES, examType)
                ? EXAM_TYPE_FROM_WIRE[examType]
                : examType;
        },
        encode: (examType, ctx) => {
            if (examType === undefined) {
                return undefined;
            }
            if (isKnownEnumValue(EXAM_TEMPLATE_EXAM_TYPES, examType)) {
                return EXAM_TYPE_TO_WIRE[examType];
            }
            ctx.issues.push({
                code: "custom",
                message: `Can't write the exam type "${examType}", which this version of the GUI doesn't know`,
                input: examType,
            });
            return z.NEVER;
        },
    },
);

export const examTemplateSchema = zExamTemplate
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
        examType: examTypeCodec,
        supporter: supporterCodec,
        indicatorTemplates: z.array(indicatorExistingSchema),
        CLIENT_GROUP_TEMPLATES: examTemplateClientGroupsSchema,
        EXAM_ATTRIBUTES: examAttributesCodec,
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
        examType: examTypeCodec,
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
        examType: examTypeCodec,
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

export type ExamTemplatePage = DecodedPage<
    z.infer<typeof examTemplatePageSchema>
>;

export const examTemplateSelectionSchema = examTemplateListItemSchema.extend({
    supporter: supporterCodec,
    CLIENT_GROUP_TEMPLATES: examTemplateClientGroupsSchema,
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

export type ExamTemplateSelectionPage = DecodedPage<
    z.infer<typeof examTemplateSelectionPageSchema>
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
