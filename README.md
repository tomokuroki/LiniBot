# LiniBot

LiniBot is a powerful system management tool that allows you to remotely control and monitor your Linux machine via a Telegram Bot and a modern Telegram Mini App (TMA) interface.

## Features

- **Real-time Monitoring**: Track CPU usage, RAM, and Disk space directly from Telegram.
- **Terminal Access**: Execute shell commands and receive output instantly.
- **File Management**: List directory contents and search for files across your system.
- **System Control**: Check uptime, ping host, and view active processes.
- **C++ GUI Broadcast**: Generate C++ code on the fly, compile it, and display messages on the host's physical screen using `zenity`.
- **Mini App Interface**: A sleek, Vercel-inspired dashboard for visual system management.
- **Security**: Built-in authorization system using Telegram's InitData validation to ensure only you can control your system.

## Tech Stack

- **Backend**: Node.js, Express, Grammy (Telegram Bot Framework)
- **Frontend**: React, Vite (Telegram Mini App)
- **System Tools**: ShellJS, Node-OS-Utils
- **GUI**: C++ (G++ compiler required), Zenity

## Installation & Setup

### Prerequisites

- Node.js (v16+)
- npm or yarn
- G++ (for C++ GUI features)
- Zenity (for GUI alerts)

### Step 1: Clone the Repository

```bash
git clone https://github.com/tomokuroki/LiniBot.git
cd LiniBot
```

### Step 2: Install Dependencies

```bash
# Install root dependencies
npm install

# Install client dependencies
cd client && npm install
cd ..
```

### Step 3: Configure Environment Variables

Create a `.env` file in the root directory based on `.env.example`:

```env
BOT_TOKEN=
ADMIN_ID=
PORT=3000
WEBAPP_URL=https://your-public-url.ngrok-free.app
NODE_ENV=production
```

### Step 4: Build and Run

1. **Build the Client:**
   ```bash
   cd client && npm run build
   cd ..
   ```

2. **Start the Server:**
   ```bash
   npm start
   ```

## Usage

1. Open your Telegram Bot.
2. Send `/start` to see the welcome message and access the Control Center.
3. Send `/help` to see the list of available text-based commands.

## Important Security Note

This tool provides full shell access to your system. **Never share your BOT_TOKEN or ADMIN_ID.** Ensure your `.env` file is never committed to version control (it's included in `.gitignore` by default).

## License

This project is licensed under the MIT License - see the LICENSE file for details.
