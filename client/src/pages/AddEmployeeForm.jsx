import { useState } from 'react';
import { api } from '../api';

// Quick checks in the browser, same rules as the API.
function validate(form) {
  const errors = {};
  if (!form.startTime) errors.startTime = 'Pick a start time.';
  if (!form.endTime) errors.endTime = 'Pick an end time.';
  // "HH:MM" strings compare correctly as text, same trick as the API
  if (form.startTime && form.endTime && form.endTime <= form.startTime) {
    errors.endTime = 'End time must be after the start time.';
  }
  return errors;
}

function AddAvailabilityForm({ employeeId, days, onAdded }) {
  const [form, setForm] = useState({
    dayOfWeek: '1',
    startTime: '',
    endTime: '',
    note: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setFieldErrors({ ...fieldErrors, [name]: '' });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    const problems = validate(form);
    setFieldErrors(problems);
    if (Object.keys(problems).length > 0) return;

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
      if (err.field) {
        setFieldErrors({ [err.field]: err.message });
      } else if (err.status === 409) {
        // overlap is about the whole window, not one input
        setFormError(
          'That overlaps a window already set for this day. Change or delete the existing one first.'
        );
      } else {
        setFormError(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2>Add availability</h2>

      <label>
        Day
        <select name="dayOfWeek" value={form.dayOfWeek} onChange={handleChange}>
          {days.map((d, i) => (
            <option key={d} value={i}>{d}</option>
          ))}
        </select>
      </label>
      {fieldErrors.dayOfWeek && <p role="alert">{fieldErrors.dayOfWeek}</p>}

      <label>
        From
        <input type="time" name="startTime" value={form.startTime}
          onChange={handleChange} aria-invalid={!!fieldErrors.startTime} />
      </label>
      {fieldErrors.startTime && <p role="alert">{fieldErrors.startTime}</p>}

      <label>
        To
        <input type="time" name="endTime" value={form.endTime}
          onChange={handleChange} aria-invalid={!!fieldErrors.endTime} />
      </label>
      {fieldErrors.endTime && <p role="alert">{fieldErrors.endTime}</p>}

      <label>
        Note (why, optional)
        <input name="note" value={form.note} onChange={handleChange}
          maxLength={200} aria-invalid={!!fieldErrors.note} />
      </label>
      {fieldErrors.note && <p role="alert">{fieldErrors.note}</p>}

      {formError && <p role="alert">{formError}</p>}
      <button type="submit" disabled={saving}>
        {saving ? 'Adding...' : 'Add'}
      </button>
    </form>
  );
}

export default AddAvailabilityForm;