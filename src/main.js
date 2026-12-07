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

  document.querySelector('#add-button').addEventListener('click', showAddForm);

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
  modal.showModal();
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

function showAddForm() {
  app.innerHTML = `
    <button class="back-button" id="back-button">Back</button>
    <h2 class="page-title">Add a missionary</h2>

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
        <label class="photo-button">
          Choose a photo
          <input type="file" id="photo-input" accept="image/*" hidden />
        </label>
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

      <button type="submit" class="save-button">Save missionary</button>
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

  let photo = null;
  const photoPreview = document.querySelector('#photo-preview');

  document.querySelector('#photo-input').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      photo = await resizePhoto(file);
      photoPreview.textContent = '';
      photoPreview.style.backgroundImage = `url('${photo}')`;
    } catch {
      photoPreview.textContent = "That photo didn't work, try another one";
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const missionary = { id: crypto.randomUUID(), ...data, months: Number(data.months) };
    if (photo) missionary.photo = photo;

    try {
      saveMissionaries([...missionaries, missionary]);
    } catch {
      // Browser storage is full (usually too many photos)
      preview.textContent = "Couldn't save. Try without a photo.";
      return;
    }
    missionaries.push(missionary);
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
