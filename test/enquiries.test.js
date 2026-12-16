import assert from 'node:assert/strict';
import test from 'node:test';
import vercelEnquiryHandler from '../api/enquiries.js';
import { buildEnquiryEmails, deliverEnquiryEmails } from '../lib/enquiry-email.js';
import { createEnquiryHandler } from '../lib/enquiry-handler.js';
import { createRateLimiter } from '../lib/enquiry-rate-limit.js';
import { COURSE_NAMES, validateEnquiry } from '../lib/enquiry-validation.js';

const validPayload = {
  name: 'Jane Student',
  email: 'jane@example.com',
  phone: '+254 700 123 456',
  course: 'Diploma in Counselling Psychology',
  message: 'Please share more details about the course.',
  ageConfirmed: true,
  consent: true,
  website: ''
};

const env = {
  NODE_ENV: 'test',
  SITE_ORIGIN: 'https://maven.test',
  RESEND_API_KEY: 'test-key',
  RESEND_FROM_EMAIL: 'Maven Care <enquiries@example.org>',
  INQUIRY_TO_EMAIL: 'mavencarelife@gmail.com',
  RESEND_INSTITUTION_TEMPLATE_ID: 'institution-template',
  RESEND_STUDENT_TEMPLATE_ID: 'student-template',
  RATE_LIMIT_HMAC_SECRET: 'test-secret'
};

function makeRequest(overrides = {}) {
  return {
    method: 'POST',
    headers: {
      origin: env.SITE_ORIGIN,
      'content-type': 'application/json',
      'x-forwarded-for': '203.0.113.10'
    },
    body: { ...validPayload },
    ...overrides
  };
}

function makeHandler({ payload = validPayload, limit = { available: true, allowed: true, retryAfterSeconds: 0 }, deliver = async () => {} } = {}) {
  return createEnquiryHandler({
    env,
    rateLimit: async () => limit,
    deliverEmails: deliver,
    logError: () => {}
  })(makeRequest({ body: payload }));
}

test('accepts the five currently offered courses and rejects formerly listed courses', () => {
  assert.deepEqual(COURSE_NAMES, [
    'Diploma in Counselling Psychology',
    'Caregiver Level 4',
    'Certificate in Health Support Service',
    'Certificate in Mediation',
    'Certificate in Gender and Human Rights'
  ]);
  for (const course of COURSE_NAMES) {
    assert.equal(validateEnquiry({ ...validPayload, course }).valid, true);
  }
  assert.equal(validateEnquiry({ ...validPayload, course: 'Certificate in Counselling Psychology' }).valid, false);
});

test('rejects invalid addresses, phone numbers, courses, missing consent, and honeypot submissions', () => {
  assert.equal(validateEnquiry({ ...validPayload, email: 'not-an-email' }).valid, false);
  assert.equal(validateEnquiry({ ...validPayload, email: '<jane>@example.com' }).valid, false);
  assert.equal(validateEnquiry({ ...validPayload, phone: 'letters only' }).valid, false);
  assert.equal(validateEnquiry({ ...validPayload, course: 'Unlisted course' }).valid, false);
  assert.equal(validateEnquiry({ ...validPayload, ageConfirmed: false }).valid, false);
  assert.equal(validateEnquiry({ ...validPayload, ageConfirmed: undefined }).valid, false);
  assert.equal(validateEnquiry({ ...validPayload, consent: false }).valid, false);
  assert.equal(validateEnquiry({ ...validPayload, website: 'bot content' }).valid, false);
  assert.equal(validateEnquiry({ ...validPayload, message: 'First line\nSecond line' }).valid, true);
});

test('builds two Resend template emails with the configured IDs and variable names', async () => {
  const enquiry = { ...validPayload };
  const messages = buildEnquiryEmails({
    enquiry,
    from: env.RESEND_FROM_EMAIL,
    institutionEmail: env.INQUIRY_TO_EMAIL,
    institutionTemplateId: env.RESEND_INSTITUTION_TEMPLATE_ID,
    studentTemplateId: env.RESEND_STUDENT_TEMPLATE_ID
  });

  assert.equal(messages.length, 2);
  assert.equal(messages[0].to[0], env.INQUIRY_TO_EMAIL);
  assert.equal(messages[1].to[0], validPayload.email);
  assert.equal(messages[0].template.id, env.RESEND_INSTITUTION_TEMPLATE_ID);
  assert.deepEqual(messages[0].template.variables, {
    FULL_NAME: validPayload.name,
    STUDENT_EMAIL: validPayload.email,
    PHONE_NUMBER: validPayload.phone,
    COURSE_NAME: validPayload.course,
    MESSAGE: validPayload.message
  });
  assert.equal(messages[1].template.id, env.RESEND_STUDENT_TEMPLATE_ID);
  assert.deepEqual(messages[1].template.variables, {
    STUDENT_FIRST_NAME: 'Jane',
    COURSE_NAME: validPayload.course
  });

  const hostileEnquiry = {
    ...validPayload,
    name: '<img src=x onerror=alert(1)> Student',
    message: '<script>alert(1)</script>'
  };
  const escapedMessages = buildEnquiryEmails({
    enquiry: hostileEnquiry,
    from: env.RESEND_FROM_EMAIL,
    institutionEmail: env.INQUIRY_TO_EMAIL,
    institutionTemplateId: env.RESEND_INSTITUTION_TEMPLATE_ID,
    studentTemplateId: env.RESEND_STUDENT_TEMPLATE_ID
  });
  assert.equal(escapedMessages[0].template.variables.FULL_NAME, '&lt;img src=x onerror=alert(1)&gt; Student');
  assert.equal(escapedMessages[0].template.variables.MESSAGE, '&lt;script&gt;alert(1)&lt;/script&gt;');
  assert.equal(escapedMessages[1].template.variables.STUDENT_FIRST_NAME, '&lt;img');

  const sent = [];
  await deliverEnquiryEmails({
    resend: { emails: { send: async (message) => {
      sent.push(message);
      return { data: { id: `email-${sent.length}` }, error: null };
    } } },
    enquiry,
    from: env.RESEND_FROM_EMAIL,
    institutionEmail: env.INQUIRY_TO_EMAIL,
    institutionTemplateId: env.RESEND_INSTITUTION_TEMPLATE_ID,
    studentTemplateId: env.RESEND_STUDENT_TEMPLATE_ID
  });
  assert.equal(sent.length, 2);

  let attempted = 0;
  await assert.rejects(deliverEnquiryEmails({
    resend: { emails: { send: async () => {
      attempted += 1;
      return attempted === 1
        ? { data: null, error: new Error('rejected') }
        : { data: { id: 'email-2' }, error: null };
    } } },
    enquiry,
    from: env.RESEND_FROM_EMAIL,
    institutionEmail: env.INQUIRY_TO_EMAIL,
    institutionTemplateId: env.RESEND_INSTITUTION_TEMPLATE_ID,
    studentTemplateId: env.RESEND_STUDENT_TEMPLATE_ID
  }), /One or more email messages were not accepted/);
  assert.equal(attempted, 2);
});

