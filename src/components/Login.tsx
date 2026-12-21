import { useState } from 'react';
import { MessageSquareText, LockKeyhole } from 'lucide-react';
import { validateUsername } from '../lib/storage';

export function Login({ onEnter }: { onEnter: (name: string) => void }) {
  const [name, setName] = useState(''); const [error, setError] = useState('');
  return <main className="login-screen"><form className="login-card" onSubmit={e => { e.preventDefault(); try { onEnter(validateUsername(name)); } catch (err) { setError(err instanceof Error ? err.message : 'Enter a username.'); } }}>
    <div className="brand-icon login-icon"><MessageSquareText size={25}/></div><p className="hero-kicker">PERSONAL SUPPORT WORKSPACE</p><h1>We Digital Support</h1><p>Enter a username to open your own replies, categories, favorites, and handling preferences.</p>
    <label htmlFor="workspace-username">Username</label><input id="workspace-username" autoComplete="username" autoFocus maxLength={32} value={name} onChange={e => setName(e.target.value)} placeholder="Your name"/>
    {error && <p className="error" role="alert">{error}</p>}<button className="btn primary" type="submit">Open my workspace</button>
    <div className="login-notice"><LockKeyhole size={17}/><span>Username-only profiles are saved in this browser. A username is not a password: anyone using this browser can open that name. Workspaces do not sync across devices.</span></div>
  </form></main>;
}
