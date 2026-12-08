import {
  loadMissionaries,
  saveMissionaries,
  getReturnDate,
  shortName,
  formatDate,
  getNextMilestone,
  daysUntil,
  fullName,
  getProgress,
  getTimeline,
} from './missionaries.js';
import { missions, mtcs, findRegion } from './missions.js';
import { makeShareLink, readShareLink, clearShareLink } from './share.js';
import { resizePhoto } from './photo.js';
import { getPackingList, isAllPacked } from './packing.js';
import { confetti } from './confetti.js';
import { findMissionPlace, mapEmbedUrl, googleMapsUrl } from './map.js';

const app = document.querySelector('#app');
const modal = document.querySelector('#missionary-modal');
let missionaries = loadMissionaries();

function showHome() {
  const cards = missionaries.map((m) => `
      <article class="card${m.photo ? ' has-photo' : ''}" data-id="${m.id}" tabindex="0"
        title="Home ${formatDate(getReturnDate(m))}"
        ${m.photo ? `style="background-image: url('${m.photo}')"` : ''}>
        <p class="card-mission">${escapeHtml(m.mission)}</p>
        <h2 class="card-name">${escapeHtml(shortName(m))}</h2>
        <div class="countdown" data-id="${m.id}">${countdownHtml(m)}</div>
      </article>`).join('');

  app.innerHTML = `
    ${missionaries.length === 0 ? `
      <div class="intro">
        <h2>Who are you supporting?</h2>
        <p>Add a missionary to start their countdown.</p>
      </div>` : ''}
    <div class="card-grid">
      ${cards}
      <button class="card add-card" id="add-button">
        <span class="plus">+</span>
        <span>${missionaries.length === 0 ? 'Add a missionary' : 'Add another missionary'}</span>
      </button>
    </div>`;

  document.querySelector('#add-button').addEventListener('click', () => showAddForm());

  document.querySelectorAll('article.card').forEach((card) => {
    card.addEventListener('click', () => openModal(card.dataset.id));
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') openModal(card.dataset.id);
    });
  });
}

function openModal(id) {
  const missionary = missionaries.find((m) => m.id === id);
  if (!missionary) return;

  const progress = getProgress(missionary);
  const next = getNextMilestone(missionary);
  // Packing list only matters before they report to the MTC
  const stillHome = next?.label === 'the MTC';
  const steps = getTimeline(missionary).map((step) => `
      <li class="step ${step.state}${step.small ? ' small' : ''}">
        <span class="dot"></span>
        <div>
          <h4>${step.title}</h4>
          <p>${escapeHtml(step.detail)}</p>
        </div>
      </li>`).join('');

  modal.innerHTML = `
    <button class="close-button" id="close-modal" aria-label="Close">&times;</button>
    <p class="modal-mission">${escapeHtml(missionary.mission)}</p>
    <h2 class="modal-name">${escapeHtml(fullName(missionary))}</h2>
    <button class="edit-button" id="edit-button">Edit</button>
    ${stillHome
      ? `<button class="edit-button extra-button" id="packing-button">Packing list${packingSummary(missionary)}</button>`
      : '<button class="edit-button extra-button" id="map-button">Mission map</button>'}

    <div class="progress">
      <div class="progress-bar"><div class="progress-fill" style="width: ${progress}%"></div></div>
      <p>${progress}% complete${next ? ` · ${daysUntil(next.date)} days until ${next.label}` : ''}</p>
    </div>

    <h3 class="modal-section">Timeline</h3>
    <ol class="timeline">${steps}</ol>

    <h3 class="modal-section">Mission details</h3>
    <dl class="details">${detailsHtml(missionary)}</dl>

    <h3 class="modal-section">Share</h3>
    <p class="share-hint">Send this link to family and friends so they can follow along too.</p>
    <div class="share-row">
      <input class="share-input" id="share-input" value="${makeShareLink(missionary)}" readonly />
      <button class="save-button" id="copy-link">Copy link</button>
    </div>`;

  document.querySelector('#close-modal').addEventListener('click', () => modal.close());
  document.querySelector('#copy-link').addEventListener('click', copyShareLink);
  document.querySelector('#edit-button').addEventListener('click', () => {
    modal.close();
    showAddForm(missionary);
  });
  document.querySelector('#packing-button')?.addEventListener('click', () => showPackingList(missionary));
  document.querySelector('#map-button')?.addEventListener('click', () => showMissionMap(missionary));
  if (!modal.open) modal.showModal();
}

