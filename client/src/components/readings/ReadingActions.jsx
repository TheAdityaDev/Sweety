import { Pencil, Trash2 } from 'lucide-react';
import { slotLabel } from '../../constants/readings.js';

export default function ReadingActions({ reading, onEdit, onDelete }) {
  return (
    <div className="d-flex justify-content-end gap-2">
      <button
        className="btn btn-sm btn-outline-secondary"
        onClick={() => onEdit(reading)}
        aria-label={'Edit ' + slotLabel(reading.slot)}
      >
        <Pencil size={15} />
      </button>
      <button
        className="btn btn-sm btn-outline-danger"
        onClick={() => onDelete(reading)}
        aria-label={'Delete ' + slotLabel(reading.slot)}
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}
