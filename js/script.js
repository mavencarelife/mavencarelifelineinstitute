const siteConfig = {
  instituteName: 'Maven Care Lifeline Training Institute',
  email: 'mavencarelife@gmail.com',
  tagline: 'Empowering Skills. Inspiring Compassion. Transforming Lives.',
  intakeLabel: 'January 2027',
  whatsappNumber: '254183974990',
  phoneNumbers: ['+254 183 974 990'],
  address: 'Along Busia-Kisumu Road, Tanaka Junction, Opposite Pramukh, Busia County, Kenya',
  socialLinks: {
    facebook: 'https://www.facebook.com/profile.php?id=61596615629328',
    instagram: '',
    tiktok: 'https://www.tiktok.com/@mavencarelifeline?is_from_webapp=1&sender_device=pc'
  },
  courses: [
    { name: 'Diploma in Counselling Psychology', requirements: 'C-', duration: '5 Terms (2 years)', fee: 'KSh 25,000 per Term' },
    { name: 'Certificate in Counselling Psychology', requirements: 'D', duration: '6 Terms (1 year)', fee: 'KSh 25,000 per Term' },
    { name: 'Certificate in Forensic Psychology', requirements: 'KCSE', duration: '3 Terms', fee: 'KSh 20,000 per Term' },
    { name: 'Certificate in Mediation', requirements: 'KCSE', duration: '40 Hours', fee: 'KSh 25,000' },
    { name: 'Certificate in Gender & Human Rights', requirements: 'KCSE', duration: '3 Months', fee: 'KSh 10,000' },
    { name: 'Certificate in Health Support Service', requirements: 'D / KCSE (confirm pathway)', duration: '3 Terms (1 year)', fee: 'KSh 28,000 per Term' },
    { name: 'Caregiver Level 4', requirements: 'CERT', duration: '2 Terms (2 years)', fee: 'KSh 28,000 per Term' },
    { name: 'Certified Nurse Assistant (CNA)', requirements: 'KCSE or CERT', duration: '4 Months (KCSE) / 6 Months (CERT)', fee: 'KSh 50,000 per Term' },
    { name: 'Certificate in Housekeeping', requirements: 'KCSE', duration: '2 Months', fee: 'KSh 10,000' },
    { name: 'Certificate in ICT', requirements: 'D+', duration: '3 Terms', fee: 'KSh 20,000 per Term' },
    { name: 'Certified TOT', requirements: 'KCSE', duration: '2 Months', fee: 'KSh 25,000' }
  ]
};

const socialIconPaths = {
  facebook: 'assets/icons/facebook%20icon.svg',
  tiktok: 'assets/icons/tik-tok.svg'
};

const currentYear = new Date().getFullYear();
const yearSpans = document.querySelectorAll('[data-year]');
for (const el of yearSpans) {
  el.textContent = currentYear;
}

const navToggle = document.querySelector('[data-nav-toggle]');
const nav = document.querySelector('[data-nav]');
if (navToggle && nav) {
  navToggle.addEventListener('click', () => {
    nav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(nav.classList.contains('open')));
    navToggle.setAttribute('aria-label', nav.classList.contains('open') ? 'Close menu' : 'Open menu');
  });
}

const navLinks = document.querySelectorAll('[data-nav] a');
const normalizePagePath = (path) => (
  path
    .replace(/\/index\.html$/i, '/')
    .replace(/\.html$/i, '')
    .replace(/\/+$/, '') || '/'
);
const currentPagePath = normalizePagePath(window.location.pathname);
for (const link of navLinks) {
  const href = link.getAttribute('href');
  if (href && normalizePagePath(new URL(href, window.location.href).pathname) === currentPagePath) {
    link.classList.add('active');
  }
}

navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    if (nav && navToggle) {
      nav.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Open menu');
    }
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav && navToggle) {
    nav.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
  }
});

function getCourseList() {
  return siteConfig.courses;
}

function renderFeaturedCourses(selector = '#featured-courses') {
  const target = document.querySelector(selector);
  if (!target) return;

  const courses = getCourseList().slice(0, 4);
  target.innerHTML = courses.map((course) => `
    <article class="card course-card" data-course-card data-course-name="${course.name}">
      <span class="tag">Featured</span>
      <h3>${course.name}</h3>
      <div class="meta">
        <span class="meta-item">⏱ ${course.duration}</span>
      </div>
      <a class="btn btn-primary inquire-link" href="contact?course=${encodeURIComponent(course.name)}">Inquire about this course</a>
    </article>
  `).join('');
  target.setAttribute('aria-busy', 'false');
}

function renderTableCatalog(selector = '#course-table') {
  const target = document.querySelector(selector);
  if (!target) return;

  const rows = getCourseList().map((course) => `
    <tr data-course-row data-course-name="${course.name}">
      <td>${course.name}</td>
      <td>${course.requirements}</td>
      <td>${course.duration}</td>
      <td>${course.fee}</td>
    </tr>
  `).join('');

  target.innerHTML = rows;
  target.setAttribute('aria-busy', 'false');
}

