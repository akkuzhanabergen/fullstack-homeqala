import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, NavLink, Outlet, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { House, ClipboardList, Wallet, Vote, User, Bell, Shield } from 'lucide-react';
import './style.css';
import { StoreProvider, useStore } from './store.jsx';
import { Login, Register, RequireAuth, RequireAdmin, PublicOnly } from './auth.jsx';
import { Home, Issues, Issue, NewIssue, Finance, Voting, News, Notifications, Profile } from './resident.jsx';
import {
  AdminLayout,
  AdminDashboard,
  AdminIssues,
  AdminUsers,
  AdminNews,
  AdminPolls,
  AdminFinance,
} from './admin.jsx';

function Header() {
  const { currentUser, myNotifications } = useStore();
  const n = useNavigate();
  const unread = myNotifications.filter((x) => !x.read).length;
  return (
    <header className="between">
      <div>
        <div className="brand">
          🏙️ Home<span>Qala</span>
        </div>
        <small>Ваш дом — ваша забота</small>
      </div>
      {currentUser && (
        <div className="headerIcons">
          {currentUser.role === 'admin' && (
            <button className="iconBtn" title="Админ-панель" onClick={() => n('/admin')}>
              <Shield size={20} />
            </button>
          )}
          <button className="iconBtn" title="Уведомления" onClick={() => n('/notifications')}>
            <Bell size={20} />
            {unread > 0 && <span className="badge">{unread}</span>}
          </button>
        </div>
      )}
    </header>
  );
}

function ResidentLayout() {
  return (
    <>
      <main>
        <Outlet />
      </main>
      <nav>
        {[
          [House, '/', 'Главная'],
          [ClipboardList, '/issues', 'Заявки'],
          [Wallet, '/finance', 'Финансы'],
          [Vote, '/votes', 'Опросы'],
          [User, '/profile', 'Профиль'],
        ].map(([Icon, url, label]) => (
          <NavLink key={url} to={url} end={url === '/'}>
            <Icon size={21} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}

function App() {
  const isAdmin = useLocation().pathname.startsWith('/admin');
  return (
    <div className={'phone' + (isAdmin ? ' wide' : '')}>
      <Header />
      <Routes>
        <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
        <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
        <Route element={<RequireAuth><ResidentLayout /></RequireAuth>}>
          <Route index element={<Home />} />
          <Route path="issues" element={<Issues />} />
          <Route path="issues/new" element={<NewIssue />} />
          <Route path="issues/:id" element={<Issue />} />
          <Route path="finance" element={<Finance />} />
          <Route path="votes" element={<Voting />} />
          <Route path="news" element={<News />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
          <Route index element={<AdminDashboard />} />
          <Route path="issues" element={<AdminIssues />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="news" element={<AdminNews />} />
          <Route path="polls" element={<AdminPolls />} />
          <Route path="finance" element={<AdminFinance />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <StoreProvider>
      <App />
    </StoreProvider>
  </BrowserRouter>,
);
