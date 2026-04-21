const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
const { Bot } = require('grammy');
const shell = require('shelljs');
const osu = require('node-os-utils');
require('dotenv').config();

const apiRoutes = require('./api/routes');
const app = express();
const PORT = process.env.PORT || 80;
const ADMIN_ID = parseInt(process.env.ADMIN_ID);

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use(express.static(path.join(__dirname, '../client/dist')));

app.use('/api', apiRoutes);

const bot = new Bot(process.env.BOT_TOKEN);

const auth = (ctx, next) => {
  if (ctx.from && ctx.from.id !== ADMIN_ID) {
    return ctx.reply('⛔ Access denied. Authorization required.');
  }
  return next();
};

bot.use(auth);

bot.command('start', (ctx) => {
  ctx.reply('🚀 Welcome, Commander. System initialized and ready.', {
    reply_markup: {
      inline_keyboard: [
        [{ text: 'Open Control Center', web_app: { url: process.env.WEBAPP_URL } }]
      ],
    },
  });
});

bot.command('help', (ctx) => {
  const helpText = `
💻 *Linux Management Commands:*

📊 *System:*
/stats - CPU & RAM Statistics
/disk - Disk Usage Information
/uptime - System Uptime
/ping - Connectivity Check

📂 *Files:*
/ls <path> - List Directory Contents
/search <query> - Search for Files

🛠 *Tools:*
/shell <command> - Execute Shell Command
/msg <text> - Generate C++ GUI and display message
/ps - Process List
/help - Show this help message
  `;
  ctx.reply(helpText, { parse_mode: 'Markdown' });
});

bot.command('stats', async (ctx) => {
  try {
    const cpuUsage = await osu.cpu.usage();
    const memInfo = await osu.mem.info();
    const stats = `
📊 *System Statistics:*
🖥 CPU: ${cpuUsage.toFixed(2)}%
🧠 RAM: ${memInfo.usedMemMb}MB / ${memInfo.totalMemMb}MB (${(100 - memInfo.freeMemPercentage).toFixed(2)}%)
    `;
    ctx.reply(stats, { parse_mode: 'Markdown' });
  } catch (err) {
    ctx.reply('❌ Error: ' + err.message);
  }
});

bot.command('disk', async (ctx) => {
  try {
    const driveInfo = await osu.drive.info();
    const disk = `
💾 *Disk Information:*
Total: ${driveInfo.totalGb} GB
Used: ${driveInfo.usedGb} GB (${driveInfo.usedPercentage}%)
Free: ${driveInfo.freeGb} GB (${driveInfo.freePercentage}%)
    `;
    ctx.reply(disk, { parse_mode: 'Markdown' });
  } catch (err) {
    ctx.reply('❌ Error: ' + err.message);
  }
});

bot.command('shell', (ctx) => {
  const command = ctx.match;
  if (!command) return ctx.reply('⚠️ Enter a command after /shell');
  
  const result = shell.exec(command, { silent: true });
  const output = result.stdout || result.stderr || '(no output)';
  
  if (output.length > 4000) {
    ctx.reply('📝 Output too long, sending partial content...');
    ctx.reply('```\n' + output.substring(0, 3900) + '\n```', { parse_mode: 'Markdown' });
  } else {
    ctx.reply('```\n' + output + '\n```', { parse_mode: 'Markdown' });
  }
});

bot.command('msg', async (ctx) => {
  const text = ctx.match;
  if (!text) return ctx.reply('⚠️ Enter message text after /msg');

  ctx.reply('🛠 Generating C++ GUI code...');
  
  const safeText = text.replace(/"/g, '\\"');
  const cppCode = `
#include <iostream>
#include <cstdlib>
#include <string>

int main() {
    std::string message = "${safeText}";
    std::string command = "zenity --info --title=\\"Message from Commander\\" --text=\\"" + message + "\\" --width=300";
    return std::system(command.c_str());
}
`;

  const cppPath = path.join(__dirname, 'temp_msg.cpp');
  const binPath = path.join(__dirname, 'temp_msg_bin');

  try {
    fs.writeFileSync(cppPath, cppCode);
    
    ctx.reply('⚙️ Compiling on Linux...');
    const compile = shell.exec(`g++ ${cppPath} -o ${binPath}`, { silent: true });

    if (compile.code !== 0) {
      return ctx.reply('❌ Compilation Error: ' + compile.stderr);
    }

    ctx.reply('🚀 Launching GUI application...');
    shell.exec(`DISPLAY=:0 ${binPath} &`, { async: true });
    
    ctx.reply('✅ Message successfully sent to GUI.');
  } catch (err) {
    ctx.reply('❌ An error occurred: ' + err.message);
  }
});

bot.command('ls', (ctx) => {
  const targetPath = ctx.match || '.';
  const result = shell.exec(`ls -lh ${targetPath}`, { silent: true });
  ctx.reply('```\n' + (result.stdout || result.stderr || 'Empty') + '\n```', { parse_mode: 'Markdown' });
});

bot.command('search', (ctx) => {
  const query = ctx.match;
  if (!query) return ctx.reply('⚠️ Enter a search term after /search');
  
  const result = shell.exec(`find . -maxdepth 2 -name "*${query}*"`, { silent: true });
  ctx.reply('🔍 *Search Results:*\n```\n' + (result.stdout.substring(0, 3500) || 'Nothing found') + '\n```', { parse_mode: 'Markdown' });
});

bot.command('ps', (ctx) => {
  const result = shell.exec('ps aux --sort=-%cpu | head -n 15', { silent: true });
  ctx.reply('```\n' + result.stdout + '\n```', { parse_mode: 'Markdown' });
});

bot.command('uptime', (ctx) => {
  const result = shell.exec('uptime -p', { silent: true });
  ctx.reply('⏱ ' + result.stdout);
});

bot.command('ping', (ctx) => {
  ctx.reply('🏓 Pong\! System online\.', { parse_mode: 'MarkdownV2' });
});

const start = async () => {
  try {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`📡 Backend running on port ${PORT}`);
    });

    bot.start();
    console.log('🤖 Bot activated.');
  } catch (err) {
    console.error('❌ Startup error:', err);
  }
};

start();