function populateInquiryCourses() {
  const courseFields = document.querySelectorAll('select[data-course-field]');
  for (const field of courseFields) {
    for (const course of getCourseList()) {
      const option = document.createElement('option');
      option.value = course.name;
      option.textContent = course.name;
      field.append(option);
    }
  }
}

function setInquiryCourseFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const selectedCourse = params.get('course');
  const formMessage = selectedCourse
    ? 'Please share the details and entry requirements for this course.'
    : `Please share details about the courses and ${siteConfig.intakeLabel} intake.`;
  const whatsappMessage = selectedCourse
    ? `Hello ${siteConfig.instituteName}. I would like to inquire about ${selectedCourse} and the ${siteConfig.intakeLabel} intake.`
    : `Hello ${siteConfig.instituteName}. I would like to inquire about courses and the ${siteConfig.intakeLabel} intake.`;

  const messageInputs = document.querySelectorAll('[data-whatsapp-message]');
  const inquiryFields = document.querySelectorAll('[data-course-field]');
  const whatsappLinks = document.querySelectorAll('[data-whatsapp-link]');

  for (const input of messageInputs) {
    input.placeholder = formMessage;
  }

  for (const field of inquiryFields) {
    if (selectedCourse) {
      field.value = selectedCourse;
    }
  }

  for (const link of whatsappLinks) {
    link.dataset.whatsappMessage = whatsappMessage;
  }
}

function configureWhatsAppLinks() {
  const elements = document.querySelectorAll('[data-whatsapp-link]');
  for (const el of elements) {
    if (!/^\d{10,15}$/.test(siteConfig.whatsappNumber)) {
      el.href = 'contact#inquiry-form';
      el.setAttribute('aria-label', 'Contact admissions; WhatsApp details have not been confirmed');
      continue;
    }

    const text = (el.dataset.whatsappMessage || `Hello Maven Care Lifeline Training Institute. I would like to inquire about the ${siteConfig.intakeLabel} intake.`).trim();
    const encoded = encodeURIComponent(text);
    el.href = `https://wa.me/${siteConfig.whatsappNumber}?text=${encoded}`;
    if (el.dataset.whatsappLabel) el.textContent = el.dataset.whatsappLabel;
    el.target = '_blank';
    el.rel = 'noopener noreferrer';
  }
}

function setFormStatus(status, message, type, severity = '') {
  status.querySelector('[data-form-status-text]').textContent = message;
  status.className = `status-message visible ${type} ${severity}`.trim();
  status.setAttribute('role', type === 'error' ? 'alert' : 'status');
  status.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
}

function populateConfigurableContent() {
  for (const element of document.querySelectorAll('[data-site-tagline]')) {
    element.textContent = siteConfig.tagline;
  }

  for (const element of document.querySelectorAll('[data-intake-label]')) {
    element.textContent = `${siteConfig.intakeLabel} intake`;
  }

  for (const element of document.querySelectorAll('[data-intake-year]')) {
    element.textContent = siteConfig.intakeLabel;
  }

  for (const meta of document.querySelectorAll('meta[name="description"], meta[property="og:description"]')) {
    meta.content = meta.content.replace(/January 2027 intake/g, `${siteConfig.intakeLabel} intake`);
  }

  for (const element of document.querySelectorAll('[data-location-address]')) {
    element.textContent = siteConfig.address;
  }

  for (const element of document.querySelectorAll('[data-contact-phones]')) {
    if (siteConfig.phoneNumbers.length === 0) {
      element.textContent = 'Phone contact numbers are awaiting confirmation.';
      continue;
    }

    element.replaceChildren();
    siteConfig.phoneNumbers.forEach((phone, index) => {
      if (index > 0) element.append(document.createElement('br'));
      const link = document.createElement('a');
      const countryCode = phone.trim().startsWith('+') ? '+' : '';
      link.href = `tel:${countryCode}${phone.replace(/\D/g, '')}`;
      if (element.hasAttribute('data-contact-icon-only')) {
        link.className = 'contact-icon-link';
        link.setAttribute('aria-label', `Call ${phone}`);
        link.title = `Call ${phone}`;
        const icon = document.createElement('img');
        icon.src = 'assets/icons/call%20icons.svg';
        icon.alt = '';
        icon.setAttribute('aria-hidden', 'true');
        icon.className = 'contact-icon';
        link.append(icon);
      } else {
        link.textContent = phone;
      }
      element.append(link);
    });
  }

  for (const element of document.querySelectorAll('[data-contact-email]')) {
    if (!siteConfig.email) {
      element.textContent = 'Email address awaiting confirmation.';
      continue;
    }

    const link = document.createElement('a');
    link.href = `mailto:${siteConfig.email}`;
    const icon = document.createElement('img');
    icon.src = 'assets/icons/gmail%20icon.svg';
    icon.alt = '';
    icon.setAttribute('aria-hidden', 'true');
    icon.className = 'contact-icon';
    if (element.hasAttribute('data-contact-icon-only')) {
      link.className = 'contact-icon-link';
      link.setAttribute('aria-label', `Email ${siteConfig.email}`);
      link.title = `Email ${siteConfig.email}`;
      link.append(icon);
    } else {
      link.className = 'contact-email-link';
      link.append(icon, document.createTextNode(siteConfig.email));
    }
    element.replaceChildren(link);
  }

  for (const element of document.querySelectorAll('[data-whatsapp-status]')) {
    if (!/^\d{10,15}$/.test(siteConfig.whatsappNumber)) {
      element.textContent = 'The WhatsApp number is awaiting confirmation by the institute.';
      continue;
    }

    const phone = siteConfig.phoneNumbers.find((number) => (
      number.replace(/\D/g, '') === siteConfig.whatsappNumber
    )) || `+${siteConfig.whatsappNumber}`;
    const link = document.createElement('a');
    link.href = `https://wa.me/${siteConfig.whatsappNumber}`;
    link.textContent = phone;
    link.setAttribute('aria-label', `Message ${phone} on WhatsApp`);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    element.replaceChildren(link);
  }

  for (const container of document.querySelectorAll('[data-social-links]')) {
    const emptyMessage = container.querySelector('[data-social-empty]');
    const activeLinks = Object.entries(siteConfig.socialLinks).filter(([, url]) => url);
    if (emptyMessage) emptyMessage.hidden = activeLinks.length > 0;

    for (const [platform, url] of activeLinks) {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const label = platform === 'tiktok'
        ? 'TikTok'
        : platform.charAt(0).toUpperCase() + platform.slice(1);
      link.setAttribute('aria-label', label);
      link.title = label;
      const iconPath = socialIconPaths[platform];
      if (iconPath) {
        const icon = document.createElement('img');
        icon.src = iconPath;
        icon.alt = '';
        icon.setAttribute('aria-hidden', 'true');
        link.append(icon);
      } else {
        link.textContent = label;
      }
      container.append(link);
    }
  }
}

