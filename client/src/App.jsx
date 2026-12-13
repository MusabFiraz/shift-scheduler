import { Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ProtectedRoute from './ProtectedRoute';
import { useAuth } from './AuthContext';

// Temporary placeholder, we'll replace it with the real employee list
function Employees() {
  const { user, logout } = useAuth();
  return (
    <main>
      <h1>Employees</h1>
      <p>{user.business_name}, logged in as {user.name}</p>
      <button onClick={logout}>Log out</button>
    </main>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Employees />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;