import { useEffect, useState } from 'react';
import api from './api';
import MonitorDetail from './MonitorDetail'; 

export default function Dashboard({ onLogout }) {
  const [monitors, setMonitors] = useState([]);
  const [selected, setSelected] = useState(null);  
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');

  const load = async () => {
    const { data } = await api.get('/monitors');
    setMonitors(data);
  };
//  updated ..
 useEffect(() => {
  load();
  const t = setInterval(load, 10000);
  return () => clearInterval(t);
}, []);

  const add = async (e) => {
    e.preventDefault();
    await api.post('/monitors', { name, url });
    setName(''); setUrl('');
    load();
  };

  // in remove(): also close the detail panel if it's the deleted monitor
const remove = async (id) => {
  await api.delete(`/monitors/${id}`);
  if (selected?._id === id) setSelected(null);
  load();
};

  return (
    <div style={{ maxWidth: 600, margin: '40px auto' }}>
      <button onClick={onLogout}>Logout</button>
      <h2>My Monitors</h2>
      <form onSubmit={add}>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} />
        <button type="submit">Add</button>
      </form>
      <ul>
        {monitors.map((m) => (
          <li key={m._id}>
  <b style={{ color: m.lastStatus === 'up' ? 'green' : m.lastStatus === 'down' ? 'red' : 'gray' }}>
    {(m.lastStatus || 'pending').toUpperCase()}
  </b>{' '}
  {m.name} ({m.url}) {m.lastResponseTimeMs ?? '-'} ms, every {m.intervalMinutes} min{' '}
  <button onClick={() => remove(m._id)}>Delete</button>
  <button onClick={() => setSelected(m)}>Details</button>{' '}
</li>
        ))}
      </ul>
      {/* at the bottom of the returned <div>: */}
{selected && <MonitorDetail monitor={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}