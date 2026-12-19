import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../AuthContext.jsx';
import Nav from '../components/Nav.jsx';

const label = (s) => (s || '').replace('_', ' ');

export default function TicketDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.get(`/tickets/${id}`);
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load ticket');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const changeStatus = async (status) => {
    setActionError('');
    setSaving(true);
    try {
      const body = status === 'resolved' ? { status, resolutionNotes: notes } : { status };
      await api.patch(`/tickets/${id}/status`, body);
      setNotes('');
      await load();
    } catch (err) {
      const d = err.response?.data;
      setActionError(d?.errors?.map((x) => x.message).join(', ') || d?.message || 'Could not update ticket');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (<><Nav /><div className="card wide"><p className="muted">Loading ticket...</p></div></>);
  if (error) return (<><Nav /><div className="card wide"><p className="error">{error}</p><Link to="/">← Back to tickets</Link></div></>);

  const { ticket, activity } = data;
  const isAgent = user.role === 'agent';

  return (
    <>
      <Nav />
      <div className="card wide">
        <Link to="/" className="link" style={{ textAlign: 'left' }}>← Back to tickets</Link>
        <div className="row">
          <h2>{ticket.title}</h2>
          <div className="row">
            <span className={`badge ${ticket.priority}`}>{ticket.priority}</span>
            <span className={`badge ${ticket.status}`}>{label(ticket.status)}</span>
          </div>
        </div>
        <p>{ticket.description}</p>
        <p className="muted">
          Reported by {ticket.createdBy?.name} · Assigned to {ticket.assignedTo?.name || 'nobody yet'}
        </p>
        {ticket.status === 'resolved' && (
          <p><strong>Resolution:</strong> {ticket.resolutionNotes}</p>
        )}

        {isAgent && ticket.status === 'open' && (
          <button disabled={saving} onClick={() => changeStatus('in_progress')}>
            {saving ? 'Updating...' : 'Start working on this'}
          </button>
        )}

        {isAgent && ticket.status === 'in_progress' && (
          <>
            <textarea rows="3" placeholder="Resolution notes (required)"
                      value={notes} onChange={(e) => setNotes(e.target.value)} />
            <button disabled={saving} onClick={() => changeStatus('resolved')}>
              {saving ? 'Updating...' : 'Mark as resolved'}
            </button>
          </>
        )}

        {actionError && <p className="error">{actionError}</p>}
      </div>

      <div className="card wide">
        <h3>Activity timeline</h3>
        <ul className="timeline">
          {activity.map((a) => (
            <li key={a._id}>
              <strong>{a.actor?.name}</strong>{' '}
              {a.action === 'created'
                ? 'created the ticket'
                : `changed status from ${label(a.fromStatus)} to ${label(a.toStatus)}`}
              {a.note && <div>“{a.note}”</div>}
              <div className="muted">{new Date(a.createdAt).toLocaleString()}</div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}