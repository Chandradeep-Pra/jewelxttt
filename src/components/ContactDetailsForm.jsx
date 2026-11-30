import { useId, useRef, useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { normaliseIndianMobile, validateContactDetails } from '../contactValidation';
import './ContactForms.css';

// Shared identity form: its caller owns the flow, submission and eventual API connection.
export function ContactDetailsForm({
  initialValues,
  onSubmit,
  pending = false,
  error = '',
  submitLabel = 'Continue',
}) {
  const id = useId();
  const [values, setValues] = useState({
    name: initialValues?.name ?? '',
    phone: initialValues?.phone ?? '',
  });
  const [errors, setErrors] = useState({});
  const name = useRef(null);
  const phone = useRef(null);
  const change = (field, value) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: '' }));
  };
  return (
    <form
      className="contact-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const validation = validateContactDetails(values);
        setErrors(validation);
        if (Object.keys(validation).length) {
          (validation.name ? name : phone).current?.focus();
          return;
        }
        onSubmit({ name: values.name.trim(), phone: normaliseIndianMobile(values.phone) });
      }}
    >
      <label htmlFor={`${id}-name`}>Name</label>
      <input
        ref={name}
        id={`${id}-name`}
        name="name"
        autoComplete="name"
        placeholder="Your name"
        maxLength={80}
        value={values.name}
        disabled={pending}
        onChange={(event) => change('name', event.target.value)}
        aria-invalid={Boolean(errors.name)}
        aria-describedby={errors.name ? `${id}-name-error` : undefined}
        required
      />
      {errors.name && (
        <p className="contact-error" id={`${id}-name-error`}>
          {errors.name}
        </p>
      )}
      <label htmlFor={`${id}-phone`}>Phone number</label>
      <div className={`contact-phone${errors.phone ? ' has-error' : ''}`}>
        <span aria-hidden="true">+91</span>
        <input
          ref={phone}
          id={`${id}-phone`}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="10-digit mobile number"
          maxLength={24}
          value={values.phone}
          disabled={pending}
          onChange={(event) => change('phone', event.target.value)}
          required
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={errors.phone ? `${id}-phone-error` : undefined}
        />
      </div>
      {errors.phone && (
        <p className="contact-error" id={`${id}-phone-error`}>
          {errors.phone}
        </p>
      )}
      {error && (
        <p className="contact-error" role="alert">
          {error}
        </p>
      )}
      <button className="contact-submit" type="submit" disabled={pending}>
        {pending ? 'Preparing verification…' : submitLabel}
        <ArrowRight aria-hidden="true" />
      </button>
    </form>
  );
}
