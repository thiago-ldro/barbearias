export const services = [
  { id: "corte", name: "Corte", duration: 30, price: 45 },
  { id: "barba", name: "Barba", duration: 30, price: 35 },
  { id: "combo", name: "Corte + barba", duration: 60, price: 70 },
  { id: "acabamento", name: "Acabamento", duration: 20, price: 20 },
] as const;

export type ServiceId = (typeof services)[number]["id"];
export type Status = "confirmed" | "pending" | "done" | "canceled";
export type Appointment = {
  id: string;
  date: string;
  time: string;
  client: string;
  service: ServiceId;
  status: Status;
  notes: string;
};

export const statusLabels: Record<Status, string> = {
  confirmed: "Confirmado",
  pending: "Pendente",
  done: "Concluído",
  canceled: "Cancelado",
};

const workPeriods = [{ start: 540, end: 720 }, { start: 780, end: 1140 }];

export function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function parseDate(key: string) {
  return new Date(key + "T12:00:00");
}

export function shiftDay(key: string, offset: number) {
  const date = parseDate(key);
  date.setDate(date.getDate() + offset);
  return dateKey(date);
}

export function weekStart(key: string) {
  return shiftDay(key, -((parseDate(key).getDay() + 6) % 7));
}

export function formatDate(key: string, options: Intl.DateTimeFormatOptions) {
  return parseDate(key).toLocaleDateString("pt-BR", options);
}

export function getService(id: ServiceId) {
  return services.find((service) => service.id === id) ?? services[0];
}

export function toMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function formatTime(minutes: number) {
  return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
}

export function appointmentEnd(appointment: Appointment) {
  return toMinutes(appointment.time) + getService(appointment.service).duration;
}

export function freePeriods(appointments: Appointment[]) {
  const bookings = appointments.filter((item) => item.status !== "canceled").sort((a, b) => a.time.localeCompare(b.time));
  return workPeriods.flatMap(({ start, end }) => {
    const gaps: { start: number; end: number }[] = [];
    let cursor = start;
    for (const booking of bookings) {
      const bookingStart = toMinutes(booking.time);
      if (bookingStart >= end) break;
      if (appointmentEnd(booking) <= cursor) continue;
      if (bookingStart > cursor) gaps.push({ start: cursor, end: bookingStart });
      cursor = appointmentEnd(booking);
    }
    if (cursor < end) gaps.push({ start: cursor, end });
    return gaps;
  }).filter((gap) => gap.end - gap.start >= 20);
}

export function validateAppointment(appointment: Appointment, appointments: Appointment[]) {
  if (!appointment.client.trim()) return "Informe o nome do cliente.";
  if (!appointment.date || !appointment.time) return "Informe a data e o horário.";
  if (appointment.status === "canceled") return "";
  const start = toMinutes(appointment.time);
  const end = appointmentEnd(appointment);
  if (!workPeriods.some((period) => start >= period.start && end <= period.end)) {
    return "Escolha um horário entre 09:00 e 12:00 ou entre 13:00 e 19:00.";
  }
  const overlap = appointments.find((other) =>
    other.id !== appointment.id && other.date === appointment.date && other.status !== "canceled"
    && start < appointmentEnd(other) && end > toMinutes(other.time),
  );
  return overlap ? "Esse horário cruza com o atendimento de " + overlap.client + " às " + overlap.time + "." : "";
}

export function sampleAppointments(date: string): Appointment[] {
  const examples: Omit<Appointment, "date" | "notes">[] = [
    { id: "demo-1", time: "09:00", client: "João Mendes", service: "corte", status: "done" },
    { id: "demo-2", time: "09:45", client: "André Ribeiro", service: "barba", status: "done" },
    { id: "demo-3", time: "10:30", client: "Rafael Costa", service: "combo", status: "confirmed" },
    { id: "demo-4", time: "11:30", client: "Lucas Almeida", service: "corte", status: "confirmed" },
    { id: "demo-5", time: "14:00", client: "Bruno Martins", service: "corte", status: "pending" },
    { id: "demo-6", time: "16:00", client: "Felipe Rocha", service: "barba", status: "confirmed" },
  ];
  return examples.map((item) => ({ ...item, date, notes: "" }));
}
