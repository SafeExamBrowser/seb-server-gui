import type { Page } from "@playwright/test";

import { test as base } from "../../shared/fixtures/wireWarnings.ts";
import { ProfileMenuModel } from "../../shared/page-models/layout/profile-menu.model.ts";
import { AnalyzeListModel } from "../../shared/page-models/models/analyze/analyze-list.model.ts";
import { ArchiveListModel } from "../../shared/page-models/models/archive/archive-list.model.ts";
import { AssessmentToolsListModel } from "../../shared/page-models/models/assessment-tool/assessment-tools-list.model.ts";
import { CertificatesListModel } from "../../shared/page-models/models/certificate/certificates-list.model.ts";
import { ConnectionConfigurationsListModel } from "../../shared/page-models/models/connection-configuration/connection-configurations-list.model.ts";
import { ExamModel } from "../../shared/page-models/models/exam/exam.model.ts";
import { ExamCreateModel } from "../../shared/page-models/models/exam/exam-create.model.ts";
import { ExamsListModel } from "../../shared/page-models/models/exam/exams-list.model.ts";
import { ExamTemplateModel } from "../../shared/page-models/models/exam-template/exam-template.model.ts";
import { ExamTemplateCreateModel } from "../../shared/page-models/models/exam-template/exam-template-create.model.ts";
import { MonitoringClientModel } from "../../shared/page-models/models/monitoring/monitoring-client.model.ts";
import { MonitoringClientsModel } from "../../shared/page-models/models/monitoring/monitoring-clients.model.ts";
import { MonitoringListModel } from "../../shared/page-models/models/monitoring/monitoring-list.model.ts";
import { MonitoringOverviewModel } from "../../shared/page-models/models/monitoring/monitoring-overview.model.ts";
import { LoginPageModel } from "../../shared/page-models/models/user-account/login-page.model.ts";
import { UserAccountRegisterModel } from "../../shared/page-models/models/user-account/user-account-register.model.ts";
import { loginAsTestAdmin } from "../../utils/authenticate.ts";

type Fixtures = {
    // a fixed browser clock (ISO date-time) for a spec whose page defaults to "now", set before the
    // login so the app schedules its token refresh on the same clock (test.use({ browserTime }))
    browserTime?: string;
    // the page, logged in as testmain once per test, however many models a spec combines
    loggedInPage: Page;
    login: LoginPageModel;
    register: UserAccountRegisterModel;
    profileMenu: ProfileMenuModel;
    examTemplateCreate: ExamTemplateCreateModel;
    examTemplate: ExamTemplateModel;
    certificates: CertificatesListModel;
    connectionConfigurations: ConnectionConfigurationsListModel;
    assessmentTools: AssessmentToolsListModel;
    exams: ExamsListModel;
    archiveExams: ArchiveListModel;
    examCreate: ExamCreateModel;
    exam: ExamModel;
    monitoringExams: MonitoringListModel;
    monitoringOverview: MonitoringOverviewModel;
    monitoringClients: MonitoringClientsModel;
    monitoringClient: MonitoringClientModel;
    analyzeExams: AnalyzeListModel;
};

export const test = base.extend<Fixtures>({
    browserTime: [undefined, { option: true }],

    loggedInPage: async ({ page, browserTime }, use) => {
        if (browserTime) {
            await page.clock.setFixedTime(browserTime);
        }
        await loginAsTestAdmin(page);
        await use(page);
    },

    login: async ({ page }, use) => {
        await use(new LoginPageModel(page));
    },

    register: async ({ page }, use) => {
        await use(new UserAccountRegisterModel(page));
    },

    profileMenu: async ({ page }, use) => {
        await use(new ProfileMenuModel(page));
    },

    examTemplateCreate: async ({ page }, use) => {
        await loginAsTestAdmin(page);
        await use(new ExamTemplateCreateModel(page));
    },

    examTemplate: async ({ page }, use) => {
        // await loginAsTestAdmin(page);
        await use(new ExamTemplateModel(page));
    },

    certificates: async ({ page }, use) => {
        await loginAsTestAdmin(page);
        await use(new CertificatesListModel(page));
    },

    connectionConfigurations: async ({ page }, use) => {
        await loginAsTestAdmin(page);
        await use(new ConnectionConfigurationsListModel(page));
    },

    assessmentTools: async ({ page }, use) => {
        await loginAsTestAdmin(page);
        await use(new AssessmentToolsListModel(page));
    },

    exams: async ({ loggedInPage }, use) => {
        await use(new ExamsListModel(loggedInPage));
    },

    archiveExams: async ({ loggedInPage }, use) => {
        await use(new ArchiveListModel(loggedInPage));
    },

    examCreate: async ({ loggedInPage }, use) => {
        await use(new ExamCreateModel(loggedInPage));
    },

    exam: async ({ loggedInPage }, use) => {
        await use(new ExamModel(loggedInPage));
    },

    monitoringExams: async ({ loggedInPage }, use) => {
        await use(new MonitoringListModel(loggedInPage));
    },

    monitoringOverview: async ({ loggedInPage }, use) => {
        await use(new MonitoringOverviewModel(loggedInPage));
    },

    monitoringClients: async ({ loggedInPage }, use) => {
        await use(new MonitoringClientsModel(loggedInPage));
    },

    monitoringClient: async ({ loggedInPage }, use) => {
        await use(new MonitoringClientModel(loggedInPage));
    },

    analyzeExams: async ({ loggedInPage }, use) => {
        await use(new AnalyzeListModel(loggedInPage));
    },
});

export { expect } from "@playwright/test";
