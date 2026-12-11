import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Clock3, Headphones, MessageSquare, Plus, RefreshCw, Send, Shield, Ticket, UserRound, Users } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { recordVisitorEvent } from '../services/visitorAnalyticsService';

type TicketRow = {
  id: string;
  ticket_number: number;
  requester_id: string;
  subject: string;
  description: string;
  category: string;
  department: string;
  priority: string;
  status: string;
  assigned_to: string | null;
  first_response_due_at: string;
  resolution_due_at: string;
  created_at: string;
  updated_at: string;
  last_message_at: string;
};
type TicketMessage = { id: string; ticket_id: string; author_id: string; body: string; is_internal: boolean; attachments?: Array<{path:string;name:string;content_type?:string}>; created_at: string };
type BookingOption = { id: string; booking_reference: string };
const allowedAttachmentTypes = ['application/pdf','image/jpeg','image/png','image/webp','text/plain'];
const AttachmentLink: React.FC<{attachment:{path:string;name:string}}> = ({attachment}) => {
  const [url,setUrl] = useState('');
  useEffect(()=>{let active=true;supabase.storage.from('support-ticket-attachments').createSignedUrl(attachment.path,300).then(({data})=>{if(active&&data?.signedUrl)setUrl(data.signedUrl);});return()=>{active=false;};},[attachment.path]);
  return url ? <a href={url} target="_blank" rel="noopener noreferrer" className="underline text-[#0A6C74] text-xs">{attachment.name}</a> : <span className="text-xs text-stone-400">Preparing attachment…</span>;
};

const statusLabels: Record<string,string> = {
  open:'Open', assigned:'Assigned', in_progress:'In progress', waiting_customer:'Waiting for customer',
  waiting_third_party:'Waiting for third party', resolved:'Resolved', closed:'Closed', reopened:'Reopened'
};
const priorityTone: Record<string,string> = {
  low:'bg-slate-100 text-slate-700', normal:'bg-sky-100 text-sky-800',
  high:'bg-amber-100 text-amber-800', urgent:'bg-orange-100 text-orange-800', critical:'bg-rose-100 text-rose-800'
};
const fieldClass = 'w-full rounded-xl border border-[#E8E3DA] dark:border-[#243447] bg-white dark:bg-[#111E2E] px-3.5 py-3 text-sm text-stone-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-[#0A6C74]';
const panelClass = 'rounded-2xl border border-[#E3E9E8] dark:border-[#263B4C] bg-white dark:bg-[#111E2E] shadow-sm';

