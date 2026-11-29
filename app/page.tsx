"use client";

import {
  ArrowDownRight, ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight,
  Clock3, ListFilter, Moon, Plus, Scissors, Sun, X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  appointmentEnd, dateKey, formatDate, formatTime, freePeriods, getService,
  parseDate, sampleAppointments, services, shiftDay, statusLabels, validateAppointment, weekStart,
  type Appointment, type ServiceId, type Status,
} from "./agenda";

const storageKey = "turno.agenda.v1";
const themeKey = "turno.tema";
const weekdays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const icons = { confirmed: Check, pending: Clock3, done: Check, canceled: X };

function readAppointments(today: string): Appointment[] {
  const saved = localStorage.getItem(storageKey);
  const stored: unknown = saved ? JSON.parse(saved) : null;
  return Array.isArray(stored) ? stored : sampleAppointments(today);
}

async function writeAppointments(today: string, update: (items: Appointment[]) => Appointment[]) {
  function write() {
    const updated = update(readAppointments(today));
    localStorage.setItem(storageKey, JSON.stringify(updated));
    return updated;
  }
  return navigator.locks ? navigator.locks.request(storageKey, write) : write();
}

class AppointmentConflict extends Error {}


function StatusLabel({ status }: { status: Status }) {
  const Icon = icons[status];
  return <span className="status" data-status={status}><Icon size={13} aria-hidden />{statusLabels[status]}</span>;
}

function AppointmentRow({ item, open }: { item: Appointment; open: (item: Appointment) => void }) {
  return (
    <li>
      <button className="appointment-row" onClick={() => open(item)} aria-label={item.time + " · " + item.client + " · " + statusLabels[item.status]}>
        <span className="row-time"><strong>{item.time}</strong><span>{formatTime(appointmentEnd(item))}</span></span>
        <span className="row-person"><strong>{item.client}</strong><span>{getService(item.service).name}</span></span>
        <StatusLabel status={item.status} />
        <ChevronRight className="row-chevron" size={16} aria-hidden />
      </button>
    </li>
  );
}

