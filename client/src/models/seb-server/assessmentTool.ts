// Legacy assessment-tool (LMS setup) read type still consumed by the not-yet-migrated
// exam domain via assessmentToolInfoService.ts. The assessment-tool domain itself uses the
// HeyAPI boundary model in @/models/assessmentTool.ts.
export type AssessmentTool = {
    id: number;
    institutionId: number;
    name: string;
    lmsType: string;
    lmsUrl: string;
    lmsClientname: string;
    lmsClientsecret: string;
    lmsRestApiToken: string;
    lmsProxyHost?: string;
    lmsProxyPort?: number;
    lmsProxyAuthUsername?: string;
    lmsProxyAuthSecret?: string;
    active: boolean;
    updateTime: number;
    connectionId: string;
    integrationActive: boolean;
};
