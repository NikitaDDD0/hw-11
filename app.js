const createElement = React.createElement;

function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    const secondsLeft = seconds % 60;

    return String(hours).padStart(2, "0") + ":" +
        String(minutes).padStart(2, "0") + ":" +
        String(secondsLeft).padStart(2, "0");
}

function getTimeLeft(timer, now) {
    if (timer.endTime === null) {
        return timer.pausedTime;
    }

    return Math.max(0, timer.endTime - now);
}

function TimerForm({ addTimer }) {
    function submit(event) {
        event.preventDefault();

        const form = event.currentTarget;
        const titleInput = form.elements.timerTitle;
        const title = titleInput.value.trim();
        const seconds = form.elements.timerSeconds.valueAsNumber;

        if (title === "" || !Number.isSafeInteger(seconds) || seconds < 1) {
            return;
        }

        addTimer(title, seconds);
        form.reset();
        titleInput.focus();
    }

    return createElement("form", { onSubmit: submit },
        createElement("label", null, "Назва таймера",
            createElement("input", { name: "timerTitle", maxLength: 100, required: true })
        ),
        createElement("label", null, "Кількість секунд",
            createElement("input", {
                name: "timerSeconds",
                type: "number",
                min: 1,
                max: 100000000,
                step: 1,
                required: true
            })
        ),
        createElement("button", { type: "submit" }, "Додати")
    );
}

function TimerCard({ timer, now, toggleTimer, removeTimer }) {
    const remaining = getTimeLeft(timer, now);
    const seconds = Math.ceil(remaining / 1000);
    const finished = remaining === 0;
    let buttonText = "Пауза";

    if (finished) {
        buttonText = "Завершено";
    } else if (timer.endTime === null) {
        buttonText = "Продовжити";
    }

    function toggle() {
        toggleTimer(timer.id);
    }

    function remove() {
        removeTimer(timer.id);
    }

    return createElement("div", { className: "timer-card" },
        createElement("h2", null, timer.title),
        createElement("div", { className: "time", role: "timer" }, formatTime(seconds)),
        createElement("div", { className: "actions" },
            createElement("button", { type: "button", onClick: toggle, disabled: finished }, buttonText),
            createElement("button", { type: "button", onClick: remove }, "Видалити")
        ),
        createElement("progress", {
            max: timer.duration,
            value: timer.duration - remaining,
            "aria-label": "Прогрес таймера"
        })
    );
}

function App() {
    const [timers, setTimers] = React.useState([]);
    const [now, setNow] = React.useState(Date.now);
    const nextId = React.useRef(1);

    const hasRunningTimers = timers.some(timer => timer.endTime !== null && timer.endTime > now);

    React.useEffect(() => {
        if (!hasRunningTimers) {
            return;
        }

        function updateTime() {
            setNow(Date.now());
        }

        const interval = setInterval(updateTime, 100);
        return () => clearInterval(interval);
    }, [hasRunningTimers]);

    function addTimer(title, seconds) {
        const start = Date.now();
        const duration = seconds * 1000;
        const timer = {
            id: nextId.current,
            title: title,
            duration: duration,
            endTime: start + duration,
            pausedTime: 0
        };

        nextId.current += 1;
        setNow(start);
        setTimers(current => [...current, timer]);
    }

    function toggleTimer(id) {
        const time = Date.now();

        function updateTimer(timer) {
            if (timer.id !== id) {
                return timer;
            }

            if (timer.endTime === null) {
                return { ...timer, endTime: time + timer.pausedTime };
            }

            return { ...timer, pausedTime: getTimeLeft(timer, time), endTime: null };
        }

        setNow(time);
        setTimers(current => current.map(updateTimer));
    }

    function removeTimer(id) {
        setTimers(current => current.filter(timer => timer.id !== id));
    }

    const cards = [];

    for (const timer of timers) {
        cards.push(createElement(TimerCard, {
            key: timer.id,
            timer: timer,
            now: now,
            toggleTimer: toggleTimer,
            removeTimer: removeTimer
        }));
    }

    return createElement("main", null,
        createElement("h1", null, "Мої таймери"),
        createElement(TimerForm, { addTimer: addTimer }),
        timers.length === 0 && createElement("p", null, "Додайте перший таймер."),
        createElement("div", { className: "timer-list" }, cards)
    );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(createElement(App));
