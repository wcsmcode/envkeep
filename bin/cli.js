#!/usr/bin/env node

const { Command } = require('commander');
const { lockEnv, unlockEnv, checkStatus } = require('../src/core');
const program = new Command();

const RESET = "\x1b[0m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const RED = "\x1b[31m";
const BLUE = "\x1b[36m";

program
  .name('envk')
  .description('Local-first .env protection CLI')
  .version('1.0.0', '-v, --version', 'current version of envk')

// Lệnh mã hóa
program
  .command('encrypt')
  .description('Envrypt .env file into .env.envk')
  .action(() => {
    const readline = require('readline').createInterface({ input: process.stdin, output: process.stdout });
    readline.question(`${YELLOW}Please remember that this a local program and the password is the only way to recover your .env file.\nPlease store it securely. We do not take any responsibility for lost passwords${RESET}\n================================================================\nType your password: 
      `, (password) => {
        lockEnv(password);
        readline.close();
    });
  });

program
  .command('decrypt')
  .description('Decrypt .env.envk file back to .env')
  .action(() => {
    const readline = require('readline').createInterface({ input: process.stdin, output: process.stdout });
    readline.question(`${BLUE}Enter your password: ${RESET}`, (password) => {
        unlockEnv(password);
        readline.close();
    });
  });

program
  .command('status') // Tên lệnh user sẽ gõ: envk status
  .description('check .env encryption status') // Dòng này sẽ tự hiện trong envk --help
  .action(() => {
    checkStatus(); // Gọi cái hàm xử lý logic ở Bước 1
  });

program.parse();