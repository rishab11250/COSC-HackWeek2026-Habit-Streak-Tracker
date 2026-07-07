// habit streak tracker

const STORAGE_KEY = 'habit_tracker_data';
let habits = [];

// ---- DATA ----

function load() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
        try {
            habits = JSON.parse(raw);
            // ensure every habit has a dates array (handles old corrupted data)
            habits.forEach(h => {
                if (!Array.isArray(h.dates)) h.dates = [];
            });
        } catch {
            habits = [];
        }
    } else {
        habits = [];
    }
}

function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

function genId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function formatDate(date) {
    return date.getFullYear() + '-' +
        String(date.getMonth() + 1).padStart(2, '0') + '-' +
        String(date.getDate()).padStart(2, '0');
}

// ---- STREAK ----

function calcStreak(completedDates) {
    let streak = 0;
    const today = new Date();
    // normalize to start of day
    today.setHours(0, 0, 0, 0);

    const todayStr = formatDate(today);
    
    // FIX: If today isn't checked, start checking from yesterday. 
    // This prevents the streak from resetting to 0 every morning.
    let startOffset = completedDates.includes(todayStr) ? 0 : 1;

    for (let i = startOffset; i < 365; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = formatDate(d);
        if (completedDates.includes(key)) {
            streak++;
        } else {
            break;
        }
    }
    return streak;
}

// ---- LAST 30 DAYS ----

function getLast30Days() {
    const groups = [];
    let currentMonth = null;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 29; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);

        // Get the full month name (e.g., "june")
        const monthName = d.toLocaleString('en-US', { month: 'long' }).toLowerCase();

        // If it's a new month, create a new group
        if (!currentMonth || currentMonth.name !== monthName) {
            currentMonth = { name: monthName, days: [] };
            groups.push(currentMonth);
        }

        // Add the day to the current month's group
        currentMonth.days.push({
            date: formatDate(d),
            dayNum: d.getDate(),
            tooltip: d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toLowerCase(),
            isToday: i === 0,
        });
    }
    return groups; // Returns an array of months, each containing an array of days
}

// ---- RENDER ----

function render() {
    const container = document.getElementById('habitsList');
    const empty = document.getElementById('emptyState');

    container.innerHTML = '';

    if (habits.length === 0) {
        empty.classList.remove('hidden');
        return;
    }
    empty.classList.add('hidden');

    habits.forEach(habit => {
        const card = document.createElement('div');
        card.className = 'habit-card';

        const dates = Array.isArray(habit.dates) ? habit.dates : [];
        const streak = calcStreak(dates);

        // header
        const header = document.createElement('div');
        header.className = 'habit-header';

        const name = document.createElement('span');
        name.className = 'habit-name';
        name.textContent = habit.name;

        const actions = document.createElement('div');
        actions.className = 'habit-actions';

        const badge = document.createElement('span');
        badge.className = 'streak-badge' + (streak > 0 ? ' active' : '');
        badge.innerHTML = '<span class="streak-fire">' + (streak > 0 ? '🔥' : '') + '</span>' + streak + (streak === 1 ? ' day' : ' days');

        const del = document.createElement('button');
        del.className = 'delete-btn';
        del.textContent = '✕';
        del.addEventListener('click', () => {
            habits = habits.filter(h => h.id !== habit.id);
            save();
            render();
        });

        actions.appendChild(badge);
        actions.appendChild(del);
        header.appendChild(name);
        header.appendChild(actions);

        // ---- NEW: Render Calendar by Month ----
        const calendarContainer = document.createElement('div');
        calendarContainer.className = 'calendar-container';

        const monthGroups = getLast30Days();

        monthGroups.forEach(group => {
            const monthSection = document.createElement('div');
            monthSection.className = 'month-section';

            const monthLabel = document.createElement('div');
            monthLabel.className = 'month-label';
            monthLabel.textContent = group.name; // e.g., "june"

            const grid = document.createElement('div');
            grid.className = 'calendar-grid';

            group.days.forEach(day => {
                const cell = document.createElement('div');
                cell.className = 'cal-day';
                if (day.isToday) cell.classList.add('today');
                if (dates.includes(day.date)) cell.classList.add('done');
                
                cell.dataset.tooltip = day.tooltip;
                cell.textContent = day.dayNum;

                cell.addEventListener('click', () => {
                    toggleDate(habit.id, day.date);
                });

                grid.appendChild(cell);
            });

            monthSection.appendChild(monthLabel);
            monthSection.appendChild(grid);
            calendarContainer.appendChild(monthSection);
        });

        card.appendChild(header);
        card.appendChild(calendarContainer);
        container.appendChild(card);
    });
}

// ---- TOGGLE DATE ----

function toggleDate(habitId, date) {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;
    if (!Array.isArray(habit.dates)) habit.dates = [];

    const idx = habit.dates.indexOf(date);
    if (idx === -1) {
        habit.dates.push(date);
    } else {
        habit.dates.splice(idx, 1);
    }

    save();
    render();
}

// ---- ADD HABIT ----

const input = document.getElementById('habitInput');
const addBtn = document.getElementById('addBtn');

addBtn.addEventListener('click', () => {
    const text = input.value.trim();
    if (!text) return;
    habits.push({ id: genId(), name: text, dates: [] });
    save();
    render();
    input.value = '';
    input.focus();
});

input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        addBtn.click();
    }
});

// ---- GO ----

load();
render();