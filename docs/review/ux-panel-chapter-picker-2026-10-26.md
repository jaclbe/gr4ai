# UX panel review: chapter picker (26 Oct 2026)

**Panel:** Review on the guide's chapter picker (header button, laptop dropdown, phone bottom sheet) for children aged 7 to 12 and the grown-up beside them. Seats: usability, clarity, visual design, mobile-first, accessibility and system. Each seat judged the same evidence pack on its own (12 screenshots at 375x812 with touch and 1280x800, in EN, DE and EL; measurements; `chapnav.css` and `chapnav.js`). The panel definition doc lives in the HelloAI repo and was not available here, so the seats ran from the skill's description, with GR4AI's own style rules in place of HelloAI's.

## Verdicts

| Seat | Verdict |
|---|---|
| Usability | SHIP WITH FIXES |
| Clarity | SHIP WITH FIXES |
| Visual design | SHIP WITH FIXES |
| Mobile-first | SHIP WITH FIXES |
| Accessibility and system | SHIP WITH FIXES |

**Chair: SHIP WITH FIXES.** The idea and the look hold up (one tap to any chapter, current chapter always shown, house style). The phone sheet had two real faults that a child would hit, and the laptop dropdown did not fit its screen.

## Top three changes (impact per effort)

1. **Phone sheet keeps its controls and the page header.** Seen by four seats. Opening on a late chapter scrolled the sheet's title, close button and progress off the top and still cut the current chapter (m375_de_ch15_open). The scroll lock (`overflow: hidden` on `body`) also pushed the sticky site header off screen. Fix: sticky top block (handle, title, close, progress), current chapter centred by computed scroll, lock on `html` only, real dialog behaviour on phones (focus stays inside, page behind is inert), swipe down on the top block to close, 44 to 48 px targets.
2. **Laptop dropdown fits 1280x800 without scrolling and reads cleanly.** Shared row heights left holes and pushed Extras below the fold. Fix: two independent columns (1 to 8, 9 to 15), Extras in one row of three, "You are here" under the title instead of squeezing it, a fixed-width header button so the header no longer shifts while scrolling, a high-contrast ink focus ring shown only for keyboard use.
3. **Orientation is consistent.** Badges take the colour of the chapter's own number badge on the page (chapter 7 is teal on the page, it was gold in the picker). On phones the button reads "📚 Chapter 7" instead of "07 Chapters". The current chapter shows its tick so the count and the ticks agree. A new "Up next" row at the top of the list takes a child to the following chapter in one tap; three seats asked for a next step.

## Also adopted
- Focus moves to the chapter heading after picking a chapter (screen readers land in the chapter).
- Laptop Tab order: Shift+Tab from the first control returns to the button; Tab past the last item closes the list and continues in the header.
- Panel title is a real heading and names the list; item names no longer read emoji names or duplicate text; "visited" is a hidden suffix.
- Hover effects only on devices that hover (no stuck states after a tap).
- Landscape phones get the sheet too.
- Type scale reduced to four sizes; one-off greys replaced with two values.

## Decisions for Jan
- **Short menu titles.** Some page titles are long for a menu (EN chapter 1, DE chapter 15) and "Show Us Your AI!" does not say "gallery". Short menu labels per language would fix it but need copy in six languages. Not done.
- **A "Next chapter" button at the end of every chapter.** The panel now has "Up next"; a button in the page itself would help kids who never open the menu. Not done.
- **Sticker trail instead of the progress bar** (15 small badges that fill in), and **"Keep going"** on a return visit. Ideas, not done.

## Checked and dropped
- "The language globe shows EN on the DE and EL pages": caused by how the screenshots were set up (a stored language choice), not by the site.
- "Move the list into the header after the button": the header uses `backdrop-filter`, which would make the fixed list position relative to the header. Keyboard order is handled in the script instead.

## Not tested
Real iOS and Android devices, screen readers (only the markup was checked), tablet widths 768 to 1024 beyond the layout check, the no-JavaScript fallback.
