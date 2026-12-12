export function formatINRPaise(paise) {
  const value = Number(paise || 0) / 100;
  return value.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function rupeesToPaise(rupees) {
  const str = String(rupees ?? '').trim();
  if (str === '') return null;
  if (!/^\d+(\.\d{1,2})?$/.test(str)) return null;
  const [r, p = ''] = str.split('.');
  return Number.parseInt(r, 10) * 100 + Number.parseInt((p + '00').slice(0, 2), 10);
}

export function paiseToRupeeString(paise) {
  if (paise === null || paise === undefined || paise === '') return '';
  const n = Number(paise);
  if (!Number.isFinite(n)) return '';
  return (n / 100).toFixed(2);
}
