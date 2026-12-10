import { AlertCircle, CircleCheck, X } from 'lucide-react';

export default function Toast({ message, onClose }) {
  if (!message) return null;
  const Icon = message.error ? AlertCircle : CircleCheck;
  return <div className={`app-toast ${message.error ? 'toast-error' : ''}`}
    role={message.error ? 'alert' : 'status'}>
    <Icon size={21} aria-hidden="true" /><span>{message.text}</span>
    <button className="icon-btn" onClick={onClose} aria-label="Zapri obvestilo"><X size={17} /></button>
  </div>;
}
