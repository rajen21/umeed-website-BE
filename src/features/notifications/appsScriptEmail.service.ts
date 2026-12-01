interface VolunteerEmailPayload {
  toEmail: string;
  toName: string;
  loginLink: string;
  tempPassword: string;
}

export interface ApplicationNotificationPayload {
  toEmail: string;
  applicantName: string;
  applicantEmail: string;
  phone?: string | null;
  occupation?: string | null;
  availability?: string | null;
  skills?: string | null;
  languages?: string | null;
  motivation?: string | null;
  applicationId: string;
  applicationsUrl: string;
}

interface AppsScriptResponse {
  success: boolean;
  error: string;
  message?: string;
}

export class AppsScriptEmailService {
  static isConfigured(): boolean {
    return Boolean(
      process.env.APPS_SCRIPT_URL && process.env.APPS_SCRIPT_SECRET,
    );
  }

  private static getConfig() {
    const url = process.env.APPS_SCRIPT_URL;
    const secret = process.env.APPS_SCRIPT_SECRET;

    if (!url || !secret) {
      throw new Error("Google Apps Script configuration is missing");
    }

    return { url, secret };
  }

  private static async postToAppsScript(
    payload: Record<string, unknown>,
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
      }

      if (!response.ok || result.success !== true) {
        throw new Error(
          `Apps Script HTTP error ${response.status}: ${result.error || responseText}`,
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

  static async sendVolunteerEmail(
    payload: VolunteerEmailPayload,
  ): Promise<AppsScriptResponse> {
    return this.postToAppsScript({
      action: "send",
      ...payload,
    });
  }

  static async sendApplicationNotificationEmail(
    payload: ApplicationNotificationPayload,
  ): Promise<AppsScriptResponse> {
    return this.postToAppsScript({
      action: "notifyApplication",
      subject: `New Volunteer Application: ${payload.applicantName}`,
      ...payload,
    });
  }
}
