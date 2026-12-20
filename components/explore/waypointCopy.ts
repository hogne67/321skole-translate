import { ArrowDownFromLine, ArrowUpFromLine, Bus, Info, TriangleAlert } from "lucide-react";
import type { GuideWaypoint, WaypointKind } from "@/lib/explore/guide";

export const waypointIcons = {
  crossing: TriangleAlert, underpass: ArrowDownFromLine, overpass: ArrowUpFromLine, bus: Bus, info: Info,
} satisfies Record<WaypointKind, typeof Info>;

const nb = {
  waypoints: "Veipunkter", add: "Nytt veipunkt", choose: "Velg veipunkt", kind: "Type",
  kinds: { crossing: "Veikryssing", underpass: "Undergang", overpass: "Overgang", bus: "Busstopp", info: "Informasjon" },
  note: "Beskjed i guiden", hint: "Skriv en kort beskjed (valgfritt)",
  back: "Til postene", remove: "Fjern veipunkt", confirm: "Vil du fjerne dette veipunktet og beskjeden?",
  pick: "Velg type og klikk i kartet der beskjeden skal vises. Veipunkter endrer ikke gangruten.",
  edit: "Dra nåla for å flytte den. Beskjeden deles med turen og vises på alle språk slik du skriver den.",
  offRoute: "Gangruten går utenfor sonen. Flytt nåla eller øk radiusen.",
  close: "Lukk beskjed", limit: "Du har nådd grensen på 40 veipunkter.",
  radius: "Radius", smaller: "Minsk radius", larger: "Øk radius",
  small: "Ved liten radius kan GPS-en gå glipp av sonen.",
};
const en: typeof nb = {
  waypoints: "Waypoints", add: "New waypoint", choose: "Choose waypoint", kind: "Type",
  kinds: { crossing: "Road crossing", underpass: "Underpass", overpass: "Overpass", bus: "Bus stop", info: "Information" },
  note: "Message in the guide", hint: "Write a short message (optional)",
  back: "Back to stops", remove: "Remove waypoint", confirm: "Remove this waypoint and its message?",
  pick: "Choose a type and click the map where the message should appear. Waypoints do not change the walking route.",
  edit: "Drag the pin to move it. The message is shared with the tour and shown as written in all languages.",
  offRoute: "The walking route misses this zone. Move the pin or increase its radius.",
  close: "Close message", limit: "You have reached the limit of 40 waypoints.",
  radius: "Radius", smaller: "Decrease radius", larger: "Increase radius",
  small: "GPS may not be accurate enough to detect a small zone.",
};
const pt: typeof nb = {
  waypoints: "Avisos no mapa", add: "Novo aviso", choose: "Escolher aviso", kind: "Tipo",
  kinds: { crossing: "Travessia", underpass: "Passagem subterrânea", overpass: "Passarela", bus: "Parada de ônibus", info: "Informação" },
  note: "Mensagem no guia", hint: "Escreva uma mensagem curta (opcional)",
  back: "Voltar aos pontos", remove: "Remover aviso", confirm: "Remover este aviso e a mensagem?",
  pick: "Escolha o tipo e clique onde a mensagem deve aparecer no mapa. Os avisos não alteram a rota a pé.",
  edit: "Arraste o marcador para movê-lo. A mensagem é compartilhada com o roteiro e aparece como foi escrita em todos os idiomas.",
  offRoute: "A rota a pé não passa por esta zona. Mova o marcador ou aumente o raio.",
  close: "Fechar mensagem", limit: "Você atingiu o limite de 40 avisos.",
  radius: "Raio", smaller: "Diminuir raio", larger: "Aumentar raio",
  small: "O GPS pode não ter precisão suficiente para detectar uma zona pequena.",
};

export function waypointCopy(locale: string) {
  return locale === "nb" ? nb : locale.startsWith("pt") ? pt : en;
}

export function waypointLabel(item: GuideWaypoint, ui: typeof nb) {
  return [ui.kinds[item.kind], item.note.trim()].filter(Boolean).join(" · ");
}
