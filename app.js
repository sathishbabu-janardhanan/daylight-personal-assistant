const KEY = 'daylight-preview-v1';
const makeId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const defaultState = () => ({
  tasks: [
    { id: 'seed-priorities', text: 'Review today’s priorities', done: false, time: 'Today' },
    { id: 'seed-movement', text: 'Take a short movement break', done: false, time: 'Wellbeing' },
    { id: 'seed-followups', text: 'Capture follow-ups after my next meeting', done: false, time: 'Work' }
  ],
  meetings: [],
  reminders: [
    { id: 'seed-water', text: 'Drink some water', done: false },
    { id: 'seed-break', text: 'Take a screen break', done: false }
  ],
  ideas: ['A gentle bedtime story with original characters', 'Simple science: make a paper bridge', 'Counting shapes on a neighborhood walk'],
  holdings: [],
  mood: ''
});
const validText = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const saved = JSON.parse(raw);
    const source = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    const base = defaultState();
    const list = (value, limit, fallback) => value === undefined ? fallback.slice() : Array.isArray(value) ? value.slice(0, limit) : fallback.slice();
    return {
      tasks: list(source.tasks, 500, base.tasks).map(task => ({
        id: task && (typeof task.id === 'string' || typeof task.id === 'number') ? task.id : makeId(),
        text: validText(task?.text, 180),
        done: task?.done === true,
        time: validText(task?.time, 40)
      })).filter(task => task.text),
      meetings: list(source.meetings, 200, base.meetings).map(note => ({
        title: validText(note?.title, 200),
        body: validText(note?.body, 20000),
        summary: validText(note?.summary, 3000),
        date: validText(note?.date, 80)
      })).filter(note => note.title),
      reminders: list(source.reminders, 100, base.reminders).map((item, index) => ({
        id: item && typeof item === 'object' && (typeof item.id === 'string' || typeof item.id === 'number') ? item.id : `reminder-${index}`,
        text: validText(typeof item === 'string' ? item : item?.text, 180),
        done: item?.done === true
      })).filter(reminder => reminder.text),
      ideas: list(source.ideas, 500, base.ideas).map(item => validText(item, 180)).filter(Boolean),
      holdings: list(source.holdings, 500, base.holdings).map(holding => {
        const amount = value => value === '' || value == null ? '' : Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : '';
        return {
          id: holding && (typeof holding.id === 'string' || typeof holding.id === 'number') ? holding.id : makeId(),
          name: validText(holding?.name, 180),
          units: amount(holding?.units),
          value: amount(holding?.value)
        };
      }).filter(holding => holding.name),
      mood: ['Good', 'Okay', 'Low', 'Stressed'].includes(source.mood) ? source.mood : ''
    };
  } catch {
    return defaultState();
  }
}
let state = loadState();

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const toastEl = document.getElementById('toast');
let toastTimer;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}
function save(successMessage = '') {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    if (successMessage) toast(successMessage);
    return true;
  } catch {
    toast('Could not save. Browser storage may be full or unavailable.');
    return false;
  }
}

