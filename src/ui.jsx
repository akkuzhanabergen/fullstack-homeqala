import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { formatDate, issueCount } from './store.jsx';

export function Heading({ children }) {
  return <h2>{children}</h2>;
}

export function Back({ to, label = 'Назад' }) {
  const n = useNavigate();
  return (
    <button className="back" onClick={() => (to ? n(to) : n(-1))}>
      <ArrowLeft size={17} /> {label}
    </button>
  );
}

const statusClass = { Новое: 'new', 'В работе': '', Решено: 'done', Отклонено: 'rejected' };

export function StatusBadge({ status }) {
  return <span className={'status ' + (statusClass[status] ?? '')}>{status}</span>;
}

export function IssueCard({ issue, onClick, mine }) {
  return (
    <div className="card clickable" onClick={onClick}>
      <div className="between">
        <b>{issue.title}</b>
        <StatusBadge status={issue.status} />
      </div>
      <p className="muted">
        {issue.category} · {formatDate(issue.createdAt)}
        {mine && ' · моё'}
      </p>
      <div className="between">
        <small>👥 {issueCount(issue)} жителей подтвердили</small>
        <span>→</span>
      </div>
    </div>
  );
}

export function ErrorText({ children }) {
  return children ? <p className="error">{children}</p> : null;
}
