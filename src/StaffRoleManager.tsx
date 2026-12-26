import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

type StaffRow = { email: string; role: string; created_at: string };

export default function StaffRoleManager() {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('admin');
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('safa_list_staff_roles');
    if (error) setMessage(error.message);
    else setStaff((data || []) as StaffRow[]);
  }

  useEffect(() => { refresh(); }, []);

  async function assign(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage('');
    const { error } = await supabase.rpc('safa_assign_staff_role', {
      p_email: email.trim(), p_role: role,
    });
    if (error) setMessage(error.message);
    else { setMessage('Staff role assigned successfully.'); setEmail(''); await refresh(); }
    setBusy(false);
  }

  return <section className="admin-list">
    <p className="eyebrow blue">SUPER ADMINISTRATOR</p>
    <h2>Staff accounts & permissions</h2>
    <p>Enter the email address the person used to register on MY SAFA MY WORLD. They must already have an account.</p>
    <form className="application-card" onSubmit={assign}>
      <label>Staff member email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="name@example.com" /></label>
      <label>Assign role<select value={role} onChange={e => setRole(e.target.value)}>
        <option value="admin">Administrator</option>
        <option value="editor">Content editor</option>
        <option value="reviewer">Application reviewer</option>
      </select></label>
      <button className="button button-primary" disabled={busy}>{busy ? 'Assigning…' : 'Assign staff role'}</button>
    </form>
    {message && <p className="form-feedback" role="status">{message}</p>}
    <h3>Current staff</h3>
    {staff.length ? staff.map(person => <article className="message-row" key={person.email}>
      <div><strong>{person.email}</strong><span>{person.role.replace('_', ' ')}</span></div>
    </article>) : <p className="empty-state">No staff accounts could be loaded.</p>}
  </section>;
}
