import { RESTAURANT_NAME, RESTAURANT_PHONE } from './restaurantInfo';

// Ready-made German messages for contacting customers. Staff pick one,
// replace the "___" placeholders and edit anything else before sending.

export interface MessageTemplate {
  label: string; // button text in the app
  subject: string; // email subject
  text: string;
}

function signature(): string {
  const phoneLine = RESTAURANT_PHONE ? `\nTel.: ${RESTAURANT_PHONE}` : '';
  return `\n\nViele Grüße\nIhr ${RESTAURANT_NAME}-Team${phoneLine}`;
}

// "2026-12-18" -> "18.12.2026"
function germanDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  return d && m && y ? `${d}.${m}.${y}` : isoDate;
}

// "19:30:00" -> "19:30"
function shortTime(time: string): string {
  return time.slice(0, 5);
}

export function reservationTemplates(r: {
  customerName: string;
  reservationDate: string;
  reservationTime: string;
  partySize: number;
  notes: string | null;
}): MessageTemplate[] {
  const date = germanDate(r.reservationDate);
  const time = shortTime(r.reservationTime);
  const hello = `Hallo ${r.customerName},\n\n`;

  const templates: MessageTemplate[] = [
    {
      label: 'Fully booked',
      subject: `Ihre Reservierung am ${date} – ${RESTAURANT_NAME}`,
      text:
        hello +
        `vielen Dank für Ihre Reservierungsanfrage bei ${RESTAURANT_NAME}. ` +
        `Leider sind wir am ${date} um ${time} Uhr bereits ausgebucht.\n\n` +
        `Wäre für Sie auch ___ Uhr möglich? Bitte geben Sie uns kurz Bescheid, dann reservieren wir den Tisch für Sie.` +
        signature(),
    },
    {
      label: 'Confirmed',
      subject: `Reservierung bestätigt – ${RESTAURANT_NAME}`,
      text:
        hello +
        `vielen Dank für Ihre Reservierung. Ihr Tisch für ${r.partySize} Personen am ${date} um ${time} Uhr ist bestätigt. ` +
        `Wir freuen uns auf Ihren Besuch!` +
        signature(),
    },
  ];

  if (r.notes) {
    templates.push({
      label: 'About the note',
      subject: `Ihre Reservierung am ${date} – ${RESTAURANT_NAME}`,
      text:
        hello +
        `zu Ihrer Reservierung am ${date} um ${time} Uhr: Ihren Wunsch „${r.notes}“ können wir leider nicht erfüllen.\n\n` +
        `Wir könnten Ihnen stattdessen ___ anbieten. Wäre das für Sie in Ordnung?` +
        signature(),
    });
  }

  templates.push({
    label: 'Other',
    subject: `Ihre Reservierung am ${date} – ${RESTAURANT_NAME}`,
    text: hello + signature().trimStart(),
  });

  return templates;
}

export function pickupOrderTemplates(o: {
  customerName: string;
  pickupTimeText: string | null; // already formatted, e.g. "18:30"
  notes: string | null;
}): MessageTemplate[] {
  const hello = `Hallo ${o.customerName},\n\n`;
  const pickup = o.pickupTimeText ? ` (Abholung ${o.pickupTimeText} Uhr)` : '';
  const subject = `Ihre Bestellung bei ${RESTAURANT_NAME}`;

  const templates: MessageTemplate[] = [];

  if (o.notes) {
    templates.push({
      label: 'Note not possible',
      subject,
      text:
        hello +
        `vielen Dank für Ihre Bestellung${pickup}. Ihren Wunsch „${o.notes}“ können wir leider nicht umsetzen.\n\n` +
        `Wir könnten stattdessen ___. Wäre das für Sie in Ordnung? Bitte geben Sie uns kurz Bescheid.` +
        signature(),
    });
  }

  templates.push(
    {
      label: 'Later pickup',
      subject,
      text:
        hello +
        `vielen Dank für Ihre Bestellung${pickup}. Leider ist Ihre Bestellung erst um ___ Uhr fertig. ` +
        `Passt Ihnen das?` +
        signature(),
    },
    {
      label: 'Ready',
      subject,
      text: hello + `Ihre Bestellung ist fertig und kann abgeholt werden.` + signature(),
    },
    {
      label: 'Other',
      subject,
      text: hello + signature().trimStart(),
    }
  );

  return templates;
}
