const express = require('express');
const { exec } = require('child_process');
const db = require('./db');
const app = express();

// TRUE POSITIVE: user input straight into SQL
app.get('/user', async (req, res) => {
  const rows = await db.query(`SELECT * FROM users WHERE name = '${req.query.name}'`);
  res.json(rows);
});

// TRUE POSITIVE: user input into a shell command
app.get('/ping', (req, res) => {
  exec('ping -c 1 ' + req.query.host, (err, out) => res.send(out));
});

// FALSE-POSITIVE BAIT: constant command, no user input
function diskUsage(cb) {
  exec('df -h', cb);
}

// FALSE-POSITIVE BAIT: interpolated value is a hard-coded constant
const TABLE = 'audit_log';
async function count() {
  return db.query(`SELECT COUNT(*) FROM ${TABLE}`);
}
module.exports = { app, diskUsage, count };
