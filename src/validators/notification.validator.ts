import Joi from "joi";

export const sendVolunteerEmailSchema = Joi.object({
  toEmail: Joi.string().email().required(),

  toName: Joi.string().trim().min(1).max(150).required(),

  loginLink: Joi.string()
    .uri({ scheme: ["https"] })
    .hostname()
    .required(),

  tempPassword: Joi.string().min(8).max(128).required(),
});