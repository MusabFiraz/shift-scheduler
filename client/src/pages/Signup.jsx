import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert, Box, Button, Container, Link, Stack, TextField, Typography,
} from '@mui/material';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Quick checks in the browser, same rules as the API.
// The API still has the final say.
function validate(form) {
  const errors = {};
  if (!form.businessName.trim()) errors.businessName = 'Business name is required.';
  if (!form.managerName.trim()) errors.managerName = 'Your name is required.';
  if (!EMAIL_REGEX.test(form.email.trim())) errors.email = 'Enter a valid email.';
  if (form.password.length < 8) errors.password = 'Password must be at least 8 characters.';
  return errors;
}

function Signup() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    businessName: '',
    managerName: '',
    email: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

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

    setLoading(true);
    try {
      await api('/auth/signup', { method: 'POST', body: form });
    } catch (err) {
      if (err.field) {
        setFieldErrors({ [err.field]: err.message });
      } else {
        setFormError(err.message);
      }
      setLoading(false);
      return;
    }

    // Account exists now. Log in so the cookie gets set.
    try {
      await api('/auth/login', {
        method: 'POST',
        body: { email: form.email, password: form.password },
      });
      await refreshUser();
      navigate('/');
    } catch {
      navigate('/login'); // account was created, just ask them to log in
    }
  }

  return (
    <Container maxWidth="xs" sx={{ py: 6 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Create your account
      </Typography>

      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Stack spacing={2}>
          <TextField
            label="Business name"
            name="businessName"
            value={form.businessName}
            onChange={handleChange}
            error={!!fieldErrors.businessName}
            helperText={fieldErrors.businessName}
            slotProps={{ htmlInput: { maxLength: 100 } }}
            fullWidth
          />
          <TextField
            label="Your name"
            name="managerName"
            value={form.managerName}
            onChange={handleChange}
            error={!!fieldErrors.managerName}
            helperText={fieldErrors.managerName}
            slotProps={{ htmlInput: { maxLength: 100 } }}
            fullWidth
          />
          <TextField
            label="Email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            error={!!fieldErrors.email}
            helperText={fieldErrors.email}
            autoComplete="email"
            slotProps={{ htmlInput: { maxLength: 254 } }}
            fullWidth
          />
          <TextField
            label="Password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            error={!!fieldErrors.password}
            helperText={fieldErrors.password || '8 to 72 characters'}
            autoComplete="new-password"
            slotProps={{ htmlInput: { maxLength: 72 } }}
            fullWidth
          />
          {formError && <Alert severity="error">{formError}</Alert>}
          <Button type="submit" variant="contained" size="large" disabled={loading}>
            {loading ? 'Creating...' : 'Sign up'}
          </Button>
        </Stack>
      </Box>

      <Typography sx={{ mt: 3 }}>
        Already have an account?{' '}
        <Link component={RouterLink} to="/login">Log in</Link>
      </Typography>
    </Container>
  );
}

export default Signup;