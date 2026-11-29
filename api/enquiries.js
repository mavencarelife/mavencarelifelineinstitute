import { Resend } from 'resend';
import { deliverEnquiryEmails } from '../lib/enquiry-email.js';
import { createEnquiryHandler } from '../lib/enquiry-handler.js';
import { createRateLimiter } from '../lib/enquiry-rate-limit.js';

const env = process.env;
const rateLimit = createRateLimiter(env);
const handleEnquiry = createEnquiryHandler({
  env,
  rateLimit,
  deliverEmails: (enquiry) => deliverEnquiryEmails({
    resend: new Resend(env.RESEND_API_KEY),
    from: env.RESEND_FROM_EMAIL,
    institutionEmail: env.INQUIRY_TO_EMAIL,
    institutionTemplateId: env.RESEND_INSTITUTION_TEMPLATE_ID,
    studentTemplateId: env.RESEND_STUDENT_TEMPLATE_ID,
    enquiry
  })
});

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const result = await handleEnquiry(request);
  for (const [name, value] of Object.entries(result.headers)) {
    response.setHeader(name, value);
  }
  return response.status(result.status).json(result.body);
}
