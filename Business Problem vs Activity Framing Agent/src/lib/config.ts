export const appConfig = {
  writerWebhookUrl: process.env.WRITER_WEBHOOK_URL || "",
  writerWebhookApiKey: process.env.WRITER_WEBHOOK_API_KEY || "",
  writerApiKey: process.env.WRITER_API_KEY || process.env.WRITER_WEBHOOK_API_KEY || "",
  writerApplicationId: process.env.WRITER_APPLICATION_ID || "",
};
