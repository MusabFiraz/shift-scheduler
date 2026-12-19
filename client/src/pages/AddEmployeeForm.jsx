import { useState } from 'react';
import { Alert, Box, Button, Card, Stack, TextField, Typography } from '@mui/material';
import { api } from '../api';

const EMPTY = { name: '', role: '', email: '', phone: '' };
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Quick checks in the browser, same rules as the API.
function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Name is required.';
  if (!form.role.trim()) errors.role = 'Role is required.';
  if (form.email.trim() && !EMAIL_REGEX.test(form.email.trim())) {
    errors.email = 'Enter a valid email, or leave it blank.';
  }
  return errors;
}

function AddEmployeeForm({ roles, onAdded }) {
  const [form, setForm] = useState(EMPTY);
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
      await api('/employees', { method: 'POST', body: form });
      setForm(EMPTY);
      onAdded();
    } catch (err) {
      if (err.field) {
        setFieldErrors({ [err.field]: err.message });
      } else {
        setFormError(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card variant="outlined" sx={{ p: 2 }}>
      <Typography variant="h6" component="h2" gutterBottom>
        Add an employee
      </Typography>
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Stack spacing={2}>
          <TextField
            label="Name"
            name="name"
            value={form.name}
            onChange={handleChange}
            error={!!fieldErrors.name}
            helperText={fieldErrors.name}
            slotProps={{ htmlInput: { maxLength: 100 } }}
            fullWidth
          />
          <TextField
            label="Role"
            name="role"
            value={form.role}
            onChange={handleChange}
            error={!!fieldErrors.role}
            helperText={fieldErrors.role}
            slotProps={{ htmlInput: { maxLength: 50, list: 'existing-roles' } }}
            fullWidth
          />
          <datalist id="existing-roles">
            {roles.map((r) => <option key={r} value={r} />)}
          </datalist>
          <TextField
            label="Email (optional)"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            error={!!fieldErrors.email}
            helperText={fieldErrors.email}
            slotProps={{ htmlInput: { maxLength: 254 } }}
            fullWidth
          />
          <TextField
            label="Phone (optional)"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            error={!!fieldErrors.phone}
            helperText={fieldErrors.phone}
            slotProps={{ htmlInput: { maxLength: 30 } }}
            fullWidth
          />
          {formError && <Alert severity="error">{formError}</Alert>}
          <Button type="submit" variant="contained" size="large" disabled={saving}>
            {saving ? 'Adding...' : 'Add employee'}
          </Button>
        </Stack>
      </Box>
    </Card>
  );
}

export default AddEmployeeForm;