function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

export function buildEnquiryEmails({
  enquiry,
  from,
  institutionEmail,
  institutionTemplateId,
  studentTemplateId
}) {
  const firstName = enquiry.name.split(/\s+/)[0];

  return [
    {
      from,
      to: [institutionEmail],
      replyTo: enquiry.email,
      template: {
        id: institutionTemplateId,
        variables: {
          FULL_NAME: escapeHtml(enquiry.name),
          STUDENT_EMAIL: escapeHtml(enquiry.email),
          PHONE_NUMBER: escapeHtml(enquiry.phone),
          COURSE_NAME: escapeHtml(enquiry.course),
          MESSAGE: escapeHtml(enquiry.message)
        }
      }
    },
    {
      from,
      to: [enquiry.email],
      replyTo: institutionEmail,
      template: {
        id: studentTemplateId,
        variables: {
          STUDENT_FIRST_NAME: escapeHtml(firstName),
          COURSE_NAME: escapeHtml(enquiry.course)
        }
      }
    }
  ];
}

export async function deliverEmailMessages({ resend, messages }) {
  const results = await Promise.allSettled(
    messages.map(async (message) => {
      const result = await resend.emails.send(message);
      if (result.error || !result.data?.id) {
        throw new Error('Resend did not accept an email.');
      }
    })
  );

  if (results.some((result) => result.status === 'rejected')) {
    throw new Error('One or more email messages were not accepted.');
  }
}

export async function deliverEnquiryEmails({ resend, ...emailSettings }) {
  await deliverEmailMessages({ resend, messages: buildEnquiryEmails(emailSettings) });
}