export default function Agenda() {
  const [today, setToday] = useState("");
  const [selected, setSelected] = useState("");
  const [items, setItems] = useState<Appointment[]>([]);
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [draft, setDraft] = useState<Appointment | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [quickDate, setQuickDate] = useState("");
  const editor = useRef<HTMLDialogElement>(null);
  const originalAppointment = useRef<Appointment | undefined>(undefined);
  const dateDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const now = dateKey(new Date());
    setToday(now);
    setSelected(now);
    try {
      setItems(readAppointments(now));
    } catch {
      setItems(sampleAppointments(now));
    }
    function syncStorage(event: StorageEvent) {
      if (event.key !== storageKey) return;
      try { setItems(readAppointments(now)); } catch { /* Keep the last readable state. */ }
    }
    window.addEventListener("storage", syncStorage);
    let savedTheme = null;
    try { savedTheme = localStorage.getItem(themeKey); } catch { /* Keep the system theme. */ }
    const initialTheme = savedTheme === "light" || savedTheme === "dark"
      ? savedTheme : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    setTheme(initialTheme);
    document.documentElement.dataset.theme = initialTheme;
    return () => window.removeEventListener("storage", syncStorage);
  }, []);

  useEffect(() => {
    if (draft && !editor.current?.open) editor.current?.showModal();
  }, [draft]);

  const dayItems = items.filter((item) => item.date === selected).sort((a, b) => a.time.localeCompare(b.time));
  const active = dayItems.filter((item) => item.status !== "canceled");
  const next = active.find((item) => item.status === "confirmed" || item.status === "pending");
  const gaps = freePeriods(dayItems);
  const visible = filter === "all" ? dayItems : dayItems.filter((item) => item.status === filter);
  const week = selected ? weekStart(selected) : "";
  const dates = week ? weekdays.map((_, index) => shiftDay(week, index)) : [];
  const done = active.filter((item) => item.status === "done").length;
  const pending = active.filter((item) => item.status === "pending").length;
  const hasExamples = items.some((item) => item.id.startsWith("demo-"));

  function selectDate(key: string) {
    setSelected(key);
    setFilter("all");
  }

  function toggleTheme() {
    const value = theme === "light" ? "dark" : "light";
    setTheme(value);
    document.documentElement.dataset.theme = value;
    try { localStorage.setItem(themeKey, value); } catch { /* The current theme still applies. */ }
  }

  function openNew(gap = gaps[0]) {
    if (!selected) return;
    setError("");
    originalAppointment.current = undefined;
    setDraft({
      id: globalThis.crypto.randomUUID?.() ?? String(Date.now()) + "-" + Math.random().toString(36).slice(2), date: selected, time: gap ? formatTime(gap.start) : "",
      client: "", notes: "", service: gap && gap.end - gap.start < 30 ? "acabamento" : "corte", status: "confirmed",
    });
  }

  function openExisting(item: Appointment) {
    setError("");
    originalAppointment.current = item;
    setDraft({ ...item });
  }

  function updateDraft(changes: Partial<Appointment>) {
    setDraft((current) => current ? { ...current, ...changes } : current);
    setError("");
  }

  function closeEditor() {
    editor.current?.close();
    setDraft(null);
  }

  async function apply(item: Appointment, feedback: string) {
    const booking = { ...item, client: item.client.trim(), notes: item.notes.trim() };
    const original = originalAppointment.current;
    try {
      const updated = await writeAppointments(today, (current) => {
        const latest = current.find((entry) => entry.id === booking.id);
        if (JSON.stringify(latest) !== JSON.stringify(original)) {
          throw new AppointmentConflict("O atendimento mudou em outra aba. Feche e abra o formulário de novo.");
        }
        const validation = validateAppointment(booking, current);
        if (validation) throw new AppointmentConflict(validation);
        return latest ? current.map((entry) => entry.id === booking.id ? booking : entry) : [...current, booking];
      });
      setItems(updated);
      selectDate(booking.date);
      setNotice(feedback);
      closeEditor();
    } catch (failure) {
      setError(failure instanceof AppointmentConflict
        ? failure.message : "O navegador não conseguiu guardar a agenda. Libere o armazenamento e tente de novo.");
    }
  }

  async function clearExamples() {
    try {
      setItems(await writeAppointments(today, (current) => current.filter((item) => !item.id.startsWith("demo-"))));
      setNotice("Dados de exemplo removidos.");
    } catch {
      setNotice("Não foi possível remover os dados de exemplo.");
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft) apply(draft, "Agendamento salvo.");
  }

  const existing = draft ? items.find((item) => item.id === draft.id) : undefined;
  const dayLabel = selected ? formatDate(selected, { weekday: "long", day: "numeric", month: "long" }) : "";
  const selectedMonth = selected ? formatDate(selected, { month: "long", year: "numeric" }) : "";
  const shortMonth = selected ? formatDate(selected, { month: "short", year: "numeric" }) : "";

  return (
    <div className="app-shell">
      <a href="#agenda" className="skip-link">Pular para a agenda</a>
      <aside className="sidebar">
        <div className="brand flex items-center gap-3">
          <div className="brand-icon"><Scissors size={22} strokeWidth={1.75} aria-hidden /></div>
          <div><div className="brand-name">TURNO<span>.</span></div><div className="brand-meta">BARBEARIA</div></div>
        </div>
        <button type="button" className="icon-button mobile-theme" onClick={toggleTheme} aria-label={theme === "light" ? "Ativar tema escuro" : "Ativar tema claro"}>
          {theme === "light" ? <Moon size={18} aria-hidden /> : <Sun size={18} aria-hidden />}
        </button>
        <div className="side-content">
          <p className="eyebrow side-label">Balcão</p>
          <a className="side-link" href="#agenda" aria-current="page"><CalendarDays size={18} aria-hidden /> Agenda <span aria-hidden /></a>
          <a className="side-link side-link-secondary" href="#horarios"><Clock3 size={18} aria-hidden /> Horários livres</a>
        </div>
        <div className="side-bottom">
          <p className="eyebrow">HORÁRIO DA CASA</p>
          <p className="side-hours">09:00–12:00<br />13:00–19:00</p>
          <button className="side-link theme-button" onClick={toggleTheme}>
            {theme === "light" ? <Moon size={17} aria-hidden /> : <Sun size={17} aria-hidden />}
            {theme === "light" ? "Tema escuro" : "Tema claro"}
          </button>
        </div>
      </aside>

      <main id="agenda" tabIndex={-1} className="workspace">
        <header className="page-heading flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow page-kicker"><span aria-hidden /> Caderno de horários</p>
            <h1>Agenda<span>.</span></h1>
            <p className="page-date">{dayLabel || "Agenda de atendimentos"}</p>
          </div>
          <button className="primary-button" onClick={() => openNew()} disabled={!selected}><Plus size={21} aria-hidden /> Novo agendamento</button>
        </header>

        <section className="calendar" aria-label="Selecionar dia da agenda">
          <div className="calendar-bar flex items-center justify-between gap-2">
            <button className="calendar-month" aria-label={"Escolher data" + (selectedMonth ? " · " + selectedMonth : "")} disabled={!selected} onClick={() => { setQuickDate(selected); dateDialog.current?.showModal(); }}>
              <CalendarDays size={17} aria-hidden />
              <span className="calendar-long">{selectedMonth || "Calendário"}</span>
              <span className="calendar-short">{shortMonth || "Calendário"}</span>
            </button>
            <div className="calendar-nav flex items-center gap-1">
              <button className="icon-button" aria-label="Semana anterior" disabled={!selected} onClick={() => selectDate(shiftDay(selected, -7))}><ChevronLeft size={19} aria-hidden /></button>
              <button className="today-button" disabled={!today} onClick={() => selectDate(today)}>Hoje</button>
              <button className="icon-button" aria-label="Próxima semana" disabled={!selected} onClick={() => selectDate(shiftDay(selected, 7))}><ChevronRight size={19} aria-hidden /></button>
            </div>
          </div>
          <div className="week-grid grid grid-cols-7">
            {weekdays.map((label, index) => {
              const date = dates[index];
              const hasBookings = items.some((item) => item.date === date && item.status !== "canceled");
              return (
                <button key={label} className="week-day" disabled={!date} aria-pressed={date === selected} aria-current={date === today ? "date" : undefined}
                  aria-label={date ? formatDate(date, { weekday: "long", day: "numeric", month: "long" }) : label} onClick={() => selectDate(date)}>
                  <span>{label}</span><strong>{date ? parseDate(date).getDate() : "–"}</strong><i data-has-bookings={hasBookings} aria-hidden />
                </button>
              );
            })}
          </div>
        </section>

        <section className="next-ticket" aria-labelledby="next-title">
          <div className="ticket-main">
            <p className="eyebrow ticket-label" id="next-title"><Scissors size={16} aria-hidden /> Próximo na cadeira</p>
            {next ? (
              <div className="ticket-info">
                <time className="ticket-time">{next.time}</time>
                <div className="ticket-client">
                  <h2>{next.client}</h2>
                  <p>{getService(next.service).name} <span aria-hidden>·</span> {getService(next.service).duration} min</p>
                </div>
              </div>
            ) : <h2 className="ticket-empty">{selected ? "Sem próximos atendimentos" : "Abrindo a agenda…"}</h2>}
          </div>
          {next && <div className="ticket-end"><StatusLabel status={next.status} /><button className="ticket-link" onClick={() => openExisting(next)}>Ver detalhes <ArrowRight size={17} aria-hidden /></button></div>}
        </section>

        <div className="day-grid grid md:grid-cols-12">
          <section className="schedule md:col-span-8" aria-labelledby="schedule-title">
            <div className="schedule-heading flex items-center justify-between gap-2">
              <div><h2 id="schedule-title">Atendimentos</h2><p>{active.length} {active.length === 1 ? "agendado" : "agendados"} <span aria-hidden>·</span> {done} {done === 1 ? "concluído" : "concluídos"}</p></div>
              <div className="filter-box">
                <ListFilter size={17} aria-hidden />
                <select aria-label="Filtrar atendimentos" value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}>
                  <option value="all">Todos</option><option value="confirmed">Confirmados</option><option value="pending">Pendentes</option><option value="done">Concluídos</option><option value="canceled">Cancelados</option>
                </select>
              </div>
            </div>
            {visible.length ? <ul className="appointment-list">{visible.map((item) => <AppointmentRow key={item.id} item={item} open={openExisting} />)}</ul> :
              <div className="empty-state"><CalendarDays size={22} aria-hidden /><p>{filter === "all" ? "Ainda não há agendamentos para este dia." : "Nenhum atendimento com esse status."}</p>
                {filter !== "all" && <button className="quiet-button" onClick={() => setFilter("all")}>Ver todos</button>}</div>}
          </section>
          <aside id="horarios" className="openings md:col-span-4" aria-labelledby="openings-title">
            <div className="openings-head"><ArrowDownRight size={20} aria-hidden /><h2 id="openings-title">Horários livres</h2></div>
            {gaps.length ? <ul>
              {gaps.map((gap) => (
                <li key={gap.start}><button className="gap-button" aria-label={"Agendar a partir das " + formatTime(gap.start)} onClick={() => openNew(gap)}>
                  <span>{formatTime(gap.start)} <span className="gap-dash">–</span> {formatTime(gap.end)}</span><Plus size={17} aria-hidden />
                </button></li>
              ))}
            </ul> : <p className="openings-empty">Sem espaço para encaixes neste dia.</p>}
            {pending > 0 && <p className="pending-note"><Clock3 size={16} aria-hidden /> {pending} {pending === 1 ? "aguarda confirmação" : "aguardam confirmação"}</p>}
          </aside>
        </div>
        <footer className="page-foot">
          <span>Agenda neste dispositivo</span>
          {hasExamples && <button className="example-button" onClick={clearExamples}>Remover dados de exemplo</button>}
        </footer>

        <dialog ref={editor} className="dialog" aria-labelledby="editor-title" onClose={() => setDraft(null)}>
          {draft && <form onSubmit={save}>
            <div className="dialog-heading flex justify-between items-start gap-2">
              <div><p className="eyebrow page-kicker">Caderno de horários</p><h2 id="editor-title">{existing ? "Atendimento." : "Novo agendamento."}</h2></div>
              <button type="button" className="icon-button" onClick={closeEditor} aria-label="Fechar atendimento"><X size={21} aria-hidden /></button>
            </div>
            <label className="field"><span>Cliente</span><input autoFocus required maxLength={100} value={draft.client} placeholder="Nome do cliente" onChange={(event) => updateDraft({ client: event.target.value })} /></label>
            <div className="form-grid grid grid-cols-2 gap-4">
              <label className="field"><span>Data</span><input required type="date" value={draft.date} onChange={(event) => updateDraft({ date: event.target.value })} /></label>
              <label className="field"><span>Horário</span><input required type="time" value={draft.time} onChange={(event) => updateDraft({ time: event.target.value })} /></label>
            </div>
            <label className="field"><span>Serviço</span><select value={draft.service} onChange={(event) => updateDraft({ service: event.target.value as ServiceId })}>
              {services.map((service) => <option key={service.id} value={service.id}>{service.name} · {service.duration} min · {money.format(service.price)}</option>)}
            </select></label>
            <label className="field"><span>Status</span><select value={draft.status} onChange={(event) => updateDraft({ status: event.target.value as Status })}>
              {Object.entries(statusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
            </select></label>
            <label className="field"><span>Observações <small>(opcional)</small></span><textarea rows={2} maxLength={500} value={draft.notes} onChange={(event) => updateDraft({ notes: event.target.value })} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="dialog-actions">
              <button className="primary-button" type="submit"><Check size={19} aria-hidden /> Salvar agendamento</button>
              {existing?.status === "pending" && <button type="button" className="quiet-button outlined" onClick={() => apply({ ...draft, status: "confirmed" }, "Atendimento confirmado.")}>Confirmar atendimento</button>}
              {existing?.status === "confirmed" && <button type="button" className="quiet-button outlined" onClick={() => apply({ ...draft, status: "done" }, "Atendimento concluído.")}>Marcar como concluído</button>}
            </div>
          </form>}
        </dialog>

        <dialog ref={dateDialog} className="dialog date-dialog" aria-labelledby="date-title">
          <form onSubmit={(event) => { event.preventDefault(); if (quickDate) selectDate(quickDate); dateDialog.current?.close(); }}>
            <div className="dialog-heading flex justify-between items-start gap-2">
              <h2 id="date-title">Ir para a data.</h2>
              <button type="button" className="icon-button" aria-label="Fechar calendário" onClick={() => dateDialog.current?.close()}><X size={21} aria-hidden /></button>
            </div>
            <label className="field"><span>Data</span><input type="date" required value={quickDate} onChange={(event) => setQuickDate(event.target.value)} /></label>
            <div className="dialog-actions"><button type="submit" className="primary-button">Ver agenda <ArrowRight size={17} aria-hidden /></button></div>
          </form>
        </dialog>
        <p className="sr-only" role="status">{notice}</p>
        {notice && <div className="notice"><Check size={18} aria-hidden /><span>{notice}</span><button className="icon-button" onClick={() => setNotice("")} aria-label="Dispensar aviso"><X size={17} aria-hidden /></button></div>}
      </main>
    </div>
  );
}
