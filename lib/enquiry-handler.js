import { validateEnquiry } from './enquiry-validation.js';

const MAX_BODY_BYTES = 16 * 1024;

function getHeader(request, name) {
  const value = request.headers?.[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
}

function resolveSiteOrigin(request, env) {
  const configuredOrigin = env.SITE_ORIGIN || (env.VERCEL_URL ? `https://${env.VERCEL_URL}` : '');
  if (configuredOrigin) {
    try {
      return new URL(configuredOrigin).origin;
    } catch {
      return '';
    }
  }

  if (env.VERCEL || env.NODE_ENV === 'production') return '';

  const host = getHeader(request, 'host');
  if (!host) return '';
  const protocol = getHeader(request, 'x-forwarded-proto') || 'http';
  try {
    return new URL(`${protocol}://${host}`).origin;
  } catch {
    return '';
  }
}

function getClientIdentifier(request) {
  const forwardedFor = getHeader(request, 'x-forwarded-for');
  if (typeof forwardedFor === 'string' && forwardedFor.trim()) {
    return forwardedFor.split(',')[0].trim();
  }

  return request.socket?.remoteAddress || 'unknown';
}

function getBodySize(request, requestBody) {
  const contentLength = Number(getHeader(request, 'content-length'));

  let serializedLength;
  try {
    const bodyText = typeof requestBody === 'string' ? requestBody : JSON.stringify(requestBody ?? null);
    serializedLength = Buffer.byteLength(bodyText);
  } catch {
    return MAX_BODY_BYTES + 1;
  }

  return Number.isFinite(contentLength) && contentLength > serializedLength
    ? contentLength
    : serializedLength;
}

function parseRequestBody(requestBody) {
  if (typeof requestBody === 'string') {
    try {
      return JSON.parse(requestBody);
    } catch {
      return null;
    }
  }

  return requestBody;
}

function response(status, message, headers = {}) {
  return { status, body: { message }, headers };
}

export function createEnquiryHandler({ env = process.env, rateLimit, deliverEmails, logError = console.error }) {
  return async (request) => {
    if (request.method !== 'POST') {
      return response(405, 'Use POST to submit an enquiry.', { Allow: 'POST' });
    }

    const siteOrigin = resolveSiteOrigin(request, env);
    if (!siteOrigin) {
      return response(503, 'The enquiry service is not configured yet. Please email the institute directly.');
    }

    const origin = getHeader(request, 'origin');
    let requestOrigin = '';
    try {
      requestOrigin = origin ? new URL(origin).origin : '';
    } catch {
      requestOrigin = '';
    }
    if (requestOrigin !== siteOrigin) {
      return response(403, 'This enquiry could not be accepted from this website.');
    }

    const contentType = getHeader(request, 'content-type') || '';
    if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
      return response(415, 'Submit the enquiry using the website form.');
    }

    let requestBody;
    try {
      requestBody = request.body;
    } catch {
      return response(400, 'The enquiry could not be read. Please review the form and try again.');
    }

    if (getBodySize(request, requestBody) > MAX_BODY_BYTES) {
      return response(413, 'Your enquiry is too large. Please shorten the message and try again.');
    }
    const body = parseRequestBody(requestBody);
    if (!body) {
      return response(400, 'The enquiry could not be read. Please review the form and try again.');
    }

    const validation = validateEnquiry(body);
    if (!validation.valid) return response(400, validation.message);

    if (
      !env.RESEND_API_KEY ||
      !env.RESEND_FROM_EMAIL ||
      !env.INQUIRY_TO_EMAIL ||
      !env.RESEND_INSTITUTION_TEMPLATE_ID ||
      !env.RESEND_STUDENT_TEMPLATE_ID
    ) {
      return response(503, 'The enquiry email service is not configured yet. Please email the institute directly.');
    }

    if (typeof rateLimit !== 'function' || typeof deliverEmails !== 'function') {
      return response(503, 'The enquiry service is temporarily unavailable. Please try again later.');
    }

    let limit;
    try {
      limit = await rateLimit(getClientIdentifier(request));
    } catch (error) {
      logError('Enquiry rate-limit service failed.', {
        errorType: error instanceof Error ? error.name : 'UnknownError'
      });
      return response(503, 'The enquiry service is temporarily unavailable. Please try again later.');
    }

    if (!limit?.available) {
      return response(503, 'The enquiry service is temporarily unavailable. Please try again later.');
    }
    if (!limit.allowed) {
      return response(429, 'Too many enquiries were sent from this connection. Please wait before trying again.', {
        'Retry-After': String(limit.retryAfterSeconds || 900)
      });
    }

    try {
      await deliverEmails(validation.enquiry, siteOrigin);
    } catch (error) {
      logError('Enquiry email delivery failed.', {
        errorType: error instanceof Error ? error.name : 'UnknownError'
      });
      return response(502, 'We could not confirm delivery of your enquiry emails. Please contact the institute before retrying.');
    }

    return response(200, 'Your enquiry was submitted. A confirmation email should arrive shortly.');
  };
}
