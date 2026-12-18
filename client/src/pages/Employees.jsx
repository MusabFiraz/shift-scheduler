import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import AddEmployeeForm from './AddEmployeeForm';

function Employees() {
    const { user, logout } = useAuth();
    const [employees, setEmployees] = useState([]);
    const [roles, setRoles] = useState([]);
    const [roleFilter, setRoleFilter] = useState('');
    const [refreshKey, setRefreshKey] = useState(0); // bump this to reload the list
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        async function load() {
            setLoading(true);
            setError('');
            try {
                const path = roleFilter
                    ? `/employees?role=${encodeURIComponent(roleFilter)}`
                    : '/employees';
                const data = await api(path);
                setEmployees(data);
                if (!roleFilter) {
                    setRoles([...new Set(data.map((e) => e.role))].sort());
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [roleFilter, refreshKey]);

    function handleAdded() {
        setRoleFilter('');                // show everyone, so the new person is visible
        setRefreshKey((k) => k + 1);      // and reload the list
    }

    async function handleDelete(employee) {
        if (!window.confirm(`Delete ${employee.name}? This can't be undone.`)) return;
        setError('');
        try {
            await api(`/employees/${employee.id}`, { method: 'DELETE' });
        } catch (err) {
            // 404 means they're already gone, so just reload. Anything else, show it.
            if (err.status !== 404) {
                setError(err.message);
                return;
            }
        }
        setRoleFilter('');
        setRefreshKey((k) => k + 1);
    }

    return (
        <main>
            <h1>Employees</h1>
            <p>{user.business_name}, logged in as {user.name}</p>
            <button onClick={logout}>Log out</button>

            <AddEmployeeForm roles={roles} onAdded={handleAdded} />

            <label>
                Filter by role
                <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                    <option value="">All roles</option>
                    {roles.map((r) => (
                        <option key={r} value={r}>{r}</option>
                    ))}
                </select>
            </label>

            {error && <p role="alert">{error}</p>}
            {loading ? (
                <p>Loading...</p>
            ) : employees.length === 0 ? (
                <p>No employees yet.</p>
            ) : (
                <ul>
                    {employees.map((e) => (
                        <li key={e.id}>
                            {e.name} ({e.role}){' '}
                            <Link to={`/employees/${e.id}/availability`}>Availability</Link>{' '}
                            <button onClick={() => handleDelete(e)}>Delete</button>
                        </li>
                    ))}
                </ul>
            )}
        </main>
    );
}

export default Employees;