import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Nav() {
  const { user, logout } = useAuth();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="nav">
      <Link to="/" className="brand" style={{ textDecoration: 'none' }}>
        <div className="brand-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff"
               strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 12 7 12 10 5 14 19 17 12 21 12" />
          </svg>
        </div>
        <span className="brand-name">OpsPulse</span>
      </Link>
      <div className="row">
        <span>{greeting}, {user.name}</span>
        <button onClick={logout}>Log out</button>
      </div>
    </div>
  );
}