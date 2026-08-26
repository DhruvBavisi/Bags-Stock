import { useState } from 'react';
import { supabase } from '../lib/supabase';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setErr(error.message);
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="brand" style={{ padding: 0, marginBottom: 22 }}>
          <span className="spark" />
          <span className="bt">
            <b style={{ color: 'var(--ink)' }}>Bag Inventory</b>
            <span style={{ color: 'var(--muted)' }}>Graphite Co.</span>
          </span>
        </div>
        <form onSubmit={signIn} className="stack">
          <input className="input" type="email" placeholder="Email" autoCapitalize="none" autoComplete="username"
            value={email} onChange={e => setEmail(e.target.value)} />
          <input className="input" type="password" placeholder="Password" autoComplete="current-password"
            value={password} onChange={e => setPassword(e.target.value)} />
          {err && <div className="danger">{err}</div>}
          <button className="btn" disabled={busy || !email || !password}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </div>
    </div>
  );
}
