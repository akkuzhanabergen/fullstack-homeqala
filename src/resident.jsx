import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MapPin, Plus, Pin } from 'lucide-react';
import {
  CATEGORIES,
  formatDate,
  formatMoney,
  issueCount,
  pollResults,
  useStore,
} from './store.jsx';
import { Back, ErrorText, Heading, IssueCard, StatusBadge } from './ui.jsx';

export function Home() {
  const { issues, news, currentUser } = useStore();
  const n = useNavigate();
  const resolved = issues.filter((i) => i.status === 'Решено').length;
  const health = issues.length ? Math.round((resolved / issues.length) * 100) : 100;
  const pinned = news.find((x) => x.pinned);
  return (
    <>
      <div className="hero">
        <div className="muted">МОЙ ДОМ · кв. {currentUser.apartment}</div>
        <h1>Абая, 125</h1>
        <p>
          <MapPin size={15} /> Алматы, Бостандыкский район
        </p>
        <div className="heroRow">
          {[
            ['В работе', 'В работе'],
            ['Новое', 'Новые'],
            ['Решено', 'Решены'],
          ].map(([s, label]) => (
            <div key={s}>
              <strong>{issues.filter((i) => i.status === s).length}</strong>
              <small>{label}</small>
            </div>
          ))}
        </div>
      </div>
      {pinned && (
        <div className="card pinned clickable" onClick={() => n('/news')}>
          <small className="muted">
            <Pin size={12} /> Объявление
          </small>
          <b>{pinned.title}</b>
        </div>
      )}
      <Heading>Быстрые действия</Heading>
      <div className="quick">
        <button onClick={() => n('/issues/new')}>
          ➕<span>Создать заявку</span>
        </button>
        <button onClick={() => n('/votes')}>
          🗳️<span>Голосовать</span>
        </button>
        <button onClick={() => n('/finance')}>
          💰<span>Расходы дома</span>
        </button>
      </div>
      <Heading>Решённые обращения</Heading>
      <div className="card">
        <div className="between">
          <b>Доля решённых заявок</b>
          <b>{health}%</b>
        </div>
        <div className="progress">
          <i style={{ width: health + '%' }} />
        </div>
      </div>
      <div className="between">
        <Heading>Последние обращения</Heading>
        <a onClick={() => n('/issues')}>Все →</a>
      </div>
      {issues.slice(0, 2).map((i) => (
        <IssueCard key={i.id} issue={i} mine={i.authorId === currentUser.id} onClick={() => n('/issues/' + i.id)} />
      ))}
    </>
  );
}

export function Issues() {
  const { issues, currentUser } = useStore();
  const n = useNavigate();
  const [filter, setFilter] = useState('Все');
  const [query, setQuery] = useState('');
  const list = issues.filter(
    (i) =>
      (filter === 'Все' || (filter === 'Мои' ? i.authorId === currentUser.id : i.status === filter)) &&
      (i.title + ' ' + i.description).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="between">
        <Heading>Обращения дома</Heading>
        <button className="small" onClick={() => n('/issues/new')}>
          <Plus size={16} /> Новое
        </button>
      </div>
      <input className="search" placeholder="Поиск по обращениям" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="filters">
        {['Все', 'Мои', 'Новое', 'В работе', 'Решено', 'Отклонено'].map((f) => (
          <button className={filter === f ? 'selected' : ''} onClick={() => setFilter(f)} key={f}>
            {f}
          </button>
        ))}
      </div>
      {list.map((i) => (
        <IssueCard key={i.id} issue={i} mine={i.authorId === currentUser.id} onClick={() => n('/issues/' + i.id)} />
      ))}
      {!list.length && <p className="muted">Обращений не найдено.</p>}
    </>
  );
}

