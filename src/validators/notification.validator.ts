import Joi from "joi";

export const sendVolunteerEmailSchema = Joi.object({
  toEmail: Joi.string().email().required(),

  toName: Joi.string().trim().min(1).max(150).required(),

  loginLink: Joi.string()
    .uri({ scheme: ["https"] })
    .custom((value, helpers) => {
      try {
        const url = new URL(value);

        if (
          url.hostname !== "www.umeedchildfoundation.in" ||
          url.pathname !== "/login"
        ) {
          return helpers.error("string.uri");
        }

        return value;
      } catch {
        return helpers.error("string.uri");
      }
    })
    .required(),

  tempPassword: Joi.string().min(8).max(128).required(),
});