// Swaps the modal over to a map of where they're serving
async function showMissionMap(missionary) {
  modal.innerHTML = `
    <button class="close-button" id="close-modal" aria-label="Close">&times;</button>
    <button class="edit-button" id="map-back">&larr; Back</button>
    <p class="modal-mission">${escapeHtml(fullName(missionary))}</p>
    <h2 class="modal-name">${escapeHtml(missionary.mission)}</h2>
    <div class="map-box" id="map-box"><p>Finding the mission on the map…</p></div>`;

  document.querySelector('#close-modal').addEventListener('click', () => modal.close());
  document.querySelector('#map-back').addEventListener('click', () => openModal(missionary.id));

  // Look it up once and save it (looked up again if the mission name changes)
  if (missionary.mapPlace?.mission !== missionary.mission) {
    try {
      const place = await findMissionPlace(missionary.mission);
      missionary.mapPlace = place ? { ...place, mission: missionary.mission } : null;
      if (place) saveMissionaries(missionaries);
    } catch {
      missionary.mapPlace = null;
    }
  }

  const mapBox = document.querySelector('#map-box');
  if (!mapBox) return; // they closed or left the map while it was loading

  const place = missionary.mapPlace;
  if (!place) {
    mapBox.innerHTML = "<p>Couldn't find this mission on the map. Check your internet, or the mission name under Edit.</p>";
    return;
  }

  mapBox.outerHTML = `
    <iframe class="map-frame" src="${mapEmbedUrl(place)}" title="Map of the ${escapeHtml(missionary.mission)}" loading="lazy"></iframe>
    <p class="map-note">
      Shows the area the mission is named after, not its exact borders.
      <a href="${googleMapsUrl(place)}" target="_blank" rel="noopener">Open in Google Maps</a>
    </p>`;
}

function packingSummary(missionary) {
  if (!missionary.packing) return '';
  const packed = missionary.packing.filter((item) => item.packed).length;
  return ` · ${packed}/${missionary.packing.length}`;
}

// Swaps the modal over to the packing list, with a back button to the timeline
function showPackingList(missionary) {
  const list = getPackingList(missionary);
  const packed = list.filter((item) => item.packed).length;
  const percent = list.length ? Math.round((packed / list.length) * 100) : 0;

  modal.innerHTML = `
    <button class="close-button" id="close-modal" aria-label="Close">&times;</button>
    <button class="edit-button" id="packing-back">&larr; Back</button>
    <h2 class="modal-name">Packing list</h2>

    <div class="progress">
      <div class="progress-bar"><div class="progress-fill" style="width: ${percent}%"></div></div>
      <p>${isAllPacked(list) ? 'All packed! 🎉' : `${packed} of ${list.length} packed`}</p>
    </div>

    <ul class="packing-list">
      ${list.map((item) => `
        <li class="${item.packed ? 'packed' : ''}">
          <label>
            <input type="checkbox" data-id="${item.id}" ${item.packed ? 'checked' : ''} />
            <span>${escapeHtml(item.text)}</span>
          </label>
          <button class="remove-item" data-id="${item.id}" aria-label="Remove ${escapeHtml(item.text)}">&times;</button>
        </li>`).join('')}
    </ul>

    <form class="share-row" id="add-item-form">
      <input class="share-input" name="item" placeholder="Add something else" required />
      <button class="save-button">Add</button>
    </form>`;

  // Save, then redraw the list
  function update() {
    saveMissionaries(missionaries);
    showPackingList(missionary);
  }

  modal.querySelectorAll('.packing-list input').forEach((box) => {
    box.addEventListener('change', () => {
      const wasAllPacked = isAllPacked(list);
      list.find((item) => item.id === box.dataset.id).packed = box.checked;
      update();
      if (!wasAllPacked && isAllPacked(list)) confetti();
    });
  });

  modal.querySelectorAll('.remove-item').forEach((button) => {
    button.addEventListener('click', () => {
      missionary.packing = list.filter((item) => item.id !== button.dataset.id);
      update();
    });
  });

  document.querySelector('#add-item-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const text = event.target.elements.item.value.trim();
    if (!text) return;
    list.push({ id: crypto.randomUUID(), text, packed: false });
    update();
    document.querySelector('#add-item-form input').focus();
  });

  document.querySelector('#close-modal').addEventListener('click', () => modal.close());
  document.querySelector('#packing-back').addEventListener('click', () => openModal(missionary.id));
}

