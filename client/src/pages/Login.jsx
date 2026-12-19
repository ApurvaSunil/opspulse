import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'employee' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form);
      navigate('/');
    } catch (err) {
      const data = err.response?.data;
      setError(data?.errors?.map((x) => x.message).join(', ') || data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="card auth-card">
      <div className="brand">
        <div className="brand-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff"
               strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 12 7 12 10 5 14 19 17 12 21 12" />
          </svg>
        </div>
        <span className="brand-name">OpsPulse</span>
      </div>
      <p className="tagline">
        {mode === 'login' ? 'Log in to manage IT incidents' : 'Create your account'}
      </p>

      {mode === 'register' && (
        <>
          <input name="name" placeholder="Name" value={form.name} onChange={change} />
          <select name="role" value={form.role} onChange={change}>
            <option value="employee">Employee</option>
            <option value="agent">Agent</option>
          </select>
        </>
      )}

      <input name="email" placeholder="Email" value={form.email} onChange={change} />
      <input name="password" type="password" placeholder="Password" value={form.password} onChange={change} />
      {error && <p className="error">{error}</p>}
      <button disabled={loading}>
        {loading ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Register'}
      </button>
      <p className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'No account? Register' : 'Have an account? Log in'}
      </p>
    </form>
  );
}