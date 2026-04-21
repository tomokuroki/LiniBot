const express = require('express');
const router = express.Router();
const shell = require('shelljs');
const osu = require('node-os-utils');
const fs = require('fs');
const path = require('path');
const { authMiddleware } = require('../core/security');

router.use(authMiddleware);

router.get('/stats', async (req, res) => {
  try {
    const cpuUsage = await osu.cpu.usage();
    const memInfo = await osu.mem.info();
    const driveInfo = await osu.drive.info();
    
    res.json({
      cpu: cpuUsage.toFixed(2),
      memory: {
        total: memInfo.totalMemMb,
        used: memInfo.usedMemMb,
        percentage: memInfo.freeMemPercentage
      },
      disk: driveInfo,
      uptime: osu.os.uptime()
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve statistics' });
  }
});

router.post('/gui-msg', (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'Text is required' });

  const safeText = text.replace(/"/g, '\\"');
  const cppCode = `
#include <iostream>
#include <cstdlib>
#include <string>

int main() {
    std::string message = "${safeText}";
    std::string command = "zenity --info --title=\\"Message from Panel\\" --text=\\"" + message + "\\" --width=300";
    return std::system(command.c_str());
}
`;

  const cppPath = path.join(__dirname, '../temp_web_msg.cpp');
  const binPath = path.join(__dirname, '../temp_web_msg_bin');

  fs.writeFileSync(cppPath, cppCode);
  const compile = shell.exec(`g++ ${cppPath} -o ${binPath}`, { silent: true });

  if (compile.code !== 0) {
    return res.status(500).json({ error: 'Compilation error: ' + compile.stderr });
  }

  shell.exec(`DISPLAY=:0 ${binPath} &`, { async: true });
  res.json({ success: true, message: 'GUI Message sent' });
});

router.post('/launch', (req, res) => {
  const { app } = req.body;
  if (!app) return res.status(400).json({ error: 'Application name is required' });

  const allowList = ['firefox', 'code', 'vlc', 'terminal']; 
  
  if (!allowList.includes(app.toLowerCase())) {
    return res.status(403).json({ error: 'Application not in allowlist' });
  }

  shell.exec(`${app} &`, { async: true });
  res.json({ success: true, message: `Launched ${app}` });
});

router.post('/exec', (req, res) => {
  const { command } = req.body;
  if (!command) return res.status(400).json({ error: 'Command is required' });

  const result = shell.exec(command, { silent: true });
  res.json({
    stdout: result.stdout,
    stderr: result.stderr,
    code: result.code
  });
});

module.exports = router;