test('accepts a same-origin enquiry and only reports success after email delivery', async () => {
  let delivered;
  const result = await makeHandler({
    deliver: async (enquiry, siteOrigin) => { delivered = { enquiry, siteOrigin }; }
  });

  assert.equal(result.status, 200);
  assert.match(result.body.message, /confirmation email should arrive shortly/);
  assert.equal(delivered.enquiry.email, validPayload.email);
  assert.equal(delivered.siteOrigin, env.SITE_ORIGIN);
});

test('rejects wrong origins, non-POST requests, and oversized bodies', async () => {
  let sendCount = 0;
  const handler = createEnquiryHandler({
    env,
    rateLimit: async () => ({ available: true, allowed: true, retryAfterSeconds: 0 }),
    deliverEmails: async () => { sendCount += 1; },
    logError: () => {}
  });

  assert.equal((await handler(makeRequest({ headers: { ...makeRequest().headers, origin: 'https://attacker.test' } }))).status, 403);
  assert.equal((await handler(makeRequest({ method: 'GET' }))).status, 405);
  assert.equal((await handler(makeRequest({ headers: { ...makeRequest().headers, 'content-length': '20000' } }))).status, 413);
  assert.equal((await handler(makeRequest({
    headers: { ...makeRequest().headers, 'content-length': '1' },
    body: { ...validPayload, message: 'x'.repeat(17000) }
  }))).status, 413);
  const malformedJson = makeRequest({ body: '{' });
  assert.equal((await handler(malformedJson)).status, 400);
  const malformedRequest = makeRequest();
  Object.defineProperty(malformedRequest, 'body', { get() { throw new Error('invalid JSON'); } });
  assert.equal((await handler(malformedRequest)).status, 400);
  assert.equal(sendCount, 0);
});

test('rejects over-limit requests and reports email delivery failures', async () => {
  const limitedHandler = createEnquiryHandler({
    env,
    rateLimit: async () => ({ available: true, allowed: false, retryAfterSeconds: 120 }),
    deliverEmails: async () => { throw new Error('must not send'); },
    logError: () => {}
  });
  const limited = await limitedHandler(makeRequest());
  assert.equal(limited.status, 429);
  assert.equal(limited.headers['Retry-After'], '120');

  const failedDelivery = await makeHandler({ deliver: async () => { throw new Error('provider failure'); } });
  assert.equal(failedDelivery.status, 502);
});

test('fails closed when the email service is not configured', async () => {
  const handler = createEnquiryHandler({
    env: { ...env, RESEND_API_KEY: '', RESEND_STUDENT_TEMPLATE_ID: '' },
    rateLimit: async () => ({ available: true, allowed: true, retryAfterSeconds: 0 }),
    deliverEmails: async () => { throw new Error('must not send'); },
    logError: () => {}
  });

  assert.equal((await handler(makeRequest())).status, 503);
});

test('exposes the Vercel function response contract', async () => {
  const response = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };

  await vercelEnquiryHandler({ method: 'GET', headers: {} }, response);
  assert.equal(response.statusCode, 405);
  assert.equal(response.headers['Cache-Control'], 'no-store');
  assert.equal(response.body.message, 'Use POST to submit an enquiry.');
});

test('local rate limiting allows five submissions per window and blocks the next', async () => {
  const limiter = createRateLimiter({ NODE_ENV: 'test', RATE_LIMIT_HMAC_SECRET: 'test-secret' });
  const results = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    results.push(await limiter('203.0.113.10'));
  }

  assert.equal(results.filter((result) => result.allowed).length, 5);
  assert.equal(results[5].allowed, false);

  const productionLimiter = createRateLimiter({ VERCEL: '1' });
  assert.equal((await productionLimiter('203.0.113.10')).available, false);
});
