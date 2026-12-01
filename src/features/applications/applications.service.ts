import prismaInstance from "../../db/index.js";
const prisma = prismaInstance!;
import { VolunteerStatus } from "@prisma/client";
import { v4 as uuidv4 } from "uuid";
import { AppsScriptEmailService } from "../notifications/appsScriptEmail.service.js";

function formatListField(value: string | null): string | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.filter(Boolean).join(", ") || null;
    }
  } catch {
    // Plain string value; return as-is
  }
  return value;
}

export class ApplicationsService {
  static async getAllApplications(status?: string) {
    const where: any = {};
    if (status) {
      where.status = status;
    }

    return await prisma.volunteer_applications.findMany({
      where,
      orderBy: { created_at: "desc" },
    });
  }

  static async getApplicationByEmail(email: string) {
    if (!email.length) return null;
    return await prisma.volunteer_applications.findFirst({
      where: { email },
    });
  }

  static async getApplicationById(id: string) {
    return await prisma.volunteer_applications.findUnique({
      where: { id },
    });
  }

  static async submitApplication(dataParams: any) {
    const {
      full_name,
      email,
      phone,
      age,
      gender,
      address,
      occupation,
      availability,
      motivation,
      skills_subjects,
      preferred_languages,
      status = "pending",
    } = dataParams;

    if (!full_name || !email) throw new Error("Name and email are required");

    const isApplicantExist = await prisma.volunteer_applications.findFirst({
      where: {
        email: email.toLowerCase().trim(),
        status: {
          notIn: ["inactive", "rejected"],
        },
      },
      select: {
        id: true,
      },
    });
    const skills = Array.isArray(skills_subjects)
      ? JSON.stringify(skills_subjects)
      : skills_subjects;
    const languages = Array.isArray(preferred_languages)
      ? JSON.stringify(preferred_languages)
      : preferred_languages;

    if (isApplicantExist) {
      throw new Error(
        "A volunteer application with this email address already exists.",
      );
    }

    const createdApplication = await prisma.volunteer_applications.create({
      data: {
        id: uuidv4(),
        full_name,
        email,
        phone: phone || null,
        age: age || null,
        gender: gender || null,
        address: address || null,
        occupation: occupation || null,
        availability: availability || null,
        motivation: motivation || null,
        skills_subjects: skills || null,
        preferred_languages: languages || null,
        status: status as VolunteerStatus,
      },
    });

    await this.notifyAdminsOfNewApplication(createdApplication);

    return createdApplication;
  }

  private static getAdminNotificationRecipients(): string[] {
    const configuredEmails = (process.env.ADMIN_NOTIFICATION_EMAIL || "")
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);

    return Array.from(new Set(configuredEmails));
  }

  private static async notifyAdminsOfNewApplication(application: {
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
    occupation: string | null;
    availability: string | null;
    skills_subjects: string | null;
    preferred_languages: string | null;
    motivation: string | null;
  }): Promise<void> {
    if (!AppsScriptEmailService.isConfigured()) {
      console.warn(
        "[Applications] Skipping admin notification email: APPS_SCRIPT_URL or APPS_SCRIPT_SECRET is not configured",
      );
      return;
    }

    const recipients = this.getAdminNotificationRecipients();
    if (!recipients.length) {
      console.warn(
        "[Applications] Skipping admin notification email: ADMIN_NOTIFICATION_EMAIL is not configured",
      );
      return;
    }

    try {
      const frontendBaseUrl = (
        process.env.FRONTEND_URL || "https://www.umeedchildfoundation.in"
      ).replace(/\/$/, "");
      const applicationsUrl = `${frontendBaseUrl}/dashboard/applications`;

      const skills = formatListField(application.skills_subjects);
      const languages = formatListField(application.preferred_languages);

      const results = await Promise.allSettled(
        recipients.map((toEmail) =>
          AppsScriptEmailService.sendApplicationNotificationEmail({
            toEmail,
            applicantName: application.full_name,
            applicantEmail: application.email,
            phone: application.phone,
            occupation: application.occupation,
            availability: application.availability,
            skills,
            languages,
            motivation: application.motivation,
            applicationId: application.id,
            applicationsUrl,
          }),
        ),
      );

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          console.error(
            `[Applications] Failed to send admin notification email to ${recipients[index]}:`,
            result.reason,
          );
        }
      });
    } catch (error) {
      console.error(
        "[Applications] Failed to dispatch admin notification email:",
        error,
      );
    }
  }

  static async updateApplicationStatus(
    id: string,
    status: string,
    reviewedBy?: string,
  ) {
    const existing = await prisma.volunteer_applications.findUnique({
      where: { id },
    });

    if (!existing) throw new Error("Application not found");

    if (!status) return existing;

    return await prisma.volunteer_applications.update({
      where: { id },
      data: {
        status: status as VolunteerStatus,
        reviewed_by: reviewedBy ?? existing.reviewed_by,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    });
  }

  static async deleteApplication(id: string) {
    const existing = await prisma.volunteer_applications.findUnique({
      where: { id },
    });

    if (!existing) throw new Error("Application not found");

    await prisma.volunteer_applications.delete({
      where: { id },
    });

    return true;
  }
}
