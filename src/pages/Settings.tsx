import { useEffect, useState } from 'react';
import { useSession } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { ManagePanel } from '../components/ManagePanel';
import { useInstall } from '../lib/pwa';
import { disablePush, enablePush, isSubscribed, pushSupported } from '../lib/webpush';

export function Settings() {
  const { session } = useSession();
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);
  const install = useInstall();
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    if (!session) return;
    supabase.from('profiles').select('display_name').eq('id', session.user.id).single()
      .then(({ data }) => { if (data) setName(data.display_name); });
    isSubscribed().then(setPushOn);
  }, [session]);

  async function saveName() {
    if (!session) return;
    const { error } = await supabase.from('profiles').update({ display_name: name.trim() }).eq('id', session.user.id);
    if (error) window.alert(error.message);
    else { setSaved(true); setTimeout(() => setSaved(false), 1500); }
  }

  async function togglePush(on: boolean) {
    if (!session) return;
    setPushBusy(true);
    try {
      if (on) {
        const res = await enablePush(session.user.id);
        if (!res.ok) { window.alert(res.reason ?? 'Could not enable notifications.'); setPushOn(false); }
        else setPushOn(true);
      } else {
        await disablePush(); setPushOn(false);
      }
    } finally { setPushBusy(false); }
  }

  return (
    <>
      <header className="header"><h1>Settings</h1></header>
      <div className="scroll pad stack" style={{ gap: 22 }}>
        <section>
          <div className="field-label">Your name <span style={{ textTransform: 'none', fontWeight: 400 }}>(shown on transactions)</span></div>
          <div className="flex">
            <input className="input grow" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveName()} />
            <button className="btn sm" onClick={saveName}>Save</button>
          </div>
        </section>

        {/* Install as an app */}
        <section className="card stack" style={{ gap: 10 }}>
          <div>
            <div className="bold">Install app</div>
            <div className="sub">Add Bag Inventory to your home screen or desktop for a full-screen, app-like experience.</div>
          </div>
          {install.installed ? (
            <div className="chip" style={{ alignSelf: 'flex-start', background: '#eafaf0', color: 'var(--ok)' }}>✓ Installed</div>
          ) : install.available ? (
            <button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={install.promptInstall}>Install app</button>
          ) : install.isIOS ? (
            <div className="sub">On iPhone/iPad: tap the <b>Share</b> icon, then <b>Add to Home Screen</b>.</div>
          ) : (
            <div className="sub">Use your browser menu → <b>Install app</b> / <b>Add to Home screen</b>.</div>
          )}
        </section>

        {/* Push notifications */}
        <section className="card stack" style={{ gap: 10 }}>
          <div className="flex">
            <div className="grow">
              <div className="bold">Low-stock notifications</div>
              <div className="sub">Get a push on this device when products drop below their reorder line (checked daily).</div>
            </div>
            <label className="switch">
              <input type="checkbox" checked={pushOn} disabled={pushBusy || !pushSupported()}
                onChange={e => togglePush(e.target.checked)} />
              <span className="track"><span className="knob" /></span>
            </label>
          </div>
          {!pushSupported() && <div className="sub">This browser doesn't support notifications. Install the app (above) for the best support.</div>}
        </section>

        <div style={{ height: 1, background: 'var(--line)' }} />

        <ManagePanel />

        <div style={{ height: 1, background: 'var(--line)' }} />

        <button className="btn ghost" style={{ color: 'var(--low)', borderColor: '#f1c9c4' }} onClick={() => supabase.auth.signOut()}>
          Sign out ({session?.user.email})
        </button>
      </div>
      {saved && <div className="toast">Saved</div>}
    </>
  );
}
