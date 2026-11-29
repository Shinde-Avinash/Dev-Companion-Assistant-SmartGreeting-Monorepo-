# Dev Companion Assistant

> **Compact, animated developer companion: Context-aware greetings, 6 live themes, workday & wellness rhythm tracking, 25m focus sprints, and guided break/posture tools.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE.txt)
[![Version](https://img.shields.io/badge/Version-1.4.0-brightgreen.svg)]()
[![Platform](https://img.shields.io/badge/VS%20Code-%5E1.75.0-purple.svg)]()
[![Offline First](https://img.shields.io/badge/Network-100%25%20Offline-success.svg)]()

---

## 👨‍💻 Creator & Community

Created with ❤️ by **Avinash Shinde**. Connect, collaborate, and explore:

- 🔗 **LinkedIn**: [https://www.linkedin.com/in/avinash-shinde-7628b91a5/](https://www.linkedin.com/in/avinash-shinde-7628b91a5/)
- 🌐 **GitHub**: [https://github.com/Shinde-Avinash](https://github.com/Shinde-Avinash)

Feel free to star the project on GitHub and connect on LinkedIn!

---

## ✨ Why DevCompanion?

As developers, we often enter deep flow states for hours without standing up, resting our eyes, or drinking water. **DevCompanion** acts as your compact, non-intrusive wellness & focus co-pilot inside Visual Studio Code:

1. **Compact Animated Card & 6 Live Themes**: Switch between **Aurora**, **Cyber**, **Sunset**, **Frost**, **Matcha**, and **Midnight** directly on the card, or use Time-of-Day `auto` theming.
2. **Workday Progress & #1 Priority Pin**: Track your shift progress (`workingHoursStart` → `workingHoursEnd`), workspace/Git branch context, and set one daily priority pin.
3. **2×2 Wellness Rhythm Hub**: Quick `+1` hydration logging (with daily streaks & goal confetti), live break/posture countdowns, and scheduled lunch reminders.
4. **25m Focus Sprint & 1h Do Not Disturb**: Run a live status-bar focus timer (`🎯`) or mute reminder popups for 1 hour (`🔕`).
5. **Guided Break & Reset Tools**: Includes a **Box Breathing** orb (`🫧 Breathe`) on the Break card, plus a **20-20-20** eye-rest countdown ring and interactive stretch check-offs on the Posture card.
6. **End-of-Day Wrap-Up & Idle Reset**: Weekday EOD summary card at `workingHoursEnd`, weekly recap on Mondays/Fridays, and automatic timer reset after 10+ minutes away.

---

## 🚀 Quick Start & Shortcuts

1. Open VS Code — DevCompanion greets you with a compact, animated card.
2. Click the status bar item (`☀️ 0/8💧 · 90m☕`) anytime to open the card.
3. **Keyboard Shortcuts**:
   - `Ctrl+Alt+G` (`Cmd+Alt+G`): Show Greeting & Wellness Card
   - `Ctrl+Alt+W` (`Cmd+Alt+W`): Quick Log +1 Glass of Water 💧
   - `Ctrl+Alt+F` (`Cmd+Alt+F`): Toggle 25m Focus Sprint 🎯
4. **Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`)**:
   - `DevCompanion: Show Dashboard & Greeting`
   - `DevCompanion: Quick Log +1 Water 💧`
   - `DevCompanion: Toggle 25m Focus Sprint 🎯`
   - `DevCompanion: Log Glass of Water 💧`
   - `DevCompanion: Start Coffee/Tea Break ☕`
   - `DevCompanion: Quick Ergonomic Stretch Guide 🧘`
   - `DevCompanion: Change Your Name ✏️`
   - `DevCompanion: Configure Settings ⚙️`

---

## ⚙️ Configuration Settings

Customize all behavior in **Settings (`Ctrl+,`) → Extensions → DevCompanion**:

| Setting | Default | Description |
| :--- | :--- | :--- |
| `smartGreeting.name` | `"Avi"` | Your name for personalized greetings and health alerts. |
| `smartGreeting.theme` | `"auto"` | Card theme (`auto`, `aurora`, `cyber`, `sunset`, `frost`, `zen`, `midnight`). |
| `smartGreeting.displayStyle` | `"floatingCard"` | Modal card, standard toast notification, or both. |
| `smartGreeting.autoCloseSeconds` | `45` | Auto-dismiss duration in seconds (0 = keep open). |
| `smartGreeting.workingHoursStart` | `"09:00"` | Workday start time (24-hr `HH:mm`). |
| `smartGreeting.workingHoursEnd` | `"18:00"` | Workday end time (24-hr `HH:mm`). |
| `smartGreeting.waterReminder` | `true` | Enable periodic water hydration alerts. |
| `smartGreeting.waterIntervalMinutes` | `45` | Minutes between hydration alerts. |
| `smartGreeting.waterDailyGoal` | `8` | Target glasses of water per day. |
| `smartGreeting.coffeeReminder` | `true` | Enable coffee & tea break alerts. |
| `smartGreeting.coffeeIntervalMinutes` | `90` | Minutes between coffee break alerts. |
| `smartGreeting.lunchReminder` | `true` | Enable lunch break reminder. |
| `smartGreeting.lunchTime` | `"13:00"` | Scheduled lunch time in 24-hr format. |
| `smartGreeting.postureReminder` | `true` | Enable posture & eye rest checks. |
| `smartGreeting.postureIntervalMinutes` | `30` | Minutes between posture checks. |

---

## 🛡️ License

Licensed under the [MIT License](LICENSE.txt). Free and open-source forever.
