import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import type { Database } from '../types';

type Note = Database['public']['Tables']['technician_notes']['Row'];

export default function TechnicianNotes({ ticketId, staffName }: { ticketId: string; staffName: string }) {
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

  return <section className="print:hidden mb-5 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900">
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-bold text-lg">Technician notes</h3>
      <button type="button" disabled={loading || saving} onClick={() => setRevision(v => v + 1)} className="text-sm font-semibold text-blue-700">Refresh notes</button>
    </div>
    <p className="text-xs text-slate-600 mb-3">Staff only · Hidden on printed tickets</p>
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
        <p className="text-xs text-slate-600"><strong>{note.author_name}</strong> · {new Date(note.created_at).toLocaleString('en-US', { timeZone: 'America/Chicago', dateStyle: 'medium', timeStyle: 'short' })} CT</p>
        <p className="mt-1 text-sm whitespace-pre-wrap break-words">{note.body}</p>
      </article>)}
    </div>
  </section>;
}
