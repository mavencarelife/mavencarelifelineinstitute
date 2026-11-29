export const COURSE_NAMES = Object.freeze([
  'Diploma in Counselling Psychology',
  'Certificate in Counselling Psychology',
  'Certificate in Forensic Psychology',
  'Certificate in Mediation',
  'Certificate in Gender & Human Rights',
  'Certificate in Health Support Service',
  'Caregiver Level 4',
  'Certified Nurse Assistant (CNA)',
  'Certificate in Housekeeping',
  'Certificate in ICT',
  'Certified TOT'
]);

const EMAIL_PATTERN = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/;
const PHONE_PATTERN = /^\+?[\d\s().-]+$/;
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;
const MESSAGE_CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

function isText(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 &&
    value.trim().length <= maxLength && !CONTROL_CHARACTERS.test(value);
}

export function validateEnquiry(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, message: 'Please complete the enquiry form and try again.' };
  }

  if (typeof body.website === 'string' && body.website.trim()) {
    return { valid: false, message: 'We could not accept this enquiry.' };
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!isText(name, 100)) {
    return { valid: false, message: 'Enter your name using no more than 100 characters.' };
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return { valid: false, message: 'Enter a valid email address.' };
  }

  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const phoneDigits = phone.replace(/\D/g, '');
  if (phone.length > 30 || !PHONE_PATTERN.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
    return { valid: false, message: 'Enter a valid phone number, including your country code if needed.' };
  }

  if (!COURSE_NAMES.includes(body.course)) {
    return { valid: false, message: 'Select a course from the list.' };
  }

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 2000 || MESSAGE_CONTROL_CHARACTERS.test(message)) {
    return { valid: false, message: 'Add a message of no more than 2,000 characters.' };
  }

  if (body.ageConfirmed !== true) {
    return { valid: false, message: 'You must confirm that you are 18 or older to submit this enquiry.' };
  }

  if (body.consent !== true) {
    return { valid: false, message: 'Please confirm consent before submitting your enquiry.' };
  }

  return {
    valid: true,
    enquiry: { name, email, phone, course: body.course, message }
  };
}
