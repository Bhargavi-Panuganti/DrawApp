// src/components/LogoutButton.js
import React from 'react';
import { signOut } from 'firebase/auth';
import { auth } from './firebase';
import { useNavigate } from 'react-router-dom';

function LogoutButton() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  return (
    <button onClick={handleLogout} style={{ marginTop: '10px' }}>
      Logout
    </button>
  );
}

export default LogoutButton;
