// Deliberately vulnerable demo for testing VulnSift on a real PR. Do not merge.
import { exec } from 'node:child_process';

export function exportReport(req: { query: { file: string } }, db: any) {
  // Real bug: user input in a shell command.
  exec(`tar czf /tmp/out.tgz ${req.query.file}`);
  // Real bug: user input in SQL.
  return db.query(`SELECT * FROM reports WHERE file = '${req.query.file}'`);
}

export function cleanup() {
  // Decoy: constant command.
  exec('rm -rf /tmp/vulnsift-cache');
}
