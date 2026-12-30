import fs from 'fs'
// docs/gift holds uploaded photo files, so only the bundled code is cleared.
fs.rmSync('docs/assets',{recursive:true,force:true})
