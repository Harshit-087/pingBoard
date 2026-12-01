import { useEffect, useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
} from 'recharts';
import api from './api';

const card = { border: '1px solid #ccc', borderRadius: 8, padding: 12, minWidth: 110 };

export default function MonitorDetail({ monitor, onClose }) {
  const [range, setRange] = useState('24h');
  const [stats, setStats] = useState(null);
  const [checks, setChecks] = useState([]);

  useEffect(() => {
    const load = async () => {
      const [s, c] = await Promise.all([
        api.get(`/monitors/${monitor._id}/stats?range=${range}`),
        api.get(`/monitors/${monitor._id}/checks?limit=100`),
      ]);
      setStats(s.data);
      setChecks(c.data); // newest first
    };
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [monitor._id, range]);

  // chart wants oldest -> newest
  const chartData = [...checks].reverse().map((c) => ({
    time: new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ms: c.responseTimeMs,
  }));

  return (
    <div style={{ border: '1px solid #888', borderRadius: 8, padding: 16, marginTop: 24 }}>
      <button onClick={onClose}>Close</button>
      <h3>{monitor.name} <small>({monitor.url})</small></h3>

      <div>
        {['24h', '7d', '30d'].map((r) => (
          <button key={r} onClick={() => setRange(r)} disabled={r === range}>{r}</button>
        ))}
      </div>

      {stats && (
        <div style={{ display: 'flex', gap: 12, margin: '12px 0' }}>
          <div style={card}><small>Uptime</small><h2>{stats.uptimePercent ?? '-'}%</h2></div>
          <div style={card}><small>Avg response</small><h2>{stats.avgResponseMs ?? '-'} ms</h2></div>
          <div style={card}><small>Checks</small><h2>{stats.totalChecks}</h2></div>
          <div style={card}><small>Failed</small><h2>{stats.downChecks}</h2></div>
        </div>
      )}

      <div style={{ width: '100%', height: 260 }}>
        <ResponsiveContainer>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis unit="ms" />
            <Tooltip />
            <Line type="monotone" dataKey="ms" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <h4>Latest checks</h4>
      <table style={{ width: '100%', textAlign: 'left' }}>
        <thead><tr><th>Time</th><th>Status</th><th>Code</th><th>ms</th><th>Error</th></tr></thead>
        <tbody>
          {checks.slice(0, 10).map((c) => (
            <tr key={c._id}>
              <td>{new Date(c.createdAt).toLocaleString()}</td>
              <td style={{ color: c.status === 'up' ? 'green' : 'red' }}>{c.status}</td>
              <td>{c.statusCode ?? '-'}</td>
              <td>{c.responseTimeMs}</td>
              <td>{c.error ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}