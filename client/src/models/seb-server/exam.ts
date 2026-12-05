export type ExamAdditionalAttributes = {
    SIGNATURE_KEY_SALT: string;
    ADDITIONAL_QUIZ_ATTRIBUTES: string;
    quiz_start_url: string;
    quiz_description: string;
    SCREEN_PROCTORING_SETTINGS: string;
    enableScreenProctoring?: string;
    spsCollectingGroupName?: string;
    SIGNATURE_KEY_CHECK_ENABLED: string;
    NUMERICAL_TRUST_THRESHOLD: string;
    DEFAULT_CONNECTION_CONFIGURATION: string | null;
};

export type Exam = {
    id: number;
    institutionId: number;
    lmsSetupId: number;
    externalId: string;
    lmsAvailable: boolean;
    quizName: string;
    quizStartTime: string;
    quizEndTime: string;
    type: string;
    owner: string;
    supporter: string[];
    status: string;
    lmsSebRestriction: boolean;
    active: boolean;
    examTemplateId: number;
    lastModified: number;
    additionalAttributes: ExamAdditionalAttributes;
    quiz_description: string;
    quiz_start_url: string;
    quitPassword?: string;
    followupId: number | null;
    excludeFromDeletion: boolean;
};

export type Exams = {
    number_of_pages: number;
    page_number: number;
    page_size: number;
    content: Exam[];
};
