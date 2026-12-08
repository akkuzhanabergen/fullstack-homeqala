import React, { createContext, useContext, useEffect, useState } from 'react';

// Демо-хранилище: все данные живут в localStorage браузера.
// ВАЖНО: это не настоящая защита — пароли и роли проверяются на клиенте.
// Для продакшена нужна серверная авторизация (JWT/сессии) и база данных.

const PREFIX = 'hq2_';
export const STATUSES = ['Новое', 'В работе', 'Решено', 'Отклонено'];
export const CATEGORIES = ['Другое', 'Лифт', 'Водоснабжение', 'Освещение', 'Уборка', 'Ремонт', 'Отопление', 'Безопасность'];

const day = 86400000;
const ago = (d) => new Date(Date.now() - d * day).toISOString();

const seed = {
  users: [
    {
      id: 'u-admin',
      name: 'Председатель ОСИ',
      phone: '+77000000000',
      apartment: '1',
      role: 'admin',
      status: 'active',
      // пароль: admin123
      passwordHash: '3840585eed566eafe106b9820a6360d13a3300e8b7dd7c24277c379cc1efe253',
      createdAt: ago(60),
    },
    {
      id: 'u-demo',
      name: 'Айгерим Садыкова',
      phone: '+77011111111',
      apartment: '42',
      role: 'resident',
      status: 'active',
      // пароль: demo123
      passwordHash: '75a281bd5f6f37451ccb2b3b9d9c4c98f5bcb88bc7a54e1b293b19c349d01e7a',
      createdAt: ago(30),
    },
  ],
  issues: [
    {
      id: 1,
      title: 'Не работает лифт',
      category: 'Лифт',
      description: 'Лифт второго подъезда не работает со вчерашнего дня.',
      status: 'В работе',
      authorId: 'u-demo',
      baseCount: 16,
      confirmedBy: [],
      createdAt: ago(3),
      history: [
        { date: ago(3), text: 'Обращение зарегистрировано', status: 'Новое' },
        { date: ago(2), text: 'Вызван мастер лифтовой компании', status: 'В работе' },
      ],
    },
    {
      id: 2,
      title: 'Протечка на 5 этаже',
      category: 'Водоснабжение',
      description: 'Вода капает с потолка на лестничной площадке.',
      status: 'Новое',
      authorId: 'u-admin',
      baseCount: 7,
      confirmedBy: [],
      createdAt: ago(4),
      history: [{ date: ago(4), text: 'Обращение зарегистрировано', status: 'Новое' }],
    },
    {
      id: 3,
      title: 'Не горит свет во дворе',
      category: 'Освещение',
      description: 'Возле детской площадки не работают фонари.',
      status: 'Решено',
      authorId: 'u-demo',
      baseCount: 24,
      confirmedBy: [],
      createdAt: ago(7),
      history: [
        { date: ago(7), text: 'Обращение зарегистрировано', status: 'Новое' },
        { date: ago(6), text: 'Заказаны новые лампы', status: 'В работе' },
        { date: ago(5), text: 'Фонари заменены', status: 'Решено' },
      ],
    },
  ],
  news: [
    { id: 1, title: 'Плановое отключение воды', text: 'Завтра с 10:00 до 14:00 возможны перебои с холодной водой.', date: ago(1), pinned: true },
    { id: 2, title: 'Уборка территории', text: 'В субботу запланирована уборка двора и подъездов.', date: ago(5), pinned: false },
    { id: 3, title: 'Собрание жителей', text: 'Приглашаем жителей обсудить ремонт подъезда.', date: ago(8), pinned: false },
  ],
  polls: [
    { id: 1, question: 'Установить камеры во дворе?', options: ['Да', 'Нет'], seed: { Да: 20, Нет: 10 }, votes: {}, closed: false, createdAt: ago(6) },
    { id: 2, question: 'Обновить детскую площадку?', options: ['Да', 'Нет'], seed: { Да: 28, Нет: 10 }, votes: {}, closed: false, createdAt: ago(4) },
  ],
  finance: {
    collected: 2450000,
    expenses: [
      { id: 1, title: 'Ремонт крыши', amount: 850000, date: ago(20) },
      { id: 2, title: 'Уборка подъездов', amount: 320000, date: ago(15) },
      { id: 3, title: 'Освещение двора', amount: 120000, date: ago(5) },
      { id: 4, title: 'Другие работы', amount: 580000, date: ago(2) },
    ],
  },
  notifications: [],
  session: null,
};

