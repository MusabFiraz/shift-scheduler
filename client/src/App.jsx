import { Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ProtectedRoute from './ProtectedRoute';
import { useAuth } from './AuthContext';
import { api } from './api';
import Employees from './pages/Employees';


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