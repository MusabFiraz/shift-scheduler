import { useState } from 'react';
import { api } from '../api';

const EMPTY = { name: '', role: '', email: '', phone: '' };

function AddEmployeeForm({ roles, onAdded }) {
  const [form, setForm] = useState(EMPTY);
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
      await api('/employees', { method: 'POST', body: form });
      setForm(EMPTY); // clear the form
      onAdded();      // tell the page to reload the list
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Add an employee</h2>
      <label>
        Name
        <input name="name" value={form.name} onChange={handleChange}
          maxLength={100} required />
      </label>
      <label>
        Role
        <input name="role" value={form.role} onChange={handleChange}
          list="existing-roles" maxLength={50} required />
        <datalist id="existing-roles">
          {roles.map((r) => <option key={r} value={r} />)}
        </datalist>
      </label>
      <label>
        Email (optional)
        <input type="email" name="email" value={form.email}
          onChange={handleChange} maxLength={254} />
      </label>
      <label>
        Phone (optional)
        <input type="tel" name="phone" value={form.phone}
          onChange={handleChange} maxLength={30} />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={saving}>
        {saving ? 'Adding...' : 'Add employee'}
      </button>
    </form>
  );
}

export default AddEmployeeForm;