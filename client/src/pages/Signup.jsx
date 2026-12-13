import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function Signup() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    businessName: '',
    managerName: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // One handler for all four inputs: the input's "name" says which field changed
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api('/auth/signup', { method: 'POST', body: form });
    } catch (err) {
      setError(err.message);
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
      <form onSubmit={handleSubmit}>
        <label>
          Business name
          <input name="businessName" value={form.businessName}
            onChange={handleChange} maxLength={100} required />
        </label>
        <label>
          Your name
          <input name="managerName" value={form.managerName}
            onChange={handleChange} maxLength={100} required />
        </label>
        <label>
          Email
          <input type="email" name="email" value={form.email}
            onChange={handleChange} autoComplete="email" required />
        </label>
        <label>
          Password (8 to 72 characters)
          <input type="password" name="password" value={form.password}
            onChange={handleChange} autoComplete="new-password"
            minLength={8} maxLength={72} required />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Sign up'}
        </button>
      </form>
      <p>Already have an account? <Link to="/login">Log in</Link></p>
    </main>
  );
}

export default Signup;