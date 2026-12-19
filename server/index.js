const express = require('express');
const pool = require('./db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const app = express();
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(cookieParser());
const PORT = 3000;

app.use(express.json());

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

// Returns trimmed text if it's a string, otherwise an empty string
const clean = (value) => (typeof value === 'string' ? value.trim() : '');


// Gatekeeper: checks the login cookie and saves who is asking
function requireAuth(req, res, next) {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ error: 'missing token' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // Tokens from before multi-tenancy have no businessId, so reject them
    if (!payload.businessId) {
      return res.status(401).json({ error: 'invalid token, please log in again' });
    }

    req.userId = payload.userId;
    req.businessId = payload.businessId; // always from the verified token
    next();
  } catch (err) {
    return res.status(401).json({ error: 'invalid or expired token' });
  }
}

// Is the server alive?
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Can the server reach the database?
app.get('/health/db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ status: 'ok', time: result.rows[0].now });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// List MY BUSINESS's employees, optionally filtered by ?role=
app.get('/employees', requireAuth, async (req, res) => {
  try {
    const role = clean(req.query.role);
    const result = role
      ? await pool.query(
        'SELECT * FROM employees WHERE business_id = $1 AND role = $2 ORDER BY name',
        [req.businessId, role]
      )
      : await pool.query(
        'SELECT * FROM employees WHERE business_id = $1 ORDER BY name',
        [req.businessId]
      );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// Create an employee in MY business (login required)
app.post('/employees', requireAuth, async (req, res) => {
  const name = clean(req.body.name);
  const role = clean(req.body.role).toLowerCase();
  const email = clean(req.body.email).toLowerCase();
  const phone = clean(req.body.phone);

  if (!name || name.length > 100) {
    return res.status(400).json({ error: 'name is required (max 100 characters)', field: 'name' });
  }
  if (!role || role.length > 50) {
    return res.status(400).json({ error: 'role is required (max 50 characters)', field: 'role' });
  }
  if (email && (!EMAIL_REGEX.test(email) || email.length > 254)) {
    return res.status(400).json({ error: 'email is not valid', field: 'email' });
  }
  if (phone.length > 30) {
    return res.status(400).json({ error: 'phone is too long (max 30 characters)', field: 'phone' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO employees (business_id, name, role, email, phone)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [req.businessId, name, role, email || null, phone || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// Delete an employee in MY business (login required)
app.delete('/employees/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'invalid employee id' });
  }

  try {
    const result = await pool.query(
      'DELETE FROM employees WHERE id = $1 AND business_id = $2 RETURNING *',
      [id, req.businessId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'employee not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

app.post('/auth/signup', async (req, res) => {
  const businessName = clean(req.body.businessName);
  const managerName = clean(req.body.managerName);
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!businessName || businessName.length > 100) {
    return res.status(400).json({ error: 'business name is required (max 100 characters)', field: 'businessName' });
  }
  if (!managerName || managerName.length > 100) {
    return res.status(400).json({ error: 'manager name is required (max 100 characters)', field: 'managerName' });
  }
  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    return res.status(400).json({ error: 'a valid email is required', field: 'email' });
  }
  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({ error: 'password must be between 8 and 72 characters', field: 'password' });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const business = await client.query(
      'INSERT INTO businesses (name) VALUES ($1) RETURNING id',
      [businessName]
    );
    const businessId = business.rows[0].id;

    const user = await client.query(
      `INSERT INTO users (business_id, name, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, business_id, name, email`,
      [businessId, managerName, email, passwordHash]
    );

    await client.query('COMMIT');
    res.status(201).json(user.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'email already registered', field: 'email' });
    }
    console.error(err);
    res.status(500).json({ status: 'error' });
  } finally {
    client.release();
  }
});

// Log in: check the password, set a signed token in an httpOnly cookie
app.post('/auth/login', async (req, res) => {
  try {
    const email = clean(req.body.email).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];

    const passwordOk = user && await bcrypt.compare(password, user.password_hash);

    if (!passwordOk) {
      return res.status(401).json({ error: 'invalid email or password' });
    }

    const token = jwt.sign(
      { userId: user.id, businessId: user.business_id },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 8 * 60 * 60 * 1000, // 8 hours, matches the token
    });

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// Who is logged in right now? (React calls this on page load)
app.get('/auth/me', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, b.name AS business_name
       FROM users u
       JOIN businesses b ON b.id = u.business_id
       WHERE u.id = $1 AND u.business_id = $2`,
      [req.userId, req.businessId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'invalid token, please log in again' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// Log out: clear the cookie
app.post('/auth/logout', (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  res.json({ ok: true });
});

// Add an availability window for one of MY employees
app.post('/employees/:id/availability', requireAuth, async (req, res) => {
  const employeeId = Number(req.params.id);
  const dayOfWeek = req.body.dayOfWeek;
  const startTime = clean(req.body.startTime);
  const endTime = clean(req.body.endTime);
  const note = clean(req.body.note);

  if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
    return res.status(400).json({ error: 'dayOfWeek must be 0 (Sunday) to 6 (Saturday)', field: 'dayOfWeek' });
  }
  if (!TIME_REGEX.test(startTime)) {
    return res.status(400).json({ error: 'startTime must look like 16:00', field: 'startTime' });
  }
  if (!TIME_REGEX.test(endTime)) {
    return res.status(400).json({ error: 'endTime must look like 16:00', field: 'endTime' });
  }
  if (endTime <= startTime) {
    return res.status(400).json({ error: 'endTime must be after startTime', field: 'endTime' });
  }
  if (note.length > 200) {
    return res.status(400).json({ error: 'note is too long (max 200 characters)', field: 'note' });
  }

  try {
    // Is this employee in MY business?
    const owner = await pool.query(
      'SELECT id FROM employees WHERE id = $1 AND business_id = $2',
      [employeeId, req.businessId]
    );

    if (owner.rows.length === 0) {
      return res.status(404).json({ error: 'employee not found' });
    }

    const overlap = await pool.query(
      `SELECT id FROM availability
       WHERE employee_id = $1 AND business_id = $2 AND day_of_week = $3
         AND start_time < $5 AND end_time > $4`,
      [employeeId, req.businessId, dayOfWeek, startTime, endTime]
    );

    if (overlap.rows.length > 0) {
      return res.status(409).json({ error: 'overlaps an existing availability window' });
    }

    const result = await pool.query(
      `INSERT INTO availability (business_id, employee_id, day_of_week, start_time, end_time, note)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [req.businessId, employeeId, dayOfWeek, startTime, endTime, note || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// List availability windows for one of MY employees
app.get('/employees/:id/availability', requireAuth, async (req, res) => {
  const employeeId = Number(req.params.id);

  if (!Number.isInteger(employeeId) || employeeId < 1) {
    return res.status(400).json({ error: 'invalid employee id' });
  }

  try {
    const owner = await pool.query(
      'SELECT id FROM employees WHERE id = $1 AND business_id = $2',
      [employeeId, req.businessId]
    );
    if (owner.rows.length === 0) {
      return res.status(404).json({ error: 'employee not found' });
    }

    const result = await pool.query(
      `SELECT id, day_of_week, start_time, end_time, note
       FROM availability
       WHERE employee_id = $1 AND business_id = $2
       ORDER BY day_of_week, start_time`,
      [employeeId, req.businessId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// Remove one availability window from one of MY employees
app.delete('/employees/:id/availability/:windowId', requireAuth, async (req, res) => {
  const employeeId = Number(req.params.id);
  const windowId = Number(req.params.windowId);

  if (!Number.isInteger(employeeId) || employeeId < 1 ||
    !Number.isInteger(windowId) || windowId < 1) {
    return res.status(400).json({ error: 'invalid id' });
  }

  try {
    const result = await pool.query(
      `DELETE FROM availability
       WHERE id = $1 AND employee_id = $2 AND business_id = $3
       RETURNING *`,
      [windowId, employeeId, req.businessId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'availability window not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});