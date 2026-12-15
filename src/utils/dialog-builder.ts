/** One entry of an icon grid dialog. */
export interface DialogGridItem {
  id: string | number;
  text: string;
  itemId: string | number;
  count?: number;
}

/** One entry of a two-column button dialog. */
export interface DialogListEntry {
  id: string | number;
  text: string;
}

/** Options of a standard confirmation page. */
export interface ConfirmationDialogOptions {
  title?: string;
  message: string;
  dialogName: string;
  confirmId?: string;
  confirmText?: string;
  cancelId?: string;
  cancelText?: string;
}

export class DialogBuilder {
  #str = "";

  /**
   * Sets the default color of the dialog
   * @param {string} color
   * @returns {DialogBuilder}
   */

  public defaultColor(color?: string): DialogBuilder {
    this.#str += `set_default_color|${color || "`o"}\n`;
    return this;
  }

  /**
   * Sets the scalable text
   * @param {string} scale
   * @returns {DialogBuilder}
   */

  public textScaling(text?: string): DialogBuilder {
    this.#str += `text_scaling_string|${text || ""}\n`;
    return this;
  }

  /**
   * Adds a spacer for the dialog
   * @param {string} type Spacer type, 'big' or 'small'
   * @returns {DialogBuilder}
   */

  public addSpacer(type: string): DialogBuilder {
    switch (type.toUpperCase()) {
      case "BIG":
        this.#str += "add_spacer|big|\n";
        break;

      case "SMALL":
        this.#str += "add_spacer|small|\n";
        break;
    }

    return this;
  }

  /**
   * Adds a label
   * @param {string} text Title of the label
   * @param {string} size Type of the label. "small" or "big". default is small
   * @returns {DialogBuilder}
   */

  public addLabel(text: string, size?: string): DialogBuilder {
    this.#str += `add_label|${size ?? "small"}|${text}|\n`;
    return this;
  }

  /**
   * Adds a label with an icon
   * @param {string} text Title of the label
   * @param {string | number} titleid The icon to add to the label
   * @param {string} type The type of the label, 'big' or 'small'
   * @returns {DialogBuilder}
   */

  public addLabelWithIcon(text: string, titleid: string | number, type: string): DialogBuilder {
    switch (type.toUpperCase()) {
      case "BIG":
        this.#str += `add_label_with_icon|big|${text}|left|${titleid}|\n`;
        break;

      case "SMALL":
        this.#str += `add_label_with_icon|small|${text}|left|${titleid}|\n`;
        break;
    }

    return this;
  }

  public embed<K, V>(key: K, val: V): this {
    this.#str += `embed_data|${key}|${val}\n`;
    return this;
  }

  /**
   * Adds a button
   * @param {string} name The name of the button
   * @param {string} text The text in the button
   * @returns {DialogBuilder}
   */

  public addButton(name: string, text: string): DialogBuilder {
    this.#str += `add_button|${name}|${text}|noflags|0|0|\n`;
    return this;
  }

  /**
   * Adds a button
   * @param {string} name The name of the button
   * @param {string} title The text in the button
   * @param {string} image The rttex image of the button
   * @param {string} description The description of item being purchased
   * @param {object} imagepos The position of the image
   * @param {string | number} cost The cost of the item
   * @returns {DialogBuilder}
   */

  public addStoreButton(
    name: string,
    title: string,
    description: string,
    image: string = "",
    imagepos: { x: number; y: number } = { x: 0, y: 0 },
    cost: string | number = "",
  ): DialogBuilder {
    this.#str += `add_button|${name}|${title}|${image}|${description}|${imagepos.x}|${imagepos.y}|${cost}|\n`;

    return this;
  }

  /**
   * Adds a button with icon.
   * @param {string | number} name The name of the button
   * @param {string | number} itemID The button icon using itemID
   * @param {string} text The text in the button
   * @returns {DialogBuilder}
   */

  public addButtonWithIcon(name: string | number, itemID: string | number, text: string, frame = "left", count = 0): DialogBuilder {
    this.#str += `add_button_with_icon|${name}|${text}|${frame}|${itemID}|${count ? count : ""}\n`;
    return this;
  }

  /**
   * Adds a custom butto with rttex icon on it.
   * @param name The name of the button
   * @param imageLocation The rttex location
   * @param image_size The image size
   * @param btnWidth The button width
   * @returns {DialogBuilder}
   */

  public addCustomButton(name: string | number, imageLocation: string, image_size = { width: 400, height: 260 }, btnWidth = 0.24): DialogBuilder {
    this.#str += `add_custom_button|${name}|image:${imageLocation};image_size:${image_size.width},${image_size.height};width:${btnWidth};|\n`;
    return this;
  }