export function Issue() {
  const { issues, users, currentUser, actions } = useStore();
  const { id } = useParams();
  const i = issues.find((v) => String(v.id) === id);
  if (!i) return <p>Обращение не найдено.</p>;
  const confirmed = i.confirmedBy.includes(currentUser.id);
  const isAuthor = i.authorId === currentUser.id;
  const author = users.find((u) => u.id === i.authorId);
  return (
    <>
      <Back to="/issues" />
      <Heading>{i.title}</Heading>
      <div className="card">
        <StatusBadge status={i.status} />
        <p>{i.description || <span className="muted">Без описания</span>}</p>
        <p className="muted">Категория: {i.category}</p>
        <p className="muted">
          Создано: {formatDate(i.createdAt)}
          {author && ` · кв. ${author.apartment}`}
        </p>
        <h3>👥 Подтвердили: {issueCount(i)}</h3>
        {isAuthor ? (
          <p className="muted">Это ваше обращение — вы учтены автоматически.</p>
        ) : (
          <button className={confirmed ? 'outline' : ''} onClick={() => actions.toggleConfirm(i.id)}>
            {confirmed ? '✓ Вы подтвердили · отменить' : 'У меня тоже'}
          </button>
        )}
      </div>
      <div className="card">
        <b>История обращения</b>
        <ul className="timeline">
          {i.history.map((h, k) => (
            <li key={k}>
              <small className="muted">
                {formatDate(h.date)} · {h.status}
              </small>
              <div>{h.text}</div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function NewIssue() {
  const { actions } = useStore();
  const n = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Другое');
  return (
    <>
      <Back to="/issues" />
      <Heading>Новое обращение</Heading>
      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          actions.addIssue({ title, description, category });
          n('/issues');
        }}
      >
        <label>
          Название проблемы
          <input required maxLength={80} placeholder="Например, сломался лифт" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          Категория
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Описание
          <textarea rows="5" maxLength={1000} placeholder="Опишите, что произошло" value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <button type="submit">Опубликовать обращение</button>
      </form>
    </>
  );
}

export function Finance() {
  const { finance } = useStore();
  const spent = finance.expenses.reduce((a, e) => a + e.amount, 0);
  return (
    <>
      <Heading>Финансы дома</Heading>
      <div className="hero">
        <small>Баланс ОСИ</small>
        <h1>{formatMoney(finance.collected - spent)}</h1>
        <div className="heroRow">
          <div>
            <strong>{formatMoney(finance.collected)}</strong>
            <small>Собрано</small>
          </div>
          <div>
            <strong>{formatMoney(spent)}</strong>
            <small>Потрачено</small>
          </div>
        </div>
      </div>
      <Heading>Расходы</Heading>
      {finance.expenses.map((e) => (
        <div className="card between" key={e.id}>
          <span>
            {e.title}
            <br />
            <small className="muted">{formatDate(e.date)}</small>
          </span>
          <b>{formatMoney(e.amount)}</b>
        </div>
      ))}
      {!finance.expenses.length && <p className="muted">Расходов пока нет.</p>}
    </>
  );
}

export function PollResults({ poll, myVote }) {
  const { counts, total } = pollResults(poll);
  return (
    <>
      {poll.options.map((o) => {
        const pct = total ? Math.round((counts[o] / total) * 100) : 0;
        return (
          <div key={o}>
            <div className="between">
              <span>
                {o} {myVote === o && '✓'}
              </span>
              <b>
                {pct}% · {counts[o]}
              </b>
            </div>
            <div className="progress">
              <i style={{ width: pct + '%' }} />
            </div>
          </div>
        );
      })}
      <small className="muted">Всего голосов: {total}</small>
    </>
  );
}

export function Voting() {
  const { polls, currentUser, actions } = useStore();
  return (
    <>
      <Heading>Голосования</Heading>
      {polls.map((p) => {
        const my = p.votes[currentUser.id];
        return (
          <div className="card" key={p.id}>
            <div className="between">
              <h3>{p.question}</h3>
              {p.closed && <span className="status done">Завершён</span>}
            </div>
            <p className="muted">Опрос жителей · {formatDate(p.createdAt)}</p>
            {my || p.closed ? (
              <PollResults poll={p} myVote={my} />
            ) : (
              <div className="actions">
                {p.options.map((o, k) => (
                  <button key={o} className={k ? 'outline' : ''} onClick={() => actions.vote(p.id, o)}>
                    {o}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {!polls.length && <p className="muted">Активных опросов нет.</p>}
    </>
  );
}

export function News() {
  const { news } = useStore();
  const sorted = [...news].sort((a, b) => b.pinned - a.pinned || b.date.localeCompare(a.date));
  return (
    <>
      <Heading>Новости дома</Heading>
      {sorted.map((x) => (
        <div className={'card' + (x.pinned ? ' pinned' : '')} key={x.id}>
          <small className="muted">
            {x.pinned && '📌 '}
            {formatDate(x.date)}
          </small>
          <h3>{x.title}</h3>
          <p>{x.text}</p>
        </div>
      ))}
    </>
  );
}

export function Notifications() {
  const { myNotifications, actions } = useStore();
  const n = useNavigate();
  useEffect(() => {
    if (myNotifications.some((x) => !x.read)) actions.markNotificationsRead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <Back />
      <Heading>Уведомления</Heading>
      {myNotifications.map((x) => (
        <div key={x.id} className={'card clickable' + (x.read ? '' : ' unread')} onClick={() => x.link && n(x.link)}>
          <small className="muted">{formatDate(x.date)}</small>
          <div>{x.text}</div>
        </div>
      ))}
      {!myNotifications.length && <p className="muted">Уведомлений пока нет.</p>}
    </>
  );
}

export function Profile() {
  const { currentUser, issues, auth } = useStore();
  const n = useNavigate();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(currentUser.name);
  const [apartment, setApartment] = useState(currentUser.apartment);
  const [pw, setPw] = useState({ old: '', next: '' });
  const [pwMsg, setPwMsg] = useState({ error: '', ok: '' });
  const myIssues = issues.filter((i) => i.authorId === currentUser.id).length;

  async function changePassword(e) {
    e.preventDefault();
    try {
      await auth.changePassword(pw.old, pw.next);
      setPw({ old: '', next: '' });
      setPwMsg({ error: '', ok: 'Пароль изменён' });
    } catch (err) {
      setPwMsg({ error: err.message, ok: '' });
    }
  }

  return (
    <>
      <Heading>Мой профиль</Heading>
      <div className="card center">
        <div className="avatar">👤</div>
        <h3>{currentUser.name}</h3>
        <p className="muted">
          {currentUser.role === 'admin' ? 'Администратор ОСИ' : 'Житель'} · {currentUser.phone}
        </p>
      </div>
      {editing ? (
        <form
          className="card form"
          onSubmit={(e) => {
            e.preventDefault();
            auth.updateProfile({ name: name.trim(), apartment: apartment.trim() });
            setEditing(false);
          }}
        >
          <label>
            Имя
            <input required value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            Квартира
            <input required value={apartment} onChange={(e) => setApartment(e.target.value)} />
          </label>
          <button type="submit">Сохранить</button>
        </form>
      ) : (
        <div className="card">
          <p>
            <b>Дом:</b> ул. Абая, 125, Алматы
          </p>
          <p>
            <b>Квартира:</b> {currentUser.apartment}
          </p>
          <p>
            <b>Мои обращения:</b> {myIssues}
          </p>
          <button className="outline" onClick={() => setEditing(true)}>
            Редактировать
          </button>
        </div>
      )}
      <details className="card">
        <summary>
          <b>Сменить пароль</b>
        </summary>
        <form className="form" onSubmit={changePassword} style={{ marginTop: 14 }}>
          <label>
            Текущий пароль
            <input type="password" required value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} />
          </label>
          <label>
            Новый пароль
            <input type="password" required minLength={6} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          </label>
          <ErrorText>{pwMsg.error}</ErrorText>
          {pwMsg.ok && <p className="ok">{pwMsg.ok}</p>}
          <button type="submit">Сменить пароль</button>
        </form>
      </details>
      {currentUser.role === 'admin' && <button onClick={() => n('/admin')} style={{ width: '100%', marginBottom: 12 }}>Админ-панель →</button>}
      <button className="outline" onClick={() => n('/news')}>
        Новости и объявления →
      </button>
      <button
        className="outline"
        onClick={() => {
          auth.logout();
          n('/login');
        }}
      >
        Выйти из аккаунта
      </button>
    </>
  );
}
