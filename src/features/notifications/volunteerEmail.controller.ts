
import { Request, Response } from "express";
import { AppsScriptEmailService } from "../notifications/appsScriptEmail.service.js";

export class VolunteerEmailController {
  static async sendVolunteerEmail(
    req: Request,
    res: Response
  ): Promise<Response> {
    try {
      const {
        toEmail,
        toName,
        loginLink,
        tempPassword,
      } = req.body;

      // Required field validation
      if (
        !toEmail ||
        !toName ||
        !loginLink ||
        !tempPassword
      ) {
        return res.status(400).json({
          success: false,
          message: "All fields are required",
        });
      }

      // Type validation
      if (
        typeof toEmail !== "string" ||
        typeof toName !== "string" ||
        typeof loginLink !== "string" ||
        typeof tempPassword !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid request data",
        });
      }

      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(toEmail)) {
        return res.status(400).json({
          success: false,
          message: "Invalid email address",
        });
      }

      // Name validation
      if (!toName.trim() || toName.length > 150) {
        return res.status(400).json({
          success: false,
          message: "Invalid volunteer name",
        });
      }

      // Password validation
      if (tempPassword.length < 8 || tempPassword.length > 128) {
        return res.status(400).json({
          success: false,
          message: "Invalid temporary password",
        });
      }

      // URL validation
      let parsedUrl: URL;

      try {
        parsedUrl = new URL(loginLink);
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid login URL",
        });
      }

      if (
        parsedUrl.protocol !== "https:" ||
        parsedUrl.hostname !== "www.umeedchildfoundation.in"
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid login URL",
        });
      }

      const result =
        await AppsScriptEmailService.sendVolunteerEmail({
          toEmail: toEmail.trim().toLowerCase(),
          toName: toName.trim(),
          loginLink,
          tempPassword,
        });

      return res.status(200).json({
        success: true,
        message: result.message || "Email sent successfully",
      });

    } catch (error) {
      console.error("Volunteer email error:", error);

      return res.status(502).json({
        success: false,
        message: "Unable to send volunteer email",
      });
    }
  }
}
