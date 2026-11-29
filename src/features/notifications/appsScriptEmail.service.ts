interface VolunteerEmailPayload {
  toEmail: string;
  toName: string;
  loginLink: string;
  tempPassword: string;
}

interface AppsScriptResponse {
  success: boolean;
  error: string;
  message?: string;
}

export class AppsScriptEmailService {
  private static getConfig() {
    const url = process.env.APPS_SCRIPT_URL;
    const secret = process.env.APPS_SCRIPT_SECRET;

    if (!url || !secret) {
      throw new Error("Google Apps Script configuration is missing");
    }

    return { url, secret };
  }

  static async sendVolunteerEmail(
    payload: VolunteerEmailPayload,
  ): Promise<AppsScriptResponse> {
    const { url, secret } = this.getConfig();

    if (!url || !secret) {
      throw new Error("Apps Script environment variables are missing");
    }

    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 30000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          secret,
          action: "send",
          ...payload,
        }),
        signal: controller.signal,
        redirect: "follow",
      });

      const responseText = await response.text();
      console.log("Apps Script HTTP status:", response.status);
      console.log("Apps Script final URL:", response.url);
      console.log(
        "Apps Script content type:",
        response.headers.get("content-type"),
      );
      console.log("Apps Script response:", responseText.slice(0, 2000));

      let result: AppsScriptResponse;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Apps Script returned non-JSON response. HTTP ${response.status}: ${responseText.slice(0, 500)}`,
        );
        // console.error(
        //   "Invalid response from Google Apps Script:",
        //   response.status,
        //   response.headers.get("content-type")
        // );

        // throw new Error(
        //   "Google Apps Script returned an invalid response"
        // );
      }

      if (!response.ok || result.success !== true) {
        throw new Error(
          `Apps Script HTTP error ${response.status}: ${result.error || responseText}`,
        );
        // throw new Error(
        //   result.message || "Google Apps Script email failed"
        // );
      }
      if (result.success !== true) {
        throw new Error(
          `Apps Script rejected request: ${result.error || "Unknown Apps Script error"}`,
        );
      }

      return result;
    } catch (error: any) {
      console.error("Apps Script service failure:", error.message);

      if (error instanceof Error && error.name === "AbortError") {
        throw new Error("Google Apps Script request timed out", {
          cause: error,
        });
      }

      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
}
