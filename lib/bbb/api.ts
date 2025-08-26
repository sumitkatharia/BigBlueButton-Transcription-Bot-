// src/lib/bbb/api.ts
import crypto from "crypto";
import axios from "axios";
import { BBBCreateResponse } from "@/types";

export class BBBApi {
  private serverUrl: string;
  private secret: string;
  private moderatorPassword = "mp"; // Fixed password like your implementation
  private attendeePassword = "ap"; // Fixed password like your implementation

  constructor(serverUrl: string, secret: string) {
    this.serverUrl = serverUrl.replace(/\/$/, "");
    this.secret = secret;
  }

  private updateUrlWithChecksum(url: string): string {
    const urlObj = new URL(url);
    const apiCall = urlObj.pathname.split("/").pop() || "";

    // Extract the raw query string from the URL
    const rawQueryString = url.split("?")[1] || "";

    // Remove any checksum parameter
    const paramsArray = rawQueryString
      .split("&")
      .filter((param) => !param.startsWith("checksum="));

    // Sort parameters alphabetically by key (keeping original encoding, including + for spaces)
    paramsArray.sort((a, b) => {
      const keyA = a.split("=")[0];
      const keyB = b.split("=")[0];
      return keyA.localeCompare(keyB);
    });

    // Build the query string for checksum calculation without altering encoding
    const queryStringForChecksum = paramsArray.join("&");

    const checksumBase = apiCall + queryStringForChecksum + this.secret;
    const checksum = crypto
      .createHash("sha1")
      .update(checksumBase)
      .digest("hex");

    console.log("Checksum calculation:");
    console.log("API Call:", apiCall);
    console.log("Query String:", queryStringForChecksum);
    console.log("Checksum Base:", checksumBase);
    console.log("Generated Checksum:", checksum);

    // Reconstruct the final URL with the sorted query and the calculated checksum
    const finalQueryString = paramsArray.join("&") + `&checksum=${checksum}`;
    return `${url.split("?")[0]}?${finalQueryString}`;
  }

  async createMeeting(
    meetingID: string,
    name: string,
    options: Record<string, string> = {}
  ): Promise<BBBCreateResponse> {
    const params = {
      allowStartStopRecording: "true",
      meetingID,
      name,
      attendeePW: this.attendeePassword,
      moderatorPW: this.moderatorPassword,
      welcome: `<br>Welcome to <b>${name}</b>!`,
      disabledFeatures: "breakoutRooms,captions,externalVideos,polls,timer",
      autoStartRecording: "true",
      record: "true",
      meetingLayout: "CUSTOM_LAYOUT",
      meetingExpireIfNoUserJoinedInMinutes: "30",
      meetingExpireWhenLastUserLeftInMinutes: "15",
      learningDashboardCleanupDelayInMinutes: "0",
      ...options,
    };

    const queryString = Object.entries(params)
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join("&");

    const urlWithoutChecksum = `${this.serverUrl}/bigbluebutton/api/create?${queryString}`;
    const finalUrl = this.updateUrlWithChecksum(urlWithoutChecksum);

    console.log("Creating meeting with URL:", finalUrl);

    const response = await axios.get(finalUrl, {
      headers: {
        Accept: "application/xml, text/xml, */*",
      },
      responseType: "text",
    });

    return this.parseXMLResponse(response.data);
  }

  getJoinUrl(
    meetingID: string,
    fullName: string,
    isModerator: boolean = false,
    userEmail: string = "user@example.com"
  ): string {
    const params = new URLSearchParams({
      fullName,
      userID: userEmail,
      meetingID,
      redirect: "true",
      password: isModerator ? this.moderatorPassword : this.attendeePassword,
    });

    const urlWithoutChecksum = `${this.serverUrl}/bigbluebutton/api/join?${params.toString()}`;
    const finalUrl = this.updateUrlWithChecksum(urlWithoutChecksum);

    console.log("Generated join URL:", finalUrl);
    return finalUrl;
  }

  async getMeetingInfo(meetingID: string) {
    const urlWithoutChecksum = `${this.serverUrl}/bigbluebutton/api/getMeetingInfo?meetingID=${meetingID}`;
    const finalUrl = this.updateUrlWithChecksum(urlWithoutChecksum);

    const response = await axios.get(finalUrl, {
      headers: {
        Accept: "application/xml, text/xml, */*",
      },
      responseType: "text",
    });

    return this.parseXMLResponse(response.data);
  }

  async isMeetingRunning(meetingID: string) {
    const urlWithoutChecksum = `${this.serverUrl}/bigbluebutton/api/isMeetingRunning?meetingID=${meetingID}`;
    const finalUrl = this.updateUrlWithChecksum(urlWithoutChecksum);

    const response = await axios.get(finalUrl, {
      headers: {
        Accept: "application/xml, text/xml, */*",
      },
      responseType: "text",
    });

    return this.parseXMLResponse(response.data);
  }

  private parseXMLResponse(xml: any): any {
    // Convert to string if it's not already
    const xmlString = typeof xml === "string" ? xml : String(xml);

    console.log("Parsing XML response:", xmlString);

    // Simple XML parsing - in production, use xml2js
    const returncode = xmlString.match(/<returncode>(.*?)<\/returncode>/)?.[1];
    const meetingID = xmlString.match(/<meetingID>(.*?)<\/meetingID>/)?.[1];
    const moderatorPW = xmlString.match(
      /<moderatorPW>(.*?)<\/moderatorPW>/
    )?.[1];
    const attendeePW = xmlString.match(/<attendeePW>(.*?)<\/attendeePW>/)?.[1];
    const messageKey = xmlString.match(/<messageKey>(.*?)<\/messageKey>/)?.[1];
    const message = xmlString.match(/<message>(.*?)<\/message>/)?.[1];

    return {
      returncode,
      meetingID,
      moderatorPW: moderatorPW || this.moderatorPassword,
      attendeePW: attendeePW || this.attendeePassword,
      messageKey,
      message,
    };
  }
}