  /**
   * Adds a custom break.
   * @returns {DialogBuilder}
   */
  public addCustomBreak(): DialogBuilder {
    this.#str += "add_custom_break|\n";
    return this;
  }

  /**
   * Adds a checkbox
   * @param {string} name The name of the checkbox
   * @param {string} string The text in the checkbox
   * @param {string} type The type of the checkbox 'selected' or 'not_selected'
   * @returns {DialogBuilder}
   */

  public addCheckbox(name: string, string: string, type: string): DialogBuilder {
    switch (type.toUpperCase()) {
      case "SELECTED":
        this.#str += `add_checkbox|${name}|${string}|1|\n`;
        break;

      case "NOT_SELECTED":
        this.#str += `add_checkbox|${name}|${string}|0|\n`;
        break;
    }

    return this;
  }

  /**
   * Adds a text box
   * @param {string} str The str to add
   * @returns {DialogBuilder}
   */

  public addTextBox(str: string): DialogBuilder {
    this.#str += `add_textbox|${str}|left|\n`;
    return this;
  }

  /**
   * Adds a small text
   * @param {string} str The text to add
   * @returns {DialogBuilder}
   */

  public addSmallText(str: string): DialogBuilder {
    this.#str += `add_smalltext|${str}|left|\n`;
    return this;
  }

  /**
   * Adds an input box
   * @param {string} name The id of the input box
   * @param {string} text The text beside it
   * @param {string | number} cont Default content?
   * @param {string | number} size The max size of the box
   * @returns {DialogBuilder}
   */

  public addInputBox(name = "", text = "", cont: string | number = "", size: string | number = 0): DialogBuilder {
    this.#str += `add_text_input|${name}|${text}|${cont}|${size}|\n`;
    return this;
  }

  /**
   * Adds quick exit button
   * @returns {DialogBuilder}
   */

  public addQuickExit(): DialogBuilder {
    this.#str += "add_quick_exit|\n";
    return this;
  }

  /**
   * Adds buttons at the end of the dialog
   * @param {string} name The id of the dialog
   * @param {string} nvm The value of the button when you want it closed/cancelled.
   * @param {string} accept The value of the button when you want it to add a value to the 'dialog_return' packet
   * @returns {DialogBuilder}
   */

  public endDialog(name: string, nvm: string, accept: string): DialogBuilder {
    this.#str += `end_dialog|${name || ""}|${nvm || ""}|${accept || ""}|\n`;
    return this;
  }

  /**
   * Adds an achievement display.
   * @param {string} title The title of the achievement.
   * @param {string} description The description of the achievement.
   * @param {string | number} itemID The item ID to use as an achievement icon.
   * @returns {DialogBuilder}
   */
  public addAchieve(title: string, description: string, itemID: string | number): DialogBuilder {
    this.#str += `add_achieve|${title}|${description}|${itemID}|\n`;
    return this;
  }

  /**
   * Adds an image button, often used for banners.
   * @param {string} imagePath The path to the image resource.
   * @returns {DialogBuilder}
   */
  public addImageButton(imagePath: string): DialogBuilder {
    this.#str += `add_image_button|banner|${imagePath}|noflags|\n`;
    return this;
  }

  /**
   * Adds an item picker.
   * @param {string} message The instructional message for the item picker.
   * @param {string} title The title displayed above the item picker.
   * @param {string} pickerText Item Picker text.
   * @returns {DialogBuilder}
   */
  public addItemPicker(message: string, title: string, pickerText: string): DialogBuilder {
    this.#str += `add_item_picker|${message}|${title}|${pickerText}|\n`;
    return this;
  }

  /**
   * Adds a player picker.
   * @param {string} name The internal name (ID) for this player picker.
   * @param {string} pickerText The text on the button that opens the player picker.
   * @returns {DialogBuilder}
   */
  public addPlayerPicker(name: string, pickerText: string): DialogBuilder {
    this.#str += `add_player_picker|${name}|${pickerText}|\n`;
    return this;
  }

  /**
   * Adds a button that opens a URL.
   * @param {string} buttonText The visible text on the button.
   * @param {string} url The URL to open.
   * @param {string} tooltipText Text that appears on hover or as a subtitle.
   * @returns {DialogBuilder}
   */
  public addURLButton(buttonText: string, url: string, tooltipText: string): DialogBuilder {
    this.#str += `add_url_button|${buttonText}|${url}|${tooltipText}|\n`;
    return this;
  }

