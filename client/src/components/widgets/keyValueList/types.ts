import { Threshold } from "@/models/examTemplate.ts";
import type { InvalidValue } from "@/models/invalidValue.ts";

export type KeyValueItemValue =
    | {
          type: "string";
          value: string;
      }
    | {
          type: "boolean";
          value: boolean;
      }
    | {
          type: "thresholds";
          value: Threshold[];
      }
    | {
          type: "password";
          value: string;
      }
    | {
          type: "link";
          value: string;
      }
    | {
          type: "invalid";
          value: InvalidValue;
      };

export type KeyValueItem = {
    key: string;
} & (
    | {
          type: "basic";
          label: string;
          value: KeyValueItemValue;
      }
    | {
          type: "collection";
          items: (KeyValueItem & { type: "basic" })[];
      }
);
