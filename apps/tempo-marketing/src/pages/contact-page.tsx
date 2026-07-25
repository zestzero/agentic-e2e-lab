import { tempoCompanySizeOptions, tempoLocators } from '@domain/tempo';
import { useState, type FormEvent } from 'react';

interface ContactErrors {
  companySize?: string;
  email?: string;
  name?: string;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [companySize, setCompanySize] = useState('');
  const [errors, setErrors] = useState<ContactErrors>({});
  const [confirmation, setConfirmation] = useState('');

  function clearFieldError(field: keyof ContactErrors) {
    setErrors((current) => ({ ...current, [field]: undefined }));
    setConfirmation('');
  }

  function submitDemoRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: ContactErrors = {};
    const normalizedName = name.trim();
    const normalizedEmail = email.trim();

    if (!normalizedName) {
      nextErrors.name = 'Please enter your name.';
    }

    if (!normalizedEmail) {
      nextErrors.email = 'Please enter your work email.';
    } else if (!emailPattern.test(normalizedEmail)) {
      nextErrors.email = 'Enter a valid work email.';
    }

    if (!companySize) {
      nextErrors.companySize = 'Please select a company size.';
    }

    setErrors(nextErrors);
    setConfirmation('');

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const companySizeLabel =
      tempoCompanySizeOptions.find((option) => option.value === companySize)?.label ?? companySize;
    setConfirmation(`Thanks, ${normalizedName}. Your demo request for ${companySizeLabel} people is confirmed.`);
  }

  return (
    <section className="contact-page page-section">
      <div className="contact-intro">
        <p className="eyebrow">Talk with Tempo</p>
        <h1>Build a calmer rhythm for your team.</h1>
        <p>
          Tell us a little about your team. We’ll show you how planning, focus, and review can fit the way you already
          work.
        </p>
        <div className="contact-promise">
          <span aria-hidden="true">↗</span>
          <div>
            <strong>A useful 25-minute conversation</strong>
            <p>No pressure, no setup, and no forms sent to an external service.</p>
          </div>
        </div>
      </div>

      <div className="contact-card">
        <h2>Request a demo</h2>
        <p>We’ll confirm your request right here.</p>
        <form noValidate onSubmit={submitDemoRequest}>
          <label htmlFor="contact-name">
            Your name
            <input
              aria-describedby={errors.name ? 'contact-name-error' : undefined}
              aria-invalid={Boolean(errors.name)}
              autoComplete="name"
              data-testid={tempoLocators.contactName.testId}
              id="contact-name"
              onChange={(event) => {
                setName(event.target.value);
                clearFieldError('name');
              }}
              placeholder="Avery Chen"
              value={name}
            />
          </label>
          {errors.name ? (
            <p className="field-error" id="contact-name-error">
              {errors.name}
            </p>
          ) : null}

          <label htmlFor="contact-email">
            Work email
            <input
              aria-describedby={errors.email ? 'contact-email-error' : undefined}
              aria-invalid={Boolean(errors.email)}
              autoComplete="email"
              data-testid={tempoLocators.contactEmail.testId}
              id="contact-email"
              inputMode="email"
              onChange={(event) => {
                setEmail(event.target.value);
                clearFieldError('email');
              }}
              placeholder="avery@company.com"
              type="email"
              value={email}
            />
          </label>
          {errors.email ? (
            <p className="field-error" id="contact-email-error">
              {errors.email}
            </p>
          ) : null}

          <label htmlFor="contact-company-size">
            Company size
            <select
              aria-describedby={errors.companySize ? 'contact-company-size-error' : undefined}
              aria-invalid={Boolean(errors.companySize)}
              data-testid={tempoLocators.contactCompanySize.testId}
              id="contact-company-size"
              onChange={(event) => {
                setCompanySize(event.target.value);
                clearFieldError('companySize');
              }}
              value={companySize}
            >
              <option value="">Select your team size</option>
              {tempoCompanySizeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          {errors.companySize ? (
            <p className="field-error" id="contact-company-size-error">
              {errors.companySize}
            </p>
          ) : null}

          <button className="primary-button" data-testid={tempoLocators.contactSubmit.testId} type="submit">
            Confirm demo request
          </button>
        </form>

        {confirmation ? (
          <p
            className="contact-confirmation"
            data-testid={tempoLocators.contactConfirmation.testId}
            role="status"
          >
            <span aria-hidden="true">✓</span>
            {confirmation}
          </p>
        ) : null}
      </div>
    </section>
  );
}