function bindFormHandlers() {
  const form = document.querySelector('[data-inquiry-form]');
  if (!form) return;

  form.noValidate = true;
  const status = form.querySelector('[data-form-status]');
  const dismissButton = status.querySelector('[data-status-dismiss]');
  const submitButton = form.querySelector('button[type="submit"]');
  dismissButton.addEventListener('click', () => {
    status.classList.remove('visible');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const invalidField = form.querySelector(':invalid');
    if (invalidField) {
      const errorMessage = invalidField.name === 'age-confirmation'
        ? 'You must confirm that you are 18 or older to submit this form.'
        : invalidField.name === 'contact-consent'
          ? 'Please confirm consent before sending your inquiry.'
          : invalidField.validity.typeMismatch
            ? 'Please enter a valid email address.'
            : 'Please complete all required fields before sending your inquiry.';
      setFormStatus(status, errorMessage, 'error', 'critical');
      invalidField.focus();
      return;
    }

    const payload = {
      name: form.querySelector('[name="name"]').value.trim(),
      email: form.querySelector('[name="email"]').value.trim(),
      phone: form.querySelector('[name="phone"]').value.trim(),
      course: form.querySelector('[name="course"]').value,
      message: form.querySelector('[name="message"]').value.trim(),
      ageConfirmed: form.querySelector('[name="age-confirmation"]').checked,
      consent: form.querySelector('[name="contact-consent"]').checked,
      website: form.querySelector('[name="website"]').value
    };

    status.classList.remove('visible');
    submitButton.disabled = true;
    submitButton.textContent = 'Sending...';
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      let result;
      try {
        result = await response.json();
      } catch {
        setFormStatus(status, 'The email service returned an unreadable response. Please try again later.', 'error', 'critical');
        return;
      }

      if (!response.ok || !result || typeof result.message !== 'string') {
        const errorMessage = result && typeof result.message === 'string'
          ? result.message
          : 'We could not submit your enquiry. Please try again.';
        setFormStatus(status, errorMessage, 'error', 'critical');
        return;
      }

      form.reset();
      setFormStatus(status, result.message, 'success');
    } catch {
      setFormStatus(status, 'We could not reach the email service. Check your connection and try again.', 'error', 'critical');
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Send inquiry';
    }
  });
}

function bindCourseFilter() {
  const filter = document.querySelector('[data-course-filter]');
  if (!filter) return;

  const rows = document.querySelectorAll('[data-course-row]');
  const noResults = document.querySelector('[data-course-no-results]');

  filter.addEventListener('input', () => {
    const query = filter.value.trim().toLowerCase();
    let visibleCount = 0;
    for (const row of rows) {
      const name = row.dataset.courseName.toLowerCase();
      const visible = !query || name.includes(query);
      row.style.display = visible ? '' : 'none';
      if (visible) visibleCount += 1;
    }
    if (noResults) noResults.hidden = visibleCount > 0;
  });
}

renderFeaturedCourses();
renderTableCatalog();
populateInquiryCourses();
setInquiryCourseFromQuery();
configureWhatsAppLinks();
populateConfigurableContent();
bindFormHandlers();
bindCourseFilter();
