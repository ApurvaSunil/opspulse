import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../AuthContext.jsx';
import Nav from '../components/Nav.jsx';

const emptyForm = { title: '', description: '', priority: 'medium' };

const errorText = (err, fallback) => {
  const data = err.response?.data;
  return data?.errors?.map((x) => x.message).join(', ') || data?.message || fallback;
};

export default function Tickets() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ status: '', priority: '', search: '' });
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);

  const loadTickets = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.search.trim()) params.search = filters.search.trim();
      const { data } = await api.get('/tickets', { params });
      setTickets(data);
    } catch (err) {
      setError(errorText(err, 'Could not load tickets'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [filters]);

  const createTicket = async (e) => {
    e.preventDefault();
    setFormError('');
    setCreating(true);
    try {
      await api.post('/tickets', form);
      setForm(emptyForm);
      await loadTickets();
    } catch (err) {
      setFormError(errorText(err, 'Could not create ticket'));
    } finally {
      setCreating(false);
    }
  };

  const changeForm = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const changeFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  return (
    <>
      <Nav />

      {user.role === 'employee' && (
        <form className="card wide" onSubmit={createTicket}>
          <h3>Report an issue</h3>
          <input name="title" placeholder="Title (e.g. VPN not connecting)" value={form.title} onChange={changeForm} />
          <textarea name="description" rows="3" placeholder="Describe the problem"
                    value={form.description} onChange={changeForm} />
          <div className="row">
            <select name="priority" value={form.priority} onChange={changeForm}>
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
              <option value="critical">Critical priority</option>
            </select>
            <button disabled={creating}>{creating ? 'Submitting...' : 'Submit ticket'}</button>
          </div>
          {formError && <p className="error">{formError}</p>}
        </form>
      )}

      <div className="card wide">
        <div className="row">
          <h3>{user.role === 'agent' ? 'All tickets' : 'My tickets'}</h3>
          <div className="filters">
            <select name="status" value={filters.status} onChange={changeFilter}>
              <option value="">All statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
            </select>
            <select name="priority" value={filters.priority} onChange={changeFilter}>
              <option value="">All priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <input name="search" placeholder="Search title" value={filters.search} onChange={changeFilter} />
          </div>
        </div>

        {loading && <p className="muted">Loading tickets...</p>}
        {error && <p className="error">{error}</p>}
        {!loading && !error && tickets.length === 0 && (
          <p className="muted">No tickets found. Everything's running smoothly 🎉</p>
        )}

        {tickets.map((t) => (
          <Link key={t._id} to={`/tickets/${t._id}`} className="ticket">
            <div>
              <strong>{t.title}</strong>
              <div className="muted">{t.createdBy?.name} · {new Date(t.createdAt).toLocaleString()}</div>
            </div>
            <div className="row">
              <span className={`badge ${t.priority}`}>{t.priority}</span>
              <span className={`badge ${t.status}`}>{t.status.replace('_', ' ')}</span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}