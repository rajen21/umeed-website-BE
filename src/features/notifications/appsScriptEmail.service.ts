
interface VolunteerEmailPayload {
  toEmail: string;
  toName: string;
  loginLink: string;
  tempPassword: string;
}

interface AppsScriptResponse {
  success: boolean;
  message?: string;
}

export class AppsScriptEmailService {
  private static getConfig() {
    const url = process.env.APPS_SCRIPT_URL;
    const secret = process.env.APPS_SCRIPT_SECRET;

    if (!url || !secret) {
      throw new Error(
        "Google Apps Script configuration is missing"
      );
    }

    return { url, secret };
  }

  static async sendVolunteerEmail(
    payload: VolunteerEmailPayload
  ): Promise<AppsScriptResponse> {
    const { url, secret } = this.getConfig();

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

      let result: AppsScriptResponse;

      try {
        result = JSON.parse(responseText);
      } catch {
        console.error(
          "Invalid response from Google Apps Script:",
          response.status,
          response.headers.get("content-type")
        );

        throw new Error(
          "Google Apps Script returned an invalid response"
        );
      }

      if (!response.ok || result.success !== true) {
        throw new Error(
          result.message || "Google Apps Script email failed"
        );
      }

      return result;

    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error("Google Apps Script request timed out");
      }

      throw error;

    } finally {
      clearTimeout(timeout);
    }
  }
}
