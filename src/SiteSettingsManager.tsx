import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from './lib/supabase';

export type SiteSettings = {
  logo_url?: string; organisation_name?: string; registration_number?: string; npo_number?: string;
  phone?: string; email?: string; whatsapp_url?: string; facebook_url?: string; address?: string;
  bank_name?: string; account_name?: string; account_number?: string; branch_code?: string; account_type?: string;
  footer_message?: string; show_bank_details?: boolean;
};

const defaults: SiteSettings = {
  organisation_name: 'South African Future Assurance',
  phone: '060 899 0644',
  email: 'myafamyworld@gmail.com',
  footer_message: "We don't predict the future. We create the future.",
  show_bank_details: false
};

export default function SiteSettingsManager({ onSaved }: { onSaved: (settings: SiteSettings) => void }) {
  const [form, setForm] = useState<SiteSettings>(defaults);
  const [logo, setLogo] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.from('safa_site_settings').select('settings').eq('id', 1).maybeSingle()
      .then(({ data, error }) => {
        if (error) { setMessage(error.message); return; }
        const next = { ...defaults, ...((data?.settings || {}) as SiteSettings) };
        setForm(next); onSaved(next);
      });
  }, []);

  function change(key: keyof SiteSettings, value: string | boolean) {
    setForm(current => ({ ...current, [key]: value }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage('');
    try {
      let next = { ...form };
      if (logo) {
        const ext = logo.name.split('.').pop()?.toLowerCase() || 'png';
        const path = 'identity/safa-logo-' + Date.now() + '.' + ext;
        const { error: uploadError } = await supabase.storage.from('safa-brand-assets').upload(path, logo, { contentType: logo.type, upsert: false });
        if (uploadError) throw uploadError;
        next.logo_url = supabase.storage.from('safa-brand-assets').getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase.from('safa_site_settings').upsert({ id: 1, settings: next, updated_at: new Date().toISOString() });
      if (error) throw error;
      setForm(next); setLogo(null); onSaved(next); setMessage('Website identity and contact details saved successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save the website settings.');
    } finally { setBusy(false); }
  }

  const field = (label: string, key: keyof SiteSettings, placeholder = '', type = 'text') => (
    <label>{label}<input type={type} value={String(form[key] ?? '')} onChange={e => change(key, e.target.value)} placeholder={placeholder} /></label>
  );

  return <section className="admin-list site-settings-manager">
    <p className="eyebrow blue">WEBSITE IDENTITY</p><h2>Logo, contact & footer settings</h2>
    <p>Update the organisation information shown publicly on the website. Bank details are hidden from visitors unless you enable their display.</p>
    <form className="application-card" onSubmit={save}>
      <h3>Organisation logo</h3>
      {form.logo_url && <img src={form.logo_url} alt="Current SAFA logo" style={{width:150,height:150,objectFit:'contain',background:'#fff',borderRadius:12,padding:8}} />}
      <label>Upload new logo<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={e => setLogo(e.target.files?.[0] || null)} /></label>
      <p className="form-hint">PNG, JPG, WebP or SVG. Recommended: square logo with a transparent or white background.</p>
      <h3>Organisation details</h3>
      {field('Organisation name','organisation_name','South African Future Assurance')}
      {field('NPO / registration number','registration_number','Enter official registration number')}
      {field('Other registration number (optional)','npo_number','CIPC / other registration number')}
      {field('Physical address','address','Street, town, province')}
      <h3>Contact details</h3>
      {field('Phone / WhatsApp number','phone','060 899 0644','tel')}
      {field('Public email address','email','info@example.org','email')}
      {field('WhatsApp chat link','whatsapp_url','https://wa.me/27...','url')}
      {field('Facebook page link','facebook_url','https://facebook.com/...','url')}
      <h3>Bank details</h3>
      {field('Bank name','bank_name','Bank name')}
      {field('Account holder / organisation','account_name','Account name')}
      {field('Account number','account_number','Account number')}
      {field('Branch code','branch_code','Branch code')}
      {field('Account type','account_type','Cheque / Current / Savings')}
      <label className="checkbox-line"><input type="checkbox" checked={!!form.show_bank_details} onChange={e => change('show_bank_details', e.target.checked)} /> Display bank details publicly on the website</label>
      <h3>Footer message</h3>
      <label>Footer text<textarea rows={3} value={form.footer_message || ''} onChange={e => change('footer_message', e.target.value)} /></label>
      <button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save website information'}</button>
    </form>
    {message && <p className="form-feedback" role="status">{message}</p>}
  </section>;
}