function load(key) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : seed[key];
  } catch {
    return seed[key];
  }
}

function usePersisted(key) {
  const [value, setValue] = useState(() => load(key));
  useEffect(() => {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue];
}

export async function hashPassword(password) {
  const data = new TextEncoder().encode('hq-salt:' + password);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function normalizePhone(phone) {
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('8')) digits = '7' + digits.slice(1);
  if (digits.length === 10) digits = '7' + digits;
  return '+' + digits;
}

export const issueCount = (i) => i.baseCount + i.confirmedBy.length;

export function pollResults(p) {
  const counts = { ...Object.fromEntries(p.options.map((o) => [o, 0])), ...p.seed };
  Object.values(p.votes).forEach((v) => (counts[v] = (counts[v] || 0) + 1));
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return { counts, total };
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}

export function formatMoney(n) {
  return Number(n).toLocaleString('ru-RU') + ' ₸';
}

const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);

export function StoreProvider({ children }) {
  const [users, setUsers] = usePersisted('users');
  const [issues, setIssues] = usePersisted('issues');
  const [news, setNews] = usePersisted('news');
  const [polls, setPolls] = usePersisted('polls');
  const [finance, setFinance] = usePersisted('finance');
  const [notifications, setNotifications] = usePersisted('notifications');
  const [session, setSession] = usePersisted('session');

  const user = session ? users.find((u) => u.id === session.userId) : null;
  // если пользователя заблокировали или удалили — сессия перестаёт действовать
  const currentUser = user && user.status === 'active' ? user : null;

  function notify(userIds, text, link) {
    const now = new Date().toISOString();
    setNotifications((prev) => [
      ...userIds.map((userId) => ({ id: crypto.randomUUID(), userId, text, link, date: now, read: false })),
      ...prev,
    ]);
  }

  const auth = {
    async login(phone, password) {
      const u = users.find((x) => x.phone === normalizePhone(phone));
      if (!u || u.passwordHash !== (await hashPassword(password)))
        throw new Error('Неверный телефон или пароль');
      if (u.status === 'pending') throw new Error('Ваша заявка ещё на проверке у администратора ОСИ');
      if (u.status === 'blocked') throw new Error('Аккаунт заблокирован. Обратитесь в ОСИ');
      setSession({ userId: u.id, at: new Date().toISOString() });
      return u;
    },
    async register({ name, phone, apartment, password }) {
      const p = normalizePhone(phone);
      if (p.length !== 12) throw new Error('Введите телефон в формате +7 XXX XXX XX XX');
      if (users.some((x) => x.phone === p)) throw new Error('Этот номер уже зарегистрирован');
      if (password.length < 6) throw new Error('Пароль должен быть не короче 6 символов');
      const u = {
        id: 'u-' + crypto.randomUUID(),
        name: name.trim(),
        phone: p,
        apartment: apartment.trim(),
        role: 'resident',
        status: 'pending',
        passwordHash: await hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      setUsers((prev) => [...prev, u]);
      notify(
        users.filter((x) => x.role === 'admin').map((x) => x.id),
        `Новая заявка на регистрацию: ${u.name}, кв. ${u.apartment}`,
        '/admin/users',
      );
      return u;
    },
    logout() {
      setSession(null);
    },
    updateProfile(patch) {
      setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? { ...u, ...patch } : u)));
    },
    async changePassword(oldPass, newPass) {
      if (currentUser.passwordHash !== (await hashPassword(oldPass))) throw new Error('Текущий пароль неверен');
      if (newPass.length < 6) throw new Error('Новый пароль должен быть не короче 6 символов');
      const h = await hashPassword(newPass);
      setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? { ...u, passwordHash: h } : u)));
    },
  };

  const actions = {
    addIssue({ title, description, category }) {
      const now = new Date().toISOString();
      const issue = {
        id: Date.now(),
        title: title.trim(),
        description: description.trim(),
        category,
        status: 'Новое',
        authorId: currentUser.id,
        baseCount: 0,
        confirmedBy: [currentUser.id],
        createdAt: now,
        history: [{ date: now, text: 'Обращение зарегистрировано', status: 'Новое' }],
      };
      setIssues((prev) => [issue, ...prev]);
      notify(
        users.filter((u) => u.role === 'admin' && u.id !== currentUser.id).map((u) => u.id),
        `Новое обращение: «${issue.title}»`,
        '/admin/issues',
      );
    },
    toggleConfirm(id) {
      setIssues((prev) =>
        prev.map((i) => {
          if (i.id !== id) return i;
          const has = i.confirmedBy.includes(currentUser.id);
          return {
            ...i,
            confirmedBy: has ? i.confirmedBy.filter((x) => x !== currentUser.id) : [...i.confirmedBy, currentUser.id],
          };
        }),
      );
    },
    updateIssueStatus(id, status, comment) {
      const issue = issues.find((i) => i.id === id);
      if (!issue) return;
      const entry = { date: new Date().toISOString(), text: comment?.trim() || `Статус изменён на «${status}»`, status };
      setIssues((prev) => prev.map((i) => (i.id === id ? { ...i, status, history: [...i.history, entry] } : i)));
      const recipients = [...new Set([issue.authorId, ...issue.confirmedBy])].filter((x) => x !== currentUser.id);
      notify(recipients, `«${issue.title}»: ${status}. ${comment?.trim() || ''}`.trim(), '/issues/' + id);
    },
    deleteIssue(id) {
      setIssues((prev) => prev.filter((i) => i.id !== id));
    },
    vote(pollId, option) {
      setPolls((prev) =>
        prev.map((p) => (p.id === pollId && !p.closed ? { ...p, votes: { ...p.votes, [currentUser.id]: option } } : p)),
      );
    },
    addPoll(question, options) {
      setPolls((prev) => [
        { id: Date.now(), question, options, seed: {}, votes: {}, closed: false, createdAt: new Date().toISOString() },
        ...prev,
      ]);
      notify(
        users.filter((u) => u.status === 'active' && u.id !== currentUser.id).map((u) => u.id),
        `Новый опрос: «${question}»`,
        '/votes',
      );
    },
    togglePoll(id) {
      setPolls((prev) => prev.map((p) => (p.id === id ? { ...p, closed: !p.closed } : p)));
    },
    deletePoll(id) {
      setPolls((prev) => prev.filter((p) => p.id !== id));
    },
    saveNews(item) {
      if (item.id) {
        setNews((prev) => prev.map((n) => (n.id === item.id ? { ...n, ...item } : n)));
      } else {
        const n = { ...item, id: Date.now(), date: new Date().toISOString() };
        setNews((prev) => [n, ...prev]);
        notify(
          users.filter((u) => u.status === 'active' && u.id !== currentUser.id).map((u) => u.id),
          `Новость: ${n.title}`,
          '/news',
        );
      }
    },
    deleteNews(id) {
      setNews((prev) => prev.filter((n) => n.id !== id));
    },
    setCollected(collected) {
      setFinance((prev) => ({ ...prev, collected }));
    },
    addExpense(title, amount) {
      setFinance((prev) => ({
        ...prev,
        expenses: [{ id: Date.now(), title, amount, date: new Date().toISOString() }, ...prev.expenses],
      }));
    },
    deleteExpense(id) {
      setFinance((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
    },
    setUserStatus(id, status) {
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status } : u)));
      if (status === 'active') notify([id], 'Ваш аккаунт подтверждён администратором ОСИ', '/');
    },
    setUserRole(id, role) {
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)));
    },
    deleteUser(id) {
      setUsers((prev) => prev.filter((u) => u.id !== id));
    },
    markNotificationsRead() {
      setNotifications((prev) => prev.map((n) => (n.userId === currentUser.id ? { ...n, read: true } : n)));
    },
    resetDemo() {
      Object.keys(seed).forEach((k) => localStorage.removeItem(PREFIX + k));
      window.location.href = '/';
    },
  };

  const myNotifications = currentUser ? notifications.filter((n) => n.userId === currentUser.id) : [];

  return (
    <StoreContext.Provider
      value={{ users, issues, news, polls, finance, currentUser, myNotifications, auth, actions }}
    >
      {children}
    </StoreContext.Provider>
  );
}
