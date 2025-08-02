// src/Dashboard.js
import React, { useEffect, useState } from 'react';
import { auth, firestore } from './firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { useAuthState } from 'react-firebase-hooks/auth';

function Dashboard() {
  const [user] = useAuthState(auth);
  const [drawings, setDrawings] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDrawings = async () => {
      if (!user) return;

      const q = query(
        collection(firestore, 'drawings'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);
      const results = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data()
      }));

      setDrawings(results);
    };

    fetchDrawings();
  }, [user]);

  const handleLoad = (drawing) => {
    // Save selected drawing in localStorage
    localStorage.setItem('loadedDrawing', JSON.stringify(drawing));
    navigate('/canvas');
  };

  return (
    <div style={{ textAlign: 'center' }}>
      <h2>Your Saved Drawings</h2>
      {drawings.length === 0 ? (
        <p>No saved drawings yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {drawings.map((d, idx) => (
            <li key={d.id} style={{ margin: '10px 0' }}>
              <strong>Drawing {idx + 1}</strong> – {new Date(d.createdAt).toLocaleString()}
              <button onClick={() => handleLoad(d)} style={{ marginLeft: '10px' }}>
                Load
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default Dashboard;