async function copyShareLink() {
  const input = document.querySelector('#share-input');
  const button = document.querySelector('#copy-link');
  try {
    await navigator.clipboard.writeText(input.value);
    button.textContent = 'Copied!';
  } catch {
    // Some browsers block copying, so select it for them to copy by hand
    input.select();
    button.textContent = 'Press Ctrl/Cmd + C';
  }
  setTimeout(() => (button.textContent = 'Copy link'), 2000);
}

// Someone opened a share link: show who it is and let them follow
function showFollowPrompt(missionary) {
  const alreadyFollowing = missionaries.some((m) => m.id === missionary.id);
  const next = getNextMilestone(missionary);

  modal.innerHTML = `
    <button class="close-button" id="close-modal" aria-label="Close">&times;</button>
    <p class="modal-mission">${escapeHtml(missionary.mission)}</p>
    <h2 class="modal-name">${escapeHtml(fullName(missionary))}</h2>
    <p class="follow-countdown">
      ${next ? `${daysUntil(next.date)} days until ${next.label}` : 'Home from their mission'}
    </p>
    ${alreadyFollowing
      ? '<p class="share-hint">You\'re already following this missionary.</p>'
      : '<button class="save-button follow-button" id="follow-button">Follow</button>'}`;

  document.querySelector('#close-modal').addEventListener('click', () => modal.close());
  document.querySelector('#follow-button')?.addEventListener('click', () => {
    missionaries.push(missionary);
    saveMissionaries(missionaries);
    modal.close();
    showHome();
  });
  modal.showModal();
}

