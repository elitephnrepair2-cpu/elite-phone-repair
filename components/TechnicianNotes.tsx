import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import type { Database } from '../types';

type Note = Database['public']['Tables']['technician_notes']['Row'];

export default function TechnicianNotes({ ticketId, staffName, price }: { ticketId: string; staffName: string; price?: number | null }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let current = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data, error } = await supabase.from('technician_notes').select('*')
          .eq('ticket_id', ticketId).order('created_at', { ascending: false });
        if (error) throw error;
        if (current) setNotes(data);
      } catch {
        if (current) setError('Could not load notes. Refresh to try again.');
      } finally {
        if (current) setLoading(false);
      }
    }
    void load();
    return () => { current = false; };
  }, [ticketId, revision]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.trim() || saving || loading) return;
    setSaving(true);
    setError('');
    try {
      const { data, error } = await supabase.from('technician_notes')
        .insert({ ticket_id: ticketId, author_name: staffName, body: draft.trim() }).select().single();
      if (error) throw error;
      setNotes(previous => [data, ...previous]);
      setDraft('');
    } catch {
      setError('Could not confirm the save. Refresh the notes before retrying. Your draft is still here.');
    } finally {
      setSaving(false);
    }
  }

  const [selected, setSelected] = useState<string[]>([]);
  const [items, setItems] = useState<{ work: string; amount: string }[]>([]);
  const included = notes.filter(note => selected.includes(note.id));
  const cents = (amount: string) => Math.round(Number(amount) * 100);
  const total = items.reduce((sum, item) => sum + cents(item.amount), 0);
  const complete = items.every(item => item.work.trim() && /^\d{1,8}(\.\d{1,2})?$/.test(item.amount));
  const matches = price == null || total === Math.round(price * 100);
  const printable = items.length > 0 && complete && matches;
  const money = (value: number) => (value / 100).toLocaleString('en-US', {style:'currency',currency:'USD'});

  return <>
  <section className="print:hidden mb-5 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900">
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-bold text-lg">Technician notes</h3>
      <button type="button" disabled={loading || saving} onClick={() => setRevision(v => v + 1)} className="text-sm font-semibold text-blue-700">Refresh notes</button>
    </div>
    <p className="text-xs text-slate-600 mb-3">Select the notes to include on this printed copy. Unchecked notes stay private.</p>
    <form onSubmit={save}>
      <textarea aria-label="New technician note" rows={3} maxLength={4000} disabled={saving}
        value={draft} onChange={e => setDraft(e.target.value)}
        placeholder="Diagnosis, work performed, parts needed, or next steps…"
        className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:ring-2 focus:ring-red-500" />
      <div className="flex items-center justify-between gap-3 mt-2">
        <span className="text-sm text-slate-600">Adding as {staffName}</span>
        <button disabled={!draft.trim() || saving || loading} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save note'}</button>
      </div>
    </form>
    {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
    {loading && <p role="status">Loading notes…</p>}
    <div className="max-h-72 overflow-y-auto mt-3" aria-live="polite">
      {notes.map(note => <article key={note.id} className="border-t py-3">
        <label className="flex gap-2 items-center text-sm font-semibold mb-1">
          <input type="checkbox" checked={selected.includes(note.id)} onChange={e => setSelected(e.target.checked ? [...selected, note.id] : selected.filter(id => id !== note.id))} />
          Include on printout
        </label>
        <p className="text-xs text-slate-600"><strong>{note.author_name}</strong> · {new Date(note.created_at).toLocaleString('en-US', { timeZone: 'America/Chicago', dateStyle: 'medium', timeStyle: 'short' })} CT</p>
        <p className="mt-1 text-sm whitespace-pre-wrap break-words">{note.body}</p>
      </article>)}
    </div>
    <div className="border-t mt-3 pt-3 space-y-3">
      <h4 className="font-bold">Itemized charges for this printout</h4>
      <p className="text-xs text-slate-600">Optional. These entries clear when you leave the ticket and do not change the saved price.</p>
      {items.map((item, index) => <div key={index} className="flex flex-wrap gap-2">
        <input aria-label={`Work performed ${index+1}`} className="min-w-0 flex-1 border rounded-lg p-2" placeholder="Work performed or part" value={item.work}
          onChange={e => setItems(items.map((row,i) => i===index ? {...row,work:e.target.value} : row))} />
        <input aria-label={`Price ${index+1}`} className="w-24 border rounded-lg p-2" inputMode="decimal" placeholder="$0.00" value={item.amount}
          onChange={e => setItems(items.map((row,i) => i===index ? {...row,amount:e.target.value} : row))} />
        <button type="button" className="text-red-700 text-sm" onClick={() => setItems(items.filter((_,i) => i!==index))}>Remove</button>
      </div>)}
      <button type="button" className="font-semibold text-blue-700" onClick={() => setItems([...items,{work:'',amount:''}])}>+ Add charge</button>
      {items.length > 0 && <p role="status" className={printable ? 'text-green-800' : 'text-red-700'}>
        {!complete ? 'Enter a description and price for each charge to include them on the printout.' :
          !matches ? `Charges total ${money(total)}. Match the ticket total of ${money(Math.round(price! * 100))} to include them on the printout.` : `Itemized total ${money(total)}`}
      </p>}
      <button type="button" disabled={loading || saving || (items.length > 0 && !printable) || (!included.length && !printable)}
        onClick={() => window.print()} className="block rounded-lg bg-slate-900 text-white font-bold px-4 py-2 disabled:opacity-40">
        Print reimbursement copy
      </button>
    </div>
  </section>
  <div className="hidden print:block">
    {included.length > 0 && <section>
      <h4 className="text-lg font-bold mb-2">Technician repair notes</h4>
      {included.map(note => <article key={note.id} className="mb-3">
        <p className="text-sm font-semibold">{note.author_name} · {new Date(note.created_at).toLocaleDateString('en-US',{timeZone:'America/Chicago'})}</p>
        <p className="whitespace-pre-wrap break-words">{note.body}</p>
      </article>)}
    </section>}
    {printable && <table className="w-full text-left mt-4">
      <thead><tr><th>Work performed / parts</th><th className="text-right">Price</th></tr></thead>
      <tbody>{items.map((item,i) => <tr key={i} className="border-t break-inside-avoid">
        <td className="py-2 [overflow-wrap:anywhere]">{item.work}</td><td className="text-right whitespace-nowrap">{money(cents(item.amount))}</td>
      </tr>)}</tbody>
      <tfoot><tr className="border-t font-bold"><td>Total charges</td><td className="text-right">{money(total)}</td></tr></tfoot>
    </table>}
  </div>
  </>;
}
