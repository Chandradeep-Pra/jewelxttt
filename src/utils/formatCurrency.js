export const formatCurrency = (value) => '₹' + Math.round(value).toLocaleString('en-IN');

export const formatPaise = (value) =>
  (value < 0 ? '−' : '') +
  '₹' +
  (Math.abs(value) / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
