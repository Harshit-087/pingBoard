import { useState } from 'react';
import api from './api';

export default function Auth({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post(`/auth/${mode}`, { email, password });
      onLogin(data.token);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  return (
    <form onSubmit={submit} style={{ maxWidth: 320, margin: '80px auto' }}>
      <h2>PingBoard: {mode}</h2>
      <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button type="submit">{mode}</button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <p onClick={() => setMode(mode === 'login' ? 'register' : 'login')} style={{ cursor: 'pointer' }}>
        Switch to {mode === 'login' ? 'register' : 'login'}
      </p>
    </form>
  );
}