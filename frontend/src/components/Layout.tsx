import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../utils/constants';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div>
      <header className="header">
        <div className="container header-content">
          <Link to="/" style={{ color: 'white', textDecoration: 'none' }}>
            <div className="header-title">📋 ContractGuard</div>
          </Link>
          <div className="header-user">
            <div className="user-info">
              {user?.name}
              <span className="user-role">{ROLE_LABELS[user?.role || 'USER']}</span>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
              退出登录
            </button>
          </div>
        </div>
      </header>
      <main className="container page">{children}</main>
    </div>
  );
};

export default Layout;
