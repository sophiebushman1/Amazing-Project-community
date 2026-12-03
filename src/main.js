import {
  loadMissionaries,
  saveMissionaries,
  getReturnDate,
  shortName,
  formatDate,
  getNextMilestone,
  daysUntil,
} from './missionaries.js';

const app = document.querySelector('#app');
let missionaries = loadMissionaries();

function showHome() {
  const cards = missionaries.map((m) => `
      <article class="card" title="Home ${formatDate(getReturnDate(m))}">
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
}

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
        <input name="mission" placeholder="Brazil São Paulo North Mission" required />
      </label>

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

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    missionaries.push({ id: crypto.randomUUID(), ...data, months: Number(data.months) });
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
