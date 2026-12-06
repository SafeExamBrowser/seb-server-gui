import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

// A connection configuration without an encryption password downloads in SEB's plain format: gzip
// around the header "plnd" and the gzipped SEB settings, an XML property list.
const PLAIN_HEADER = "plnd";

// resolves with the SEB settings (XML) of the downloaded connection configuration at the given path
export async function readConnectionConfigurationFile(path: string) {
    const plain = gunzipSync(await readFile(path));
    const header = plain.subarray(0, PLAIN_HEADER.length).toString("utf8");
    if (header !== PLAIN_HEADER) {
        throw new Error(`Not a plain SEB configuration file: header ${header}`);
    }
    return gunzipSync(plain.subarray(PLAIN_HEADER.length)).toString("utf8");
}
