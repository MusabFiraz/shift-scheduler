import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert, Box, Button, Card, Chip, CircularProgress, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import { api } from '../api';
import Layout from '../Layout';
import AddEmployeeForm from './AddEmployeeForm';

function Employees() {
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
    setRoleFilter('');
    setRefreshKey((k) => k + 1);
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
    <Layout>
      <Typography variant="h4" component="h1" gutterBottom>
        Employees
      </Typography>

      <AddEmployeeForm roles={roles} onAdded={handleAdded} />

      <TextField
        select
        label="Filter by role"
        value={roleFilter}
        onChange={(e) => setRoleFilter(e.target.value)}
        slotProps={{
          select: { displayEmpty: true },
          inputLabel: { shrink: true },
        }}
        fullWidth
        sx={{ my: 3 }}
      >
        <MenuItem value="">All roles</MenuItem>
        {roles.map((r) => (
          <MenuItem key={r} value={r}>{r}</MenuItem>
        ))}
      </TextField>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <CircularProgress />
      ) : employees.length === 0 ? (
        <Typography>No employees yet.</Typography>
      ) : (
        <Stack spacing={1.5}>
          {employees.map((e) => (
            <Card key={e.id} variant="outlined" sx={{ p: 2 }}>
              <Stack
                direction="row"
                sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}
              >
                <Box>
                  <Typography variant="subtitle1">{e.name}</Typography>
                  <Chip label={e.role} size="small" />
                </Box>
                <Stack direction="row" spacing={1}>
                  <Button
                    component={RouterLink}
                    to={`/employees/${e.id}/availability`}
                    variant="outlined"
                  >
                    Availability
                  </Button>
                  <Button color="error" onClick={() => handleDelete(e)}>
                    Delete
                  </Button>
                </Stack>
              </Stack>
            </Card>
          ))}
        </Stack>
      )}
    </Layout>
  );
}

export default Employees;