export const SupportPage: React.FC<{ staffMode?: boolean }> = ({ staffMode = false }) => {
  const { user, hasPermission } = useAuth();
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [selected, setSelected] = useState<TicketRow | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [showNew, setShowNew] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('general');
  const [department, setDepartment] = useState('support');
  const [priority, setPriority] = useState('normal');
  const [reply, setReply] = useState('');
  const [internal, setInternal] = useState(false);
  const [bookings, setBookings] = useState<BookingOption[]>([]);
  const [bookingId, setBookingId] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  const canReadAll = hasPermission('tickets.read');
  const canReadAssigned = hasPermission('tickets.read_assigned');
  const canReply = hasPermission('tickets.reply');
  const canUpdate = hasPermission('tickets.update');
  const canAssign = hasPermission('tickets.assign');
  const canInternal = hasPermission('tickets.internal_note');
  const isStaff = staffMode || canReadAll || canReadAssigned || canReply;

  const loadTickets = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      if (!isSupabaseConfigured()) throw new Error('Support is temporarily unavailable. Please try again later.');
      let query = (supabase as any).from('support_tickets').select('*').order('updated_at', { ascending: false }).limit(100);
      if (filter !== 'all') query = query.eq('status', filter);
      const { data, error: queryError } = await query;
      if (queryError) throw queryError;
      setTickets((data || []) as TicketRow[]);
    } catch (err: any) {
      console.warn('Failed to load support tickets:', err);
      setError('We could not load your support tickets. Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, [user, filter]);

  const loadMessages = useCallback(async (ticket: TicketRow) => {
    const { data, error: queryError } = await (supabase as any)
      .from('support_ticket_messages').select('*').eq('ticket_id', ticket.id).order('created_at', { ascending: true });
    if (queryError) throw queryError;
    setMessages((data || []) as TicketMessage[]);
  }, []);

  useEffect(() => { void loadTickets(); }, [loadTickets]);
  useEffect(() => {
    if (!user) return;
    let active = true;
    (supabase as any).from('bookings').select('id,booking_reference').order('created_at',{ascending:false}).limit(50)
      .then(({data}:any)=>{if(active)setBookings((data||[]) as BookingOption[]);})
      .catch(()=>undefined);
    return ()=>{active=false;};
  },[user]);
  useEffect(() => {
    if (!selected) { setMessages([]); return; }
    void loadMessages(selected).catch((err: any) => { console.warn('Failed to load support conversation:', err); setError('We could not load this conversation. Please try again.'); });
    const channel = supabase.channel('support-ticket-' + selected.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'support_ticket_messages', filter: 'ticket_id=eq.' + selected.id }, () => {
        void loadMessages(selected).catch(() => undefined);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'support_tickets', filter: 'id=eq.' + selected.id }, () => {
        void loadTickets();
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [selected?.id, loadMessages, loadTickets]);

  const visibleTickets = useMemo(() => tickets, [tickets]);
  const openCount = tickets.filter(t => !['resolved','closed'].includes(t.status)).length;
  const urgentCount = tickets.filter(t => ['urgent','critical'].includes(t.priority) && !['resolved','closed'].includes(t.status)).length;
  const overdueCount = tickets.filter(t => new Date(t.resolution_due_at).getTime() < Date.now() && !['resolved','closed'].includes(t.status)).length;

  const createTicket = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || subject.trim().length < 4 || description.trim().length < 10) return;
    setBusy(true); setError('');
    try {
      const { data, error: insertError } = await (supabase as any).from('support_tickets').insert({
        requester_id: user.id, subject: subject.trim(), description: description.trim(),
        category, department, priority, booking_id: bookingId || null
      }).select('*').single();
      if (insertError) throw insertError;
      setSubject(''); setDescription(''); setCategory('general'); setDepartment('support'); setPriority('normal'); setBookingId('');
      setShowNew(false);
      await loadTickets();
      setSelected(data as TicketRow);
      void recordVisitorEvent({ event_name: 'support_ticket_created', page_path: '/support', event_data: { ticket_category: category, priority } });
    } catch (err: any) {
      console.warn('Failed to create support ticket:', err);
      setError('We could not create your ticket. Please try again.');
    } finally { setBusy(false); }
  };

  const sendReply = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !selected || !reply.trim()) return;
    setBusy(true); setError('');
    const uploadedPaths: string[] = [];
    try {
      if (files.length > 5) throw new Error('You can attach up to 5 files per reply.');
      const attachments: Array<{path:string;name:string;content_type:string}> = [];
      for (const file of files) {
        if (!allowedAttachmentTypes.includes(file.type)) throw new Error('Attachments must be PDF, JPG, PNG, WebP or plain text.');
        if (file.size > 10 * 1024 * 1024) throw new Error('Each attachment must be 10 MB or smaller.');
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0,120) || 'attachment';
        const path = selected.id + '/' + crypto.randomUUID() + '-' + safeName;
        const { error: uploadError } = await supabase.storage.from('support-ticket-attachments').upload(path,file,{upsert:false,contentType:file.type});
        if (uploadError) throw uploadError;
        uploadedPaths.push(path);
        attachments.push({path,name:file.name,content_type:file.type});
      }
      const { error: insertError } = await (supabase as any).from('support_ticket_messages').insert({
        ticket_id: selected.id, author_id: user.id, body: reply.trim(), is_internal: internal && canInternal, attachments
      });
      if (insertError) throw insertError;
      void recordVisitorEvent({ event_name: 'support_reply_sent', page_path: '/support', event_data: { interaction: internal && canInternal ? 'internal_note' : 'customer_reply' } });
      setReply(''); setInternal(false); setFiles([]);
      await loadMessages(selected); await loadTickets();
    } catch (err: any) {
      if (uploadedPaths.length) await supabase.storage.from('support-ticket-attachments').remove(uploadedPaths);
      console.warn('Failed to send support reply:', err);
      setError('We could not send your message. Please try again.');
    } finally { setBusy(false); }
  };

  const updateTicket = async (changes: Record<string, unknown>) => {
    if (!selected || !user) return;
    setBusy(true); setError('');
    try {
      const { data, error: updateError } = await (supabase as any).from('support_tickets')
        .update(changes).eq('id', selected.id).select('*').single();
      if (updateError) throw updateError;
      setSelected(data as TicketRow); await loadTickets();
      void recordVisitorEvent({ event_name: 'support_ticket_updated', page_path: '/support', event_data: { status: typeof changes.status === 'string' ? changes.status : 'updated' } });
    } catch (err: any) { console.warn('Failed to update support ticket:', err); setError('We could not update this ticket. Please try again.'); }
    finally { setBusy(false); }
  };

  if (!user) {
    return <main className="flex-1 max-w-xl mx-auto w-full px-4 py-20 text-center">
      <div className={panelClass + ' p-8'}><Headphones className="w-10 h-10 text-[#0A6C74] mx-auto mb-4"/>
        <h1 className="font-display text-2xl font-bold text-stone-900 dark:text-white">Awesome Adventure Tours Help & Support</h1>
        <p className="text-sm text-stone-500 mt-2 mb-6">Existing customers can sign in to manage private support tickets and replies. If you have a question before booking or cannot access your account, contact our team directly.</p>
        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <a href="/contact" className="inline-flex justify-center rounded-xl bg-[#0A6C74] text-white px-5 py-3 text-sm font-bold">Contact our team</a>
          <a href="/login?redirect=%2Fsupport" className="inline-flex justify-center rounded-xl border border-stone-300 text-stone-700 dark:text-slate-100 px-5 py-3 text-sm font-bold">Customer sign in</a>
        </div>
      </div>
    </main>;
  }

  if (staffMode && !canReadAll && !canReadAssigned && !canReply) {
    return <main className="flex-1 max-w-xl mx-auto px-4 py-20 text-center"><div className={panelClass+' p-8'}>
      <Shield className="w-9 h-9 text-rose-500 mx-auto mb-3"/><h1 className="text-xl font-bold">You can’t access this page</h1>
      <p className="text-sm text-stone-500 mt-2">Your account doesn’t have permission to manage support tickets.</p>
    </div></main>;
  }

  return <main className="flex-1 bg-[#FAF8F5] dark:bg-[#0A1118] py-8 sm:py-12">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200/80 dark:border-slate-700 pb-5">
        <div><p className="text-[11px] uppercase tracking-[.2em] font-bold text-[#0A6C74]">{isStaff ? 'TEAM WORKSPACE' : 'CUSTOMER PORTAL'}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-white mt-1">{isStaff ? 'Ticket management' : 'My support tickets'}</h1>
          <p className="text-sm text-stone-500 dark:text-slate-400 mt-2">{isStaff ? 'Review customer requests and help the team reply.' : 'Send us a message and see all replies in one place.'}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => void loadTickets()} className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 text-sm"><RefreshCw size={15}/> Refresh</button>
          <button type="button" onClick={() => setShowNew(v => !v)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A6C74] text-white text-sm font-bold"><Plus size={16}/> New ticket</button>
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 text-rose-800 px-4 py-3 text-sm flex gap-2"><AlertCircle size={17} className="shrink-0 mt-0.5"/>{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[{label:'Open tickets',value:openCount,icon:Ticket},{label:'Urgent / critical',value:urgentCount,icon:AlertCircle},{label:'Past SLA target',value:overdueCount,icon:Clock3}].map(card=><div key={card.label} className={panelClass+' p-5 flex items-center gap-4'}><div className="w-10 h-10 rounded-xl bg-[#E8F3F4] text-[#0A6C74] flex items-center justify-center"><card.icon size={19}/></div><div><p className="text-xs text-stone-500">{card.label}</p><p className="text-2xl font-bold text-stone-900 dark:text-white">{card.value}</p></div></div>)}
      </div>

      {showNew && <form onSubmit={createTicket} className={panelClass+' overflow-hidden'}>
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 dark:border-slate-700 px-5 py-5 sm:px-6">
          <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#0A6C74]">Customer support</p>
            <h2 className="mt-1 font-display text-xl font-bold text-stone-900 dark:text-white">{isStaff ? 'Create support ticket' : 'How can we help?'}</h2>
            <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">{isStaff ? 'Open a request on behalf of a customer. You can set its routing and priority.' : 'Tell us how we can help. Our team will get back to you.'}</p></div>
          <button type="button" onClick={()=>setShowNew(false)} aria-label="Close form" className="rounded-lg px-3 py-2 text-sm text-stone-500 hover:bg-stone-100 dark:hover:bg-slate-800">Cancel</button>
        </div>
        <div className="space-y-4 p-5 sm:p-6">
          <label className="block space-y-1.5 text-xs font-semibold text-stone-700 dark:text-slate-200">What do you need help with?
            <input className={fieldClass} maxLength={180} minLength={4} required value={subject} onChange={e=>setSubject(e.target.value)} placeholder="For example: Question about my booking"/></label>
          <label className="block space-y-1.5 text-xs font-semibold text-stone-700 dark:text-slate-200">Tell us a little more
            <textarea className={fieldClass+' min-h-36 resize-y'} maxLength={10000} minLength={10} required value={description} onChange={e=>setDescription(e.target.value)} placeholder="Describe the issue and what you need help with…"/>
            <span className="block text-[11px] font-normal text-stone-400">Please do not include passwords or full payment-card details.</span></label>
          {isStaff && <div className="grid sm:grid-cols-3 gap-3 rounded-xl border border-stone-100 dark:border-slate-700 bg-stone-50/70 dark:bg-slate-900/40 p-4">
            <label className="text-xs font-semibold space-y-1.5">Category<select className={fieldClass} value={category} onChange={e=>setCategory(e.target.value)}>{[['general','General enquiry'],['booking','Booking'],['payment','Payment'],['refund','Refund'],['tour_operation','Tour / excursion'],['pickup','Pickup'],['technical','Technical issue'],['complaint','Complaint'],['other','Other']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
            <label className="text-xs font-semibold space-y-1.5">Department<select className={fieldClass} value={department} onChange={e=>setDepartment(e.target.value)}>{['support','booking','operations','finance','sales','technical','management'].map(v=><option key={v} value={v}>{v.replace('_',' ').replace(/^./,x=>x.toUpperCase())}</option>)}</select></label>
            <label className="text-xs font-semibold space-y-1.5">Priority<select className={fieldClass} value={priority} onChange={e=>setPriority(e.target.value)}>{['low','normal','high','urgent','critical'].map(v=><option key={v} value={v}>{v.toUpperCase()}</option>)}</select></label>
          </div>}
          <details className="group rounded-xl border border-stone-200 dark:border-slate-700 px-4 py-3">
            <summary className="cursor-pointer list-none text-xs font-semibold text-stone-600 dark:text-slate-300 flex items-center justify-between">Add a booking reference <span className="text-stone-400 font-normal">Optional</span></summary>
            <label className="block mt-3 space-y-1.5 text-xs font-medium text-stone-600 dark:text-slate-300">Select a related booking (if applicable)
              <select className={fieldClass} value={bookingId} onChange={e=>setBookingId(e.target.value)}><option value="">No booking selected</option>{bookings.map(b=><option key={b.id} value={b.id}>{b.booking_reference}</option>)}</select></label>
          </details>
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-stone-100 dark:border-slate-700 pt-4">
            <p className="text-[11px] text-stone-400">Our support team will handle priority and assignment.</p>
            <button type="submit" disabled={busy} className="inline-flex justify-center items-center rounded-xl bg-[#0A6C74] hover:bg-[#085B62] text-white px-6 py-3 text-sm font-bold shadow-sm disabled:opacity-50">{busy?'Submitting…':'Send support request'}</button>
          </div>
        </div>
      </form>}

      <div className="grid lg:grid-cols-[minmax(300px,.8fr)_minmax(0,1.5fr)] gap-5 items-start">
        <section className={panelClass+' overflow-hidden'}>
          <div className="p-4 border-b border-stone-100 dark:border-slate-700 flex flex-wrap justify-between items-center gap-2"><h2 className="font-bold text-sm">Ticket queue</h2>
            <select aria-label="Filter tickets" className="text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent px-2 py-2" value={filter} onChange={e=>setFilter(e.target.value)}>{[['all','All statuses'],...Object.entries(statusLabels)].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
          </div>
          {loading ? <div className="p-8 text-center text-sm text-stone-500">Loading tickets…</div> : visibleTickets.length===0 ? <div className="p-8 text-center"><MessageSquare className="w-8 h-8 text-stone-300 mx-auto mb-2"/><p className="text-sm font-semibold">No tickets found</p><p className="text-xs text-stone-500 mt-1">New requests will appear here.</p></div> :
            <div className="max-h-[650px] overflow-y-auto divide-y divide-stone-100 dark:divide-slate-700">{visibleTickets.map(ticket=><button key={ticket.id} type="button" onClick={()=>{setSelected(ticket);setShowNew(false);}} className={'w-full p-4 sm:p-5 text-left hover:bg-[#F5FAF9] dark:hover:bg-slate-800/60 transition-colors border-l-2 '+(selected?.id===ticket.id?'bg-[#E8F3F4]/70 dark:bg-teal-950/30 border-[#0A6C74]':'border-transparent')}>
              <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-bold tracking-wide text-[#0A6C74]">AAT-{String(ticket.ticket_number).padStart(6,'0')}</span><span className={'text-[10px] px-2 py-1 rounded-full font-bold '+(priorityTone[ticket.priority]||priorityTone.normal)}>{ticket.priority}</span></div>
              <p className="font-semibold text-sm text-stone-900 dark:text-white mt-2 line-clamp-2">{ticket.subject}</p>
              <div className="flex items-center justify-between gap-2 mt-2 text-[11px] text-stone-500"><span>{statusLabels[ticket.status]||ticket.status}</span><span>{new Date(ticket.updated_at).toLocaleDateString()}</span></div>
            </button>)}</div>}
        </section>

        <section className={panelClass+' min-h-[460px] overflow-hidden'}>
          {!selected ? <div className="h-full min-h-[460px] flex flex-col items-center justify-center p-8 text-center"><div className="w-14 h-14 rounded-2xl bg-[#E8F3F4] text-[#0A6C74] flex items-center justify-center mb-4"><Headphones size={26}/></div><h2 className="font-display text-xl font-bold">Select a ticket</h2><p className="text-sm text-stone-500 mt-2 max-w-sm">Choose a ticket from the queue to view its conversation and manage its progress.</p></div> :
          <><div className="p-5 sm:p-6 border-b border-stone-100 dark:border-slate-700 space-y-4 bg-gradient-to-br from-white to-stone-50/70 dark:from-[#111E2E] dark:to-slate-900/40">
            <button type="button" onClick={()=>setSelected(null)} className="lg:hidden inline-flex items-center gap-1 text-xs text-stone-500"><ArrowLeft size={14}/> Back to queue</button>
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-bold text-[#0A6C74]">AAT-{String(selected.ticket_number).padStart(6,'0')}</span><span className="text-xs text-stone-500">Created {new Date(selected.created_at).toLocaleString()}</span></div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-900 dark:text-white">{selected.subject}</h2>
            <div className="flex flex-wrap gap-2"><span className="text-[10px] rounded-full px-2.5 py-1 bg-stone-100 dark:bg-slate-800">{statusLabels[selected.status]||selected.status}</span><span className={'text-[10px] rounded-full px-2.5 py-1 font-bold '+(priorityTone[selected.priority]||priorityTone.normal)}>{selected.priority}</span><span className="text-[10px] rounded-full px-2.5 py-1 bg-stone-100 dark:bg-slate-800">{selected.department}</span></div>
            {isStaff && <div className="flex flex-wrap gap-2 items-center">
              {(canUpdate || (selected.assigned_to===user.id && canReply)) && <><select aria-label="Ticket status" className="text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent px-2 py-2" value={selected.status} disabled={busy} onChange={e=>void updateTicket({status:e.target.value})}>{Object.entries(statusLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><select aria-label="Ticket priority" className="text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent px-2 py-2" value={selected.priority} disabled={busy} onChange={e=>void updateTicket({priority:e.target.value})}>{['low','normal','high','urgent','critical'].map(v=><option key={v} value={v}>{v}</option>)}</select></>}
              {canAssign && <button type="button" disabled={busy} onClick={()=>void updateTicket({assigned_to:user.id,status:selected.status==='open'?'assigned':selected.status})} className="text-xs rounded-lg border border-[#0A6C74]/40 text-[#0A6C74] px-3 py-2 inline-flex items-center gap-1"><UserRound size={13}/> Assign to me</button>}
            </div>}
          </div>
          <div className="p-5 sm:p-6 space-y-4 max-h-[520px] overflow-y-auto bg-stone-50/50 dark:bg-slate-950/20">
            <article className="rounded-2xl bg-white dark:bg-slate-800/70 border border-stone-200/80 dark:border-slate-700 p-4 sm:p-5 shadow-xs"><div className="flex items-center gap-2 text-xs font-bold mb-2"><UserRound size={14}/> Requester <span className="ml-auto text-[10px] font-normal text-stone-500">{new Date(selected.created_at).toLocaleString()}</span></div><p className="text-sm whitespace-pre-wrap text-stone-700 dark:text-slate-200">{selected.description}</p></article>
            {messages.map(message=><article key={message.id} className={'rounded-2xl p-4 sm:p-5 shadow-xs '+(message.is_internal?'bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900':'bg-[#E8F3F4]/70 dark:bg-teal-950/30')}>
              <div className="flex items-center gap-2 text-xs font-bold mb-2">{message.is_internal?<><Shield size={14}/> Internal note</>:<><Users size={14}/> {message.author_id===user.id?'You':'Team reply'}</>}<span className="ml-auto text-[10px] font-normal text-stone-500">{new Date(message.created_at).toLocaleString()}</span></div><p className="text-sm whitespace-pre-wrap">{message.body}</p>
              {message.attachments?.length ? <div className="mt-3 flex flex-col gap-1.5">{message.attachments.map((attachment,i)=><AttachmentLink key={attachment.path||i} attachment={attachment}/>)}</div> : null}
            </article>)}
          </div>
          {selected.status!=='closed' && <form onSubmit={sendReply} className="p-4 sm:p-5 border-t border-stone-100 dark:border-slate-700 space-y-3">
            {canInternal && <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300"><input type="checkbox" checked={internal} onChange={e=>setInternal(e.target.checked)}/> Add private internal note</label>}
            <textarea className={fieldClass+' min-h-24 resize-y'} value={reply} onChange={e=>setReply(e.target.value)} maxLength={10000} required placeholder={internal?'Write a note visible only to authorized staff…':'Write your reply…'}/>
            <label className="block text-xs text-stone-500">Attachments (up to 5 files, 10 MB each)<input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.txt" onChange={e=>setFiles(Array.from(e.target.files||[]).slice(0,5))} className="block mt-2 text-xs max-w-full"/></label>
            {files.length>0&&<p className="text-xs text-stone-500">{files.map(file=>file.name).join(', ')}</p>}
            <div className="flex items-center justify-between gap-2"><span className="text-[10px] text-stone-500">Never include passwords, payment card details or sensitive credentials.</span><button type="submit" disabled={busy||!reply.trim()} className="inline-flex items-center gap-2 rounded-xl bg-[#0A6C74] text-white px-4 py-2.5 text-xs font-bold disabled:opacity-50"><Send size={14}/>{busy?'Sending…':internal?'Add note':'Send reply'}</button></div>
          </form>}
          {selected.status==='closed' && <div className="p-5 border-t border-stone-100 dark:border-slate-700 text-xs text-stone-500 flex items-center gap-2"><CheckCircle2 size={16}/> This ticket is closed. Contact support to request reopening.</div>}
          </>}
        </section>
      </div>
      <p className="text-[11px] text-stone-400 flex items-center gap-2"><Shield size={13}/> Your conversations are private. Internal notes are only visible to our team.</p>
    </div>
  </main>;
};
