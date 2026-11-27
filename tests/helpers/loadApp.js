// Loads one version of the page into jsdom so the same UI tests can run on
// v0 (A3 baseline), v1 (feature added, not refactored) and final (refactored).
// Pick the version with the APP_VERSION env variable (default: final).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIRS = { v0: 'versions/v0-a3-baseline', v1: 'versions/v1-feature' };

export const VERSION = process.env.APP_VERSION || 'final';

export async function loadApp(version = VERSION) {
  if (version === 'final') {
    const html = readFileSync(path.join(root, 'index.html'), 'utf8');
    const dom = new JSDOM(html); // module script is not executed by jsdom, we mount by hand
    const { mountApp } = await import('../../src/ui/app.js');
    const { ROOMS, NOW } = await import('../../src/data/rooms.js');
    mountApp(dom.window.document, { rooms: ROOMS, now: NOW });
    return wrap(dom);
  }
  const dir = path.join(root, DIRS[version]);
  const js = readFileSync(path.join(dir, 'main.js'), 'utf8');
  const html = readFileSync(path.join(dir, 'index.html'), 'utf8')
    .replace('<script src="main.js"></script>', () => `<script>${js}</script>`);
  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  return wrap(dom);
}

function wrap(dom) {
  const win = dom.window;
  const doc = win.document;
  const $ = (sel) => doc.querySelector(sel);
  const fire = (el, type) => el.dispatchEvent(new win.Event(type, { bubbles: true, cancelable: true }));

  const ui = {
    doc,
    hasRoomList: () => !!$('#room-list'),
    check(start, second) {
      $('#start').value = start;
      const durEl = $('#duration');
      if (durEl) {
        // final version: second arg is duration in minutes
        durEl.value = String(second);
      } else {
        // v0/v1 have an end-time field
        $('#end').value = second;
      }
      fire($('#check-form'), 'submit');
      return ui.result();
    },
    result() {
      const box = $('#result');
      if (!box || box.hidden) return { status: 'hidden', text: '' };
      return { status: box.dataset.status, text: box.textContent };
    },
    selectRoom(id) {
      const radio = $(`input[name="room"][value="${id}"]`);
      if (!radio) {
        // v0 has one implicit room (B-204) and no room list
        if (!ui.hasRoomList() && id === 'B-204') return;
        throw new Error(`room ${id} is not in the list`);
      }
      radio.click();
    },
    blockRoomForTest() {
      // v0: blocked toggle on the only room; v1/final: catalog has a really blocked room B202
      const toggle = $('#blocked-toggle');
      if (toggle) { toggle.click(); return 'B-204'; }
      ui.selectRoom('B202');
      return 'B202';
    },
    setAttendees(value) {
      const input = $('#attendees');
      if (!input) throw new Error('no attendees filter on this version');
      input.value = String(value);
      fire(input, 'input');
    },
    toggleEquipment(id) {
      const box = $(`input[name="equipment"][value="${id}"]`);
      if (!box) throw new Error('no equipment filter on this version');
      box.click();
    },
    listedRooms: () => [...doc.querySelectorAll('input[name="room"]')].map((r) => r.value),
    bookings: () => [...doc.querySelectorAll('#bookings li')].map((li) => li.textContent.trim()),
    text: (sel) => ($(sel) ? $(sel).textContent.trim() : null),
    visible: (sel) => !!$(sel) && !$(sel).hidden,
  };
  return ui;
}

