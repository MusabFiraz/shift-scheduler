import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import AddAvailabilityForm from './AddAvailabilityForm';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// The API sends "16:00:00". Managers think in "4:00 PM".
function formatTime(t) {
    const [h, m] = t.split(':').map(Number);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function Availability() {
    const { id } = useParams(); // the :id from the URL
    const [employee, setEmployee] = useState(null);
    const [windows, setWindows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0); // bump this to reload
    const [deleteError, setDeleteError] = useState('');

    useEffect(() => {
        async function load() {
            setError('');
            try {
                // Ask for both at the same time
                const [employees, wins] = await Promise.all([
                    api('/employees'),
                    api(`/employees/${id}/availability`),
                ]);
                setEmployee(employees.find((e) => String(e.id) === id) || null);
                setWindows(wins);
            } catch (err) {
                setError(err.status === 404 ? 'Employee not found.' : err.message);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [id, refreshKey]);

    async function handleDelete(windowId) {
        setDeleteError('');
        try {
            await api(`/employees/${id}/availability/${windowId}`, { method: 'DELETE' });
        } catch (err) {
            // 404 means it's already gone, so just reload. Anything else, show it.
            if (err.status !== 404) {
                setDeleteError(err.message);
                return;
            }
        }
        setRefreshKey((k) => k + 1);
    }

    return (
        <main>
            <p><Link to="/">Back to employees</Link></p>

            {loading ? (
                <p>Loading...</p>
            ) : error ? (
                <p role="alert">{error}</p>
            ) : (
                <>
                    <h1>{employee ? `${employee.name}'s availability` : 'Availability'}</h1>
                    {employee && <p>Role: {employee.role}</p>}
                    <AddAvailabilityForm
                        employeeId={id}
                        days={DAYS}
                        onAdded={() => setRefreshKey((k) => k + 1)}

                    />

                    {deleteError && <p role="alert">{deleteError}</p>}

                    {DAYS.map((dayName, index) => {
                        const dayWindows = windows.filter((w) => w.day_of_week === index);
                        return (
                            <section key={dayName}>
                                <h2>{dayName}</h2>
                                {dayWindows.length === 0 ? (
                                    <p>Nothing set</p>
                                ) : (
                                    <ul>
                                        {dayWindows.map((w) => (
                                            <li key={w.id}>
                                                {formatTime(w.start_time)} to {formatTime(w.end_time)}
                                                {w.note && <> ({w.note})</>}{' '}
                                                <button onClick={() => handleDelete(w.id)}>Delete</button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </section>
                        );
                    })}
                </>
            )}
        </main>
    );
}

export default Availability;