import { registerDialog } from "../network/dialog-handler";
import type { TextParser } from "../../utils/text-parser";
import type { Player } from "../player";
import { ADVENTURE_DOCS_PAGES, type AdventureDocsItem } from "./adventure-docs-data";

const DOCS_FIRST_PAGE = 0;
const DOCS_RESET_BACK_PAGES = new Set([10, 11]);

function renderDocsItem(item: AdventureDocsItem): string {
  if (item.kind === "button") {
    return `add_button|btn${item.page}|${item.label}|noflags|0|0|\n`;
  }
  if (item.kind === "spacer") {
    return "add_spacer|small|\n";
  }
  if (item.icon === 0) {
    return `add_textbox|${item.text}|left|\n`;
  }
  return `add_label_with_icon|big|${item.text}|left|${item.icon}|\n`;
}

function backPageFor(previousPage: number): number {
  return previousPage < 0 || DOCS_RESET_BACK_PAGES.has(previousPage) ? 0 : previousPage;
}

/** Renders an Adventure Docs page and sends it to the player. */
export function sendAdventureDocs(player: Player, page: number, previousPage: number): void {
  const docs = ADVENTURE_DOCS_PAGES[page];
  if (!docs || docs.icon === 0) return;

  let body = "";
  for (const item of docs.items) body += renderDocsItem(item);

  if (page !== DOCS_FIRST_PAGE) {
    const backPage = backPageFor(previousPage);
    body += "add_spacer|small|\n";
    body += `add_button|btn${backPage}|Back|noflags|0|0|\n`;
  }

  const dialog =
    "set_default_color|`o\nadd_label_with_icon|big|`w" +
    docs.title +
    "``|left|" +
    docs.icon +
    "|\nembed_data|pagenum|" +
    page +
    "\n" +
    body +
    "end_dialog|advdocs|Exit||\n";

  player.variants.sendOnDialogRequest(dialog);
}

/** Handles `advdocs` dialog returns triggered by the Back and topic buttons. */
function handleAdventureDocs(player: Player, action: TextParser): void {
  const clicked = action.get("buttonClicked");
  const previousPage = action.getInt("pagenum", 0, 0);

  if (clicked.length > 3 && clicked.slice(0, 3) === "btn") {
    const page = Number.parseInt(clicked.slice(3), 10);
    if (!Number.isNaN(page)) sendAdventureDocs(player, page, previousPage);
  }
}

registerDialog("advdocs", handleAdventureDocs);
