import { useAuthStore } from "@/composables/store/useAuthStore.ts";
import { ScreenshotData } from "@/models/screen-proctoring/session.ts";

export function getLatestImageLink(
    screenshot: ScreenshotData | undefined,
    timestamp: string,
): string {
    const authStore = useAuthStore();

    if (screenshot == null) return "";

    // TODO SEBSERV-1085 anhefti: this should not return the URL with the access token as query param
    //      but instead it should download the binary image directly and show it if possible
    //      It seems to be possible but only when converted to base64. This then will probably cause
    //      performance impact. Try to find a good solution the avoid access token on URL as well
    //      as providing good performance in rapid image loading and display

    const screenshotLink: string =
        screenshot.latestImageLink + "?access_token=" + authStore.spAccessToken;

    if (screenshot.active) {
        return screenshotLink + "&t=" + timestamp;
    }

    return screenshotLink;
}

export function getSpecificImageLink(
    screenshot: ScreenshotData | undefined,
    timestamp: string,
): string {
    const authStore = useAuthStore();

    if (screenshot == null) return "";

    // TODO SEBSERV-1085 anhefti: this should not return the URL with the access token as query param
    //      but instead it should download the binary image directly and show it if possible
    //      It seems to be possible but only when converted to base64. This then will probably cause
    //      performance impact. Try to find a good solution the avoid access token on URL as well
    //      as providing good performance in rapid image loading and display

    return (
        screenshot.latestImageLink +
        "/" +
        timestamp +
        "?access_token=" +
        authStore.spAccessToken
    );
}