const views = ['home', 'tasks', 'inbox', 'meetings', 'wellbeing', 'studio', 'money', 'settings'];
function navigate(name) {
  if (name === 'more') name = 'settings';
  views.forEach(view => document.getElementById(`${view}View`).classList.toggle('active', view === name));
  document.querySelectorAll('.nav-item').forEach(button => {
    const selected = button.dataset.nav === name || (name === 'tasks' && button.dataset.nav === 'home') || (name === 'settings' && button.dataset.nav === 'more');
    button.classList.toggle('selected', selected);
    if (selected) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  render();
}
document.querySelectorAll('[data-nav]').forEach(button => button.addEventListener('click', event => {
  if (button.tagName === 'A') event.preventDefault();
  navigate(button.dataset.nav);
}));
document.getElementById('profileButton').onclick = () => navigate('settings');
document.getElementById('todayDate').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());

function taskMarkup(task) {
  return `<div class="task-row"><button class="task-check ${task.done ? 'done' : ''}" data-toggle="${escapeHtml(task.id)}" aria-label="Mark ${escapeHtml(task.text)} ${task.done ? 'incomplete' : 'complete'}">${task.done ? '✓' : ''}</button><span class="task-label ${task.done ? 'done' : ''}">${escapeHtml(task.text)}</span><span class="task-time">${escapeHtml(task.time)}</span></div>`;
}
function numberText(value) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
}
function render() {
  document.getElementById('taskCard').innerHTML = state.tasks.slice(0, 4).map(taskMarkup).join('') || '<div class="empty-copy">No tasks yet. Enjoy the breathing room.</div>';
  document.getElementById('allTasks').innerHTML = state.tasks.map(taskMarkup).join('') || '<div class="empty-copy">No tasks yet.</div>';
  document.querySelectorAll('[data-toggle]').forEach(button => button.onclick = () => {
    const task = state.tasks.find(item => String(item.id) === button.dataset.toggle);
    if (!task) return;
    task.done = !task.done;
    save();
    render();
  });

  document.getElementById('meetingList').innerHTML = state.meetings.map(note => `<article class="meeting-card"><strong>${escapeHtml(note.title)}</strong><small> · ${escapeHtml(note.date)}</small>${note.summary ? `<p class="summary">${escapeHtml(note.summary)}</p>` : ''}<p>${escapeHtml(note.body)}</p></article>`).join('') || '<div class="empty-copy">Your saved notes will appear here.</div>';
  document.getElementById('reminderList').innerHTML = state.reminders.map(reminder => `<div class="task-row"><button class="task-check ${reminder.done ? 'done' : ''}" data-reminder="${escapeHtml(reminder.id)}" aria-label="Mark ${escapeHtml(reminder.text)} ${reminder.done ? 'incomplete' : 'complete'}">${reminder.done ? '✓' : ''}</button><span class="task-label ${reminder.done ? 'done' : ''}">${escapeHtml(reminder.text)}</span><span class="task-time">Daily</span></div>`).join('') || '<div class="empty-copy">No reminders yet. Add one when it would help.</div>';
  document.querySelectorAll('[data-reminder]').forEach(button => button.onclick = () => {
    const reminder = state.reminders.find(item => String(item.id) === button.dataset.reminder);
    if (!reminder) return;
    reminder.done = !reminder.done;
    save();
    render();
  });

  document.getElementById('ideaList').innerHTML = state.ideas.map((idea, index) => `<div class="idea-card"><span>✦</span><p>${escapeHtml(idea)}</p><button class="icon-button" data-delete-idea="${index}" aria-label="Remove idea">×</button></div>`).join('') || '<div class="empty-copy">Add your first idea above.</div>';
  document.querySelectorAll('[data-delete-idea]').forEach(button => button.onclick = () => {
    state.ideas.splice(Number(button.dataset.deleteIdea), 1);
    save();
    render();
  });

  document.getElementById('holdingList').innerHTML = state.holdings.map(holding => {
    const units = Number(holding.units);
    const value = Number(holding.value);
    const product = units * value;
    const total = holding.units !== '' && holding.value !== '' ? Number.isFinite(product) ? numberText(product) : 'Too large' : '';
    const details = `${holding.units !== '' ? `${numberText(units)} units · ` : ''}${holding.value !== '' ? `${numberText(value)} per unit` : 'Value not entered'}`;
    return `<div class="task-row"><span class="task-label"><strong>${escapeHtml(holding.name)}</strong><br><small>${details}</small></span><span class="holding-total">${total}</span><button class="icon-button" data-delete-holding="${escapeHtml(holding.id)}" aria-label="Remove holding">×</button></div>`;
  }).join('') || '<div class="empty-copy">No holdings added.</div>';
  document.querySelectorAll('[data-delete-holding]').forEach(button => button.onclick = () => {
    state.holdings = state.holdings.filter(holding => String(holding.id) !== button.dataset.deleteHolding);
    save();
    render();
  });
  document.getElementById('moodFeedback').textContent = state.mood ? `Thanks for checking in. You marked today as ${state.mood.toLowerCase()}.` : '';
}
render();

