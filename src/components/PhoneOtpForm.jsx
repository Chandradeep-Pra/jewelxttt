import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { maskMobile } from '../contactValidation';
import './ContactForms.css';

// A single native input supports keyboard entry, paste and one-time-code autofill; the six
// visual cells are presentation only, avoiding the focus/paste problems of six separate inputs.
export function PhoneOtpForm({
  phone,
  onVerify,
  onResend,
  onChangeNumber,
  resendAt,
  pending = false,
  error = '',
  previewCode,
  codeLength = 6,
}) {
  const id = useId();
  const input = useRef(null);
  const [code, setCode] = useState('');
  const [localError, setLocalError] = useState('');
  const [now, setNow] = useState(Date.now);
  const seconds = Math.max(0, Math.ceil((resendAt - now) / 1000));
  useEffect(() => {
    input.current?.focus({ preventScroll: true });
    input.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <form
      className="contact-form otp-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        if (code.length !== codeLength) {
          setLocalError(`Enter all ${codeLength} digits.`);
          input.current?.focus();
          return;
        }
        setLocalError('');
        onVerify(code);
      }}
    >
      <p className="otp-destination">Verify {maskMobile(phone)}</p>
      <button
        className="contact-text-button"
        type="button"
        disabled={pending}
        onClick={onChangeNumber}
      >
        Change number
      </button>
      <label htmlFor={`${id}-code`}>{codeLength}-digit verification code</label>
      <div className={`otp-entry${localError || error ? ' has-error' : ''}`}>
        <div
          className="otp-cells"
          style={{ gridTemplateColumns: `repeat(${codeLength}, minmax(0, 1fr))` }}
          aria-hidden="true"
        >
          {Array.from({ length: codeLength }, (_, i) => (
            <span key={i}>{code[i] || ''}</span>
          ))}
        </div>
        <input
          ref={input}
          id={`${id}-code`}
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          maxLength={codeLength}
          disabled={pending}
          required
          aria-invalid={Boolean(localError || error)}
          aria-describedby={`${id}-help${localError || error ? ` ${id}-error` : ''}`}
          onChange={(event) => {
            setCode(event.target.value.replace(/\D/g, '').slice(0, codeLength));
            setLocalError('');
          }}
        />
      </div>
      <p id={`${id}-help`} className="otp-help">
        {previewCode ? (
          <>
            Preview code: <strong>{previewCode}</strong>. No SMS is sent.
          </>
        ) : (
          'Enter the code sent to your mobile number.'
        )}
      </p>
      {(localError || error) && (
        <p className="contact-error" role="alert" id={`${id}-error`}>
          {localError || error}
        </p>
      )}
      <button className="contact-submit" type="submit" disabled={pending}>
        {pending ? 'Confirming…' : 'Verify & claim'}
        <ArrowRight aria-hidden="true" />
      </button>
      <button
        className="contact-text-button otp-resend"
        type="button"
        disabled={pending || seconds > 0}
        onClick={onResend}
      >
        {seconds > 0 ? `Resend code in ${seconds}s` : 'Resend code'}
      </button>
    </form>
  );
}
