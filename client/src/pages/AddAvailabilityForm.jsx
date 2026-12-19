import { useState } from 'react';
import {
  Alert, Box, Button, Card, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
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
    <Card variant="outlined" sx={{ p: 2, mb: 3 }}>
      <Typography variant="h6" component="h2" gutterBottom>
        Add availability
      </Typography>
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Stack spacing={2}>
          <TextField
            select
            label="Day"
            name="dayOfWeek"
            value={form.dayOfWeek}
            onChange={handleChange}
            error={!!fieldErrors.dayOfWeek}
            helperText={fieldErrors.dayOfWeek}
            fullWidth
          >
            {days.map((d, i) => (
              <MenuItem key={d} value={String(i)}>{d}</MenuItem>
            ))}
          </TextField>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="From"
              name="startTime"
              type="time"
              value={form.startTime}
              onChange={handleChange}
              error={!!fieldErrors.startTime}
              helperText={fieldErrors.startTime}
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
            />
            <TextField
              label="To"
              name="endTime"
              type="time"
              value={form.endTime}
              onChange={handleChange}
              error={!!fieldErrors.endTime}
              helperText={fieldErrors.endTime}
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
            />
          </Stack>

          <TextField
            label="Note (why, optional)"
            name="note"
            value={form.note}
            onChange={handleChange}
            error={!!fieldErrors.note}
            helperText={fieldErrors.note}
            slotProps={{ htmlInput: { maxLength: 200 } }}
            fullWidth
          />

          {formError && <Alert severity="error">{formError}</Alert>}
          <Button type="submit" variant="contained" size="large" disabled={saving}>
            {saving ? 'Adding...' : 'Add'}
          </Button>
        </Stack>
      </Box>
    </Card>
  );
}

export default AddAvailabilityForm;