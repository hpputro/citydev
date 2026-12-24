const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');

// file tampilan butuh DOM sehingga tidak dijalankan di sini; minimal sintaksnya harus sah
test('semua file JavaScript bisa diurai', () => {
  for (const f of fs.readdirSync(`${__dirname}/../js`)) {
    new vm.Script(fs.readFileSync(`${__dirname}/../js/${f}`, 'utf8'), { filename: f });
  }
});
