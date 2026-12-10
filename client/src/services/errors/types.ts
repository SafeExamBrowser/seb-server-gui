import type { WireIssue } from "@/models/types.ts";
import type { APIMessage } from "@/services/errors/apiMessage.ts";

export type { APIMessage, WireIssue };

export type BackendFieldError = {
    apiMessage: APIMessage;
    domain?: string;
    backendField?: string;
    frontendField?: string;
    rule?: string;
    ruleParams: string[];
};

export type AppError =
    | {
          kind: "backend";
          status?: number;
          method?: string;
          url?: string;
          messages: APIMessage[];
          fieldErrors: BackendFieldError[];
          globalMessages: APIMessage[];
          raw: unknown;
      }
    | {
          kind: "rate-limit";
          status: 429;
          code?: string;
          method?: string;
          url?: string;
          raw: unknown;
      }
    | {
          kind: "network";
          message: string;
          method?: string;
          url?: string;
          raw: unknown;
      }
    | {
          kind: "unreadable";
          issues: WireIssue[];
          entityId?: string;
          method?: string;
          url?: string;
          raw: unknown;
      }
    | {
          // a save would send data that doesn't match the model, so nothing was sent
          kind: "unsavable";
          issues: WireIssue[];
          method?: string;
          url?: string;
          raw: unknown;
      }
    | {
          kind: "unknown";
          message: string;
          status?: number;
          method?: string;
          url?: string;
          raw: unknown;
      };

export type BackendFieldAliasMap = Record<string, string>;
export type BackendFieldErrorMap = Record<string, string[]>;
