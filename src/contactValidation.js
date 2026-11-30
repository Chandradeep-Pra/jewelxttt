export function normaliseIndianMobile(value) {
  const text = String(value ?? '').trim();
  if (!/^[+\d\s()-]+$/.test(text)) return '';
  let digits = text.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : '';
}

export function validateContactDetails({ name, phone }) {
  const errors = {};
  const trimmedName = String(name ?? '').trim();
  if (!trimmedName || !/\p{L}/u.test(trimmedName)) errors.name = 'Please enter your name.';
  else if (trimmedName.length > 80) errors.name = 'Please use 80 characters or fewer.';
  if (!normaliseIndianMobile(phone)) errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  return errors;
}

export function maskMobile(phone) {
  return `+91 •••••• ${normaliseIndianMobile(phone).slice(-4)}`;
}
