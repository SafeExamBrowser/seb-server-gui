import { ScreenshotData } from "@/models/screen-proctoring/session.ts";
import * as apiService from "@/services/apiService";

const SCREENSHOT_URL = "sps/proctoring/screenshot/";

export async function getLatestImageLink(
    screenshot: ScreenshotData | undefined,
): Promise<string> {
    if (screenshot == null) return "";

    const link = SCREENSHOT_URL + screenshot.uuid;

    try {
        const response = await apiService.getImage({
            url: link,
            options: {
                _authType: "sps",
            },
        });
        return URL.createObjectURL(response.data);
    } catch {
        return "";
    }
}

export async function getSpecificImageLink(
    screenshot: ScreenshotData | undefined,
    timestamp: string,
): Promise<string> {
    if (screenshot == null) return "";

    const link = SCREENSHOT_URL + screenshot.uuid + "/" + timestamp;

    try {
        const response = await apiService.getImage({
            url: link,
            options: {
                _authType: "sps",
            },
        });
        return URL.createObjectURL(response.data);
    } catch {
        return "";
    }
}
