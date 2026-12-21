'use strict';
// The CLI and offline viewer run the same drawing code from the work copy.
const fs = require('node:fs');
const path = require('node:path');
const style = require('./style.json');
function source(...files) {
  const data = JSON.stringify(style).replace(/</g, '\\u003c');
  return ["'use strict';", 'const NEO_STYLE = ' + data + ';',
    ...files.map(file => fs.readFileSync(path.join(__dirname, file), 'utf8'))].join('\n');
}
function load(script, names) {
  return Function('module', script + '\nreturn {' + names + '};')(undefined);
}
module.exports = {source, load};
