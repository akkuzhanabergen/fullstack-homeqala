import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ClipboardList, Users, Newspaper, Vote, Wallet, ArrowLeft, Trash2 } from 'lucide-react';
import { STATUSES, formatDate, formatMoney, issueCount, useStore } from './store.jsx';
import { Heading, StatusBadge } from './ui.jsx';
import { PollResults } from './resident.jsx';

const tabs = [
  [LayoutDashboard, '/admin', 'Обзор'],
  [ClipboardList, '/admin/issues', 'Заявки'],
  [Users, '/admin/users', 'Жители'],
  [Newspaper, '/admin/news', 'Новости'],
  [Vote, '/admin/polls', 'Опросы'],
  [Wallet, '/admin/finance', 'Финансы'],
];

function confirmDelete(what) {
  return window.confirm(`Удалить ${what}? Действие нельзя отменить.`);
}

export function AdminLayout() {
  const { users } = useStore();
  const n = useNavigate();
  const pending = users.filter((u) => u.status === 'pending').length;
  return (
    <div className="admin">
      <div className="adminBar">
        <button className="back" onClick={() => n('/')}>
          <ArrowLeft size={17} /> В приложение
        </button>
        <b>Админ-панель ОСИ</b>
      </div>
      <div className="adminTabs">
        {tabs.map(([Icon, url, label]) => (
          <NavLink key={url} to={url} end={url === '/admin'}>
            <Icon size={16} />
            {label}
            {url === '/admin/users' && pending > 0 && <span className="badge">{pending}</span>}
          </NavLink>
        ))}
      </div>
      <main>
        <Outlet />
      </main>
    </div>
  );
}

export function AdminDashboard() {
  const { users, issues, polls, finance, actions } = useStore();
  const n = useNavigate();
  const spent = finance.expenses.reduce((a, e) => a + e.amount, 0);
  const stats = [
    ['Новые заявки', issues.filter((i) => i.status === 'Новое').length, '/admin/issues'],
    ['В работе', issues.filter((i) => i.status === 'В работе').length, '/admin/issues'],
    ['Ждут подтверждения', users.filter((u) => u.status === 'pending').length, '/admin/users'],
    ['Активных жителей', users.filter((u) => u.status === 'active').length, '/admin/users'],
    ['Открытых опросов', polls.filter((p) => !p.closed).length, '/admin/polls'],
    ['Баланс', formatMoney(finance.collected - spent), '/admin/finance'],
  ];
  const urgent = [...issues]
    .filter((i) => i.status === 'Новое' || i.status === 'В работе')
    .sort((a, b) => issueCount(b) - issueCount(a))
    .slice(0, 5);
  return (
    <>
      <Heading>Обзор</Heading>
      <div className="statGrid">
        {stats.map(([label, value, to]) => (
          <div className="card clickable stat" key={label} onClick={() => n(to)}>
            <strong>{value}</strong>
            <small className="muted">{label}</small>
          </div>
        ))}
      </div>
      <Heading>Самые массовые открытые заявки</Heading>
      {urgent.map((i) => (
        <div className="card between clickable" key={i.id} onClick={() => n('/admin/issues')}>
          <span>
            <b>{i.title}</b>
            <br />
            <small className="muted">👥 {issueCount(i)} · {i.category}</small>
          </span>
          <StatusBadge status={i.status} />
        </div>
      ))}
      {!urgent.length && <p className="muted">Открытых заявок нет 🎉</p>}
      <button
        className="outline danger"
        onClick={() => window.confirm('Сбросить все данные демо к исходным?') && actions.resetDemo()}
      >
        Сбросить демо-данные
      </button>
    </>
  );
}