  /**
   * Adds a button that redirects to another world.
   * @param {string} buttonText The visible text on the button.
   * @param {string} targetWorldName The name of the world to redirect to.
   * @param {string} buttonName The internal name (ID) of the button (can be empty).
   * @returns {DialogBuilder}
   */
  public addWorldLinkButton(buttonText: string, targetWorldName: string, buttonName: string = ""): DialogBuilder {
    this.#str += `add_url_button|${buttonName}|${buttonText}|NOFLAGS|OPENWORLD|${targetWorldName}|\n`;
    return this;
  }

  /**
   * Adds player information display.
   * Format: add_player_info|PlayerName|Level|CurrentExp|RequiredExp|
   * @param {string} playerName The name of the player.
   * @param {string | number} level The player's level.
   * @param {string | number} currentExp The player's current experience.
   * @param {string | number} requiredExp The experience required for the player's next level.
   * @returns {DialogBuilder}
   */
  public addPlayerInfo(playerName: string, level: string | number, currentExp: string | number, requiredExp: string | number): DialogBuilder {
    this.#str += `add_player_info|${playerName}|${level}|${currentExp}|${requiredExp}|\n`;
    return this;
  }

  /**
   * Adds one page of an icon button grid, breaking rows every `columns` items.
   * Navigation buttons are appended when the entries span more than one page.
   */
  public addItemGridPage(
    items: DialogGridItem[],
    options: {
      columns?: number;
      page?: number;
      pageSize?: number;
      prevId?: string;
      nextId?: string;
      emptyText?: string;
    } = {},
  ): DialogBuilder {
    const columns = Math.max(1, options.columns ?? 4);
    const pageSize = options.pageSize ?? columns * 4;
    const page = Math.max(0, options.page ?? 0);
    const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
    const visible = items.slice(page * pageSize, (page + 1) * pageSize);

    if (visible.length === 0 && options.emptyText) {
      this.addTextBox(options.emptyText);
    }

    visible.forEach((item, index) => {
      this.addButtonWithIcon(item.id, item.itemId, item.text, "left", item.count ?? 0);
      if ((index + 1) % columns === 0 || index === visible.length - 1) this.addCustomBreak();
    });

    if (pageCount > 1) {
      this.addSpacer("small");
      if (page > 0) this.addButton(`${options.prevId ?? "prev"}_${page - 1}`, "`5< Prev``");
      if (page + 1 < pageCount) this.addButton(`${options.nextId ?? "next"}_${page + 1}`, "`5Next >``");
    }

    return this;
  }

  /**
   * Adds buttons in a two-column layout. Buttons are emitted in pairs with a
   * custom break after each row so the client renders two per line.
   */
  public addTwoColumnList(entries: DialogListEntry[]): DialogBuilder {
    for (let index = 0; index < entries.length; index += 2) {
      const left = entries[index];
      const right = entries[index + 1];
      if (left) this.addButton(String(left.id), left.text);
      if (right) this.addButton(String(right.id), right.text);
      this.addCustomBreak();
    }
    return this;
  }

  /**
   * Appends a confirmation page with a message and confirm/cancel buttons.
   * The caller only needs to add the title icon or extra rows before calling it.
   */
  public addConfirmation(options: ConfirmationDialogOptions): DialogBuilder {
    const confirmId = options.confirmId ?? "confirm";
    const cancelId = options.cancelId ?? "cancel";
    const confirmText = options.confirmText ?? "Yes";
    const cancelText = options.cancelText ?? "No";

    if (options.title) this.addLabel(options.title, "big");
    this.addSpacer("small").addTextBox(options.message).addSpacer("small").addButton(confirmId, confirmText).addButton(cancelId, cancelText).endDialog(options.dialogName, cancelId, confirmId);
    return this;
  }

  /**
   * Starts a wrench menu page. The client uses `add_popup_name` to label the
   * dialog page in its multi-page wrench window.
   */
  public addWrenchPage(pageId: string): DialogBuilder {
    this.#str += `add_popup_name|${pageId}|\n`;
    return this;
  }

  /**
   * Adds raw dialog, useful if the function for that specific dialog would not be here
   * @param {string} str The dialog to add
   * @return {DialogBuilder}
   */

  public raw(str: string): DialogBuilder {
    this.#str += `${str}`;
    return this;
  }

  /**
   * Returns the created string
   * @returns {string}
   */

  public str(): string {
    return this.#str;
  }

  /**
   * Removes the value of the str to return
   * @return {DialogBuilder}
   */

  public reconstruct(): DialogBuilder {
    this.#str = "";
    return this;
  }
}
