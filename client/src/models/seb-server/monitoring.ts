export type SingleConnection = {
    miss: boolean;
    pnot: boolean;
    iVal: {
        id: number;
        val: number;
    }[];
    cg: number[];
    cdat: {
        clientAddress: string;
        connectionToken: string;
        examId: number;
        examUserSessionId: string;
        id: number;
        institutionId: number;
        seb_info: string;
        status: string;
    };
};

export type ClientNotification = {
    id: number;
    clientConnectionId: number;
    type: string;
    timestamp: number;
    serverTime: number;
    numericValue: number;
    text: string;
    notificationType: string;
};

export type ClientEvent = {
    id: number;
    clientConnectionId: number;
    institutionId: number;
    examId: number;
    examUserSessionId: string;
    type: string;
    timestamp: number;
    serverTime: number;
    text: string;
    value: string;
    numericValue: number;
    notificationType: string;
};

export type ClientEventResponse = {
    number_of_pages: number;
    page_number: number;
    page_size: number;
    content: ClientEvent[];
    complete: boolean;
};