// Only shows the rows that were filled in
function detailsHtml(missionary) {
  const rows = [
    ['Mission', missionary.mission],
    ['Area', findRegion(missionary.mission)],
    ['Length', `${missionary.months} months`],
    ['Language', missionary.language],
    ['MTC', missionary.mtc],
    ['Mailing address', missionary.address],
  ];
  return rows
    .filter(([, value]) => value)
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`)
    .join('');
}

// Clicking the dark area around the modal closes it
modal.addEventListener('click', (event) => {
  if (event.target === modal) modal.close();
});

// Used for adding someone new, or editing when a missionary is passed in
function showAddForm(existing = null) {
  app.innerHTML = `
    <button class="back-button" id="back-button">Back</button>
    <h2 class="page-title">${existing ? 'Edit missionary' : 'Add a missionary'}</h2>

    <form class="form-card" id="add-form">
      <fieldset class="field">
        <legend>Title</legend>
        <div class="pills">
          <label><input type="radio" name="title" value="Elder" required /> Elder</label>
          <label><input type="radio" name="title" value="Sister" /> Sister</label>
        </div>
      </fieldset>

      <div class="field-row">
        <label class="field">First name
          <input name="firstName" required />
        </label>
        <label class="field">Last name
          <input name="lastName" required />
        </label>
      </div>

      <label class="field">Mission
        <input name="mission" list="mission-list" placeholder="Start typing, like Brazil" required />
      </label>
      <datalist id="mission-list">
        ${missions.map((m) => `<option value="${m.name}"></option>`).join('')}
      </datalist>

      <label class="field">MTC report date
        <input type="date" name="mtcDate" required />
      </label>

      <fieldset class="field">
        <legend>Mission length</legend>
        <div class="pills">
          <label><input type="radio" name="months" value="18" required /> 18 months</label>
          <label><input type="radio" name="months" value="24" /> 24 months</label>
        </div>
      </fieldset>

      <div class="field">Photo <span class="optional">(optional)</span>
        <div class="photo-preview" id="photo-preview">No photo yet</div>
        <div class="photo-actions">
          <label class="photo-button">
            Choose a photo
            <input type="file" id="photo-input" accept="image/*" hidden />
          </label>
          <button type="button" class="photo-button remove-photo" id="remove-photo" hidden>Remove</button>
        </div>
      </div>

      <h3 class="form-section">Mission details <span>(optional)</span></h3>

      <div class="field-row">
        <label class="field">Language
          <input name="language" placeholder="Portuguese" />
        </label>
        <label class="field">MTC
          <input name="mtc" list="mtc-list" placeholder="Provo, Utah" />
        </label>
      </div>
      <datalist id="mtc-list">
        ${mtcs.map((name) => `<option value="${name}"></option>`).join('')}
      </datalist>

      <label class="field">Mailing address
        <textarea name="address" rows="3" placeholder="Where to send letters and packages"></textarea>
      </label>

      <p class="return-preview" id="return-preview">Pick a date and length to see when they come home.</p>

      <button type="submit" class="save-button">${existing ? 'Save changes' : 'Save missionary'}</button>
      ${existing ? '<button type="button" class="delete-button" id="delete-button">Delete missionary</button>' : ''}
    </form>`;

  const form = document.querySelector('#add-form');
  const preview = document.querySelector('#return-preview');

  // Show the return date as soon as there's enough info to figure it out
  form.addEventListener('input', () => {
    const data = Object.fromEntries(new FormData(form));
    const returnDate = getReturnDate(data);
    if (returnDate && data.months) {
      preview.textContent = `Comes home around ${formatDate(returnDate)}`;
    }
  });

  let photo = existing?.photo || null;
  const photoPreview = document.querySelector('#photo-preview');
  const removePhotoButton = document.querySelector('#remove-photo');

  function showPhoto() {
    photoPreview.textContent = photo ? '' : 'No photo yet';
    photoPreview.style.backgroundImage = photo ? `url('${photo}')` : '';
    removePhotoButton.hidden = !photo;
  }

  removePhotoButton.addEventListener('click', () => {
    photo = null;
    showPhoto();
  });

  // Editing: fill the form in with what we already have
  if (existing) {
    ['title', 'firstName', 'lastName', 'mission', 'mtcDate', 'language', 'mtc', 'address'].forEach((field) => {
      form.elements[field].value = existing[field] || '';
    });
    form.elements.months.value = String(existing.months);
    form.dispatchEvent(new Event('input'));
    showPhoto();
  }

  document.querySelector('#photo-input').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      photo = await resizePhoto(file);
      showPhoto();
    } catch {
      photoPreview.textContent = "That photo didn't work, try another one";
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const missionary = { id: existing?.id || crypto.randomUUID(), ...data, months: Number(data.months) };
    if (photo) missionary.photo = photo;
    if (existing?.packing) missionary.packing = existing.packing; // keep their checklist when editing

    // Swap the old version out when editing, otherwise add to the end
    const updated = existing
      ? missionaries.map((m) => (m.id === existing.id ? missionary : m))
      : [...missionaries, missionary];

    try {
      saveMissionaries(updated);
    } catch {
      // Browser storage is full (usually too many photos)
      preview.textContent = "Couldn't save. Try without a photo.";
      return;
    }
    missionaries = updated;
    showHome();
  });

  // Tap once to arm it, tap again to really delete
  const deleteButton = document.querySelector('#delete-button');
  deleteButton?.addEventListener('click', () => {
    if (!deleteButton.classList.contains('armed')) {
      deleteButton.classList.add('armed');
      deleteButton.textContent = 'Tap again to delete';
      setTimeout(() => {
        deleteButton.classList.remove('armed');
        deleteButton.textContent = 'Delete missionary';
      }, 3000);
      return;
    }
    missionaries = missionaries.filter((m) => m.id !== existing.id);
    saveMissionaries(missionaries);
    showHome();
  });

  document.querySelector('#back-button').addEventListener('click', showHome);
}

function countdownHtml(missionary) {
  const next = getNextMilestone(missionary);
  if (!next) return '<p class="countdown-caption">Welcome home!</p>';
  const days = daysUntil(next.date);
  return `
    <p class="countdown-number">${days}</p>
    <p class="countdown-caption">${days === 1 ? 'DAY' : 'DAYS'} UNTIL <strong>${next.label}</strong></p>`;
}

// Keep the numbers fresh if the page stays open past midnight
setInterval(() => {
  document.querySelectorAll('.countdown').forEach((el) => {
    const missionary = missionaries.find((m) => m.id === el.dataset.id);
    if (missionary) el.innerHTML = countdownHtml(missionary);
  });
}, 60 * 1000);

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

showHome();

const shared = readShareLink();
if (shared) {
  clearShareLink();
  showFollowPrompt(shared);
}

// Offline support, only on the real site (it gets in the way while developing)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
}