function AdminIssueRow({ issue, author }) {
  const { actions } = useStore();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(issue.status);
  const [comment, setComment] = useState('');
  return (
    <div className="card">
      <div className="between clickable" onClick={() => setOpen(!open)}>
        <span>
          <b>{issue.title}</b>
          <br />
          <small className="muted">
            {issue.category} · {formatDate(issue.createdAt)} · 👥 {issueCount(issue)}
            {author && ` · ${author.name}, кв. ${author.apartment}`}
          </small>
        </span>
        <StatusBadge status={issue.status} />
      </div>
      {open && (
        <form
          className="form adminForm"
          onSubmit={(e) => {
            e.preventDefault();
            actions.updateIssueStatus(issue.id, status, comment);
            setComment('');
          }}
        >
          <p>{issue.description}</p>
          <ul className="timeline">
            {issue.history.map((h, k) => (
              <li key={k}>
                <small className="muted">
                  {formatDate(h.date)} · {h.status}
                </small>
                <div>{h.text}</div>
              </li>
            ))}
          </ul>
          <label>
            Статус
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Комментарий для жителей
            <input placeholder="Например: вызван мастер, работы завтра" value={comment} onChange={(e) => setComment(e.target.value)} />
          </label>
          <div className="actions">
            <button type="submit" disabled={status === issue.status && !comment.trim()}>
              Обновить
            </button>
            <button
              type="button"
              className="outline danger"
              onClick={() => confirmDelete('обращение') && actions.deleteIssue(issue.id)}
            >
              <Trash2 size={15} /> Удалить
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export function AdminIssues() {
  const { issues, users } = useStore();
  const [filter, setFilter] = useState('Открытые');
  const [sort, setSort] = useState('date');
  const list = issues
    .filter((i) =>
      filter === 'Все' ? true : filter === 'Открытые' ? ['Новое', 'В работе'].includes(i.status) : i.status === filter,
    )
    .sort((a, b) => (sort === 'count' ? issueCount(b) - issueCount(a) : b.createdAt.localeCompare(a.createdAt)));
  return (
    <>
      <div className="between">
        <Heading>Обращения ({list.length})</Heading>
        <select className="mini" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="date">Сначала новые</option>
          <option value="count">По числу жителей</option>
        </select>
      </div>
      <div className="filters">
        {['Открытые', 'Все', ...STATUSES].map((f) => (
          <button key={f} className={filter === f ? 'selected' : ''} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>
      {list.map((i) => (
        <AdminIssueRow key={i.id} issue={i} author={users.find((u) => u.id === i.authorId)} />
      ))}
      {!list.length && <p className="muted">Нет обращений.</p>}
    </>
  );
}

const userStatus = { active: 'Активен', pending: 'Ожидает', blocked: 'Заблокирован' };

export function AdminUsers() {
  const { users, currentUser, actions } = useStore();
  const [query, setQuery] = useState('');
  const list = [...users]
    .filter((u) => (u.name + u.phone + u.apartment).toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0));
  return (
    <>
      <Heading>Жители ({users.length})</Heading>
      <input className="search" placeholder="Поиск: имя, телефон, квартира" value={query} onChange={(e) => setQuery(e.target.value)} />
      {list.map((u) => {
        const me = u.id === currentUser.id;
        return (
          <div className="card" key={u.id}>
            <div className="between">
              <span>
                <b>{u.name}</b> {me && <small className="muted">(вы)</small>}
                <br />
                <small className="muted">
                  кв. {u.apartment} · {u.phone} · с {formatDate(u.createdAt)}
                </small>
              </span>
              <span className={'status ' + (u.status === 'active' ? 'done' : u.status === 'blocked' ? 'rejected' : 'new')}>
                {userStatus[u.status]}
              </span>
            </div>
            {!me && (
              <div className="actions wrap">
                {u.status === 'pending' && <button onClick={() => actions.setUserStatus(u.id, 'active')}>Подтвердить</button>}
                {u.status === 'active' && (
                  <button className="outline" onClick={() => actions.setUserStatus(u.id, 'blocked')}>
                    Заблокировать
                  </button>
                )}
                {u.status === 'blocked' && (
                  <button className="outline" onClick={() => actions.setUserStatus(u.id, 'active')}>
                    Разблокировать
                  </button>
                )}
                <button
                  className="outline"
                  onClick={() => actions.setUserRole(u.id, u.role === 'admin' ? 'resident' : 'admin')}
                >
                  {u.role === 'admin' ? 'Снять админа' : 'Сделать админом'}
                </button>
                <button className="outline danger" onClick={() => confirmDelete(`пользователя ${u.name}`) && actions.deleteUser(u.id)}>
                  <Trash2 size={15} />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

export function AdminNews() {
  const { news, actions } = useStore();
  const empty = { title: '', text: '', pinned: false };
  const [form, setForm] = useState(empty);
  return (
    <>
      <Heading>{form.id ? 'Редактировать новость' : 'Новая публикация'}</Heading>
      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault();
          actions.saveNews({ ...form, title: form.title.trim(), text: form.text.trim() });
          setForm(empty);
        }}
      >
        <label>
          Заголовок
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>
        <label>
          Текст
          <textarea required rows="4" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
        </label>
        <label className="check">
          <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} />
          Закрепить на главной
        </label>
        <div className="actions">
          <button type="submit">{form.id ? 'Сохранить' : 'Опубликовать'}</button>
          {form.id && (
            <button type="button" className="outline" onClick={() => setForm(empty)}>
              Отмена
            </button>
          )}
        </div>
      </form>
      <Heading>Опубликовано</Heading>
      {news.map((x) => (
        <div className="card" key={x.id}>
          <small className="muted">
            {x.pinned && '📌 '}
            {formatDate(x.date)}
          </small>
          <h3>{x.title}</h3>
          <p>{x.text}</p>
          <div className="actions">
            <button className="outline" onClick={() => setForm(x)}>
              Изменить
            </button>
            <button className="outline danger" onClick={() => confirmDelete('новость') && actions.deleteNews(x.id)}>
              <Trash2 size={15} /> Удалить
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

export function AdminPolls() {
  const { polls, actions } = useStore();
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState('Да\nНет');
  return (
    <>
      <Heading>Новый опрос</Heading>
      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault();
          const opts = [...new Set(options.split('\n').map((o) => o.trim()).filter(Boolean))];
          if (opts.length < 2) return alert('Нужно минимум 2 варианта ответа');
          actions.addPoll(question.trim(), opts);
          setQuestion('');
          setOptions('Да\nНет');
        }}
      >
        <label>
          Вопрос
          <input required value={question} onChange={(e) => setQuestion(e.target.value)} />
        </label>
        <label>
          Варианты ответа (каждый с новой строки)
          <textarea rows="3" value={options} onChange={(e) => setOptions(e.target.value)} />
        </label>
        <button type="submit">Запустить опрос</button>
      </form>
      <Heading>Опросы</Heading>
      {polls.map((p) => (
        <div className="card" key={p.id}>
          <div className="between">
            <h3>{p.question}</h3>
            <span className={'status ' + (p.closed ? 'done' : 'new')}>{p.closed ? 'Завершён' : 'Идёт'}</span>
          </div>
          <PollResults poll={p} />
          <div className="actions" style={{ marginTop: 12 }}>
            <button className="outline" onClick={() => actions.togglePoll(p.id)}>
              {p.closed ? 'Возобновить' : 'Завершить'}
            </button>
            <button className="outline danger" onClick={() => confirmDelete('опрос') && actions.deletePoll(p.id)}>
              <Trash2 size={15} /> Удалить
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

export function AdminFinance() {
  const { finance, actions } = useStore();
  const [collected, setCollected] = useState(finance.collected);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const spent = finance.expenses.reduce((a, e) => a + e.amount, 0);
  return (
    <>
      <Heading>Финансы ОСИ</Heading>
      <div className="card">
        <div className="between">
          <span>Баланс</span>
          <b>{formatMoney(finance.collected - spent)}</b>
        </div>
        <form
          className="form inline"
          onSubmit={(e) => {
            e.preventDefault();
            actions.setCollected(Math.max(0, Number(collected) || 0));
          }}
        >
          <label>
            Собрано взносов, ₸
            <input type="number" min="0" value={collected} onChange={(e) => setCollected(e.target.value)} />
          </label>
          <button type="submit" className="small">
            Сохранить
          </button>
        </form>
      </div>
      <Heading>Добавить расход</Heading>
      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault();
          const a = Number(amount);
          if (!title.trim() || !(a > 0)) return;
          actions.addExpense(title.trim(), a);
          setTitle('');
          setAmount('');
        }}
      >
        <label>
          Назначение
          <input required value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          Сумма, ₸
          <input required type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <button type="submit">Добавить</button>
      </form>
      <Heading>Расходы · {formatMoney(spent)}</Heading>
      {finance.expenses.map((e) => (
        <div className="card between" key={e.id}>
          <span>
            {e.title}
            <br />
            <small className="muted">{formatDate(e.date)}</small>
          </span>
          <span className="between">
            <b>{formatMoney(e.amount)}</b>
            <button className="iconBtn" title="Удалить" onClick={() => confirmDelete('расход') && actions.deleteExpense(e.id)}>
              <Trash2 size={15} />
            </button>
          </span>
        </div>
      ))}
    </>
  );
}
