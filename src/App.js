// src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './Login';
import Signup from './Signup';
import DrawingCanvas from './components/DrawingCanvas';
import ProtectedRoute from './ProtectedRoute';
import LogoutButton from './LogoutButton';
import Dashboard from './Dashboard';
import 'react-toastify/dist/ReactToastify.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  }
/>

        <Route
  path="/canvas"
  element={
    <ProtectedRoute>
      <div style={{ textAlign: "center" }}>
        <h1>Drawing App 🎨</h1>
        <LogoutButton />
        <DrawingCanvas />
      </div>
    </ProtectedRoute>
  }
/>

        <Route path="*" element={<Login />} />
      </Routes>
    </Router>
  );
}

export default App;
