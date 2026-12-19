import { useEffect, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import {
  Alert, Box, Button, Card, Chip, CircularProgress, Stack, Typography,
} from '@mui/material';
import { api } from '../api';
import Layout from '../Layout';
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
    <Layout>
      <Button component={RouterLink} to="/" sx={{ mb: 1 }}>
        &larr; Back to employees
      </Button>

      {loading ? (
        <Box><CircularProgress /></Box>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : (
        <>
          <Typography variant="h4" component="h1" gutterBottom>
            {employee ? `${employee.name}'s availability` : 'Availability'}
          </Typography>
          {employee && <Chip label={employee.role} size="small" sx={{ mb: 2 }} />}

          <AddAvailabilityForm
            employeeId={id}
            days={DAYS}
            onAdded={() => setRefreshKey((k) => k + 1)}
          />

          {deleteError && <Alert severity="error" sx={{ mb: 2 }}>{deleteError}</Alert>}

          <Stack spacing={1.5}>
            {DAYS.map((dayName, index) => {
              const dayWindows = windows.filter((w) => w.day_of_week === index);
              return (
                <Card key={dayName} variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
                    {dayName}
                  </Typography>
                  {dayWindows.length === 0 ? (
                    <Typography color="text.secondary">Nothing set</Typography>
                  ) : (
                    <Stack spacing={1} sx={{ mt: 1 }}>
                      {dayWindows.map((w) => (
                        <Stack
                          key={w.id}
                          direction="row"
                          sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
                        >
                          <Box>
                            <Typography>
                              {formatTime(w.start_time)} to {formatTime(w.end_time)}
                            </Typography>
                            {w.note && (
                              <Typography variant="body2" color="text.secondary">
                                {w.note}
                              </Typography>
                            )}
                          </Box>
                          <Button color="error" onClick={() => handleDelete(w.id)}>
                            Delete
                          </Button>
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </Card>
              );
            })}
          </Stack>
        </>
      )}
    </Layout>
  );
}

export default Availability;