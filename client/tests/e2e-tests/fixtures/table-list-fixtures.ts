import { test as base } from "@playwright/test";

import { ProfileMenuModel } from "../../shared/page-models/layout/profile-menu.model.ts";
import { ArchiveListModel } from "../../shared/page-models/models/archive/archive-list.model.ts";
import { AssessmentToolsListModel } from "../../shared/page-models/models/assessment-tool/assessment-tools-list.model.ts";
import { CertificatesListModel } from "../../shared/page-models/models/certificate/certificates-list.model.ts";
import { ConnectionConfigurationsListModel } from "../../shared/page-models/models/connection-configuration/connection-configurations-list.model.ts";
import { ExamsListModel } from "../../shared/page-models/models/exam/exams-list.model.ts";
import { ExamTemplateModel } from "../../shared/page-models/models/exam-template/exam-template.model.ts";
import { ExamTemplateCreateModel } from "../../shared/page-models/models/exam-template/exam-template-create.model.ts";
import { LoginPageModel } from "../../shared/page-models/models/user-account/login-page.model.ts";
import { UserAccountRegisterModel } from "../../shared/page-models/models/user-account/user-account-register.model.ts";
import { loginAsTestAdmin } from "../../utils/authenticate.ts";

type Fixtures = {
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
};

export const test = base.extend<Fixtures>({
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

    exams: async ({ page }, use) => {
        await loginAsTestAdmin(page);
        await use(new ExamsListModel(page));
    },

    archiveExams: async ({ page }, use) => {
        await loginAsTestAdmin(page);
        await use(new ArchiveListModel(page));
    },
});

export { expect } from "@playwright/test";
