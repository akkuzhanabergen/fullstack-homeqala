import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from './store.jsx';
import { ErrorText } from './ui.jsx';

export function RequireAuth({ children }) {
  const { currentUser } = useStore();
  const location = useLocation();
  if (!currentUser) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

export function RequireAdmin({ children }) {
  const { currentUser } = useStore();
  if (!currentUser) return <Navigate to="/login" replace state={{ from: '/admin' }} />;
  if (currentUser.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export function PublicOnly({ children }) {
  const { currentUser } = useStore();
  if (currentUser) return <Navigate to={currentUser.role === 'admin' ? '/admin' : '/'} replace />;
  return children;
}

export function Login() {
  const { auth } = useStore();
  const n = useNavigate();
  const location = useLocation();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u = await auth.login(phone, password);
      n(location.state?.from || (u.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <h1>Добро пожаловать!</h1>
      <p className="muted">Войдите по номеру телефона</p>
      <form className="form" onSubmit={submit}>
        <label>
          Телефон
          <input
            type="tel"
            required
            autoComplete="username"
            placeholder="+7 700 000 00 00"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>
        <label>
          Пароль
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <ErrorText>{error}</ErrorText>
        <button type="submit" disabled={busy}>
          {busy ? 'Входим…' : 'Войти'}
        </button>
      </form>
      <p className="center">
        Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
      </p>
      <div className="card hint">
        <b>Демо-доступы</b>
        <p>
          Житель: <code>+7 701 111 11 11</code> / <code>demo123</code>
          <br />
          Админ ОСИ: <code>+7 700 000 00 00</code> / <code>admin123</code>
        </p>
      </div>
    </main>
  );
}

export function Register() {
  const { auth } = useStore();
  const n = useNavigate();
  const [form, setForm] = useState({ name: '', phone: '', apartment: '', password: '', password2: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (form.password !== form.password2) return setError('Пароли не совпадают');
    setBusy(true);
    try {
      await auth.register(form);
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <main className="login">
        <h1>Заявка отправлена</h1>
        <p>
          Администратор ОСИ проверит, что вы житель дома, и подтвердит аккаунт. После этого вы сможете
          войти.
        </p>
        <button onClick={() => n('/login')}>К входу</button>
      </main>
    );

  return (
    <main className="login">
      <h1>Регистрация</h1>
      <p className="muted">Для жителей дома Абая, 125</p>
      <form className="form" onSubmit={submit}>
        <label>
          Имя и фамилия
          <input required value={form.name} onChange={set('name')} autoComplete="name" />
        </label>
        <label>
          Телефон
          <input type="tel" required placeholder="+7 700 000 00 00" value={form.phone} onChange={set('phone')} />
        </label>
        <label>
          Номер квартиры
          <input required inputMode="numeric" value={form.apartment} onChange={set('apartment')} />
        </label>
        <label>
          Пароль
          <input type="password" required minLength={6} value={form.password} onChange={set('password')} autoComplete="new-password" />
        </label>
        <label>
          Повторите пароль
          <input type="password" required value={form.password2} onChange={set('password2')} autoComplete="new-password" />
        </label>
        <ErrorText>{error}</ErrorText>
        <button type="submit" disabled={busy}>
          Отправить заявку
        </button>
      </form>
      <p className="center">
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </main>
  );
}
