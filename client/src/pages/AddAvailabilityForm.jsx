import { useState } from 'react';
import { api } from '../api';

function AddAvailabilityForm({ employeeId, days, onAdded }) {
  const [form, setForm] = useState({
    dayOfWeek: '1',
    startTime: '',
    endTime: '',
    note: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api(`/employees/${employeeId}/availability`, {
        method: 'POST',
        // the API wants dayOfWeek as a NUMBER, but form inputs always give text
        body: { ...form, dayOfWeek: Number(form.dayOfWeek) },
      });
      // keep the day (managers often add several windows), clear the rest
      setForm({ ...form, startTime: '', endTime: '', note: '' });
      onAdded();
    } catch (err) {
      setError(
        err.status === 409
          ? 'That overlaps a window already set for this day. Change or delete the existing one first.'
          : err.message
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Add availability</h2>
      <label>
        Day
        <select name="dayOfWeek" value={form.dayOfWeek} onChange={handleChange}>
          {days.map((d, i) => (
            <option key={d} value={i}>{d}</option>
          ))}
        </select>
      </label>
      <label>
        From
        <input type="time" name="startTime" value={form.startTime}
          onChange={handleChange} required />
      </label>
      <label>
        To
        <input type="time" name="endTime" value={form.endTime}
          onChange={handleChange} required />
      </label>
      <label>
        Note (why, optional)
        <input name="note" value={form.note} onChange={handleChange}
          maxLength={200} />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={saving}>
        {saving ? 'Adding...' : 'Add'}
      </button>
    </form>
  );
}

export default AddAvailabilityForm;