export const slots = [
  { id: 'morning', label: 'Morning (fasting)', short: 'Morning', icon: 'sunrise' },
  { id: 'after_breakfast', label: 'After breakfast', short: 'Breakfast', icon: 'coffee' },
  { id: 'after_lunch', label: 'After lunch', short: 'Lunch', icon: 'sun' },
  { id: 'after_dinner', label: 'After dinner', short: 'Dinner', icon: 'moon' },
];
export const reportTypes = [
  { id: 'daily', label: 'Daily' },
  { id: 'month-to-date', label: 'Month to date' },
  { id: 'monthly', label: 'Previous month' },
];
export const formatDate = (date, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(
    new Date(date + 'T00:00:00Z'),
  );
export function shiftDate(date, days) {
  const value = new Date(date + 'T00:00:00Z');
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
export function validateForm({ date, slot, value }, today) {
  if (!date) return { message: 'Please select a valid date.', field: 'date' };
  if (date > today) return { message: 'Date cannot be in the future.', field: 'date' };
  if (!slots.some((s) => s.id === slot))
    return { message: 'Please select a valid time slot.', field: 'slot' };
  if (value.trim() === '') return { message: 'Please enter a glucose value.', field: 'value' };
  if (
    !/^\d+$/.test(value) ||
    !Number.isInteger(Number(value)) ||
    Number(value) < 40 ||
    Number(value) > 600
  )
    return {
      message: 'Value must be between 40 and 600 mg/dl and be a whole number.',
      field: 'value',
    };
  return null;
}
