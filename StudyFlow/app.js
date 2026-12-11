const STORAGE_KEY = "studyflow-data-v1";
const THEME_KEY = "studyflow-theme";

const motivationMessages = [
  "Small progress still counts.",
  "A focused hour beats a distracted day.",
  "Consistency is your secret advantage.",
  "You do not need motivation to begin, just a first step.",
];

const taskForm = document.getElementById("taskForm");
const habitForm = document.getElementById("habitForm");
const taskList = document.getElementById("taskList");
const habitList = document.getElementById("habitList");
const themeToggle = document.getElementById("themeToggle");
const seedDemo = document.getElementById("seedDemo");

const todayLabel = document.getElementById("todayLabel");
const motivationText = document.getElementById("motivationText");
const tasksDone = document.getElementById("tasksDone");
const habitStreak = document.getElementById("habitStreak");
const focusMinutes = document.getElementById("focusMinutes");
const completionRate = document.getElementById("completionRate");
const progressFill = document.getElementById("progressFill");
const tasksRemaining = document.getElementById("tasksRemaining");
const habitsComplete = document.getElementById("habitsComplete");
const focusTarget = document.getElementById("focusTarget");

const taskTemplate = document.getElementById("taskTemplate");
const habitTemplate = document.getElementById("habitTemplate");

let appData = loadData();

function freshData() {
  return {
    tasks: [],
    habits: [],
  };
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : freshData();
  } catch (error) {
    return freshData();
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
}

function getTodayKey() {
  return dateKey(new Date());
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatToday() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
}

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function applySavedTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "dark") {
    document.body.classList.add("dark");
  }
}

function toggleTheme() {
  document.body.classList.toggle("dark");
  const mode = document.body.classList.contains("dark") ? "dark" : "light";
  localStorage.setItem(THEME_KEY, mode);
}

function setMotivation() {
  const completedTasks = appData.tasks.filter((task) => task.completed).length;
  const message = motivationMessages[completedTasks % motivationMessages.length];
  motivationText.textContent = message;
}

function calculateStreak(habit) {
  const entries = new Set(habit.completedDates || []);
  let streak = 0;
  const cursor = new Date();

  while (true) {
    const key = dateKey(cursor);
    if (!entries.has(key)) {
      break;
    }
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function renderStats() {
  const completedTasks = appData.tasks.filter((task) => task.completed).length;
  const remainingTasks = appData.tasks.length - completedTasks;
  const totalMinutes = appData.tasks.reduce((sum, task) => sum + Number(task.duration), 0);
  const habitsDoneToday = appData.habits.filter((habit) => (habit.completedDates || []).includes(getTodayKey())).length;
  const bestStreak = appData.habits.reduce((best, habit) => Math.max(best, calculateStreak(habit)), 0);
  const rate = appData.tasks.length ? Math.round((completedTasks / appData.tasks.length) * 100) : 0;

  todayLabel.textContent = formatToday();
  tasksDone.textContent = completedTasks;
  habitStreak.textContent = bestStreak;
  focusMinutes.textContent = totalMinutes;
  completionRate.textContent = `${rate}%`;
  progressFill.style.width = `${rate}%`;
  tasksRemaining.textContent = remainingTasks;
  habitsComplete.textContent = `${habitsDoneToday}/${appData.habits.length}`;
  focusTarget.textContent = `${totalMinutes} mins`;

  setMotivation();
}

function emptyState(message) {
  const element = document.createElement("div");
  element.className = "empty-state";
  element.textContent = message;
  return element;
}

function renderTasks() {
  taskList.innerHTML = "";

  if (!appData.tasks.length) {
    taskList.appendChild(emptyState("No tasks yet. Add your first study session above."));
    return;
  }

  appData.tasks.forEach((task) => {
    const node = taskTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".task-subject").textContent = task.subject;
    node.querySelector(".task-title").textContent = task.title;
    node.querySelector(".task-priority").textContent = task.priority;
    node.querySelector(".task-duration").textContent = `${task.duration} mins`;

    const checkbox = node.querySelector(".task-checkbox");
    checkbox.checked = task.completed;
    checkbox.addEventListener("change", () => {
      task.completed = checkbox.checked;
      saveData();
      render();
    });

    node.querySelector(".delete-button").addEventListener("click", () => {
      appData.tasks = appData.tasks.filter((item) => item.id !== task.id);
      saveData();
      render();
    });

    if (task.completed) {
      node.classList.add("completed");
    }

    taskList.appendChild(node);
  });
}

function renderHabits() {
  habitList.innerHTML = "";

  if (!appData.habits.length) {
    habitList.appendChild(emptyState("No habits yet. Add one to start building streaks."));
    return;
  }

  const today = getTodayKey();

  appData.habits.forEach((habit) => {
    const node = habitTemplate.content.firstElementChild.cloneNode(true);
    node.classList.add(habit.color);
    node.querySelector(".habit-target").textContent = `${habit.target} days each week`;
    node.querySelector(".habit-title").textContent = habit.title;
    node.querySelector(".habit-streak").textContent = calculateStreak(habit);

    const toggle = node.querySelector(".habit-toggle");
    const doneToday = (habit.completedDates || []).includes(today);
    toggle.textContent = doneToday ? "Completed today" : "Mark today";
    toggle.disabled = doneToday;

    toggle.addEventListener("click", () => {
      habit.completedDates = [...new Set([...(habit.completedDates || []), today])];
      saveData();
      render();
    });

    node.querySelector(".delete-button").addEventListener("click", () => {
      appData.habits = appData.habits.filter((item) => item.id !== habit.id);
      saveData();
      render();
    });

    habitList.appendChild(node);
  });
}

function render() {
  renderStats();
  renderTasks();
  renderHabits();
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(taskForm);
  appData.tasks.unshift({
    id: createId(),
    title: formData.get("taskTitle").toString().trim(),
    subject: formData.get("taskSubject").toString().trim(),
    duration: Number(formData.get("taskDuration")),
    priority: formData.get("taskPriority").toString(),
    completed: false,
  });

  saveData();
  taskForm.reset();
  render();
});

habitForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(habitForm);
  appData.habits.unshift({
    id: createId(),
    title: formData.get("habitTitle").toString().trim(),
    target: Number(formData.get("habitTarget")),
    color: formData.get("habitColor").toString(),
    completedDates: [],
  });

  saveData();
  habitForm.reset();
  render();
});

themeToggle.addEventListener("click", toggleTheme);

seedDemo.addEventListener("click", () => {
  const today = getTodayKey();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = dateKey(yesterday);

  appData = {
    tasks: [
      {
        id: createId(),
        title: "Finish DBMS normalization practice",
        subject: "Database Systems",
        duration: 50,
        priority: "High",
        completed: true,
      },
      {
        id: createId(),
        title: "Revise network security questions",
        subject: "Cybersecurity",
        duration: 45,
        priority: "Medium",
        completed: false,
      },
      {
        id: createId(),
        title: "Watch operating systems lecture recap",
        subject: "Operating Systems",
        duration: 35,
        priority: "Low",
        completed: false,
      },
    ],
    habits: [
      {
        id: createId(),
        title: "Solve 5 aptitude problems",
        target: 6,
        color: "coral",
        completedDates: [yesterdayKey, today],
      },
      {
        id: createId(),
        title: "Read class notes before bed",
        target: 5,
        color: "teal",
        completedDates: [today],
      },
    ],
  };

  saveData();
  render();
});

applySavedTheme();
render();