function addNonblank(input, collection, message, time) {
  const value = input.value.trim();
  if (!value) { toast('Please enter some text first.'); input.focus(); return false; }
  collection.unshift(time === undefined ? value : { id: makeId(), text: value, done: false, time });
  input.value = '';
  render();
  save(message);
  return true;
}
document.getElementById('taskForm').onsubmit = event => {
  event.preventDefault();
  addNonblank(document.getElementById('taskInput'), state.tasks, 'Task added', 'Today');
};

const dialog = document.getElementById('noteDialog');
document.getElementById('newNote').onclick = () => {
  document.getElementById('noteTitle').value = '';
  document.getElementById('noteBody').value = '';
  dialog.showModal();
};
document.getElementById('pasteTranscript').onclick = () => {
  document.getElementById('noteTitle').value = '';
  document.getElementById('noteBody').value = '';
  dialog.showModal();
  document.getElementById('noteBody').focus();
};
document.querySelector('.close-button').onclick = () => dialog.close();
function summarize(text) {
  const sentences = text.split(/(?<=[.!?])\s+/).map(sentence => sentence.trim()).filter(Boolean);
  const actions = sentences.filter(sentence => /\b(will|follow up|action|send|prepare|schedule|owner|deadline|by friday|by monday)\b/i.test(sentence));
  return (actions.length ? actions.slice(0, 3) : sentences.slice(0, 2)).join(' ') || 'Notes saved. Add key decisions and follow-ups when ready.';
}
document.getElementById('noteForm').onsubmit = event => {
  event.preventDefault();
  const titleInput = document.getElementById('noteTitle');
  const title = titleInput.value.trim();
  const body = document.getElementById('noteBody').value.trim().slice(0, 20000);
  if (!title) { toast('Please add a meeting title.'); titleInput.focus(); return; }
  state.meetings.unshift({ title: title.slice(0, 200), body: body.slice(0, 20000), summary: summarize(body).slice(0, 3000), date: new Date().toLocaleDateString() });
  save('Notes saved');
  dialog.close();
  render();
};

document.querySelectorAll('[data-mood]').forEach(button => button.onclick = () => {
  state.mood = button.dataset.mood;
  save();
  render();
});
const reminderForm = document.getElementById('reminderForm');
const reminderInput = document.getElementById('reminderInput');
document.getElementById('addReminder').onclick = () => {
  reminderForm.hidden = false;
  reminderInput.focus();
};
document.getElementById('cancelReminder').onclick = () => {
  reminderForm.reset();
  reminderForm.hidden = true;
};
reminderForm.onsubmit = event => {
  event.preventDefault();
  const value = reminderInput.value.trim();
  if (!value) { toast('Please enter a reminder first.'); reminderInput.focus(); return; }
  state.reminders.push({ id: makeId(), text: value.slice(0, 180), done: false });
  save('Reminder added');
  reminderForm.reset();
  reminderForm.hidden = true;
  render();
};
document.getElementById('ideaForm').onsubmit = event => {
  event.preventDefault();
  addNonblank(document.getElementById('ideaInput'), state.ideas, 'Idea saved');
};
document.getElementById('holdingForm').onsubmit = event => {
  event.preventDefault();
  const nameInput = document.getElementById('holdingName');
  const name = nameInput.value.trim();
  if (!name) { toast('Please enter a holding name.'); nameInput.focus(); return; }
  const unitsInput = document.getElementById('holdingUnits');
  const valueInput = document.getElementById('holdingValue');
  if (!unitsInput.checkValidity() || !valueInput.checkValidity()) { toast('Enter zero or a positive number for units and value.'); return; }
  state.holdings.push({ id: makeId(), name: name.slice(0, 180), units: unitsInput.value === '' ? '' : Number(unitsInput.value), value: valueInput.value === '' ? '' : Number(valueInput.value) });
  save('Holding added');
  event.currentTarget.reset();
  render();
};
document.getElementById('googleInfo').onclick = () => alert('Google sign-in is the next integration step. It will ask you to choose specific access for Gmail, Drive, Calendar, and Meet. This preview does not request credentials or contact Google.');
document.getElementById('clearData').onclick = () => {
  if (!confirm('Clear all tasks, notes, reminders, ideas, and holdings saved in this browser?')) return;
  state = defaultState();
  save('Preview data cleared');
  render();
};
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
