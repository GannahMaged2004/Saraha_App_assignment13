import nodemailer from "nodemailer";
import {
  isProduction,
  mailFrom,
  mailHost,
  mailMode,
  mailPass,
  mailPort,
  mailSecure,
  mailUser,
} from "../config/config.service.js";

const sentEmails = [];

const transport =
  mailMode === "smtp" && mailUser && mailPass
    ? nodemailer.createTransport({
        host: mailHost,
        port: mailPort,
        secure: mailSecure,
        auth: {
          user: mailUser,
          pass: mailPass,
        },
      })
    : null;

export const sendEmail = async ({ to, subject, text, html }) => {
  const payload = {
    from: mailFrom,
    to,
    subject,
    text,
    html,
  };

  sentEmails.push(payload);

  if (transport) {
    await transport.sendMail(payload);
  } else if (!isProduction) {
    console.log(`[mail:${mailMode}]`, JSON.stringify(payload));
  }

  return payload;
};

export const getSentEmails = () => [...sentEmails];

export const clearSentEmails = () => {
  sentEmails.length = 0;
};
