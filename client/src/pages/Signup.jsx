import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  const [fieldErrors, setFieldErrors] = useState({}); // { email: 'message', ... }
  const [formError, setFormError] = useState('');     // errors not tied to one field
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setFieldErrors({ ...fieldErrors, [name]: '' }); // clear that field's error as they type
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    const problems = validate(form);
    setFieldErrors(problems);
    if (Object.keys(problems).length > 0) return; // don't bother the API

    setLoading(true);
    try {
      await api('/auth/signup', { method: 'POST', body: form });
    } catch (err) {
      if (err.field) {
        setFieldErrors({ [err.field]: err.message }); // the API told us which input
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
    <main>
      <h1>Create your account</h1>
      <form onSubmit={handleSubmit} noValidate>
        <label>
          Business name
          <input name="businessName" value={form.businessName}
            onChange={handleChange} maxLength={100}
            aria-invalid={!!fieldErrors.businessName} />
        </label>
        {fieldErrors.businessName && <p role="alert">{fieldErrors.businessName}</p>}

        <label>
          Your name
          <input name="managerName" value={form.managerName}
            onChange={handleChange} maxLength={100}
            aria-invalid={!!fieldErrors.managerName} />
        </label>
        {fieldErrors.managerName && <p role="alert">{fieldErrors.managerName}</p>}

        <label>
          Email
          <input type="email" name="email" value={form.email}
            onChange={handleChange} autoComplete="email" maxLength={254}
            aria-invalid={!!fieldErrors.email} />
        </label>
        {fieldErrors.email && <p role="alert">{fieldErrors.email}</p>}

        <label>
          Password (8 to 72 characters)
          <input type="password" name="password" value={form.password}
            onChange={handleChange} autoComplete="new-password" maxLength={72}
            aria-invalid={!!fieldErrors.password} />
        </label>
        {fieldErrors.password && <p role="alert">{fieldErrors.password}</p>}

        {formError && <p role="alert">{formError}</p>}
        <button type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Sign up'}
        </button>
      </form>
      <p>Already have an account? <Link to="/login">Log in</Link></p>
    </main>
  );
}

export default Signup;