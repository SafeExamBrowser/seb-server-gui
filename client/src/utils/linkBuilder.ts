import { useAuthStore } from "@/composables/store/useAuthStore.ts";
import { ScreenshotData } from "@/models/screen-proctoring/session.ts";
import * as apiService from "@/services/apiService";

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

export async function getSpecificImageLink(
    screenshot: ScreenshotData | undefined,
    timestamp: string,
): Promise<string> {
    if (screenshot == null) return "";

    // TODO SEBSERV-1085 anhefti: this should not return the URL with the access token as query param
    //      but instead it should download the binary image directly and show it if possible
    //      It seems to be possible but only when converted to base64. This then will probably cause
    //      performance impact. Try to find a good solution the avoid access token on URL as well
    //      as providing good performance in rapid image loading and display

    // Note this seems to work but is a bit of a hack since wa have to reconstruct the URL
    //      if possible, SPS service can give the relative URL already so we have only to prepend "sps/" and add the timestamp
    //      but this fetches now the image data over axios and normal auth (no access token in the URL anymore)
    //      It should then be possible also to disallow accessToken in GET query on SPS server site.
    const link =
        "sps" +
        screenshot.latestImageLink.slice(
            screenshot.latestImageLink.indexOf("/proctoring"),
        ) +
        "/" +
        timestamp;

    //console.info(link);

    const response = await apiService.getImage({
        url: link,
        options: {
            _authType: "sps",
        },
    });

    return URL.createObjectURL(response.data);
}
