import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import ReadingForm from '../src/components/readings/ReadingForm.jsx';
const today = '2026-10-15';
function setup(initial, onSave = vi.fn().mockResolvedValue(undefined)) {
  render(<ReadingForm initial={initial} today={today} onSave={onSave} onClose={vi.fn()} />);
  return {
    onSave,
    user: userEvent.setup(),
    value: screen.getByLabelText('Glucose value (mg/dl)'),
    submit: screen.getByRole('button', { name: /save (reading|changes)/i }),
  };
}
describe('Reading form', () => {
  it('rejects an empty value', async () => {
    const { user, submit, onSave } = setup();
    await user.click(submit);
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(onSave).not.toHaveBeenCalled();
  });
  it.each(['39', '601', '100.5'])('rejects invalid value %s', async (value) => {
    const s = setup();
    await s.user.type(s.value, value);
    await s.user.click(s.submit);
    expect(screen.getByRole('alert')).toHaveTextContent('Value must be between 40 and 600');
    expect(s.onSave).not.toHaveBeenCalled();
  });
  it('rejects a future date', async () => {
    const s = setup();
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-10-16' } });
    await s.user.type(s.value, '120');
    await s.user.click(s.submit);
    expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
    expect(s.onSave).not.toHaveBeenCalled();
  });
  it('submits the selected slot and a numeric value', async () => {
    const s = setup();
    await s.user.selectOptions(screen.getByLabelText('Time slot'), 'after_lunch');
    await s.user.type(s.value, '120');
    await s.user.click(s.submit);
    await waitFor(() =>
      expect(s.onSave).toHaveBeenCalledWith(
        { date: today, slot: 'after_lunch', value: 120 },
        undefined,
      ),
    );
  });
  it('loads an edit and shows the server duplicate error', async () => {
    const onSave = vi.fn().mockRejectedValue(
      Object.assign(new Error('You already have an After lunch reading for this date.'), {
        field: 'slot',
      }),
    );
    const { user, value } = setup(
      { id: 'test-id', date: today, slot: 'after_lunch', value: 120 },
      onSave,
    );
    expect(value).toHaveValue('120');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading',
    );
    expect(onSave).toHaveBeenCalledWith(
      { date: today, slot: 'after_lunch', value: 120 },
      'test-id',
    );
  });
});
